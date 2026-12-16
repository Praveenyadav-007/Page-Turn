// Grab the elements we need to update
const ordersContainerEl = document.getElementById("orders-container");
const paymentHistoryBodyEl = document.getElementById("payment-history-body");
const statTotalOrdersEl = document.getElementById("stat-total-orders");
const statTotalRevenueEl = document.getElementById("stat-total-revenue");
const statBooksSoldEl = document.getElementById("stat-books-sold");
const statLowStockEl = document.getElementById("stat-low-stock");

const adminOrderSearchEl = document.getElementById("admin-order-search");
const adminOrderStatusFilterEl = document.getElementById("admin-order-status-filter");
const adminBookSearchEl = document.getElementById("admin-book-search");
const adminPaymentSearchEl = document.getElementById("admin-payment-search");
const adminPaymentFilterEl = document.getElementById("admin-payment-filter");

// Manage Books (CRUD) elements
const bookFormEl = document.getElementById("book-form");
const bookEditIdEl = document.getElementById("book-edit-id");
const bookTitleEl = document.getElementById("book-title");
const bookAuthorEl = document.getElementById("book-author");
const bookCategoryEl = document.getElementById("book-category");
const bookPriceEl = document.getElementById("book-price");
const bookOriginalPriceEl = document.getElementById("book-original-price");
const bookStockEl = document.getElementById("book-stock");
const bookIsbnEl = document.getElementById("book-isbn");
const bookCoverEl = document.getElementById("book-cover");
const bookDescriptionEl = document.getElementById("book-description");
const bookSampleEl = document.getElementById("book-sample");
const bookFormMsgEl = document.getElementById("book-form-message");
const bookSubmitBtnEl = document.getElementById("book-submit-btn");
const bookCancelBtnEl = document.getElementById("book-cancel-btn");
const adminBooksBodyEl = document.getElementById("admin-books-body");

let adminBooks = [];
let allOrders = [];

function formatDate(isoString) {
  const date = new Date(isoString);
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function createStatusBadge(status) {
  const badge = document.createElement("span");
  const normalized = (status || "Paid").toLowerCase();
  badge.className = "status-badge " + normalized;
  badge.textContent = status || "Paid";
  return badge;
}

function createPaymentRow(order) {
  const tr = document.createElement("tr");

  const txnTd = document.createElement("td");
  txnTd.className = "txn-id";
  txnTd.textContent = order.transactionId || `TXN-${order.id}`;

  const orderTd = document.createElement("td");
  orderTd.textContent = "#" + order.id;

  const dateTd = document.createElement("td");
  dateTd.textContent = formatDate(order.createdAt);

  const methodTd = document.createElement("td");
  methodTd.textContent = order.paymentMethod || "Card";

  const amountTd = document.createElement("td");
  amountTd.textContent = "₹" + Math.round(order.total);

  const statusTd = document.createElement("td");
  statusTd.appendChild(createStatusBadge(order.paymentStatus));

  tr.append(txnTd, orderTd, dateTd, methodTd, amountTd, statusTd);
  return tr;
}

function createOrderCard(order) {
  const card = document.createElement("div");
  card.className = "order-card";

  const header = document.createElement("div");
  header.className = "order-header";

  const idEl = document.createElement("span");
  idEl.className = "order-id";
  idEl.textContent = `Order #${order.id} (${order.orderStatus || "Placed"})`;

  const dateEl = document.createElement("span");
  dateEl.className = "order-date";
  dateEl.textContent =
    formatDate(order.createdAt) + " · " + (order.paymentMethod || "Card");

  const totalEl = document.createElement("span");
  totalEl.className = "order-total";
  totalEl.textContent = "₹" + Math.round(order.total);

  header.append(idEl, dateEl, createStatusBadge(order.paymentStatus), totalEl);

  // Customer delivery & coupon details
  if (order.customerName || order.shippingAddress || order.discountCode) {
    const metaBox = document.createElement("div");
    metaBox.className = "order-customer-meta";
    const lines = [];
    if (order.customerName) {
      lines.push(`Recipient: ${order.customerName}${order.customerPhone ? " (" + order.customerPhone + ")" : ""}`);
    }
    if (order.shippingAddress) {
      lines.push(`Address: ${order.shippingAddress}`);
    }
    if (order.discountCode && order.discountAmount > 0) {
      lines.push(`Promo: ${order.discountCode} (-₹${Math.round(order.discountAmount)})`);
    }
    metaBox.textContent = lines.join("  |  ");
    card.appendChild(header);
    card.appendChild(metaBox);
  } else {
    card.appendChild(header);
  }

  const itemsList = document.createElement("ul");
  itemsList.className = "order-items";

  order.items.forEach((item) => {
    const li = document.createElement("li");
    li.className = "order-item";

    const name = document.createElement("span");
    name.textContent = item.title + " (₹" + Math.round(item.price) + " each)";

    const qty = document.createElement("span");
    qty.className = "order-item-qty";
    qty.textContent = "× " + item.quantity;

    li.append(name, qty);
    itemsList.appendChild(li);
  });

  // Status update controls
  const controls = document.createElement("div");
  controls.className = "order-status-controls";

  const orderLbl = document.createElement("label");
  orderLbl.textContent = "Order:";
  const orderSel = document.createElement("select");
  ["Placed", "Packed", "Shipped", "Delivered", "Cancelled"].forEach((st) => {
    const opt = document.createElement("option");
    opt.value = st;
    opt.textContent = st;
    if ((order.orderStatus || "Placed") === st) opt.selected = true;
    orderSel.appendChild(opt);
  });

  const payLbl = document.createElement("label");
  payLbl.textContent = "Payment:";
  const paySel = document.createElement("select");
  ["Paid", "Pending", "Refunded"].forEach((ps) => {
    const opt = document.createElement("option");
    opt.value = ps;
    opt.textContent = ps;
    if ((order.paymentStatus || "Paid") === ps) opt.selected = true;
    paySel.appendChild(opt);
  });

  const saveBtn = document.createElement("button");
  saveBtn.type = "button";
  saveBtn.className = "save-status-btn";
  saveBtn.textContent = "Update Status";

  const statusMsg = document.createElement("span");
  statusMsg.className = "status-save-msg";

  saveBtn.addEventListener("click", async () => {
    saveBtn.disabled = true;
    statusMsg.textContent = "";
    try {
      const res = await fetch(`/api/orders/${order.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderStatus: orderSel.value,
          paymentStatus: paySel.value
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      await Promise.all([loadOrders(), loadAdminBooks()]);
    } catch (err) {
      statusMsg.textContent = err.message;
      saveBtn.disabled = false;
    }
  });

  controls.append(orderLbl, orderSel, payLbl, paySel, saveBtn, statusMsg);

  card.append(itemsList, controls);
  return card;
}

function renderFilteredOrders() {
  const q = (adminOrderSearchEl?.value || "").trim().toLowerCase();
  const statusFilter = adminOrderStatusFilterEl?.value || "all";

  const filtered = allOrders.filter((order) => {
    if (statusFilter !== "all" && (order.orderStatus || "Placed") !== statusFilter) {
      return false;
    }
    if (q) {
      const haystack = [
        String(order.id),
        order.customerName || "",
        order.customerPhone || "",
        order.transactionId || ""
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  ordersContainerEl.innerHTML = "";
  if (filtered.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-msg";
    empty.textContent =
      allOrders.length === 0
        ? "No orders yet. Place your first order from the store!"
        : "No orders match your filter.";
    ordersContainerEl.appendChild(empty);
    return;
  }

  filtered.forEach((order) => {
    ordersContainerEl.appendChild(createOrderCard(order));
  });
}

function renderFilteredPayments() {
  const q = (adminPaymentSearchEl?.value || "").trim().toLowerCase();
  const statusFilter = adminPaymentFilterEl?.value || "all";

  const filtered = allOrders.filter((order) => {
    if (statusFilter !== "all" && (order.paymentStatus || "Paid") !== statusFilter) {
      return false;
    }
    if (q) {
      const hay = `${order.id} ${order.transactionId || ""} ${order.paymentMethod || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  paymentHistoryBodyEl.innerHTML = "";
  if (filtered.length === 0) {
    const emptyRow = document.createElement("tr");
    const emptyCell = document.createElement("td");
    emptyCell.colSpan = 6;
    emptyCell.className = "empty-msg";
    emptyCell.textContent =
      allOrders.length === 0 ? "No payments recorded yet." : "No payments match your filter.";
    emptyRow.appendChild(emptyCell);
    paymentHistoryBodyEl.appendChild(emptyRow);
    return;
  }

  filtered.forEach((order) => {
    paymentHistoryBodyEl.appendChild(createPaymentRow(order));
  });
}

adminPaymentSearchEl?.addEventListener("input", renderFilteredPayments);
adminPaymentFilterEl?.addEventListener("change", renderFilteredPayments);
adminOrderSearchEl?.addEventListener("input", renderFilteredOrders);
adminOrderStatusFilterEl?.addEventListener("change", renderFilteredOrders);

async function loadOrders() {
  try {
    const response = await fetch("/api/orders");
    if (!response.ok) {
      throw new Error("Server error: " + response.status);
    }

    allOrders = await response.json();

    const activeOrders = allOrders.filter((o) => o.orderStatus !== "Cancelled");
    const totalRevenue = activeOrders.reduce((sum, o) => sum + o.total, 0);
    const totalBooksSold = activeOrders.reduce(
      (sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0),
      0
    );

    statTotalOrdersEl.textContent = allOrders.length;
    statTotalRevenueEl.textContent = "₹" + Math.round(totalRevenue);
    statBooksSoldEl.textContent = totalBooksSold;

    renderFilteredPayments();
    renderFilteredOrders();
  } catch {
    paymentHistoryBodyEl.innerHTML = "";
    const errRow = document.createElement("tr");
    const errCell = document.createElement("td");
    errCell.colSpan = 6;
    errCell.className = "error-msg";
    errCell.textContent = "Could not load payment history.";
    errRow.appendChild(errCell);
    paymentHistoryBodyEl.appendChild(errRow);

    ordersContainerEl.innerHTML = "";
    const errMsg = document.createElement("p");
    errMsg.className = "error-msg";
    errMsg.textContent = "Could not load orders. Make sure the server is running!";
    ordersContainerEl.appendChild(errMsg);
  }
}

// --- MANAGE BOOKS (FULL CRUD) ---

function resetBookForm() {
  bookFormEl.reset();
  bookEditIdEl.value = "";
  if (bookStockEl) bookStockEl.value = "25";
  bookSubmitBtnEl.textContent = "Add Book";
  bookCancelBtnEl.hidden = true;
}

function showBookFormMessage(text, isError = false) {
  bookFormMsgEl.textContent = text;
  bookFormMsgEl.classList.toggle("error", isError);
}

function createAdminBookRow(book) {
  const tr = document.createElement("tr");

  const coverTd = document.createElement("td");
  if (book.coverImage) {
    const img = document.createElement("img");
    img.src = book.coverImage;
    img.alt = book.title;
    img.className = "admin-thumb";
    coverTd.appendChild(img);
  } else {
    coverTd.textContent = "—";
  }

  const titleTd = document.createElement("td");
  titleTd.textContent = book.title;

  const authorTd = document.createElement("td");
  authorTd.textContent = book.author;

  const categoryTd = document.createElement("td");
  categoryTd.textContent = book.category;

  const priceTd = document.createElement("td");
  priceTd.textContent = "₹" + Math.round(book.price);

  const stockTd = document.createElement("td");
  const stockVal = Number(book.stock ?? 0);
  const pill = document.createElement("span");
  pill.className = "stock-pill " + (stockVal <= 0 ? "out" : stockVal <= 5 ? "low" : "ok");
  pill.textContent = stockVal <= 0 ? "Out (0)" : String(stockVal);
  stockTd.appendChild(pill);

  const actionsTd = document.createElement("td");
  const actionsWrap = document.createElement("div");
  actionsWrap.className = "row-actions";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "edit-btn";
  editBtn.textContent = "Edit";
  editBtn.dataset.action = "edit";
  editBtn.dataset.id = book.id;

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "delete-btn";
  deleteBtn.textContent = "Delete";
  deleteBtn.dataset.action = "delete";
  deleteBtn.dataset.id = book.id;

  actionsWrap.append(editBtn, deleteBtn);
  actionsTd.appendChild(actionsWrap);

  tr.append(coverTd, titleTd, authorTd, categoryTd, priceTd, stockTd, actionsTd);
  return tr;
}

function renderAdminBooksTable() {
  const q = (adminBookSearchEl?.value || "").trim().toLowerCase();
  const filtered = adminBooks.filter((book) => {
    if (!q) return true;
    return `${book.title} ${book.author} ${book.category}`.toLowerCase().includes(q);
  });

  adminBooksBodyEl.innerHTML = "";
  if (filtered.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 7;
    cell.className = "empty-msg";
    cell.textContent = adminBooks.length === 0 ? "No books in catalog yet." : "No matching books.";
    row.appendChild(cell);
    adminBooksBodyEl.appendChild(row);
    return;
  }

  filtered.forEach((book) => {
    adminBooksBodyEl.appendChild(createAdminBookRow(book));
  });
}

adminBookSearchEl?.addEventListener("input", renderAdminBooksTable);

async function loadAdminBooks() {
  try {
    const response = await fetch("/api/books");
    if (!response.ok) throw new Error("Failed to load books");
    adminBooks = await response.json();

    if (statLowStockEl) {
      const lowCount = adminBooks.filter((b) => (b.stock ?? 0) <= 5).length;
      statLowStockEl.textContent = lowCount;
    }

    renderAdminBooksTable();
  } catch {
    adminBooksBodyEl.innerHTML = "";
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 7;
    cell.className = "error-msg";
    cell.textContent = "Could not load catalog.";
    row.appendChild(cell);
    adminBooksBodyEl.appendChild(row);
  }
}

bookFormEl.addEventListener("submit", async (event) => {
  event.preventDefault();
  showBookFormMessage("");

  const editId = bookEditIdEl.value;
  const payload = {
    title: bookTitleEl.value.trim(),
    author: bookAuthorEl.value.trim(),
    category: bookCategoryEl.value,
    price: Number(bookPriceEl.value),
    originalPrice: Number(bookOriginalPriceEl && bookOriginalPriceEl.value ? bookOriginalPriceEl.value : 0),
    stock: Number(bookStockEl ? bookStockEl.value : 25),
    isbn: bookIsbnEl.value.trim(),
    coverImage: bookCoverEl.value.trim(),
    description: bookDescriptionEl ? bookDescriptionEl.value.trim() : "",
    sampleExcerpt: bookSampleEl ? bookSampleEl.value.trim() : ""
  };

  bookSubmitBtnEl.disabled = true;
  try {
    const url = editId ? `/api/books/${editId}` : "/api/books";
    const method = editId ? "PUT" : "POST";

    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Could not save book.");
    }

    resetBookForm();
    const coverNote =
      data.coverFound === false
        ? " (No cover found for that ISBN — a color placeholder will be used instead.)"
        : "";
    showBookFormMessage(editId ? `"${data.title}" updated!` : `"${data.title}" added to store!${coverNote}`);
    await loadAdminBooks();
  } catch (error) {
    showBookFormMessage(error.message, true);
  } finally {
    bookSubmitBtnEl.disabled = false;
    bookSubmitBtnEl.textContent = bookEditIdEl.value ? "Save Changes" : "Add Book";
  }
});

bookCancelBtnEl.addEventListener("click", () => {
  resetBookForm();
  showBookFormMessage("");
});

adminBooksBodyEl.addEventListener("click", async (event) => {
  const btn = event.target.closest("button");
  if (!btn) return;

  const bookId = Number(btn.dataset.id);
  const action = btn.dataset.action;

  if (action === "edit") {
    const book = adminBooks.find((b) => b.id === bookId);
    if (!book) return;

    bookEditIdEl.value = String(book.id);
    bookTitleEl.value = book.title;
    bookAuthorEl.value = book.author;
    bookCategoryEl.value = book.category;
    bookPriceEl.value = book.price;
    if (bookOriginalPriceEl) bookOriginalPriceEl.value = book.originalPrice || "";
    if (bookStockEl) bookStockEl.value = book.stock ?? 25;
    bookIsbnEl.value = "";
    bookCoverEl.value = book.coverImage || "";
    if (bookDescriptionEl) bookDescriptionEl.value = book.description || "";
    if (bookSampleEl) bookSampleEl.value = book.sampleExcerpt || "";
    bookSubmitBtnEl.textContent = "Save Changes";
    bookCancelBtnEl.hidden = false;
    showBookFormMessage(`Editing "${book.title}"`);
    bookTitleEl.focus();
  } else if (action === "delete") {
    const book = adminBooks.find((b) => b.id === bookId);
    if (!book || !confirm(`Delete "${book.title}" from the bookstore?`)) return;

    try {
      const response = await fetch(`/api/books/${bookId}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Delete failed");
      showBookFormMessage(`Deleted "${book.title}".`);
      await loadAdminBooks();
    } catch (error) {
      showBookFormMessage(error.message, true);
    }
  }
});

loadAdminBooks();
loadOrders();
