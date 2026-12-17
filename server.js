const express = require("express");
const path = require("path");
const crypto = require("crypto");
const db = require("./database");

const app = express();
const PORT = process.env.PORT || 3000;

// Allow requests from a separate frontend host (e.g. Vercel)
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

// Allow Express to read JSON bodies sent by the frontend
app.use(express.json());

// Serve all frontend files (HTML, CSS, JS, images) from the "public" folder
app.use(express.static(path.join(__dirname, "public")));

// --- COUPON & AUTH HELPERS ---

const COUPONS = {
  BOOK10: { type: "percent", value: 10, minSubtotal: 0, label: "10% off your order" },
  WELCOME50: { type: "flat", value: 50, minSubtotal: 300, label: "₹50 off orders ₹300+" },
  READER20: { type: "percent", value: 20, minSubtotal: 600, maxDiscount: 200, label: "20% off orders ₹600+ (up to ₹200)" }
};

function calculateDiscount(rawCode, subtotal) {
  const code = typeof rawCode === "string" ? rawCode.trim().toUpperCase() : "";
  if (!code) {
    return { valid: true, code: "", discountAmount: 0, message: "" };
  }
  const coupon = COUPONS[code];
  if (!coupon) {
    return { valid: false, code, discountAmount: 0, message: `Invalid promo code "${code}". Try BOOK10 or WELCOME50.` };
  }
  if (subtotal < coupon.minSubtotal) {
    return {
      valid: false,
      code,
      discountAmount: 0,
      message: `${code} requires a minimum order of ₹${coupon.minSubtotal}.`
    };
  }
  let discount = coupon.type === "percent" ? (subtotal * coupon.value) / 100 : coupon.value;
  if (coupon.maxDiscount) {
    discount = Math.min(discount, coupon.maxDiscount);
  }
  discount = Number(Math.min(discount, subtotal).toFixed(2));
  return { valid: true, code, discountAmount: discount, message: `${code} applied (${coupon.label})` };
}

function getBearerToken(req) {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7).trim() : "";
}

function getAuthUser(req) {
  const token = getBearerToken(req);
  if (!token) return null;
  return (
    db
      .prepare(
        `SELECT u.id, u.username, u.email, u.phone
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token = ?`
      )
      .get(token) || null
  );
}

function requireAuth(req, res, next) {
  const user = getAuthUser(req);
  if (!user) {
    return res.status(401).json({ error: "Please sign in to continue." });
  }
  req.user = user;
  next();
}

// API Route 1: Send books from SQLite (with category, search, price, stock, deals, and sort options)
app.get("/api/books", (req, res) => {
  const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
  const query = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
  const minPrice = req.query.minPrice !== undefined ? Number(req.query.minPrice) : NaN;
  const maxPrice = req.query.maxPrice !== undefined ? Number(req.query.maxPrice) : NaN;
  const inStockOnly = req.query.inStock === "true";
  const dealsOnly = req.query.deals === "true";
  const sort = typeof req.query.sort === "string" ? req.query.sort.trim() : "featured";

  const conditions = [];
  const params = [];

  if (category && category !== "all") {
    conditions.push("b.category = ?");
    params.push(category);
  }

  if (query) {
    conditions.push("(LOWER(b.title) LIKE ? OR LOWER(b.author) LIKE ? OR LOWER(b.category) LIKE ?)");
    const pattern = `%${query}%`;
    params.push(pattern, pattern, pattern);
  }

  if (Number.isFinite(minPrice) && minPrice >= 0) {
    conditions.push("b.price >= ?");
    params.push(minPrice);
  }

  if (Number.isFinite(maxPrice) && maxPrice > 0) {
    conditions.push("b.price <= ?");
    params.push(maxPrice);
  }

  if (inStockOnly) {
    conditions.push("b.stock > 0");
  }

  if (dealsOnly) {
    conditions.push("b.original_price > b.price");
  }

  const whereClause = conditions.length > 0 ? "WHERE " + conditions.join(" AND ") : "";

  const sortMap = {
    featured: "b.id ASC",
    newest: "b.id DESC",
    price_asc: "b.price ASC, b.id ASC",
    price_desc: "b.price DESC, b.id ASC",
    rating_desc: "COALESCE(AVG(r.rating), 0) DESC, COUNT(r.id) DESC, b.id ASC"
  };
  const orderBy = sortMap[sort] || sortMap.featured;

  const books = db
    .prepare(
      `SELECT b.id, b.title, b.author, b.category, b.price, b.original_price AS originalPrice,
              b.stock, b.description, b.sample_excerpt AS sampleExcerpt,
              b.cover_color AS coverColor,
              b.cover_image AS coverImage,
              ROUND(AVG(r.rating), 1) AS averageRating,
              COUNT(r.id) AS totalReviews
       FROM books b
       LEFT JOIN reviews r ON r.book_id = b.id
       ${whereClause}
       GROUP BY b.id
       ORDER BY ${orderBy}`
    )
    .all(...params);

  res.json(books);
});

// API Route 1b: Catalog metadata (price bounds & categories for dynamic filters)
app.get("/api/books/meta", (req, res) => {
  const stats = db
    .prepare("SELECT COALESCE(MIN(price), 0) AS minPrice, COALESCE(MAX(price), 500) AS maxPrice FROM books")
    .get();
  const categories = db
    .prepare("SELECT category, COUNT(*) AS count FROM books GROUP BY category ORDER BY category")
    .all();
  res.json({
    minPrice: Math.floor(stats.minPrice),
    maxPrice: Math.ceil(stats.maxPrice),
    categories
  });
});

// Helper: generate a clean fallback Chapter 1 reading excerpt if no custom excerpt is stored
function buildFallbackSample(book) {
  const introByCategory = {
    "Sci-Fi": `Outside the viewport, the stars did not twinkle—they burned in cold, mathematical silence.`,
    "Mystery": `The envelope had been slipped under the study door before midnight, bearing no return address.`,
    "Self-Help": `Most lasting breakthroughs begin not with dramatic resolutions, but with a single quiet adjustment to how you spend the first hour of your day.`,
    "Biography": `Long before the headlines and the crowded halls, there were small notebooks filled in borrowed ink.`,
    "History": `Empires rarely turn on a single battle; they shift in the ledger books, letters, and forgotten streets where ordinary people decide what to endure.`,
    "Comics": `[Panel 1 — Rain streaks across neon rooftops. A solitary silhouette pauses at the ledge, holding a dog-eared map.]`,
    "Fiction": `At the edge of town, where the morning train slowed just enough to rattle the teacups on the windowsill, nothing stayed secret for long.`
  };
  const opener = introByCategory[book.category] || introByCategory.Fiction;
  return (
    `CHAPTER ONE — ${book.title.toUpperCase()}\n\n` +
    `${opener}\n\n` +
    `In this opening preview of "${book.title}", ${book.author} sets the stage with crisp detail and unforgettable momentum. ` +
    `Every page draws the reader deeper into the questions that define the book: what we choose to remember, what we risk when everything changes, and how one decision echoes far beyond its moment.\n\n` +
    `As dawn broke over the quiet streets, the first clue lay waiting in plain sight—an invitation to turn the page and discover the rest of the story in the full edition.`
  );
}

// API Route 1d: Sample Reading preview for a book
app.get("/api/books/:id/sample", (req, res) => {
  const bookId = Number(req.params.id);
  if (!Number.isInteger(bookId)) {
    return res.status(400).json({ error: "Invalid book ID." });
  }
  const book = db
    .prepare(
      `SELECT id, title, author, category, price, original_price AS originalPrice,
              stock, sample_excerpt AS sampleExcerpt
       FROM books WHERE id = ?`
    )
    .get(bookId);
  if (!book) {
    return res.status(404).json({ error: "Book not found." });
  }

  const excerpt =
    book.sampleExcerpt && book.sampleExcerpt.trim()
      ? book.sampleExcerpt.trim()
      : buildFallbackSample(book);

  res.json({
    id: book.id,
    title: book.title,
    author: book.author,
    category: book.category,
    price: book.price,
    originalPrice: book.originalPrice || 0,
    stock: book.stock,
    excerpt
  });
});

// API Route 1e: Personalized Recommendations, Cross-sell & Upsell
app.get("/api/books/recommendations", (req, res) => {
  const bookId = req.query.bookId ? Number(req.query.bookId) : null;
  const excludeIds = String(req.query.excludeIds || "")
    .split(",")
    .map((n) => Number(n.trim()))
    .filter((n) => Number.isInteger(n) && n > 0);
  if (bookId && Number.isInteger(bookId) && !excludeIds.includes(bookId)) {
    excludeIds.push(bookId);
  }

  const interestCategories = new Set(
    String(req.query.categories || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  );

  // Enrich interest categories from signed-in user's wishlist & past orders
  const authUser = getAuthUser(req);
  if (authUser) {
    const wishCats = db
      .prepare(
        `SELECT DISTINCT b.category FROM wishlists w
         JOIN books b ON b.id = w.book_id WHERE w.user_id = ?`
      )
      .all(authUser.id);
    wishCats.forEach((r) => interestCategories.add(r.category));

    const pastOrders = db
      .prepare("SELECT items FROM orders WHERE user_id = ? ORDER BY id DESC LIMIT 5")
      .all(authUser.id);
    const catById = db.prepare("SELECT category FROM books WHERE id = ?");
    pastOrders.forEach((o) => {
      try {
        JSON.parse(o.items).forEach((it) => {
          const row = catById.get(Number(it.id));
          if (row) interestCategories.add(row.category);
        });
      } catch {}
    });
  }

  const targetBook = bookId
    ? db.prepare("SELECT id, category, price FROM books WHERE id = ?").get(bookId)
    : null;
  if (targetBook) {
    interestCategories.add(targetBook.category);
  }

  const allInStock = db
    .prepare(
      `SELECT b.id, b.title, b.author, b.category, b.price, b.original_price AS originalPrice,
              b.stock, b.description, b.cover_color AS coverColor, b.cover_image AS coverImage,
              ROUND(AVG(r.rating), 1) AS averageRating,
              COUNT(r.id) AS totalReviews
       FROM books b
       LEFT JOIN reviews r ON r.book_id = b.id
       WHERE b.stock > 0
       GROUP BY b.id
       ORDER BY COALESCE(AVG(r.rating), 0) DESC, (b.original_price > b.price) DESC, b.id ASC`
    )
    .all();

  const excludeSet = new Set(excludeIds);
  const candidates = allInStock.filter((b) => !excludeSet.has(b.id));

  // Personalized picks prioritize user/target categories, then top-rated deals
  const catList = [...interestCategories];
  const catMatches = catList.length
    ? candidates.filter((b) => interestCategories.has(b.category))
    : [];
  const otherPicks = candidates.filter((b) => !interestCategories.has(b.category));
  const personalized = [...catMatches, ...otherPicks].slice(0, 6);

  // Cross-sell: complementary books (paired category + same category)
  const pairMap = {
    Fiction: "Mystery",
    "Sci-Fi": "Fiction",
    Mystery: "Fiction",
    "Self-Help": "Biography",
    Biography: "History",
    History: "Biography",
    Comics: "Sci-Fi"
  };
  const pairedCat = targetBook ? pairMap[targetBook.category] : catList[0] ? pairMap[catList[0]] : null;
  const crossSellPool = candidates.filter(
    (b) =>
      (targetBook && b.category === targetBook.category) ||
      (pairedCat && b.category === pairedCat)
  );
  const crossSell = (crossSellPool.length >= 3 ? crossSellPool : candidates).slice(0, 3);

  // Upsell: higher-value or discounted premium pick not already excluded
  const refPrice = targetBook ? targetBook.price : 300;
  const upsell =
    candidates.find((b) => b.price >= refPrice && b.originalPrice > b.price) ||
    candidates.find((b) => b.price >= refPrice) ||
    candidates[0] ||
    null;

  res.json({
    personalized,
    crossSell,
    upsell,
    basedOn: catList
  });
});

// API Route 1f: Active Promotions & Deals summary
app.get("/api/promotions", (req, res) => {
  const dealStats = db
    .prepare("SELECT COUNT(*) AS dealCount FROM books WHERE original_price > price AND stock > 0")
    .get();
  const promos = Object.entries(COUPONS).map(([code, info]) => ({
    code,
    type: info.type,
    value: info.value,
    minSubtotal: info.minSubtotal,
    maxDiscount: info.maxDiscount || null,
    label: info.label
  }));
  res.json({
    promos,
    dealCount: dealStats.dealCount || 0
  });
});

// API Route 1c: Validate promo / coupon code
app.post("/api/coupons/validate", (req, res) => {
  const code = typeof req.body?.code === "string" ? req.body.code : "";
  const subtotal = Number(req.body?.subtotal) || 0;
  if (!code.trim()) {
    return res.status(400).json({ error: "Please enter a promo code." });
  }
  const result = calculateDiscount(code, subtotal);
  if (!result.valid) {
    return res.status(400).json({ error: result.message });
  }
  res.json(result);
});

// API Route 2: Save a new customer order inside an atomic transaction (checks & decrements stock)
app.post("/api/orders", (req, res) => {
  const items = req.body?.items;
  const allowedMethods = ["Card", "UPI", "Cash on Delivery"];
  const rawMethod = typeof req.body?.paymentMethod === "string" ? req.body.paymentMethod : "Card";
  const paymentMethod = allowedMethods.includes(rawMethod) ? rawMethod : "Card";

  const authUser = getAuthUser(req);
  const customerName = typeof req.body?.customerName === "string" ? req.body.customerName.trim() : "";
  const customerPhone = normalizePhone(req.body?.customerPhone);
  const shippingAddress = typeof req.body?.shippingAddress === "string" ? req.body.shippingAddress.trim() : "";
  const rawDiscountCode = typeof req.body?.discountCode === "string" ? req.body.discountCode : "";

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Your cart is empty." });
  }
  if (customerName.length < 2) {
    return res.status(400).json({ error: "Please enter the recipient's full name (at least 2 characters)." });
  }
  const phoneDigits = customerPhone.replace(/^\+/, "");
  if (!/^[0-9]{10,15}$/.test(phoneDigits)) {
    return res.status(400).json({ error: "Please enter a valid 10–15 digit delivery phone number." });
  }
  if (shippingAddress.length < 6) {
    return res.status(400).json({ error: "Please enter a complete delivery address." });
  }

  // Merge duplicate book IDs in the cart payload so stock checks are exact
  const mergedMap = new Map();
  for (const item of items) {
    const bookId = Number(item.id);
    const quantity = Number(item.quantity);
    if (!Number.isInteger(bookId) || !Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({ error: "Invalid item or quantity." });
    }
    mergedMap.set(bookId, (mergedMap.get(bookId) || 0) + quantity);
  }

  const findBook = db.prepare("SELECT id, title, price, stock FROM books WHERE id = ?");
  const decrementStock = db.prepare("UPDATE books SET stock = stock - ? WHERE id = ? AND stock >= ?");

  db.exec("BEGIN IMMEDIATE;");
  try {
    const verifiedItems = [];
    let subtotal = 0;

    for (const [bookId, quantity] of mergedMap.entries()) {
      const book = findBook.get(bookId);
      if (!book) {
        db.exec("ROLLBACK;");
        return res.status(400).json({ error: `Book ID ${bookId} was not found.` });
      }
      if (book.stock <= 0) {
        db.exec("ROLLBACK;");
        return res.status(409).json({ error: `"${book.title}" is currently out of stock.` });
      }
      if (book.stock < quantity) {
        db.exec("ROLLBACK;");
        return res.status(409).json({
          error: `Only ${book.stock} copy/copies of "${book.title}" left in stock.`
        });
      }

      const upd = decrementStock.run(quantity, bookId, quantity);
      if (upd.changes === 0) {
        db.exec("ROLLBACK;");
        return res.status(409).json({ error: `Insufficient stock for "${book.title}".` });
      }

      verifiedItems.push({
        id: book.id,
        title: book.title,
        price: book.price,
        quantity
      });
      subtotal += book.price * quantity;
    }

    subtotal = Number(subtotal.toFixed(2));
    const discountResult = calculateDiscount(rawDiscountCode, subtotal);
    if (!discountResult.valid) {
      db.exec("ROLLBACK;");
      return res.status(400).json({ error: discountResult.message });
    }

    const total = Number(Math.max(0, subtotal - discountResult.discountAmount).toFixed(2));
    const paymentStatus = paymentMethod === "Cash on Delivery" ? "Pending" : "Paid";
    const transactionId = `TXN-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const createdAt = new Date().toISOString();

    const result = db
      .prepare(
        `INSERT INTO orders (
           items, total, payment_method, payment_status, transaction_id,
           user_id, customer_name, customer_phone, shipping_address,
           discount_code, discount_amount, order_status, created_at
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Placed', ?)`
      )
      .run(
        JSON.stringify(verifiedItems),
        total,
        paymentMethod,
        paymentStatus,
        transactionId,
        authUser ? authUser.id : null,
        customerName,
        customerPhone,
        shippingAddress,
        discountResult.code,
        discountResult.discountAmount,
        createdAt
      );

    db.exec("COMMIT;");

    res.status(201).json({
      message: "Order saved!",
      orderId: Number(result.lastInsertRowid),
      items: verifiedItems,
      subtotal,
      discountCode: discountResult.code,
      discountAmount: discountResult.discountAmount,
      total,
      paymentMethod,
      paymentStatus,
      orderStatus: "Placed",
      transactionId,
      customerName,
      customerPhone,
      shippingAddress,
      createdAt
    });
  } catch (err) {
    try {
      db.exec("ROLLBACK;");
    } catch {}
    console.error("Order placement error:", err);
    res.status(500).json({ error: "Could not complete order. Please try again." });
  }
});

// Helper: parse order row consistently
function formatOrderRow(order) {
  return {
    ...order,
    items: JSON.parse(order.items)
  };
}

// API Route 3: Get all orders & payment history (for Admin Panel)
app.get("/api/orders", (req, res) => {
  const orders = db
    .prepare(
      `SELECT id, items, total,
              payment_method AS paymentMethod,
              payment_status AS paymentStatus,
              transaction_id AS transactionId,
              user_id AS userId,
              customer_name AS customerName,
              customer_phone AS customerPhone,
              shipping_address AS shippingAddress,
              discount_code AS discountCode,
              discount_amount AS discountAmount,
              order_status AS orderStatus,
              created_at AS createdAt
       FROM orders
       ORDER BY id DESC`
    )
    .all();

  res.json(orders.map(formatOrderRow));
});

// API Route 3e: Customer / Guest Order & Payment Lookup (Order ID or Transaction ID + Phone)
app.get("/api/orders/track", (req, res) => {
  const rawOrderId = typeof req.query.orderId === "string" ? req.query.orderId.trim().replace(/^#/, "") : "";
  const rawTxnId = typeof req.query.transactionId === "string" ? req.query.transactionId.trim() : "";
  const rawPhone = normalizePhone(req.query.phone);
  const phoneDigits = rawPhone.replace(/[^0-9]/g, "");

  if ((!rawOrderId && !rawTxnId) || phoneDigits.length < 4) {
    return res.status(400).json({
      error: "Please enter an Order # (or Transaction ID) and at least the last 4 digits of your phone number."
    });
  }

  let order = null;
  if (rawOrderId && Number.isInteger(Number(rawOrderId))) {
    order = db
      .prepare(
        `SELECT id, items, total,
                payment_method AS paymentMethod,
                payment_status AS paymentStatus,
                transaction_id AS transactionId,
                customer_name AS customerName,
                customer_phone AS customerPhone,
                shipping_address AS shippingAddress,
                discount_code AS discountCode,
                discount_amount AS discountAmount,
                order_status AS orderStatus,
                created_at AS createdAt
         FROM orders
         WHERE id = ?`
      )
      .get(Number(rawOrderId));
  } else if (rawTxnId) {
    order = db
      .prepare(
        `SELECT id, items, total,
                payment_method AS paymentMethod,
                payment_status AS paymentStatus,
                transaction_id AS transactionId,
                customer_name AS customerName,
                customer_phone AS customerPhone,
                shipping_address AS shippingAddress,
                discount_code AS discountCode,
                discount_amount AS discountAmount,
                order_status AS orderStatus,
                created_at AS createdAt
         FROM orders
         WHERE UPPER(transaction_id) = UPPER(?)`
      )
      .get(rawTxnId);
  }

  if (!order) {
    return res.status(404).json({ error: "No order found matching that Order # or Transaction ID." });
  }

  const storedDigits = String(order.customerPhone || "").replace(/[^0-9]/g, "");
  if (!storedDigits || (!storedDigits.endsWith(phoneDigits) && storedDigits !== phoneDigits)) {
    return res.status(403).json({ error: "Phone number does not match this order." });
  }

  res.json(formatOrderRow(order));
});

// API Route 3b: Get signed-in user's own order history
app.get("/api/orders/my", requireAuth, (req, res) => {
  const orders = db
    .prepare(
      `SELECT id, items, total,
              payment_method AS paymentMethod,
              payment_status AS paymentStatus,
              transaction_id AS transactionId,
              customer_name AS customerName,
              customer_phone AS customerPhone,
              shipping_address AS shippingAddress,
              discount_code AS discountCode,
              discount_amount AS discountAmount,
              order_status AS orderStatus,
              created_at AS createdAt
       FROM orders
       WHERE user_id = ?
       ORDER BY id DESC`
    )
    .all(req.user.id);

  res.json(orders.map(formatOrderRow));
});

// Helper: cancel an order and atomically restore book stock
function cancelOrderAndRestoreStock(order) {
  const items = JSON.parse(order.items);
  const restoreStock = db.prepare("UPDATE books SET stock = stock + ? WHERE id = ?");
  db.exec("BEGIN IMMEDIATE;");
  try {
    if (order.order_status !== "Cancelled") {
      for (const item of items) {
        restoreStock.run(Number(item.quantity) || 0, Number(item.id));
      }
    }
    const nextPaymentStatus = order.payment_status === "Paid" ? "Refunded" : order.payment_status;
    db.prepare(
      "UPDATE orders SET order_status = 'Cancelled', payment_status = ? WHERE id = ?"
    ).run(nextPaymentStatus, order.id);
    db.exec("COMMIT;");
    return nextPaymentStatus;
  } catch (err) {
    try {
      db.exec("ROLLBACK;");
    } catch {}
    throw err;
  }
}

// API Route 3c: Customer cancels own order while still in 'Placed' status
app.post("/api/orders/:id/cancel", requireAuth, (req, res) => {
  const orderId = Number(req.params.id);
  if (!Number.isInteger(orderId)) {
    return res.status(400).json({ error: "Invalid order ID." });
  }

  const order = db.prepare("SELECT * FROM orders WHERE id = ? AND user_id = ?").get(orderId, req.user.id);
  if (!order) {
    return res.status(404).json({ error: "Order not found." });
  }
  if (order.order_status !== "Placed") {
    return res.status(400).json({ error: `Cannot cancel order in "${order.order_status}" status.` });
  }

  const paymentStatus = cancelOrderAndRestoreStock(order);
  res.json({ message: "Order cancelled and stock restored.", orderStatus: "Cancelled", paymentStatus });
});

// API Route 3d: Admin updates order_status / payment_status
app.patch("/api/orders/:id/status", (req, res) => {
  const orderId = Number(req.params.id);
  if (!Number.isInteger(orderId)) {
    return res.status(400).json({ error: "Invalid order ID." });
  }

  const allowedOrderStatuses = ["Placed", "Packed", "Shipped", "Delivered", "Cancelled"];
  const allowedPaymentStatuses = ["Paid", "Pending", "Refunded"];

  const existing = db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId);
  if (!existing) {
    return res.status(404).json({ error: "Order not found." });
  }

  const nextOrderStatus = req.body?.orderStatus;
  const nextPaymentStatus = req.body?.paymentStatus;

  if (nextOrderStatus !== undefined && !allowedOrderStatuses.includes(nextOrderStatus)) {
    return res.status(400).json({ error: "Invalid order status." });
  }
  if (nextPaymentStatus !== undefined && !allowedPaymentStatuses.includes(nextPaymentStatus)) {
    return res.status(400).json({ error: "Invalid payment status." });
  }

  if (nextOrderStatus === "Cancelled" && existing.order_status !== "Cancelled") {
    const refundedStatus = cancelOrderAndRestoreStock(existing);
    return res.json({
      id: orderId,
      orderStatus: "Cancelled",
      paymentStatus: nextPaymentStatus || refundedStatus
    });
  }

  const finalOrderStatus = nextOrderStatus || existing.order_status;
  const finalPaymentStatus = nextPaymentStatus || existing.payment_status;

  db.prepare("UPDATE orders SET order_status = ?, payment_status = ? WHERE id = ?").run(
    finalOrderStatus,
    finalPaymentStatus,
    orderId
  );

  res.json({ id: orderId, orderStatus: finalOrderStatus, paymentStatus: finalPaymentStatus });
});

// API Route 4: Get all reviews for a specific book
app.get("/api/books/:id/reviews", (req, res) => {
  const bookId = Number(req.params.id);
  if (!Number.isInteger(bookId)) {
    return res.status(400).json({ error: "Invalid book ID." });
  }

  const reviews = db
    .prepare(`
      SELECT id, reviewer_name AS reviewerName, rating, comment,
             created_at AS createdAt
      FROM reviews
      WHERE book_id = ?
      ORDER BY id DESC
    `)
    .all(bookId);

  // Also return the average rating
  const avg = db
    .prepare("SELECT AVG(rating) AS avg FROM reviews WHERE book_id = ?")
    .get(bookId);

  res.json({
    reviews,
    averageRating: avg.avg ? Number(avg.avg.toFixed(1)) : null,
    totalReviews: reviews.length
  });
});

// API Route 5: Submit a new review for a book
app.post("/api/books/:id/reviews", (req, res) => {
  const bookId = Number(req.params.id);
  const { reviewerName, rating, comment } = req.body || {};

  // Validate inputs
  if (!Number.isInteger(bookId)) {
    return res.status(400).json({ error: "Invalid book ID." });
  }
  if (!reviewerName || typeof reviewerName !== "string" || reviewerName.trim().length < 2) {
    return res.status(400).json({ error: "Please enter your name (at least 2 characters)." });
  }
  if (!Number.isInteger(Number(rating)) || Number(rating) < 1 || Number(rating) > 5) {
    return res.status(400).json({ error: "Rating must be a number between 1 and 5." });
  }
  if (!comment || typeof comment !== "string" || comment.trim().length < 5) {
    return res.status(400).json({ error: "Please write a comment (at least 5 characters)." });
  }

  const book = db.prepare("SELECT id FROM books WHERE id = ?").get(bookId);
  if (!book) {
    return res.status(404).json({ error: "Book not found." });
  }

  const result = db
    .prepare(`
      INSERT INTO reviews (book_id, reviewer_name, rating, comment, created_at)
      VALUES (?, ?, ?, ?, ?)
    `)
    .run(bookId, reviewerName.trim(), Number(rating), comment.trim(), new Date().toISOString());

  res.status(201).json({
    message: "Review submitted!",
    reviewId: Number(result.lastInsertRowid)
  });
});

// Helper: check if an Open Library cover URL actually returns a real cover image (not the 1×1 GIF placeholder)
async function verifyOpenLibraryCover(url) {
  try {
    const res = await fetch(url, { method: "HEAD" });
    const contentType = res.headers.get("content-type") || "";
    // Open Library returns a 1×1 transparent GIF (image/gif) when no cover exists
    // A real cover is always a JPEG (image/jpeg)
    return res.ok && contentType.includes("image/jpeg");
  } catch {
    return false;
  }
}

// Helper: validate and normalize book fields for POST / PUT
async function validateBookPayload(body) {
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const author = typeof body?.author === "string" ? body.author.trim() : "";
  const category = typeof body?.category === "string" ? body.category.trim() : "";
  const price = Number(body?.price);
  const rawOriginalPrice =
    body?.originalPrice === undefined || body?.originalPrice === "" ? 0 : Number(body.originalPrice);
  const rawStock = body?.stock === undefined || body?.stock === "" ? 25 : Number(body.stock);
  const description = typeof body?.description === "string" ? body.description.trim().slice(0, 1000) : "";
  const sampleExcerpt =
    typeof body?.sampleExcerpt === "string" ? body.sampleExcerpt.trim().slice(0, 4000) : "";
  const rawIsbn = typeof body?.isbn === "string" ? body.isbn.replace(/[-\s]/g, "") : "";
  let coverImage = typeof body?.coverImage === "string" ? body.coverImage.trim() : "";
  const coverColor =
    typeof body?.coverColor === "string" && body.coverColor.trim()
      ? body.coverColor.trim()
      : "#e6d7c3";

  if (title.length < 1) return { error: "Book title is required." };
  if (author.length < 1) return { error: "Author name is required." };
  if (category.length < 1) return { error: "Category is required." };
  if (!Number.isFinite(price) || price <= 0) {
    return { error: "Price must be greater than 0." };
  }
  if (!Number.isFinite(rawOriginalPrice) || rawOriginalPrice < 0) {
    return { error: "Original price must be 0 or greater." };
  }
  if (!Number.isInteger(rawStock) || rawStock < 0) {
    return { error: "Stock must be a whole number (0 or greater)." };
  }

  // If no custom cover but an ISBN was entered, verify Open Library has a cover for it
  if (!coverImage && rawIsbn) {
    if (!/^[0-9Xx]{10,13}$/.test(rawIsbn)) {
      return { error: "ISBN must be 10 or 13 digits (numbers only)." };
    }
    const candidateUrl = `https://covers.openlibrary.org/b/isbn/${rawIsbn}-L.jpg`;
    const found = await verifyOpenLibraryCover(candidateUrl);
    coverImage = found ? candidateUrl : "";
    if (!found) {
      console.log(`No Open Library cover found for ISBN ${rawIsbn} — using color placeholder.`);
    }
  }

  return {
    data: {
      title,
      author,
      category,
      price: Number(price.toFixed(2)),
      originalPrice: Number(rawOriginalPrice.toFixed(2)),
      stock: rawStock,
      description,
      sampleExcerpt,
      coverColor,
      coverImage
    }
  };
}

// API Route 6: Add a new book (Create)
app.post("/api/books", async (req, res) => {
  const { error, data } = await validateBookPayload(req.body);
  if (error) return res.status(400).json({ error });

  const result = db
    .prepare(
      `INSERT INTO books (title, author, category, price, original_price, stock, description, sample_excerpt, cover_color, cover_image)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      data.title,
      data.author,
      data.category,
      data.price,
      data.originalPrice,
      data.stock,
      data.description,
      data.sampleExcerpt,
      data.coverColor,
      data.coverImage
    );

  res.status(201).json({
    id: Number(result.lastInsertRowid),
    ...data,
    coverFound: Boolean(data.coverImage)
  });
});

// API Route 7: Update an existing book (Update)
app.put("/api/books/:id", async (req, res) => {
  const bookId = Number(req.params.id);
  if (!Number.isInteger(bookId)) {
    return res.status(400).json({ error: "Invalid book ID." });
  }

  const { error, data } = await validateBookPayload(req.body);
  if (error) return res.status(400).json({ error });

  const result = db
    .prepare(
      `UPDATE books
       SET title = ?, author = ?, category = ?, price = ?, original_price = ?, stock = ?, description = ?, sample_excerpt = ?, cover_color = ?, cover_image = ?
       WHERE id = ?`
    )
    .run(
      data.title,
      data.author,
      data.category,
      data.price,
      data.originalPrice,
      data.stock,
      data.description,
      data.sampleExcerpt,
      data.coverColor,
      data.coverImage,
      bookId
    );

  if (result.changes === 0) {
    return res.status(404).json({ error: "Book not found." });
  }

  res.json({ id: bookId, ...data });
});

// API Route 8: Delete a book (Delete)
app.delete("/api/books/:id", (req, res) => {
  const bookId = Number(req.params.id);
  if (!Number.isInteger(bookId)) {
    return res.status(400).json({ error: "Invalid book ID." });
  }

  db.exec("BEGIN IMMEDIATE;");
  try {
    db.prepare("DELETE FROM wishlists WHERE book_id = ?").run(bookId);
    db.prepare("DELETE FROM reviews WHERE book_id = ?").run(bookId);
    const result = db.prepare("DELETE FROM books WHERE id = ?").run(bookId);

    if (result.changes === 0) {
      db.exec("ROLLBACK;");
      return res.status(404).json({ error: "Book not found." });
    }

    db.exec("COMMIT;");
    res.json({ message: "Book deleted!" });
  } catch (err) {
    try {
      db.exec("ROLLBACK;");
    } catch {}
    res.status(500).json({ error: "Failed to delete book." });
  }
});

// --- AUTHENTICATION (Sign Up, Sign In, Current User, Sign Out) ---

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  const [salt, originalHash] = String(storedHash || "").split(":");
  if (!salt || !originalHash) return false;
  const candidate = crypto.scryptSync(password, salt, 64);
  const originalBuf = Buffer.from(originalHash, "hex");
  if (candidate.length !== originalBuf.length) return false;
  return crypto.timingSafeEqual(candidate, originalBuf);
}

function normalizePhone(rawPhone) {
  return String(rawPhone || "").replace(/[\s()-]/g, "").trim();
}

function createSession(userId) {
  const token = crypto.randomBytes(32).toString("hex");
  db.prepare("INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)").run(
    token,
    userId,
    new Date().toISOString()
  );
  return token;
}

// API Route 9: Sign Up (Email, Phone Number, Username, Password)
app.post("/api/auth/signup", (req, res) => {
  const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const phone = normalizePhone(req.body?.phone);
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (username.length < 2 || username.length > 40) {
    return res.status(400).json({ error: "Username must be between 2 and 40 characters." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "Please enter a valid email address." });
  }
  const digitsOnly = phone.replace(/^\+/, "");
  if (!/^[0-9]{10,15}$/.test(digitsOnly)) {
    return res.status(400).json({ error: "Please enter a valid phone number (10 to 15 digits)." });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters." });
  }

  const existingEmail = db.prepare("SELECT id FROM users WHERE LOWER(email) = ?").get(email);
  if (existingEmail) {
    return res.status(409).json({ error: "An account with this email already exists." });
  }
  const existingUsername = db.prepare("SELECT id FROM users WHERE LOWER(username) = LOWER(?)").get(username);
  if (existingUsername) {
    return res.status(409).json({ error: "This username is already taken." });
  }
  const existingPhone = db.prepare("SELECT id FROM users WHERE phone = ?").get(phone);
  if (existingPhone) {
    return res.status(409).json({ error: "An account with this phone number already exists." });
  }

  const passwordHash = hashPassword(password);
  const createdAt = new Date().toISOString();
  const result = db
    .prepare("INSERT INTO users (username, email, phone, password_hash, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(username, email, phone, passwordHash, createdAt);

  const user = { id: Number(result.lastInsertRowid), username, email, phone };
  const token = createSession(user.id);

  res.status(201).json({ message: "Account created!", token, user });
});

// API Route 10: Login (using Email or Phone Number + Password)
app.post("/api/auth/signin", (req, res) => {
  const rawIdentifier = typeof req.body?.identifier === "string" ? req.body.identifier.trim() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (!rawIdentifier || !password) {
    return res.status(400).json({ error: "Please enter your email or phone number and password." });
  }

  const normalizedEmail = rawIdentifier.toLowerCase();
  const normalizedPhone = normalizePhone(rawIdentifier);

  const userRow = db
    .prepare(
      `SELECT id, username, email, phone, password_hash, auth_provider
       FROM users
       WHERE LOWER(email) = ? OR phone = ?`
    )
    .get(normalizedEmail, normalizedPhone);

  if (userRow && userRow.auth_provider === "google" && !userRow.password_hash) {
    return res.status(401).json({
      error: "This account uses Continue with Google. Please click Continue with Google."
    });
  }

  if (!userRow || !verifyPassword(password, userRow.password_hash)) {
    return res.status(401).json({ error: "Invalid credentials. Check your details and password." });
  }

  const token = createSession(userRow.id);
  const user = {
    id: userRow.id,
    username: userRow.username,
    email: userRow.email,
    phone: userRow.phone || ""
  };

  res.json({ message: "Signed in!", token, user });
});

// Helper: turn a Google display name/email into a unique username
function makeUniqueUsername(rawName, email) {
  let base = String(rawName || email.split("@")[0] || "reader")
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[^a-zA-Z0-9_.-]/g, "")
    .slice(0, 30);
  if (base.length < 2) base = "reader";

  let candidate = base;
  let counter = 1;
  const existsStmt = db.prepare("SELECT id FROM users WHERE LOWER(username) = LOWER(?)");
  while (existsStmt.get(candidate)) {
    candidate = `${base}_${counter++}`;
  }
  return candidate;
}

// API Route 10b: Auth config (lets frontend know if live GOOGLE_CLIENT_ID is set)
app.get("/api/auth/config", (req, res) => {
  res.json({
    googleClientId: process.env.GOOGLE_CLIENT_ID || ""
  });
});

// API Route 10c: Continue with Google (real Google ID token OR built-in demo chooser when unconfigured)
app.post("/api/auth/google", async (req, res) => {
  const configuredClientId = process.env.GOOGLE_CLIENT_ID || "";
  const credential = typeof req.body?.credential === "string" ? req.body.credential.trim() : "";

  let googleEmail = "";
  let googleName = "";
  let googleSub = "";

  if (configuredClientId) {
    if (!credential) {
      return res.status(400).json({ error: "Missing Google credential token." });
    }
    try {
      const verifyRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
      );
      const info = await verifyRes.json();
      if (!verifyRes.ok || info.aud !== configuredClientId || info.email_verified !== "true") {
        return res.status(401).json({ error: "Could not verify Google sign-in token." });
      }
      googleEmail = String(info.email || "").trim().toLowerCase();
      googleName = String(info.name || "").trim();
      googleSub = String(info.sub || "").trim();
    } catch {
      return res.status(502).json({ error: "Failed to verify Google token." });
    }
  } else {
    // Demo Google Sign-In fallback when GOOGLE_CLIENT_ID is not configured
    googleEmail = typeof req.body?.demoEmail === "string" ? req.body.demoEmail.trim().toLowerCase() : "";
    googleName = typeof req.body?.demoName === "string" ? req.body.demoName.trim() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(googleEmail)) {
      return res.status(400).json({ error: "Please enter a valid Google email address." });
    }
    googleSub = `demo-${googleEmail}`;
  }

  let userRow = db
    .prepare("SELECT id, username, email, phone, google_id FROM users WHERE LOWER(email) = ?")
    .get(googleEmail);

  if (userRow) {
    if (!userRow.google_id && googleSub) {
      db.prepare("UPDATE users SET google_id = ? WHERE id = ?").run(googleSub, userRow.id);
    }
  } else {
    const username = makeUniqueUsername(googleName, googleEmail);
    const createdAt = new Date().toISOString();
    const result = db
      .prepare(
        `INSERT INTO users (username, email, phone, password_hash, auth_provider, google_id, created_at)
         VALUES (?, ?, NULL, '', 'google', ?, ?)`
      )
      .run(username, googleEmail, googleSub, createdAt);
    userRow = {
      id: Number(result.lastInsertRowid),
      username,
      email: googleEmail,
      phone: ""
    };
  }

  const token = createSession(userRow.id);
  res.json({
    message: "Signed in with Google!",
    token,
    user: {
      id: userRow.id,
      username: userRow.username,
      email: userRow.email,
      phone: userRow.phone || ""
    }
  });
});

// API Route 11: Get current signed-in user
app.get("/api/auth/me", (req, res) => {
  const token = getBearerToken(req);
  if (!token) return res.status(401).json({ error: "Not signed in." });

  const user = db
    .prepare(
      `SELECT u.id, u.username, u.email, u.phone
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .get(token);

  if (!user) return res.status(401).json({ error: "Session expired." });
  res.json({ user });
});

// API Route 12: Sign Out
app.post("/api/auth/signout", (req, res) => {
  const token = getBearerToken(req);
  if (token) {
    db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
  }
  res.json({ message: "Signed out." });
});

// --- WISHLIST ROUTES (Requires Signed-In User) ---

// API Route 13: Get signed-in user's wishlist
app.get("/api/wishlist", requireAuth, (req, res) => {
  const items = db
    .prepare(
      `SELECT b.id, b.title, b.author, b.category, b.price, b.stock, b.description,
              b.cover_color AS coverColor,
              b.cover_image AS coverImage,
              w.created_at AS savedAt
       FROM wishlists w
       JOIN books b ON b.id = w.book_id
       WHERE w.user_id = ?
       ORDER BY w.created_at DESC`
    )
    .all(req.user.id);

  res.json({
    items,
    bookIds: items.map((b) => b.id)
  });
});

// API Route 14: Add a book to wishlist
app.post("/api/wishlist/:bookId", requireAuth, (req, res) => {
  const bookId = Number(req.params.bookId);
  if (!Number.isInteger(bookId)) {
    return res.status(400).json({ error: "Invalid book ID." });
  }
  const book = db.prepare("SELECT id FROM books WHERE id = ?").get(bookId);
  if (!book) {
    return res.status(404).json({ error: "Book not found." });
  }
  db.prepare(
    "INSERT OR IGNORE INTO wishlists (user_id, book_id, created_at) VALUES (?, ?, ?)"
  ).run(req.user.id, bookId, new Date().toISOString());

  res.status(201).json({ message: "Added to wishlist.", bookId });
});

// API Route 15: Remove a book from wishlist
app.delete("/api/wishlist/:bookId", requireAuth, (req, res) => {
  const bookId = Number(req.params.bookId);
  if (!Number.isInteger(bookId)) {
    return res.status(400).json({ error: "Invalid book ID." });
  }
  db.prepare("DELETE FROM wishlists WHERE user_id = ? AND book_id = ?").run(req.user.id, bookId);
  res.json({ message: "Removed from wishlist.", bookId });
});

// Start the web server
app.listen(PORT, () => {
  console.log(`BookShelf Store server running at http://localhost:${PORT}`);
});
