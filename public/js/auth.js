/**
 * auth.js — Handles Sign In & Sign Up forms on auth.html
 */

const AUTH_STORAGE_KEY = "bookshelf_auth";
const ACCOUNT_KEY = "pageturn_account";

const tabSignin = document.getElementById("tab-signin");
const tabSignup = document.getElementById("tab-signup");
const signinForm = document.getElementById("signin-form");
const signupForm = document.getElementById("signup-form");
const gotoSignup = document.getElementById("goto-signup");
const gotoSignin = document.getElementById("goto-signin");

const signinIdentifierEl = document.getElementById("signin-identifier");
const signinPasswordEl = document.getElementById("signin-password");
const signinErrorEl = document.getElementById("signin-error");
const signinSubmitEl = document.getElementById("signin-submit");

const signupUsernameEl = document.getElementById("signup-username");
const signupEmailEl = document.getElementById("signup-email");
const signupPhoneEl = document.getElementById("signup-phone");
const signupPasswordEl = document.getElementById("signup-password");
const signupErrorEl = document.getElementById("signup-error");
const signupSubmitEl = document.getElementById("signup-submit");

const googleSigninBtn = document.getElementById("google-signin-btn");
const googleGsiContainer = document.getElementById("google-gsi-container");
const googleModal = document.getElementById("google-modal");
const googleModalClose = document.getElementById("google-modal-close");
const googleCustomForm = document.getElementById("google-custom-form");
const googleCustomNameEl = document.getElementById("google-custom-name");
const googleCustomEmailEl = document.getElementById("google-custom-email");
const googleModalErrorEl = document.getElementById("google-modal-error");

function switchTab(mode) {
  const isSignup = mode === "signup";
  tabSignin.classList.toggle("active", !isSignup);
  tabSignup.classList.toggle("active", isSignup);
  tabSignin.setAttribute("aria-selected", String(!isSignup));
  tabSignup.setAttribute("aria-selected", String(isSignup));
  signinForm.hidden = isSignup;
  signupForm.hidden = !isSignup;
  signinErrorEl.textContent = "";
  signupErrorEl.textContent = "";
}

tabSignin.addEventListener("click", () => switchTab("signin"));
tabSignup.addEventListener("click", () => switchTab("signup"));
gotoSignup.addEventListener("click", () => switchTab("signup"));
gotoSignin.addEventListener("click", () => switchTab("signin"));

// Check URL parameter (?tab=signup) on page load
const urlTab = new URLSearchParams(window.location.search).get("tab");
if (urlTab === "signup") {
  switchTab("signup");
}

// Show/hide password toggles
document.querySelectorAll(".toggle-pw-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const input = document.getElementById(btn.dataset.target);
    if (!input) return;
    const isHidden = input.type === "password";
    input.type = isHidden ? "text" : "password";
    btn.textContent = isHidden ? "Hide" : "Show";
  });
});

function saveAuthSession(data) {
  localStorage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({ token: data.token, user: data.user })
  );
  // Also sync display profile used by Account panel
  let existingAccount = {};
  try {
    existingAccount = JSON.parse(localStorage.getItem(ACCOUNT_KEY)) || {};
  } catch {}
  localStorage.setItem(
    ACCOUNT_KEY,
    JSON.stringify({
      ...existingAccount,
      name: data.user.username,
      email: data.user.email,
      phone: data.user.phone
    })
  );
}

// Sign In submit
signinForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  signinErrorEl.textContent = "";
  signinErrorEl.className = "auth-message error";

  const identifier = signinIdentifierEl.value.trim();
  const password = signinPasswordEl.value;

  if (!identifier || !password) {
    signinErrorEl.textContent = "Please enter your email or phone number, and password.";
    return;
  }

  signinSubmitEl.disabled = true;
  signinSubmitEl.textContent = "Logging in...";

  try {
    const res = await fetch("/api/auth/signin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Login failed.");

    saveAuthSession(data);
    signinErrorEl.className = "auth-message success";
    signinErrorEl.textContent = `Welcome back, ${data.user.username}! Redirecting...`;
    setTimeout(() => {
      window.location.href = "/";
    }, 500);
  } catch (err) {
    signinErrorEl.textContent = err.message;
  } finally {
    signinSubmitEl.disabled = false;
    signinSubmitEl.textContent = "Login";
  }
});

// Sign Up submit
signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  signupErrorEl.textContent = "";
  signupErrorEl.className = "auth-message error";

  const username = signupUsernameEl.value.trim();
  const email = signupEmailEl.value.trim();
  const phone = signupPhoneEl.value.trim();
  const password = signupPasswordEl.value;

  if (username.length < 2) {
    signupErrorEl.textContent = "Username must be at least 2 characters.";
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    signupErrorEl.textContent = "Please enter a valid email address.";
    return;
  }
  const digits = phone.replace(/[^0-9]/g, "");
  if (digits.length < 10 || digits.length > 15) {
    signupErrorEl.textContent = "Please enter a valid phone number (10 to 15 digits).";
    return;
  }
  if (password.length < 6) {
    signupErrorEl.textContent = "Password must be at least 6 characters.";
    return;
  }

  signupSubmitEl.disabled = true;
  signupSubmitEl.textContent = "Creating Account...";

  try {
    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email, phone, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not create account.");

    saveAuthSession(data);
    signupErrorEl.className = "auth-message success";
    signupErrorEl.textContent = `Account created! Welcome, ${data.user.username}. Redirecting...`;
    setTimeout(() => {
      window.location.href = "/";
    }, 500);
  } catch (err) {
    signupErrorEl.textContent = err.message;
  } finally {
    signupSubmitEl.disabled = false;
    signupSubmitEl.textContent = "Create Account";
  }
});

// ─── CONTINUE WITH GOOGLE ────────────────────────────────────────

async function completeGoogleLogin(payload) {
  const res = await fetch("/api/auth/google", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Google sign-in failed.");
  saveAuthSession(data);
  window.location.href = "/";
}

function openGoogleDemoModal() {
  googleModalErrorEl.textContent = "";
  googleModal.hidden = false;
}

function closeGoogleDemoModal() {
  googleModal.hidden = true;
}

googleModalClose?.addEventListener("click", closeGoogleDemoModal);
googleModal?.addEventListener("click", (e) => {
  if (e.target === googleModal) closeGoogleDemoModal();
});

// Quick one-click demo Google accounts
document.querySelectorAll(".google-account-item").forEach((btn) => {
  btn.addEventListener("click", async () => {
    try {
      await completeGoogleLogin({
        demoName: btn.dataset.name,
        demoEmail: btn.dataset.email
      });
    } catch (err) {
      googleModalErrorEl.textContent = err.message;
    }
  });
});

// Custom Google email in demo chooser
googleCustomForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  googleModalErrorEl.textContent = "";
  const demoName = googleCustomNameEl.value.trim();
  const demoEmail = googleCustomEmailEl.value.trim();

  if (demoName.length < 2) {
    googleModalErrorEl.textContent = "Please enter your name.";
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(demoEmail)) {
    googleModalErrorEl.textContent = "Please enter a valid email address.";
    return;
  }

  try {
    await completeGoogleLogin({ demoName, demoEmail });
  } catch (err) {
    googleModalErrorEl.textContent = err.message;
  }
});

// Check whether live Google OAuth (GOOGLE_CLIENT_ID) is configured
(async function initGoogleAuth() {
  let googleClientId = "";
  try {
    const res = await fetch("/api/auth/config");
    if (res.ok) {
      const cfg = await res.json();
      googleClientId = cfg.googleClientId || "";
    }
  } catch {}

  if (!googleClientId) {
    googleSigninBtn?.addEventListener("click", openGoogleDemoModal);
    return;
  }

  // Load Google Identity Services SDK when GOOGLE_CLIENT_ID is configured
  const script = document.createElement("script");
  script.src = "https://accounts.google.com/gsi/client";
  script.async = true;
  script.defer = true;
  script.onload = () => {
    if (!window.google?.accounts?.id) return;
    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: async (response) => {
        try {
          await completeGoogleLogin({ credential: response.credential });
        } catch (err) {
          signinErrorEl.textContent = err.message;
        }
      }
    });
    googleSigninBtn.hidden = true;
    googleGsiContainer.hidden = false;
    window.google.accounts.id.renderButton(googleGsiContainer, {
      theme: "outline",
      size: "large",
      text: "continue_with",
      width: 360
    });
  };
  document.head.appendChild(script);
})();
