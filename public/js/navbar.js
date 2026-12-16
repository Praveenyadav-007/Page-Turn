/**
 * navbar.js — Hamburger menu, sidebar drawer, top nav bar behaviour
 * Loads BEFORE bottom-nav.js so it sets up the DOM handlers first.
 */

// ─── Elements ────────────────────────────────────────────────────
const hamburgerBtn   = document.getElementById("hamburger-btn");
const sidebar        = document.getElementById("sidebar");
const sidebarOverlay = document.getElementById("sidebar-overlay");
const sidebarClose   = document.getElementById("sidebar-close");
const sidebarSearchInput = document.getElementById("sidebar-search-input");

const topNavLinks    = document.querySelectorAll(".top-nav-link[data-category]");
const topNavDropdown = document.querySelector(".top-nav-dropdown");
const dropdownTrigger = document.querySelector(".dropdown-trigger");
const dropdownItems  = document.querySelectorAll(".dropdown-item");

const sidebarCatLinks  = document.querySelectorAll(".sidebar-link[data-category]");
const sidebarOpenCart    = document.getElementById("sidebar-open-cart");
const sidebarOpenAccount = document.getElementById("sidebar-open-account");

// Keep sidebar cart count in sync
function syncSidebarCartCount() {
  const main = document.getElementById("cart-count");
  const side = document.getElementById("sidebar-cart-count");
  if (main && side) side.textContent = main.textContent;
}
// Watch the main cart-count badge
const sideObserver = new MutationObserver(syncSidebarCartCount);
const mainCartCount = document.getElementById("cart-count");
if (mainCartCount) {
  sideObserver.observe(mainCartCount, { childList: true, characterData: true, subtree: true });
}
syncSidebarCartCount();

// ─── Sidebar open / close ─────────────────────────────────────────
function openSidebar() {
  sidebar.classList.add("open");
  sidebarOverlay.classList.add("show");
  hamburgerBtn.classList.add("open");
  hamburgerBtn.setAttribute("aria-expanded", "true");
  document.body.style.overflow = "hidden";
}

function closeSidebar() {
  sidebar.classList.remove("open");
  sidebarOverlay.classList.remove("show");
  hamburgerBtn.classList.remove("open");
  hamburgerBtn.setAttribute("aria-expanded", "false");
  document.body.style.overflow = "";
}

hamburgerBtn.addEventListener("click", () => {
  if (sidebar.classList.contains("open")) {
    closeSidebar();
  } else {
    openSidebar();
  }
});

sidebarClose.addEventListener("click", closeSidebar);
sidebarOverlay.addEventListener("click", closeSidebar);

// Close sidebar on Escape
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && sidebar.classList.contains("open")) {
    closeSidebar();
  }
});

// ─── Sidebar search — mirrors the main search bar ─────────────────
sidebarSearchInput.addEventListener("input", (e) => {
  const mainSearch = document.getElementById("search-input");
  if (mainSearch) {
    mainSearch.value = e.target.value;
    mainSearch.dispatchEvent(new Event("input", { bubbles: true }));
  }
  closeSidebar();
  document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
});

// ─── Sidebar category links ───────────────────────────────────────
function activateCategoryInSidebar(category) {
  sidebarCatLinks.forEach((link) => {
    link.classList.toggle("active-cat", link.dataset.category === category);
  });
}

sidebarCatLinks.forEach((link) => {
  link.addEventListener("click", () => {
    const cat = link.dataset.category;
    // Trigger the main catalog filter buttons
    const mainBtn = document.querySelector(`#category-filters button[data-category="${cat}"]`);
    if (mainBtn) mainBtn.click();
    activateCategoryInSidebar(cat);
    closeSidebar();
    document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
  });
});

// Sidebar quick links for cart / account panels
if (sidebarOpenCart) {
  sidebarOpenCart.addEventListener("click", () => {
    closeSidebar();
    // Trigger the bnav cart button (bottom-nav.js exposes the openCart fn from app.js)
    if (typeof openCart === "function") openCart();
  });
}
if (sidebarOpenAccount) {
  sidebarOpenAccount.addEventListener("click", () => {
    closeSidebar();
    document.getElementById("bnav-account")?.click();
  });
}

// ─── Top nav bar: category links ─────────────────────────────────
function setTopNavActive(category) {
  topNavLinks.forEach((link) => {
    const isHome = link.dataset.category === "all" && link.textContent.includes("Home");
    link.classList.toggle(
      "active",
      link.dataset.category === category || (category === "all" && isHome)
    );
  });
}

topNavLinks.forEach((link) => {
  link.addEventListener("click", (e) => {
    e.preventDefault();
    const cat = link.dataset.category;
    const mainBtn = document.querySelector(`#category-filters button[data-category="${cat}"]`);
    if (mainBtn) mainBtn.click();
    setTopNavActive(cat);
    activateCategoryInSidebar(cat);
    document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
  });
});

// Logo → go home and reset
document.getElementById("logo-home")?.addEventListener("click", (e) => {
  e.preventDefault();
  const allBtn = document.querySelector("#category-filters button[data-category='all']");
  if (allBtn) allBtn.click();
  setTopNavActive("all");
  activateCategoryInSidebar("all");
  window.scrollTo({ top: 0, behavior: "smooth" });
});

// ─── Top nav dropdown (Books ▾) ───────────────────────────────────
dropdownTrigger?.addEventListener("click", (e) => {
  e.stopPropagation();
  topNavDropdown.classList.toggle("open");
});

// Close dropdown when clicking outside
document.addEventListener("click", (e) => {
  if (!topNavDropdown?.contains(e.target)) {
    topNavDropdown?.classList.remove("open");
  }
});

dropdownItems.forEach((item) => {
  item.addEventListener("click", () => {
    const cat = item.dataset.category;
    const mainBtn = document.querySelector(`#category-filters button[data-category="${cat}"]`);
    if (mainBtn) mainBtn.click();
    setTopNavActive(cat);
    activateCategoryInSidebar(cat);
    topNavDropdown.classList.remove("open");
    document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" });
  });
});

// Keep top nav active state in sync when category buttons in catalog are clicked
document.getElementById("category-filters")?.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-category]");
  if (btn) {
    setTopNavActive(btn.dataset.category);
    activateCategoryInSidebar(btn.dataset.category);
  }
});

// Deals & Offers and Track Order buttons
document.getElementById("topnav-deals-btn")?.addEventListener("click", () => {
  document.getElementById("promotions-section")?.scrollIntoView({ behavior: "smooth" });
});

document.getElementById("hero-deals-btn")?.addEventListener("click", () => {
  document.getElementById("promotions-section")?.scrollIntoView({ behavior: "smooth" });
});

document.getElementById("topnav-track-btn")?.addEventListener("click", () => {
  window.bookShelfStore?.openTrackOrderModal();
});

document.getElementById("sidebar-open-track")?.addEventListener("click", () => {
  closeSidebar();
  window.bookShelfStore?.openTrackOrderModal();
});
