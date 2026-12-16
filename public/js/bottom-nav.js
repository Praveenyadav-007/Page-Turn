/**
 * bottom-nav.js
 * Controls the 4-button bottom navigation bar:
 *   Home | Filter | Cart | Account
 *
 * Runs AFTER app.js, so it coordinates with window.bookShelfStore and openCart().
 */

// ─── ELEMENT REFERENCES ──────────────────────────────────────────
const bnavHome = document.getElementById("bnav-home");
const bnavFilter = document.getElementById("bnav-filter");
const bnavCart = document.getElementById("bnav-cart");
const bnavAccount = document.getElementById("bnav-account");
const bnavCartBadge = document.getElementById("bnav-cart-badge");

const filterPanel = document.getElementById("filter-panel");
const filterPanelClose = document.getElementById("filter-panel-close");
const filterChipGroup = document.getElementById("filter-chip-category");
const priceSlider = document.getElementById("price-slider");
const priceLabel = document.getElementById("price-label");
const panelSortSelect = document.getElementById("panel-sort-select");
const panelInstockToggle = document.getElementById("panel-instock-toggle");
const resetFilterBtn = document.getElementById("reset-filter-btn");
const applyFilterBtn = document.getElementById("apply-filter-btn");

const accountPanel = document.getElementById("account-panel");
const accountPanelClose = document.getElementById("account-panel-close");
const accountNameDisplay = document.getElementById("account-name-display");
const accountSubDisplay = document.getElementById("account-sub-display");
const accountAuthActions = document.getElementById("account-auth-actions");
const accountDetails = document.getElementById("account-details");
const accountUsernameVal = document.getElementById("account-username-val");
const accountEmailVal = document.getElementById("account-email-val");
const accountPhoneVal = document.getElementById("account-phone-val");
const signoutBtn = document.getElementById("signout-btn");
const accountStats = document.getElementById("account-stats");
const accountTabs = document.getElementById("account-tabs");
const accountOrdersList = document.getElementById("account-orders-list");
const accountWishlistList = document.getElementById("account-wishlist-list");
const headerAuthBtn = document.getElementById("header-auth-btn");
const sidebarAuthLink = document.getElementById("sidebar-auth-link");

const backdrop = document.getElementById("panel-backdrop");

let openPanel = null;
let catalogMaxPrice = 500;
let activeAccountSubTab = "orders";

// ─── PANEL OPEN / CLOSE ──────────────────────────────────────────

function openBottomPanel(panel) {
  if (openPanel && openPanel !== panel) {
    openPanel.classList.remove("open");
  }
  panel.classList.add("open");
  backdrop.classList.add("show");
  openPanel = panel;
}

function closeAllPanels() {
  if (openPanel) {
    openPanel.classList.remove("open");
    openPanel = null;
  }
  backdrop.classList.remove("show");
  setActiveTab(bnavHome);
}

backdrop.addEventListener("click", closeAllPanels);

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && openPanel) {
    closeAllPanels();
  }
});

// ─── ACTIVE TAB HIGHLIGHT ────────────────────────────────────────

function setActiveTab(activeBtn) {
  [bnavHome, bnavFilter, bnavCart, bnavAccount].forEach((btn) => {
    btn.classList.remove("active");
  });
  activeBtn.classList.add("active");
}

// ─── CART BADGE SYNC ─────────────────────────────────────────────

function syncBnavBadge() {
  const count = parseInt(document.getElementById("cart-count").textContent, 10) || 0;
  bnavCartBadge.textContent = count;
  bnavCartBadge.dataset.count = count;
}

const cartCountObserver = new MutationObserver(syncBnavBadge);
cartCountObserver.observe(document.getElementById("cart-count"), {
  childList: true,
  characterData: true,
  subtree: true
});
syncBnavBadge();

// ─── DYNAMIC FILTER BOUNDS ───────────────────────────────────────

(async function initPriceBounds() {
  try {
    const res = await fetch("/api/books/meta");
    if (!res.ok) return;
    const meta = await res.json();
    const minP = Math.max(0, Math.floor(meta.minPrice || 0));
    const maxP = Math.max(minP + 50, Math.ceil(meta.maxPrice || 500));
    catalogMaxPrice = maxP;
    priceSlider.min = String(minP);
    priceSlider.max = String(maxP);
    priceSlider.value = String(maxP);
    priceLabel.textContent = "₹" + maxP;
  } catch {}
})();

// ─── HOME TAB ────────────────────────────────────────────────────

bnavHome.addEventListener("click", () => {
  closeAllPanels();
  setActiveTab(bnavHome);

  filterChipGroup.querySelectorAll(".filter-chip").forEach((chip) => {
    chip.classList.toggle("active", chip.dataset.category === "all");
  });
  priceSlider.value = String(catalogMaxPrice);
  priceLabel.textContent = "₹" + catalogMaxPrice;
  if (panelSortSelect) panelSortSelect.value = "featured";
  if (panelInstockToggle) panelInstockToggle.checked = false;

  if (window.bookShelfStore) {
    window.bookShelfStore.setCatalogFilters({
      category: "all",
      maxPrice: null,
      sort: "featured",
      inStock: false,
      deals: false
    });
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
});

// ─── FILTER TAB ──────────────────────────────────────────────────

bnavFilter.addEventListener("click", () => {
  if (openPanel === filterPanel) {
    closeAllPanels();
    return;
  }
  // Sync panel controls with main catalog state
  const currentSort = document.getElementById("sort-select")?.value || "featured";
  const currentInstock = Boolean(document.getElementById("instock-only-checkbox")?.checked);
  if (panelSortSelect) panelSortSelect.value = currentSort;
  if (panelInstockToggle) panelInstockToggle.checked = currentInstock;

  setActiveTab(bnavFilter);
  openBottomPanel(filterPanel);
});

filterPanelClose.addEventListener("click", closeAllPanels);

filterChipGroup.addEventListener("click", (e) => {
  const chip = e.target.closest(".filter-chip");
  if (!chip) return;
  filterChipGroup.querySelectorAll(".filter-chip").forEach((c) => c.classList.remove("active"));
  chip.classList.add("active");
});

priceSlider.addEventListener("input", () => {
  priceLabel.textContent = "₹" + parseFloat(priceSlider.value).toFixed(0);
});

resetFilterBtn?.addEventListener("click", () => {
  filterChipGroup.querySelectorAll(".filter-chip").forEach((chip) => {
    chip.classList.toggle("active", chip.dataset.category === "all");
  });
  priceSlider.value = String(catalogMaxPrice);
  priceLabel.textContent = "₹" + catalogMaxPrice;
  if (panelSortSelect) panelSortSelect.value = "featured";
  if (panelInstockToggle) panelInstockToggle.checked = false;

  window.bookShelfStore?.setCatalogFilters({
    category: "all",
    maxPrice: null,
    sort: "featured",
    inStock: false
  });
  closeAllPanels();
});

applyFilterBtn.addEventListener("click", () => {
  const selectedChip = filterChipGroup.querySelector(".filter-chip.active");
  const selectedCategory = selectedChip ? selectedChip.dataset.category : "all";
  const sliderVal = parseFloat(priceSlider.value);
  const maxPrice = sliderVal >= catalogMaxPrice ? null : sliderVal;
  const sort = panelSortSelect ? panelSortSelect.value : "featured";
  const inStock = panelInstockToggle ? panelInstockToggle.checked : false;

  window.bookShelfStore?.setCatalogFilters({
    category: selectedCategory,
    maxPrice,
    sort,
    inStock
  });

  closeAllPanels();
  document.getElementById("catalog").scrollIntoView({ behavior: "smooth" });
});

// ─── CART TAB ────────────────────────────────────────────────────

bnavCart.addEventListener("click", () => {
  closeAllPanels();
  setActiveTab(bnavCart);
  openCart();

  const resetToHome = () => setActiveTab(bnavHome);
  document.getElementById("close-cart")?.addEventListener("click", resetToHome, { once: true });
  document.getElementById("cart-backdrop")?.addEventListener("click", resetToHome, { once: true });
});

// ─── ACCOUNT TAB & AUTH SESSION ──────────────────────────────────

const ACCOUNT_KEY = "pageturn_account";
const AUTH_STORAGE_KEY = "bookshelf_auth";

function loadAccount() {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNT_KEY)) || {};
  } catch {
    return {};
  }
}

function saveAccount(data) {
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(data));
}

function loadAuth() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY)) || null;
  } catch {
    return null;
  }
}

function setUserButtonContent(el, username) {
  el.innerHTML = "";
  const img = document.createElement("img");
  img.src = "images/logos/profile-icon.png";
  img.alt = "";
  img.className = "header-user-icon";
  const span = document.createElement("span");
  span.textContent = username;
  el.append(img, span);
}

function updateAuthUI() {
  const auth = loadAuth();
  const user = auth?.user || null;

  if (headerAuthBtn) {
    if (user) {
      setUserButtonContent(headerAuthBtn, user.username);
      headerAuthBtn.href = "#account";
    } else {
      headerAuthBtn.textContent = "Login";
      headerAuthBtn.href = "auth.html";
    }
  }

  if (sidebarAuthLink) {
    if (user) {
      setUserButtonContent(sidebarAuthLink, user.username);
      sidebarAuthLink.href = "#account";
    } else {
      sidebarAuthLink.textContent = "🔐 Login / Sign Up";
      sidebarAuthLink.href = "auth.html";
    }
  }
}

headerAuthBtn?.addEventListener("click", (e) => {
  if (loadAuth()?.user) {
    e.preventDefault();
    bnavAccount.click();
  }
});

sidebarAuthLink?.addEventListener("click", (e) => {
  if (loadAuth()?.user) {
    e.preventDefault();
    if (typeof closeSidebar === "function") closeSidebar();
    bnavAccount.click();
  }
});

function switchAccountSubTab(tabName) {
  activeAccountSubTab = tabName;
  accountTabs?.querySelectorAll(".account-tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.accTab === tabName);
  });
  if (accountOrdersList) accountOrdersList.hidden = tabName !== "orders";
  if (accountWishlistList) accountWishlistList.hidden = tabName !== "wishlist";

  if (tabName === "orders") {
    renderAccountOrders();
  } else {
    renderAccountWishlist();
  }
}

accountTabs?.addEventListener("click", (e) => {
  const btn = e.target.closest(".account-tab-btn");
  if (!btn) return;
  switchAccountSubTab(btn.dataset.accTab);
});

async function renderAccountOrders() {
  if (!accountOrdersList) return;
  const auth = loadAuth();
  if (!auth?.token) {
    accountOrdersList.innerHTML =
      '<p class="account-empty-msg">Sign in to view your order history, or track a guest order below.</p>';
    const guestTrackBtn = document.createElement("button");
    guestTrackBtn.type = "button";
    guestTrackBtn.className = "account-wish-btn";
    guestTrackBtn.style.alignSelf = "center";
    guestTrackBtn.textContent = "📦 Track Order & Payment";
    guestTrackBtn.addEventListener("click", () => {
      closeAllPanels();
      window.bookShelfStore?.openTrackOrderModal();
    });
    accountOrdersList.appendChild(guestTrackBtn);
    return;
  }

  accountOrdersList.innerHTML = '<p class="account-empty-msg">Loading your orders…</p>';
  try {
    const res = await fetch("/api/orders/my", {
      headers: { Authorization: `Bearer ${auth.token}` }
    });
    if (!res.ok) throw new Error("Failed to load orders");
    const orders = await res.json();

    accountOrdersList.innerHTML = "";
    if (orders.length === 0) {
      accountOrdersList.innerHTML =
        '<p class="account-empty-msg">You have not placed any orders yet.</p>';
      return;
    }

    orders.forEach((order) => {
      const card = document.createElement("div");
      card.className = "account-order-card";

      const top = document.createElement("div");
      top.className = "account-order-top";

      const idSpan = document.createElement("span");
      idSpan.className = "account-order-id";
      idSpan.textContent = `Order #${order.id} · ₹${Math.round(order.total)}`;

      const statusSpan = document.createElement("span");
      const statusLower = (order.orderStatus || "Placed").toLowerCase();
      statusSpan.className = `account-order-badge ${statusLower}`;
      statusSpan.textContent = order.orderStatus || "Placed";

      top.append(idSpan, statusSpan);

      const itemsP = document.createElement("p");
      itemsP.className = "account-order-items";
      itemsP.textContent = order.items.map((i) => `${i.title} × ${i.quantity}`).join(", ");

      const bottom = document.createElement("div");
      bottom.className = "account-order-bottom";

      const metaSpan = document.createElement("span");
      const dateStr = new Date(order.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short"
      });
      metaSpan.textContent = `${dateStr} · ${order.paymentMethod} (${order.paymentStatus})`;

      bottom.appendChild(metaSpan);

      const orderBtns = document.createElement("div");
      orderBtns.className = "account-order-actions";

      const trackBtn = document.createElement("button");
      trackBtn.type = "button";
      trackBtn.className = "track-order-mini-btn";
      trackBtn.textContent = "Track & Payment";
      trackBtn.addEventListener("click", () => {
        closeAllPanels();
        window.bookShelfStore?.openTrackOrderModal(order);
      });
      orderBtns.appendChild(trackBtn);

      if (order.orderStatus === "Placed") {
        const cancelBtn = document.createElement("button");
        cancelBtn.type = "button";
        cancelBtn.className = "cancel-order-btn";
        cancelBtn.textContent = "Cancel Order";
        cancelBtn.addEventListener("click", async () => {
          if (!confirm(`Cancel Order #${order.id}?`)) return;
          cancelBtn.disabled = true;
          try {
            const cRes = await fetch(`/api/orders/${order.id}/cancel`, {
              method: "POST",
              headers: { Authorization: `Bearer ${auth.token}` }
            });
            const cData = await cRes.json();
            if (!cRes.ok) throw new Error(cData.error || "Could not cancel order.");
            await renderAccountOrders();
            window.bookShelfStore?.loadBooks();
          } catch (err) {
            alert(err.message);
            cancelBtn.disabled = false;
          }
        });
        orderBtns.appendChild(cancelBtn);
      }

      bottom.appendChild(orderBtns);

      card.append(top, itemsP, bottom);
      accountOrdersList.appendChild(card);
    });
  } catch {
    accountOrdersList.innerHTML =
      '<p class="account-empty-msg">Could not load order history.</p>';
  }
}

async function renderAccountWishlist() {
  if (!accountWishlistList) return;
  const auth = loadAuth();
  let wishBooks = [];

  if (auth?.token) {
    accountWishlistList.innerHTML = '<p class="account-empty-msg">Loading wishlist…</p>';
    try {
      const res = await fetch("/api/wishlist", {
        headers: { Authorization: `Bearer ${auth.token}` }
      });
      if (res.ok) {
        const data = await res.json();
        wishBooks = data.items || [];
      }
    } catch {}
  } else {
    const ids = new Set(window.bookShelfStore?.getWishlistIds() || []);
    wishBooks = (window.bookShelfStore?.getBooks() || []).filter((b) => ids.has(b.id));
  }

  accountWishlistList.innerHTML = "";
  if (wishBooks.length === 0) {
    accountWishlistList.innerHTML =
      '<p class="account-empty-msg">No books saved yet. Tap ♡ on any book to save it here.</p>';
    return;
  }

  wishBooks.forEach((book) => {
    const row = document.createElement("div");
    row.className = "account-wish-item";

    const info = document.createElement("div");
    info.className = "account-wish-info";
    const titleEl = document.createElement("strong");
    titleEl.textContent = book.title;
    const subEl = document.createElement("span");
    subEl.textContent = `${book.author} · ₹${Math.round(book.price)}`;
    info.append(titleEl, subEl);

    const actions = document.createElement("div");
    actions.className = "account-wish-actions";

    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "account-wish-btn";
    addBtn.textContent = (book.stock ?? 1) <= 0 ? "Out" : "Add";
    addBtn.disabled = (book.stock ?? 1) <= 0;
    addBtn.addEventListener("click", () => {
      if (window.bookShelfStore?.addToCart(book.id)) {
        addBtn.textContent = "Added";
        renderAccountPanel();
      }
    });

    const remBtn = document.createElement("button");
    remBtn.type = "button";
    remBtn.className = "account-wish-btn remove";
    remBtn.textContent = "✕";
    remBtn.setAttribute("aria-label", "Remove from wishlist");
    remBtn.addEventListener("click", async () => {
      await window.bookShelfStore?.toggleWishlist(book.id);
      renderAccountWishlist();
      renderAccountPanel();
    });

    actions.append(addBtn, remBtn);
    row.append(info, actions);
    accountWishlistList.appendChild(row);
  });
}

function renderAccountPanel() {
  const data = loadAccount();
  const auth = loadAuth();
  const user = auth?.user || null;

  if (user) {
    accountNameDisplay.textContent = user.username;
    accountSubDisplay.textContent = "Signed in to BookShelf Store";
    accountAuthActions.hidden = true;
    accountDetails.hidden = false;
    accountUsernameVal.textContent = user.username;
    accountEmailVal.textContent = user.email;
    accountPhoneVal.textContent = user.phone || "Not added";
  } else {
    accountNameDisplay.textContent = "Guest Reader";
    accountSubDisplay.textContent = "Login or create an account to save your details & orders";
    accountAuthActions.hidden = false;
    accountDetails.hidden = true;
  }

  const cartTotal = typeof cart !== "undefined" ? cart.reduce((s, i) => s + i.quantity, 0) : 0;
  const wishCount = window.bookShelfStore ? window.bookShelfStore.getWishlistIds().length : 0;
  accountStats.innerHTML = `
    <div class="account-stat">
      <div class="account-stat-num">${cartTotal}</div>
      <div class="account-stat-label">In Cart</div>
    </div>
    <div class="account-stat">
      <div class="account-stat-num">${wishCount}</div>
      <div class="account-stat-label">Wishlist</div>
    </div>
    <div class="account-stat">
      <div class="account-stat-num">${data.reviewsLeft || 0}</div>
      <div class="account-stat-label">Reviews Left</div>
    </div>
  `;

  switchAccountSubTab(activeAccountSubTab);
}

window.openAccountOrdersTab = function openAccountOrdersTab() {
  activeAccountSubTab = "orders";
  setActiveTab(bnavAccount);
  renderAccountPanel();
  openBottomPanel(accountPanel);
};

signoutBtn?.addEventListener("click", async () => {
  const auth = loadAuth();
  if (auth?.token) {
    try {
      await fetch("/api/auth/signout", {
        method: "POST",
        headers: { Authorization: `Bearer ${auth.token}` }
      });
    } catch {}
  }
  localStorage.removeItem(AUTH_STORAGE_KEY);
  updateAuthUI();
  window.bookShelfStore?.syncWishlistFromServer();
  renderAccountPanel();
});

(async function verifySavedAuth() {
  const auth = loadAuth();
  updateAuthUI();
  if (!auth?.token) return;
  try {
    const res = await fetch("/api/auth/me", {
      headers: { Authorization: `Bearer ${auth.token}` }
    });
    if (!res.ok) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      updateAuthUI();
      window.bookShelfStore?.syncWishlistFromServer();
      return;
    }
    const { user } = await res.json();
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ token: auth.token, user }));
    updateAuthUI();
    window.bookShelfStore?.syncWishlistFromServer();
  } catch {}
})();

bnavAccount.addEventListener("click", () => {
  if (openPanel === accountPanel) {
    closeAllPanels();
    return;
  }
  setActiveTab(bnavAccount);
  renderAccountPanel();
  openBottomPanel(accountPanel);
});

accountPanelClose.addEventListener("click", closeAllPanels);

function incrementReviewsLeft() {
  const data = loadAccount();
  data.reviewsLeft = (data.reviewsLeft || 0) + 1;
  saveAccount(data);
}
