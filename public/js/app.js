// Grab the HTML elements we need to read or update
const bookListEl = document.getElementById("book-list");
const searchBarEl = document.getElementById("search-bar");
const searchInputEl = document.getElementById("search-input");
const searchClearBtnEl = document.getElementById("search-clear-btn");
const searchDropdownEl = document.getElementById("search-dropdown");

const categoryFiltersEl = document.getElementById("category-filters");
const resultsCountEl = document.getElementById("results-count");
const sortSelectEl = document.getElementById("sort-select");
const instockCheckboxEl = document.getElementById("instock-only-checkbox");
const dealsCheckboxEl = document.getElementById("deals-only-checkbox");
const filterDealsPillEl = document.getElementById("filter-deals-pill");

const promoCardsGridEl = document.getElementById("promo-cards-grid");
const recommendationsGridEl = document.getElementById("recommendations-grid");
const recSubtitleEl = document.getElementById("rec-subtitle");

const cartButtonEl = document.getElementById("cart-button");
const cartCountEl = document.getElementById("cart-count");
const cartPanelEl = document.getElementById("cart-panel");
const cartBackdropEl = document.getElementById("cart-backdrop");
const closeCartEl = document.getElementById("close-cart");
const cartItemsEl = document.getElementById("cart-items");
const cartUpsellBannerEl = document.getElementById("cart-upsell-banner");
const cartCrossSellEl = document.getElementById("cart-cross-sell");
const cartCrossSellListEl = document.getElementById("cart-cross-sell-list");
const cartSubtotalRowEl = document.getElementById("cart-subtotal-row");
const cartSubtotalEl = document.getElementById("cart-subtotal");
const cartDiscountRowEl = document.getElementById("cart-discount-row");
const cartDiscountCodeEl = document.getElementById("cart-discount-code");
const cartDiscountAmountEl = document.getElementById("cart-discount-amount");
const cartTotalEl = document.getElementById("cart-total");
const paymentMethodEl = document.getElementById("payment-method");
const checkoutButtonEl = document.getElementById("checkout-button");
const checkoutErrorEl = document.getElementById("checkout-error");

const promoInputEl = document.getElementById("promo-code-input");
const applyPromoBtnEl = document.getElementById("apply-promo-btn");
const promoFeedbackEl = document.getElementById("promo-feedback");

const checkoutNameEl = document.getElementById("checkout-name");
const checkoutPhoneEl = document.getElementById("checkout-phone");
const checkoutAddressEl = document.getElementById("checkout-address");

// Modal elements
const bookModalEl = document.getElementById("book-modal");
const modalCloseEl = document.getElementById("modal-close");
const modalCoverEl = document.getElementById("modal-cover");
const modalCategoryEl = document.getElementById("modal-category");
const modalTitleEl = document.getElementById("modal-title");
const modalAuthorEl = document.getElementById("modal-author");
const modalAvgRatingEl = document.getElementById("modal-avg-rating");
const modalStockEl = document.getElementById("modal-stock");
const modalDescriptionEl = document.getElementById("modal-description");
const modalPriceEl = document.getElementById("modal-price");
const modalAddToCartEl = document.getElementById("modal-add-to-cart");
const modalSampleBtnEl = document.getElementById("modal-sample-btn");
const modalWishlistBtnEl = document.getElementById("modal-wishlist-btn");
const modalCrossSellEl = document.getElementById("modal-cross-sell");
const modalUpsellSlotEl = document.getElementById("modal-upsell-slot");
const modalCrossGridEl = document.getElementById("modal-cross-grid");
const reviewsListEl = document.getElementById("reviews-list");
const reviewFormEl = document.getElementById("review-form");
const reviewerNameEl = document.getElementById("reviewer-name");
const selectedRatingEl = document.getElementById("selected-rating");
const reviewCommentEl = document.getElementById("review-comment");
const reviewFormErrorEl = document.getElementById("review-form-error");
const reviewSubmitBtnEl = document.getElementById("review-submit-btn");
const starPickerEl = document.getElementById("star-picker");

// Sample Reader modal elements
const sampleModalEl = document.getElementById("sample-reader-modal");
const sampleReaderBoxEl = document.getElementById("sample-reader-box");
const sampleCloseEl = document.getElementById("sample-close");
const sampleCategoryEl = document.getElementById("sample-category");
const sampleTitleEl = document.getElementById("sample-title");
const sampleAuthorEl = document.getElementById("sample-author");
const sampleExcerptBodyEl = document.getElementById("sample-excerpt-body");
const samplePriceLabelEl = document.getElementById("sample-price-label");
const sampleBuyBtnEl = document.getElementById("sample-buy-btn");
const sampleFontDecEl = document.getElementById("sample-font-dec");
const sampleFontIncEl = document.getElementById("sample-font-inc");
const sampleThemeBtnEl = document.getElementById("sample-theme-btn");

// Track Order & Payment modal elements
const trackModalEl = document.getElementById("track-order-modal");
const trackCloseEl = document.getElementById("track-close");
const trackOrderFormEl = document.getElementById("track-order-form");
const trackOrderRefEl = document.getElementById("track-order-ref");
const trackOrderPhoneEl = document.getElementById("track-order-phone");
const trackErrorEl = document.getElementById("track-error");
const trackResultEl = document.getElementById("track-result");

// Receipt modal elements
const receiptModalEl = document.getElementById("order-receipt-modal");
const receiptCloseEl = document.getElementById("receipt-close");
const receiptSubEl = document.getElementById("receipt-sub");
const receiptBodyEl = document.getElementById("receipt-body");
const receiptViewOrdersEl = document.getElementById("receipt-view-orders");
const receiptContinueEl = document.getElementById("receipt-continue");

const CART_STORAGE_KEY = "pageturn_cart";
const WISHLIST_STORAGE_KEY = "bookshelf_wishlist";
const DELIVERY_STORAGE_KEY = "bookshelf_delivery";
const RECENT_SEARCHES_KEY = "bookshelf_recent_searches";

function getStoredAuth() {
  try {
    return JSON.parse(localStorage.getItem("bookshelf_auth")) || null;
  } catch {
    return null;
  }
}

function loadCart() {
  try {
    const saved = localStorage.getItem(CART_STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCart() {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
}

function loadGuestWishlist() {
  try {
    const parsed = JSON.parse(localStorage.getItem(WISHLIST_STORAGE_KEY));
    return new Set(Array.isArray(parsed) ? parsed.map(Number) : []);
  } catch {
    return new Set();
  }
}

function saveGuestWishlist() {
  localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify([...wishlistIds]));
}

function loadRecentSearches() {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRecentSearch(term) {
  const clean = term.trim();
  if (clean.length < 2) return;
  const next = [clean, ...loadRecentSearches().filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
  localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
}

// Catalog & store state
let books = [];
let allCatalogBooks = []; // full catalog cache for search autocomplete & cart cross-sell
let activeCategory = "all";
let searchQuery = "";
let activeSort = "featured";
let activeMaxPrice = null;
let inStockOnly = false;
let dealsOnly = false;
let cart = loadCart();
let currentBookId = null;
let currentSampleBook = null;
let sampleFontSize = 16;
const sampleThemes = ["light", "sepia", "dark"];
let sampleThemeIdx = 0;
let wishlistIds = loadGuestWishlist();
let appliedPromo = null; // { code, discountAmount, message }
const bookRatings = {};

function starsHTML(rating, outOf = 5) {
  let html = "";
  for (let i = 1; i <= outOf; i++) {
    html += i <= Math.round(rating) ? "★" : "☆";
  }
  return html;
}

function formatStockText(stock) {
  const count = Number(stock ?? 0);
  if (count <= 0) return { text: "Out of stock", cls: "out" };
  if (count <= 5) return { text: `Only ${count} left`, cls: "low" };
  return { text: "In stock", cls: "in" };
}

function formatCardRating(summary) {
  if (!summary || !summary.totalReviews) {
    return "No reviews yet";
  }
  const label = summary.totalReviews === 1 ? "review" : "reviews";
  return `${starsHTML(summary.averageRating)} ${summary.averageRating} (${summary.totalReviews} ${label})`;
}

function getDiscountPercent(book) {
  const orig = Number(book.originalPrice || 0);
  const curr = Number(book.price || 0);
  if (orig > curr && orig > 0) {
    return Math.round(((orig - curr) / orig) * 100);
  }
  return 0;
}

// --- WISHLIST HELPERS ---

async function syncWishlistFromServer() {
  const auth = getStoredAuth();
  if (!auth?.token) {
    wishlistIds = loadGuestWishlist();
    updateAllWishlistButtons();
    return;
  }
  try {
    const res = await fetch("/api/wishlist", {
      headers: { Authorization: `Bearer ${auth.token}` }
    });
    if (res.ok) {
      const data = await res.json();
      wishlistIds = new Set((data.bookIds || []).map(Number));
      updateAllWishlistButtons();
    }
  } catch {}
}

async function toggleWishlist(bookId) {
  const auth = getStoredAuth();
  const isSaved = wishlistIds.has(bookId);

  if (isSaved) wishlistIds.delete(bookId);
  else wishlistIds.add(bookId);
  updateAllWishlistButtons();

  if (!auth?.token) {
    saveGuestWishlist();
    loadRecommendations();
    return;
  }

  try {
    const res = await fetch(`/api/wishlist/${bookId}`, {
      method: isSaved ? "DELETE" : "POST",
      headers: { Authorization: `Bearer ${auth.token}` }
    });
    if (!res.ok) throw new Error("Wishlist update failed");
    loadRecommendations();
  } catch {
    if (isSaved) wishlistIds.add(bookId);
    else wishlistIds.delete(bookId);
    updateAllWishlistButtons();
  }
}

function updateAllWishlistButtons() {
  document.querySelectorAll(".card-wishlist-btn").forEach((btn) => {
    const id = Number(btn.dataset.id);
    const saved = wishlistIds.has(id);
    btn.classList.toggle("saved", saved);
    btn.textContent = saved ? "♥" : "♡";
    btn.setAttribute("aria-label", saved ? "Remove from wishlist" : "Add to wishlist");
  });

  if (currentBookId && modalWishlistBtnEl) {
    const saved = wishlistIds.has(currentBookId);
    modalWishlistBtnEl.classList.toggle("saved", saved);
    modalWishlistBtnEl.textContent = saved ? "♥ Saved in Wishlist" : "♡ Save to Wishlist";
  }
}

// --- PROMOTIONS & DISCOUNTS ---

async function loadPromotions() {
  if (!promoCardsGridEl) return;
  try {
    const res = await fetch("/api/promotions");
    if (!res.ok) return;
    const data = await res.json();

    promoCardsGridEl.innerHTML = "";
    (data.promos || []).forEach((promo) => {
      const card = document.createElement("div");
      card.className = "promo-card";

      const badge = document.createElement("span");
      badge.className = "promo-code-badge";
      badge.textContent = promo.code;

      const desc = document.createElement("p");
      desc.className = "promo-card-desc";
      desc.textContent = promo.label;

      const applyBtn = document.createElement("button");
      applyBtn.type = "button";
      applyBtn.className = "promo-apply-chip";
      applyBtn.textContent = "Apply Code";
      applyBtn.addEventListener("click", async () => {
        if (promoInputEl) promoInputEl.value = promo.code;
        try {
          await navigator.clipboard?.writeText(promo.code);
        } catch {}
        if (cart.length > 0) {
          openCart();
          applyPromoBtnEl?.click();
        } else {
          applyBtn.textContent = `Copied! Add a book`;
          setTimeout(() => {
            applyBtn.textContent = "Apply Code";
          }, 1600);
        }
      });

      card.append(badge, desc, applyBtn);
      promoCardsGridEl.appendChild(card);
    });

    if (filterDealsPillEl && data.dealCount) {
      filterDealsPillEl.textContent = `🔥 Show Discounted Books (${data.dealCount})`;
    }
  } catch {}
}

function toggleDealsFilter(forceState) {
  dealsOnly = forceState !== undefined ? forceState : !dealsOnly;
  if (dealsCheckboxEl) dealsCheckboxEl.checked = dealsOnly;
  if (filterDealsPillEl) {
    filterDealsPillEl.classList.toggle("active", dealsOnly);
  }
  loadBooks();
  if (dealsOnly) {
    document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
  }
}

filterDealsPillEl?.addEventListener("click", () => toggleDealsFilter());
dealsCheckboxEl?.addEventListener("change", () => {
  dealsOnly = dealsCheckboxEl.checked;
  filterDealsPillEl?.classList.toggle("active", dealsOnly);
  loadBooks();
});

// --- PERSONALIZED RECOMMENDATIONS ---

async function loadRecommendations() {
  if (!recommendationsGridEl) return;
  try {
    const auth = getStoredAuth();
    const headers = {};
    if (auth?.token) headers.Authorization = `Bearer ${auth.token}`;

    const cartIds = cart.map((i) => i.id).join(",");
    const params = new URLSearchParams();
    if (cartIds) params.set("excludeIds", cartIds);

    const res = await fetch(`/api/books/recommendations?${params.toString()}`, { headers });
    if (!res.ok) return;
    const data = await res.json();

    if (recSubtitleEl) {
      recSubtitleEl.textContent =
        data.basedOn && data.basedOn.length > 0
          ? `Tailored around your interest in ${data.basedOn.slice(0, 3).join(", ")}`
          : "Top-rated picks & featured deals for your shelf";
    }

    recommendationsGridEl.innerHTML = "";
    (data.personalized || []).forEach((book) => {
      const card = document.createElement("article");
      card.className = "rec-card";
      card.addEventListener("click", (e) => {
        if (e.target.closest("button")) return;
        openBookModal(book.id);
      });

      const top = document.createElement("div");
      top.className = "rec-card-top";

      const thumb = document.createElement("div");
      thumb.className = "rec-thumb";
      thumb.style.backgroundColor = book.coverColor;
      if (book.coverImage) {
        const img = document.createElement("img");
        img.src = book.coverImage;
        img.alt = book.title;
        img.loading = "lazy";
        thumb.appendChild(img);
      } else {
        thumb.textContent = book.title.slice(0, 2);
      }

      const info = document.createElement("div");
      info.className = "rec-info";
      const cat = document.createElement("span");
      cat.className = "book-category";
      cat.textContent = book.category;

      const title = document.createElement("h3");
      title.className = "rec-title";
      title.textContent = book.title;

      const author = document.createElement("p");
      author.className = "rec-author";
      author.textContent = book.author;

      const priceRow = document.createElement("p");
      priceRow.className = "rec-price";
      const pct = getDiscountPercent(book);
      priceRow.innerHTML =
        pct > 0
          ? `<strong>₹${Math.round(book.price)}</strong> <del>₹${Math.round(book.originalPrice)}</del> <span class="deal-tag">-${pct}%</span>`
          : `<strong>₹${Math.round(book.price)}</strong>`;

      info.append(cat, title, author, priceRow);
      top.append(thumb, info);

      const actions = document.createElement("div");
      actions.className = "rec-actions";

      const sampleBtn = document.createElement("button");
      sampleBtn.type = "button";
      sampleBtn.className = "rec-sample-btn";
      sampleBtn.textContent = "📖 Sample";
      sampleBtn.addEventListener("click", () => openSampleReader(book.id));

      const addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "rec-add-btn";
      addBtn.textContent = "+ Cart";
      addBtn.addEventListener("click", () => {
        if (addToCart(book.id)) {
          addBtn.textContent = "Added!";
          setTimeout(() => {
            addBtn.textContent = "+ Cart";
          }, 700);
        }
      });

      actions.append(sampleBtn, addBtn);
      card.append(top, actions);
      recommendationsGridEl.appendChild(card);
    });
  } catch {}
}

// --- BOOK CARD & GRID ---

function createBookCard(book) {
  const card = document.createElement("article");
  card.className = "book-card";
  card.style.cursor = "pointer";
  card.dataset.id = book.id;

  const cover = document.createElement("div");
  cover.className = "book-cover";
  cover.style.backgroundColor = book.coverColor;

  const pct = getDiscountPercent(book);
  if (pct > 0) {
    const dealBadge = document.createElement("span");
    dealBadge.className = "card-deal-badge";
    dealBadge.textContent = `-${pct}%`;
    cover.appendChild(dealBadge);
  }

  const wishBtn = document.createElement("button");
  wishBtn.type = "button";
  wishBtn.className = "card-wishlist-btn" + (wishlistIds.has(book.id) ? " saved" : "");
  wishBtn.dataset.id = book.id;
  wishBtn.textContent = wishlistIds.has(book.id) ? "♥" : "♡";
  wishBtn.setAttribute(
    "aria-label",
    wishlistIds.has(book.id) ? "Remove from wishlist" : "Add to wishlist"
  );

  if (book.coverImage) {
    const img = document.createElement("img");
    img.src = book.coverImage;
    img.alt = book.title + " book cover";
    img.loading = "lazy";
    img.addEventListener("error", () => {
      img.remove();
      cover.append(document.createTextNode(book.title));
    });
    cover.appendChild(img);
  } else {
    cover.append(document.createTextNode(book.title));
  }
  cover.appendChild(wishBtn);

  const category = document.createElement("span");
  category.className = "book-category";
  category.textContent = book.category;

  const title = document.createElement("h3");
  title.className = "book-title";
  title.textContent = book.title;

  const author = document.createElement("p");
  author.className = "book-author";
  author.textContent = "by " + book.author;

  const ratingEl = document.createElement("p");
  ratingEl.className = "book-rating";
  ratingEl.dataset.bookId = book.id;
  ratingEl.textContent = formatCardRating(bookRatings[book.id]);

  const stockInfo = formatStockText(book.stock);
  const stockEl = document.createElement("p");
  stockEl.className = `book-stock ${stockInfo.cls}`;
  stockEl.textContent = stockInfo.text;

  const cardQuickActions = document.createElement("div");
  cardQuickActions.className = "card-quick-actions";

  const reviewBtn = document.createElement("button");
  reviewBtn.className = "view-reviews-btn";
  reviewBtn.type = "button";
  reviewBtn.textContent = "Details & Reviews";

  const sampleBtn = document.createElement("button");
  sampleBtn.className = "card-sample-btn";
  sampleBtn.type = "button";
  sampleBtn.dataset.id = book.id;
  sampleBtn.textContent = "📖 Sample";

  cardQuickActions.append(reviewBtn, sampleBtn);

  const footer = document.createElement("div");
  footer.className = "book-footer";

  const priceWrap = document.createElement("div");
  priceWrap.className = "book-price-wrap";
  const price = document.createElement("span");
  price.className = "book-price";
  price.textContent = "₹" + Number(book.price).toFixed(0);
  priceWrap.appendChild(price);
  if (pct > 0) {
    const oldPrice = document.createElement("del");
    oldPrice.className = "book-old-price";
    oldPrice.textContent = "₹" + Number(book.originalPrice).toFixed(0);
    priceWrap.appendChild(oldPrice);
  }

  const addButton = document.createElement("button");
  addButton.className = "add-to-cart-btn";
  addButton.type = "button";
  addButton.dataset.id = book.id;
  if ((book.stock ?? 0) <= 0) {
    addButton.disabled = true;
    addButton.textContent = "Out of Stock";
  } else {
    addButton.textContent = "Add to Cart";
  }

  footer.append(priceWrap, addButton);
  card.append(cover, category, title, author, ratingEl, stockEl, cardQuickActions, footer);

  return card;
}

function renderBooks(bookArray) {
  bookListEl.innerHTML = "";
  if (resultsCountEl) {
    const label = bookArray.length === 1 ? "book" : "books";
    const extras = [];
    if (activeMaxPrice) extras.push(`up to ₹${activeMaxPrice}`);
    if (dealsOnly) extras.push("on sale");
    if (inStockOnly) extras.push("in stock");
    const suffix = extras.length ? ` · ${extras.join(", ")}` : "";
    resultsCountEl.textContent = `Showing ${bookArray.length} ${label}${suffix}`;
  }

  if (bookArray.length === 0) {
    const emptyMessage = document.createElement("p");
    emptyMessage.textContent = "No books match your filters. Try clearing search or adjusting filters.";
    bookListEl.appendChild(emptyMessage);
    return;
  }

  bookArray.forEach((book) => {
    bookListEl.appendChild(createBookCard(book));
  });
}

// --- USER-FRIENDLY SEARCH WITH AUTOCOMPLETE & RECENT SEARCHES ---

function hideSearchDropdown() {
  if (searchDropdownEl) searchDropdownEl.hidden = true;
}

function renderSearchDropdown() {
  if (!searchDropdownEl) return;
  const q = searchInputEl.value.trim().toLowerCase();
  searchDropdownEl.innerHTML = "";

  if (!q) {
    const recents = loadRecentSearches();
    if (recents.length === 0) {
      searchDropdownEl.hidden = true;
      return;
    }
    const header = document.createElement("p");
    header.className = "search-drop-label";
    header.textContent = "Recent Searches";
    const chips = document.createElement("div");
    chips.className = "search-recent-chips";
    recents.forEach((term) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "search-recent-chip";
      btn.textContent = term;
      btn.addEventListener("click", () => {
        searchInputEl.value = term;
        searchQuery = term;
        if (searchClearBtnEl) searchClearBtnEl.hidden = false;
        hideSearchDropdown();
        applyFilters();
        document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
      });
      chips.appendChild(btn);
    });
    searchDropdownEl.append(header, chips);
    searchDropdownEl.hidden = false;
    return;
  }

  const pool = allCatalogBooks.length ? allCatalogBooks : books;
  const matches = pool
    .filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
    )
    .slice(0, 6);

  if (matches.length === 0) {
    const empty = document.createElement("p");
    empty.className = "search-drop-empty";
    empty.textContent = `No instant matches for "${searchInputEl.value.trim()}"`;
    searchDropdownEl.appendChild(empty);
    searchDropdownEl.hidden = false;
    return;
  }

  const label = document.createElement("p");
  label.className = "search-drop-label";
  label.textContent = "Quick Results";
  searchDropdownEl.appendChild(label);

  matches.forEach((book) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "search-drop-item";
    item.addEventListener("click", () => {
      saveRecentSearch(searchInputEl.value);
      hideSearchDropdown();
      openBookModal(book.id);
    });

    const left = document.createElement("span");
    left.className = "search-drop-title";
    left.textContent = `${book.title} — ${book.author}`;

    const right = document.createElement("span");
    right.className = "search-drop-meta";
    right.textContent = `${book.category} · ₹${Math.round(book.price)}`;

    item.append(left, right);
    searchDropdownEl.appendChild(item);
  });

  searchDropdownEl.hidden = false;
}

let searchTimer = null;

function applyFilters() {
  loadBooks();
}

function setCatalogFilters({ category, maxPrice, sort, inStock, deals } = {}) {
  if (category !== undefined) {
    activeCategory = category;
    categoryFiltersEl.querySelectorAll("button").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.category === category);
    });
  }
  if (maxPrice !== undefined) activeMaxPrice = maxPrice;
  if (sort !== undefined) {
    activeSort = sort;
    if (sortSelectEl) sortSelectEl.value = sort;
  }
  if (inStock !== undefined) {
    inStockOnly = Boolean(inStock);
    if (instockCheckboxEl) instockCheckboxEl.checked = inStockOnly;
  }
  if (deals !== undefined) {
    dealsOnly = Boolean(deals);
    if (dealsCheckboxEl) dealsCheckboxEl.checked = dealsOnly;
    filterDealsPillEl?.classList.toggle("active", dealsOnly);
  }
  loadBooks();
}

searchInputEl.addEventListener("focus", renderSearchDropdown);
searchInputEl.addEventListener("input", (event) => {
  searchQuery = event.target.value;
  if (searchClearBtnEl) searchClearBtnEl.hidden = !searchQuery.trim();
  renderSearchDropdown();
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    if (searchQuery.trim().length >= 2) saveRecentSearch(searchQuery);
    applyFilters();
  }, 200);
});

searchClearBtnEl?.addEventListener("click", () => {
  searchInputEl.value = "";
  searchQuery = "";
  searchClearBtnEl.hidden = true;
  hideSearchDropdown();
  applyFilters();
  searchInputEl.focus();
});

document.addEventListener("click", (e) => {
  if (searchBarEl && !searchBarEl.contains(e.target)) {
    hideSearchDropdown();
  }
});

categoryFiltersEl.addEventListener("click", (event) => {
  const clickedButton = event.target.closest("button");
  if (!clickedButton) return;

  categoryFiltersEl.querySelectorAll("button").forEach((btn) => btn.classList.remove("active"));
  clickedButton.classList.add("active");

  activeCategory = clickedButton.dataset.category;
  applyFilters();
});

sortSelectEl?.addEventListener("change", () => {
  activeSort = sortSelectEl.value;
  applyFilters();
});

instockCheckboxEl?.addEventListener("change", () => {
  inStockOnly = instockCheckboxEl.checked;
  applyFilters();
});

// --- SHOPPING CART, UPSELLING & CHECKOUT ---

function prefillDeliveryDetails() {
  let savedDelivery = {};
  try {
    savedDelivery = JSON.parse(localStorage.getItem(DELIVERY_STORAGE_KEY)) || {};
  } catch {}
  const auth = getStoredAuth();

  if (checkoutNameEl && !checkoutNameEl.value) {
    checkoutNameEl.value = savedDelivery.name || auth?.user?.username || "";
  }
  if (checkoutPhoneEl && !checkoutPhoneEl.value) {
    checkoutPhoneEl.value = savedDelivery.phone || auth?.user?.phone || "";
  }
  if (checkoutAddressEl && !checkoutAddressEl.value) {
    checkoutAddressEl.value = savedDelivery.address || "";
  }
}

function openCart() {
  prefillDeliveryDetails();
  if (checkoutErrorEl) checkoutErrorEl.textContent = "";
  renderCartUpsellAndCrossSell();
  cartPanelEl.classList.add("open");
  cartBackdropEl?.classList.add("open");
}

function closeCart() {
  cartPanelEl.classList.remove("open");
  cartBackdropEl?.classList.remove("open");
}

function createCartItemRow(item) {
  const li = document.createElement("li");
  li.className = "cart-item";

  const info = document.createElement("div");
  const title = document.createElement("p");
  title.className = "cart-item-title";
  title.textContent = item.title;

  const price = document.createElement("p");
  price.className = "cart-item-price";
  price.textContent = "₹" + Number(item.price).toFixed(0) + " each";
  info.append(title, price);

  const controls = document.createElement("div");
  controls.className = "cart-item-controls";

  const decreaseBtn = document.createElement("button");
  decreaseBtn.type = "button";
  decreaseBtn.textContent = "-";
  decreaseBtn.dataset.action = "decrease";
  decreaseBtn.dataset.id = item.id;

  const qtyText = document.createElement("span");
  qtyText.textContent = item.quantity;

  const increaseBtn = document.createElement("button");
  increaseBtn.type = "button";
  increaseBtn.textContent = "+";
  increaseBtn.dataset.action = "increase";
  increaseBtn.dataset.id = item.id;

  const removeBtn = document.createElement("button");
  removeBtn.type = "button";
  removeBtn.className = "remove-item-btn";
  removeBtn.textContent = "Remove";
  removeBtn.dataset.action = "remove";
  removeBtn.dataset.id = item.id;

  controls.append(decreaseBtn, qtyText, increaseBtn, removeBtn);
  li.append(info, controls);
  return li;
}

function getCartSubtotal() {
  return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
}

function renderCartUpsellAndCrossSell() {
  if (!cartUpsellBannerEl || !cartCrossSellEl || !cartCrossSellListEl) return;
  const subtotal = getCartSubtotal();

  if (cart.length === 0) {
    cartUpsellBannerEl.hidden = true;
    cartCrossSellEl.hidden = true;
    return;
  }

  // Smart Upsell Banner for Promo Thresholds
  cartUpsellBannerEl.hidden = false;
  cartUpsellBannerEl.innerHTML = "";

  if (subtotal < 300) {
    const gap = Math.ceil(300 - subtotal);
    const pct = Math.min(100, Math.round((subtotal / 300) * 100));
    cartUpsellBannerEl.innerHTML = `
      <p>Add <strong>₹${gap}</strong> more to unlock <strong>WELCOME50</strong> (₹50 off!)</p>
      <div class="upsell-bar"><span style="width:${pct}%"></span></div>
    `;
  } else if (subtotal < 600) {
    const gap = Math.ceil(600 - subtotal);
    const pct = Math.min(100, Math.round((subtotal / 600) * 100));
    cartUpsellBannerEl.innerHTML = `
      <p>Add <strong>₹${gap}</strong> more to unlock <strong>READER20</strong> (20% off!)</p>
      <div class="upsell-bar"><span style="width:${pct}%"></span></div>
    `;
  } else if (!appliedPromo || appliedPromo.code !== "READER20") {
    const msg = document.createElement("p");
    msg.innerHTML = `🎉 You unlocked <strong>READER20</strong> (20% off)! `;
    const quickApply = document.createElement("button");
    quickApply.type = "button";
    quickApply.className = "upsell-apply-btn";
    quickApply.textContent = "Apply Now";
    quickApply.addEventListener("click", () => {
      if (promoInputEl) promoInputEl.value = "READER20";
      applyPromoBtnEl?.click();
    });
    msg.appendChild(quickApply);
    cartUpsellBannerEl.appendChild(msg);
  } else {
    cartUpsellBannerEl.innerHTML = `<p>✅ Maximum savings active with <strong>READER20</strong>!</p>`;
  }

  // Cross-sell: suggest 2 in-stock books not in cart
  const cartIds = new Set(cart.map((c) => c.id));
  const pool = (allCatalogBooks.length ? allCatalogBooks : books).filter(
    (b) => !cartIds.has(b.id) && (b.stock ?? 0) > 0
  );
  const picks = pool.slice(0, 2);

  if (picks.length === 0) {
    cartCrossSellEl.hidden = true;
    return;
  }

  cartCrossSellEl.hidden = false;
  cartCrossSellListEl.innerHTML = "";
  picks.forEach((book) => {
    const row = document.createElement("div");
    row.className = "cart-cross-item";

    const info = document.createElement("div");
    info.className = "cart-cross-info";
    const t = document.createElement("strong");
    t.textContent = book.title;
    const p = document.createElement("span");
    p.textContent = `${book.category} · ₹${Math.round(book.price)}`;
    info.append(t, p);

    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "cart-cross-add-btn";
    addBtn.textContent = "+ Add";
    addBtn.addEventListener("click", () => addToCart(book.id));

    row.append(info, addBtn);
    cartCrossSellListEl.appendChild(row);
  });
}

function renderCart() {
  cartItemsEl.innerHTML = "";

  let totalItems = 0;
  let subtotal = 0;

  cart.forEach((item) => {
    totalItems += item.quantity;
    subtotal += item.price * item.quantity;
    cartItemsEl.appendChild(createCartItemRow(item));
  });

  if (cart.length === 0) {
    const emptyMsg = document.createElement("li");
    emptyMsg.className = "cart-empty";
    emptyMsg.textContent = "Your cart is empty.";
    cartItemsEl.appendChild(emptyMsg);
    appliedPromo = null;
    if (promoFeedbackEl) {
      promoFeedbackEl.textContent = "";
      promoFeedbackEl.className = "promo-feedback";
    }
  }

  const discountAmt = appliedPromo ? Math.min(appliedPromo.discountAmount, subtotal) : 0;
  const finalTotal = Math.max(0, subtotal - discountAmt);

  cartCountEl.textContent = totalItems;
  if (cartSubtotalRowEl && cartDiscountRowEl) {
    if (appliedPromo && discountAmt > 0) {
      cartSubtotalRowEl.hidden = false;
      cartDiscountRowEl.hidden = false;
      cartSubtotalEl.textContent = "₹" + subtotal.toFixed(0);
      cartDiscountCodeEl.textContent = appliedPromo.code;
      cartDiscountAmountEl.textContent = "-₹" + discountAmt.toFixed(0);
    } else {
      cartSubtotalRowEl.hidden = true;
      cartDiscountRowEl.hidden = true;
    }
  }
  cartTotalEl.textContent = "₹" + finalTotal.toFixed(0);
  renderCartUpsellAndCrossSell();
}

async function revalidatePromoIfActive() {
  if (!appliedPromo || cart.length === 0) return;
  try {
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: appliedPromo.code, subtotal: getCartSubtotal() })
    });
    const data = await res.json();
    if (!res.ok) {
      appliedPromo = null;
      if (promoFeedbackEl) {
        promoFeedbackEl.textContent = data.error || "Promo removed.";
        promoFeedbackEl.className = "promo-feedback error";
      }
    } else {
      appliedPromo = data;
      if (promoFeedbackEl) {
        promoFeedbackEl.textContent = data.message;
        promoFeedbackEl.className = "promo-feedback success";
      }
    }
  } catch {}
  renderCart();
}

function syncCart() {
  saveCart();
  renderCart();
  if (appliedPromo) {
    revalidatePromoIfActive();
  }
}

function addToCart(bookId) {
  const pool = allCatalogBooks.length ? allCatalogBooks : books;
  const book = pool.find((b) => b.id === bookId) || books.find((b) => b.id === bookId);
  if (!book) return false;

  const stock = Number(book.stock ?? 0);
  if (stock <= 0) {
    alert(`"${book.title}" is currently out of stock.`);
    return false;
  }

  const existingItem = cart.find((item) => item.id === bookId);
  if (existingItem) {
    if (existingItem.quantity >= stock) {
      alert(`Only ${stock} copy/copies of "${book.title}" available in stock.`);
      return false;
    }
    existingItem.quantity += 1;
  } else {
    cart.push({
      id: book.id,
      title: book.title,
      price: book.price,
      quantity: 1
    });
  }

  syncCart();
  return true;
}

function updateCartQuantity(bookId, change) {
  const item = cart.find((entry) => entry.id === bookId);
  if (!item) return;

  if (change > 0) {
    const pool = allCatalogBooks.length ? allCatalogBooks : books;
    const book = pool.find((b) => b.id === bookId);
    if (book && item.quantity >= book.stock) {
      if (checkoutErrorEl) {
        checkoutErrorEl.textContent = `Maximum available stock (${book.stock}) reached for "${book.title}".`;
      }
      return;
    }
  }

  item.quantity += change;
  if (item.quantity <= 0) {
    cart = cart.filter((entry) => entry.id !== bookId);
  }

  if (checkoutErrorEl) checkoutErrorEl.textContent = "";
  syncCart();
}

applyPromoBtnEl?.addEventListener("click", async () => {
  if (cart.length === 0) {
    promoFeedbackEl.textContent = "Add a book to your cart first.";
    promoFeedbackEl.className = "promo-feedback error";
    return;
  }
  const code = promoInputEl.value.trim();
  if (!code) {
    appliedPromo = null;
    promoFeedbackEl.textContent = "";
    renderCart();
    return;
  }

  applyPromoBtnEl.disabled = true;
  try {
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, subtotal: getCartSubtotal() })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Invalid promo code.");

    appliedPromo = data;
    promoFeedbackEl.textContent = data.message;
    promoFeedbackEl.className = "promo-feedback success";
    renderCart();
  } catch (err) {
    appliedPromo = null;
    promoFeedbackEl.textContent = err.message;
    promoFeedbackEl.className = "promo-feedback error";
    renderCart();
  } finally {
    applyPromoBtnEl.disabled = false;
  }
});

// Book grid click delegation
bookListEl.addEventListener("click", (event) => {
  const wishBtn = event.target.closest(".card-wishlist-btn");
  if (wishBtn) {
    event.stopPropagation();
    toggleWishlist(Number(wishBtn.dataset.id));
    return;
  }

  const sampleBtn = event.target.closest(".card-sample-btn");
  if (sampleBtn) {
    event.stopPropagation();
    openSampleReader(Number(sampleBtn.dataset.id));
    return;
  }

  const addBtn = event.target.closest(".add-to-cart-btn");
  if (addBtn) {
    const bookId = Number(addBtn.dataset.id);
    if (addToCart(bookId)) {
      addBtn.textContent = "Added!";
      setTimeout(() => {
        const currentBook = books.find((b) => b.id === bookId);
        addBtn.textContent = currentBook && currentBook.stock <= 0 ? "Out of Stock" : "Add to Cart";
      }, 700);
    }
    return;
  }

  const card = event.target.closest(".book-card");
  if (card) {
    openBookModal(Number(card.dataset.id));
  }
});

cartButtonEl.addEventListener("click", openCart);
closeCartEl.addEventListener("click", closeCart);
cartBackdropEl?.addEventListener("click", closeCart);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeCart();
    closeBookModal();
    closeReceiptModal();
    closeSampleReader();
    closeTrackOrderModal();
  }
});

cartItemsEl.addEventListener("click", (event) => {
  const actionBtn = event.target.closest("button");
  if (!actionBtn) return;

  const bookId = Number(actionBtn.dataset.id);
  const action = actionBtn.dataset.action;

  if (action === "increase") updateCartQuantity(bookId, 1);
  else if (action === "decrease") updateCartQuantity(bookId, -1);
  else if (action === "remove") {
    cart = cart.filter((item) => item.id !== bookId);
    syncCart();
  }
});

checkoutButtonEl.addEventListener("click", async () => {
  if (checkoutErrorEl) checkoutErrorEl.textContent = "";
  if (cart.length === 0) {
    checkoutErrorEl.textContent = "Your cart is empty. Add a book first.";
    return;
  }

  const customerName = checkoutNameEl ? checkoutNameEl.value.trim() : "";
  const customerPhone = checkoutPhoneEl ? checkoutPhoneEl.value.trim() : "";
  const shippingAddress = checkoutAddressEl ? checkoutAddressEl.value.trim() : "";

  if (customerName.length < 2) {
    checkoutErrorEl.textContent = "Please enter the recipient's full name.";
    checkoutNameEl?.focus();
    return;
  }
  const phoneDigits = customerPhone.replace(/[^0-9]/g, "");
  if (phoneDigits.length < 10 || phoneDigits.length > 15) {
    checkoutErrorEl.textContent = "Please enter a valid 10–15 digit phone number.";
    checkoutPhoneEl?.focus();
    return;
  }
  if (shippingAddress.length < 6) {
    checkoutErrorEl.textContent = "Please enter your delivery address & PIN code.";
    checkoutAddressEl?.focus();
    return;
  }

  localStorage.setItem(
    DELIVERY_STORAGE_KEY,
    JSON.stringify({ name: customerName, phone: customerPhone, address: shippingAddress })
  );

  checkoutButtonEl.disabled = true;
  checkoutButtonEl.textContent = "Placing Order...";

  try {
    const auth = getStoredAuth();
    const headers = { "Content-Type": "application/json" };
    if (auth?.token) headers.Authorization = `Bearer ${auth.token}`;

    const response = await fetch("/api/orders", {
      method: "POST",
      headers,
      body: JSON.stringify({
        paymentMethod: paymentMethodEl.value,
        customerName,
        customerPhone,
        shippingAddress,
        discountCode: appliedPromo ? appliedPromo.code : "",
        items: cart.map((item) => ({
          id: item.id,
          quantity: item.quantity
        }))
      })
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Could not place your order.");
    }

    cart = [];
    appliedPromo = null;
    if (promoInputEl) promoInputEl.value = "";
    if (promoFeedbackEl) promoFeedbackEl.textContent = "";
    syncCart();
    closeCart();
    await loadBooks();
    loadRecommendations();
    showOrderReceipt(data);
  } catch (error) {
    checkoutErrorEl.textContent = error.message;
  } finally {
    checkoutButtonEl.disabled = false;
    checkoutButtonEl.textContent = "Place Order";
  }
});

// --- SAMPLE READER MODAL ---

async function openSampleReader(bookId) {
  if (!sampleModalEl) return;
  sampleTitleEl.textContent = "Loading sample...";
  sampleAuthorEl.textContent = "";
  sampleCategoryEl.textContent = "";
  sampleExcerptBodyEl.textContent = "Loading Chapter 1 preview…";
  sampleModalEl.classList.add("open");

  try {
    const res = await fetch(`/api/books/${bookId}/sample`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not load sample.");

    currentSampleBook = data;
    sampleCategoryEl.textContent = data.category;
    sampleTitleEl.textContent = data.title;
    sampleAuthorEl.textContent = "by " + data.author;
    sampleExcerptBodyEl.textContent = data.excerpt;
    sampleExcerptBodyEl.style.fontSize = `${sampleFontSize}px`;
    samplePriceLabelEl.textContent = `Full Edition: ₹${Math.round(data.price)}`;

    if ((data.stock ?? 0) <= 0) {
      sampleBuyBtnEl.disabled = true;
      sampleBuyBtnEl.textContent = "Out of Stock";
    } else {
      sampleBuyBtnEl.disabled = false;
      sampleBuyBtnEl.textContent = "Add Full Book to Cart";
    }
  } catch (err) {
    sampleExcerptBodyEl.textContent = err.message;
  }
}

function closeSampleReader() {
  sampleModalEl?.classList.remove("open");
}

sampleCloseEl?.addEventListener("click", closeSampleReader);
sampleModalEl?.addEventListener("click", (e) => {
  if (e.target === sampleModalEl) closeSampleReader();
});

sampleFontIncEl?.addEventListener("click", () => {
  sampleFontSize = Math.min(22, sampleFontSize + 2);
  if (sampleExcerptBodyEl) sampleExcerptBodyEl.style.fontSize = `${sampleFontSize}px`;
});

sampleFontDecEl?.addEventListener("click", () => {
  sampleFontSize = Math.max(13, sampleFontSize - 2);
  if (sampleExcerptBodyEl) sampleExcerptBodyEl.style.fontSize = `${sampleFontSize}px`;
});

sampleThemeBtnEl?.addEventListener("click", () => {
  sampleThemeIdx = (sampleThemeIdx + 1) % sampleThemes.length;
  const theme = sampleThemes[sampleThemeIdx];
  sampleReaderBoxEl?.setAttribute("data-theme", theme);
  const nextLabel = sampleThemes[(sampleThemeIdx + 1) % sampleThemes.length];
  sampleThemeBtnEl.textContent = nextLabel.charAt(0).toUpperCase() + nextLabel.slice(1);
});

sampleBuyBtnEl?.addEventListener("click", () => {
  if (!currentSampleBook) return;
  if (addToCart(currentSampleBook.id)) {
    closeSampleReader();
    openCart();
  }
});

// --- PURCHASE & PAYMENT TRACKING MODAL ---

function renderPurchaseAndPaymentTracker(container, order) {
  container.innerHTML = "";
  const status = order.orderStatus || "Placed";
  const steps = ["Placed", "Packed", "Shipped", "Delivered"];
  const activeIdx = steps.indexOf(status);

  // 1. Visual Order Progress Stepper
  const trackerBox = document.createElement("div");
  trackerBox.className = "tracker-card";

  if (status === "Cancelled") {
    const cancelBanner = document.createElement("div");
    cancelBanner.className = "tracker-cancelled-banner";
    cancelBanner.textContent = `Order #${order.id} was Cancelled (${order.paymentStatus})`;
    trackerBox.appendChild(cancelBanner);
  } else {
    const stepper = document.createElement("div");
    stepper.className = "tracker-stepper";
    steps.forEach((stepName, idx) => {
      const stepEl = document.createElement("div");
      stepEl.className =
        "tracker-step" + (idx <= activeIdx ? " done" : "") + (idx === activeIdx ? " current" : "");
      const dot = document.createElement("span");
      dot.className = "tracker-dot";
      dot.textContent = idx <= activeIdx ? "✓" : String(idx + 1);
      const lbl = document.createElement("span");
      lbl.className = "tracker-label";
      lbl.textContent = stepName;
      stepEl.append(dot, lbl);
      stepper.appendChild(stepEl);
    });
    trackerBox.appendChild(stepper);
  }

  // 2. Payment Tracking Card
  const payBox = document.createElement("div");
  payBox.className = "payment-tracking-box";
  const payTitle = document.createElement("h3");
  payTitle.textContent = "💳 Payment & Delivery Details";
  payBox.appendChild(payTitle);

  const dateText = new Date(order.createdAt).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });

  const rows = [
    ["Order ID", `#${order.id}`],
    ["Transaction ID", order.transactionId || `TXN-${order.id}`],
    ["Payment Method", order.paymentMethod || "Card"],
    ["Payment Status", order.paymentStatus || "Paid"],
    ["Order Date", dateText],
    ["Recipient", `${order.customerName || "Customer"} (${order.customerPhone || "—"})`],
    ["Delivery Address", order.shippingAddress || "—"]
  ];
  if (order.discountCode && order.discountAmount > 0) {
    rows.push(["Promo Applied", `${order.discountCode} (-₹${Math.round(order.discountAmount)})`]);
  }
  rows.push(["Total Amount", `₹${Math.round(order.total)}`]);

  rows.forEach(([k, v]) => {
    const row = document.createElement("p");
    row.className = "receipt-meta-row";
    const s = document.createElement("span");
    s.textContent = k;
    const strong = document.createElement("strong");
    strong.textContent = v;
    if (k === "Payment Status") {
      strong.className = `pay-status-pill ${(v || "Paid").toLowerCase()}`;
    }
    row.append(s, strong);
    payBox.appendChild(row);
  });

  // 3. Items List
  const itemsList = document.createElement("ul");
  itemsList.className = "receipt-items";
  (order.items || []).forEach((it) => {
    const li = document.createElement("li");
    const n = document.createElement("span");
    n.textContent = `${it.title} × ${it.quantity}`;
    const a = document.createElement("strong");
    a.textContent = `₹${Math.round(it.price * it.quantity)}`;
    li.append(n, a);
    itemsList.appendChild(li);
  });

  container.append(trackerBox, itemsList, payBox);
  container.hidden = false;
}

function openTrackOrderModal(preloadedOrder = null) {
  if (!trackModalEl) return;
  if (trackErrorEl) trackErrorEl.textContent = "";
  if (preloadedOrder) {
    if (trackOrderRefEl) trackOrderRefEl.value = String(preloadedOrder.id);
    if (trackOrderPhoneEl) trackOrderPhoneEl.value = preloadedOrder.customerPhone || "";
    renderPurchaseAndPaymentTracker(trackResultEl, preloadedOrder);
  } else {
    if (trackResultEl) trackResultEl.hidden = true;
  }
  trackModalEl.classList.add("open");
}

function closeTrackOrderModal() {
  trackModalEl?.classList.remove("open");
}

trackCloseEl?.addEventListener("click", closeTrackOrderModal);
trackModalEl?.addEventListener("click", (e) => {
  if (e.target === trackModalEl) closeTrackOrderModal();
});

trackOrderFormEl?.addEventListener("submit", async (e) => {
  e.preventDefault();
  trackErrorEl.textContent = "";
  trackResultEl.hidden = true;

  const ref = trackOrderRefEl.value.trim();
  const phone = trackOrderPhoneEl.value.trim();
  if (!ref || phone.replace(/[^0-9]/g, "").length < 4) {
    trackErrorEl.textContent = "Enter your Order # (or TXN ID) and at least 4 phone digits.";
    return;
  }

  const params = new URLSearchParams({ phone });
  if (/^txn-/i.test(ref)) params.set("transactionId", ref);
  else params.set("orderId", ref.replace(/^#/, ""));

  try {
    const res = await fetch(`/api/orders/track?${params.toString()}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Order not found.");
    renderPurchaseAndPaymentTracker(trackResultEl, data);
  } catch (err) {
    trackErrorEl.textContent = err.message;
  }
});

// --- ORDER CONFIRMATION RECEIPT MODAL ---

function showOrderReceipt(order) {
  if (!receiptModalEl) return;
  receiptSubEl.textContent = `Order #${order.orderId} · ${order.transactionId}`;

  receiptBodyEl.innerHTML = "";
  const list = document.createElement("ul");
  list.className = "receipt-items";
  (order.items || []).forEach((it) => {
    const li = document.createElement("li");
    const nameSpan = document.createElement("span");
    nameSpan.textContent = `${it.title} × ${it.quantity}`;
    const amtSpan = document.createElement("strong");
    amtSpan.textContent = `₹${Math.round(it.price * it.quantity)}`;
    li.append(nameSpan, amtSpan);
    list.appendChild(li);
  });

  const meta = document.createElement("div");
  meta.className = "receipt-meta";

  const rows = [
    ["Payment", `${order.paymentMethod} (${order.paymentStatus})`],
    ["Deliver To", `${order.customerName} (${order.customerPhone})`],
    ["Address", order.shippingAddress]
  ];
  if (order.discountAmount > 0) {
    rows.unshift(["Discount (" + order.discountCode + ")", `-₹${Math.round(order.discountAmount)}`]);
  }
  rows.push(["Total Paid", `₹${Math.round(order.total)}`]);

  rows.forEach(([label, val]) => {
    const p = document.createElement("p");
    p.className = "receipt-meta-row";
    const s = document.createElement("span");
    s.textContent = label;
    const v = document.createElement("strong");
    v.textContent = val;
    p.append(s, v);
    meta.appendChild(p);
  });

  receiptBodyEl.append(list, meta);
  receiptModalEl.classList.add("open");
}

function closeReceiptModal() {
  receiptModalEl?.classList.remove("open");
}

receiptCloseEl?.addEventListener("click", closeReceiptModal);
receiptContinueEl?.addEventListener("click", closeReceiptModal);
receiptModalEl?.addEventListener("click", (e) => {
  if (e.target === receiptModalEl) closeReceiptModal();
});
receiptViewOrdersEl?.addEventListener("click", () => {
  closeReceiptModal();
  if (typeof window.openAccountOrdersTab === "function") {
    window.openAccountOrdersTab();
  } else {
    document.getElementById("bnav-account")?.click();
  }
});

// --- BOOK DETAIL MODAL, CROSS-SELL/UPSELL & REVIEWS ---

function updateCardRating(bookId) {
  const el = bookListEl.querySelector(`.book-rating[data-book-id="${bookId}"]`);
  if (el) {
    el.textContent = formatCardRating(bookRatings[bookId]);
  }
}

function setStarPicker(rating) {
  selectedRatingEl.value = rating ? String(rating) : "";
  starPickerEl.querySelectorAll("button").forEach((btn) => {
    btn.classList.toggle("active", Number(btn.dataset.star) <= rating);
  });
}

async function loadModalCrossSellAndUpsell(bookId) {
  if (!modalCrossSellEl || !modalCrossGridEl || !modalUpsellSlotEl) return;
  modalCrossSellEl.hidden = true;
  modalUpsellSlotEl.innerHTML = "";
  modalCrossGridEl.innerHTML = "";

  try {
    const res = await fetch(`/api/books/recommendations?bookId=${bookId}`);
    if (!res.ok) return;
    const data = await res.json();
    if (currentBookId !== bookId) return;

    const cross = data.crossSell || [];
    const upsell = data.upsell;
    if (!cross.length && !upsell) return;

    if (upsell && upsell.id !== bookId) {
      const upBox = document.createElement("div");
      upBox.className = "modal-upsell-card";
      const upInfo = document.createElement("div");
      upInfo.innerHTML = `<span class="upsell-tag">✨ Collector's Upgrade Pick</span><strong></strong><span></span>`;
      upInfo.querySelector("strong").textContent = `${upsell.title} (${upsell.category})`;
      upInfo.querySelector("span:last-child").textContent = `₹${Math.round(upsell.price)} by ${upsell.author}`;
      const upBtn = document.createElement("button");
      upBtn.type = "button";
      upBtn.className = "modal-cross-add";
      upBtn.textContent = "+ Add Upgrade";
      upBtn.addEventListener("click", () => {
        if (addToCart(upsell.id)) {
          upBtn.textContent = "Added!";
          setTimeout(() => (upBtn.textContent = "+ Add Upgrade"), 800);
        }
      });
      upBox.append(upInfo, upBtn);
      modalUpsellSlotEl.appendChild(upBox);
    }

    cross.forEach((b) => {
      const item = document.createElement("div");
      item.className = "modal-cross-item";
      const info = document.createElement("div");
      const t = document.createElement("strong");
      t.textContent = b.title;
      const s = document.createElement("span");
      s.textContent = `${b.category} · ₹${Math.round(b.price)}`;
      info.append(t, s);
      info.style.cursor = "pointer";
      info.addEventListener("click", () => openBookModal(b.id));

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "modal-cross-add";
      btn.textContent = "+ Add";
      btn.addEventListener("click", () => {
        if (addToCart(b.id)) {
          btn.textContent = "Added!";
          setTimeout(() => (btn.textContent = "+ Add"), 700);
        }
      });

      item.append(info, btn);
      modalCrossGridEl.appendChild(item);
    });

    modalCrossSellEl.hidden = false;
  } catch {}
}

function openBookModal(bookId) {
  const pool = allCatalogBooks.length ? allCatalogBooks : books;
  const book = books.find((b) => b.id === bookId) || pool.find((b) => b.id === bookId);
  if (!book) return;

  currentBookId = bookId;

  modalCoverEl.innerHTML = "";
  modalCoverEl.style.backgroundColor = book.coverColor;
  if (book.coverImage) {
    const img = document.createElement("img");
    img.src = book.coverImage;
    img.alt = book.title + " book cover";
    img.addEventListener("error", () => {
      img.remove();
      modalCoverEl.textContent = book.title;
    });
    modalCoverEl.appendChild(img);
  } else {
    modalCoverEl.textContent = book.title;
  }

  modalCategoryEl.textContent = book.category;
  modalTitleEl.textContent = book.title;
  modalAuthorEl.textContent = "by " + book.author;

  const pct = getDiscountPercent(book);
  modalPriceEl.innerHTML =
    pct > 0
      ? `₹${Number(book.price).toFixed(0)} <del class="book-old-price">₹${Number(book.originalPrice).toFixed(0)}</del> <span class="deal-tag">Save ${pct}%</span>`
      : `₹${Number(book.price).toFixed(0)}`;

  modalAvgRatingEl.textContent = "Loading rating...";

  const stockInfo = formatStockText(book.stock);
  if (modalStockEl) {
    modalStockEl.textContent =
      (book.stock ?? 0) > 0
        ? `${stockInfo.text} (${book.stock} available)`
        : "Currently out of stock";
    modalStockEl.className = `modal-stock ${stockInfo.cls}`;
  }
  if (modalDescriptionEl) {
    modalDescriptionEl.textContent =
      book.description && book.description.trim()
        ? book.description
        : `Explore "${book.title}" by ${book.author} in our ${book.category} collection.`;
  }

  if ((book.stock ?? 0) <= 0) {
    modalAddToCartEl.disabled = true;
    modalAddToCartEl.textContent = "Out of Stock";
  } else {
    modalAddToCartEl.disabled = false;
    modalAddToCartEl.textContent = "Add to Cart";
  }

  updateAllWishlistButtons();

  reviewFormEl.reset();
  const auth = getStoredAuth();
  if (auth?.user?.username) {
    reviewerNameEl.value = auth.user.username;
  }
  setStarPicker(0);
  reviewFormErrorEl.textContent = "";

  bookModalEl.classList.add("open");
  loadBookReviews(bookId);
  loadModalCrossSellAndUpsell(bookId);
}

function closeBookModal() {
  bookModalEl.classList.remove("open");
  currentBookId = null;
}

async function loadBookReviews(bookId, updateModal = true) {
  try {
    const response = await fetch(`/api/books/${bookId}/reviews`);
    if (!response.ok) throw new Error("Failed to load reviews");
    const data = await response.json();

    bookRatings[bookId] = {
      averageRating: data.averageRating,
      totalReviews: data.totalReviews
    };
    updateCardRating(bookId);

    if (!updateModal || currentBookId !== bookId) return;

    if (data.totalReviews === 0) {
      modalAvgRatingEl.textContent = "No reviews yet — be the first!";
    } else {
      const label = data.totalReviews === 1 ? "review" : "reviews";
      modalAvgRatingEl.innerHTML = "";
      const starsSpan = document.createElement("span");
      starsSpan.className = "stars";
      starsSpan.textContent = starsHTML(data.averageRating);
      modalAvgRatingEl.append(
        starsSpan,
        ` ${data.averageRating} (${data.totalReviews} ${label})`
      );
    }

    reviewsListEl.innerHTML = "";
    if (data.reviews.length === 0) {
      const empty = document.createElement("li");
      empty.className = "reviews-empty";
      empty.textContent = "No reader reviews yet.";
      reviewsListEl.appendChild(empty);
      return;
    }

    data.reviews.forEach((review) => {
      const li = document.createElement("li");
      li.className = "review-item";

      const header = document.createElement("div");
      header.className = "review-header";

      const name = document.createElement("span");
      name.className = "review-name";
      name.textContent = review.reviewerName;

      const stars = document.createElement("span");
      stars.className = "review-stars";
      stars.textContent = starsHTML(review.rating);

      const date = document.createElement("span");
      date.className = "review-date";
      date.textContent = new Date(review.createdAt).toLocaleDateString();

      const comment = document.createElement("p");
      comment.className = "review-comment";
      comment.textContent = review.comment;

      header.append(name, stars, date);
      li.append(header, comment);
      reviewsListEl.appendChild(li);
    });
  } catch {
    if (updateModal && currentBookId === bookId) {
      reviewsListEl.innerHTML = "";
      const err = document.createElement("li");
      err.className = "reviews-empty";
      err.textContent = "Could not load reviews.";
      reviewsListEl.appendChild(err);
    }
  }
}

modalCloseEl.addEventListener("click", closeBookModal);
bookModalEl.addEventListener("click", (event) => {
  if (event.target === bookModalEl) {
    closeBookModal();
  }
});

modalAddToCartEl.addEventListener("click", () => {
  if (!currentBookId) return;
  if (addToCart(currentBookId)) {
    modalAddToCartEl.textContent = "Added!";
    setTimeout(() => {
      const book = books.find((b) => b.id === currentBookId);
      modalAddToCartEl.textContent = book && book.stock <= 0 ? "Out of Stock" : "Add to Cart";
    }, 700);
  }
});

modalSampleBtnEl?.addEventListener("click", () => {
  if (!currentBookId) return;
  openSampleReader(currentBookId);
});

modalWishlistBtnEl?.addEventListener("click", () => {
  if (!currentBookId) return;
  toggleWishlist(currentBookId);
});

starPickerEl.addEventListener("click", (event) => {
  const starBtn = event.target.closest("button");
  if (!starBtn) return;
  setStarPicker(Number(starBtn.dataset.star));
});

reviewFormEl.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentBookId) return;

  const reviewerName = reviewerNameEl.value.trim();
  const rating = Number(selectedRatingEl.value);
  const comment = reviewCommentEl.value.trim();

  if (reviewerName.length < 2) {
    reviewFormErrorEl.textContent = "Please enter your name (at least 2 characters).";
    return;
  }
  if (!rating || rating < 1 || rating > 5) {
    reviewFormErrorEl.textContent = "Please select a star rating (1 to 5).";
    return;
  }
  if (comment.length < 5) {
    reviewFormErrorEl.textContent = "Please write a review (at least 5 characters).";
    return;
  }

  reviewFormErrorEl.textContent = "";
  reviewSubmitBtnEl.disabled = true;
  reviewSubmitBtnEl.textContent = "Submitting...";

  try {
    const response = await fetch(`/api/books/${currentBookId}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reviewerName, rating, comment })
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Could not submit review.");
    }

    reviewFormEl.reset();
    const auth = getStoredAuth();
    if (auth?.user?.username) reviewerNameEl.value = auth.user.username;
    setStarPicker(0);
    if (typeof incrementReviewsLeft === "function") {
      incrementReviewsLeft();
    }
    await loadBookReviews(currentBookId, true);
  } catch (error) {
    reviewFormErrorEl.textContent = error.message;
  } finally {
    reviewSubmitBtnEl.disabled = false;
    reviewSubmitBtnEl.textContent = "Submit Review";
  }
});

// Fetch books from SQLite API
async function loadBooks() {
  try {
    const params = new URLSearchParams();
    if (activeCategory && activeCategory !== "all") {
      params.set("category", activeCategory);
    }
    if (searchQuery.trim()) {
      params.set("q", searchQuery.trim());
    }
    if (activeMaxPrice !== null && Number.isFinite(activeMaxPrice)) {
      params.set("maxPrice", String(activeMaxPrice));
    }
    if (activeSort && activeSort !== "featured") {
      params.set("sort", activeSort);
    }
    if (inStockOnly) {
      params.set("inStock", "true");
    }
    if (dealsOnly) {
      params.set("deals", "true");
    }

    const queryString = params.toString();
    const url = queryString ? `/api/books?${queryString}` : "/api/books";

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error("Server returned status " + response.status);
    }
    books = await response.json();
    if (!queryString) {
      allCatalogBooks = books;
    }
    books.forEach((b) => {
      bookRatings[b.id] = {
        averageRating: b.averageRating,
        totalReviews: b.totalReviews || 0
      };
    });
    renderBooks(books);
    renderCartUpsellAndCrossSell();
  } catch {
    bookListEl.innerHTML = "";
    const errorMsg = document.createElement("p");
    errorMsg.textContent = "Could not load books. Make sure the server is running!";
    bookListEl.appendChild(errorMsg);
  }
}

window.bookShelfStore = {
  setCatalogFilters,
  loadBooks,
  openBookModal,
  openSampleReader,
  openTrackOrderModal,
  addToCart,
  toggleWishlist,
  syncWishlistFromServer,
  loadRecommendations,
  getWishlistIds: () => [...wishlistIds],
  getBooks: () => (allCatalogBooks.length ? allCatalogBooks : books)
};

// Initialize cart, wishlist, promotions, recommendations, and catalog
renderCart();
syncWishlistFromServer();
loadPromotions();
loadRecommendations();
loadBooks();
