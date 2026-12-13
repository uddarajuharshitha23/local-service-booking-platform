import {
  auth,
  firebaseConfigured,
  signInWithEmailAndPassword,
  signOut
} from "./firebase.js";
import { apiRequest } from "./api.js";
import { clearDemoSession, setDemoSession } from "./session.js";
import { notify, setLoading } from "./script.js";

function postLoginPath() {
  const requested = new URLSearchParams(window.location.search).get("next");
  if (!requested) return "index.html";
  try {
    const target = new URL(requested, window.location.origin);
    const path = target.pathname.replace(/^\/+/, "");
    const allowedPages = ["index.html", "services.html", "booking.html", "my-bookings.html"];
    if (target.origin === window.location.origin && allowedPages.includes(path)) {
      return `${path}${target.search}${target.hash}`;
    }
  } catch (error) {
    console.warn("Ignoring an invalid post-login redirect.", error);
  }
  return "index.html";
}

function welcome(user, message, destination = postLoginPath()) {
  const firstName = (user.name || user.displayName || user.username || user.email || "there")
    .split(/[\s@]/)[0];
  sessionStorage.setItem("locallyWelcomeMessage", `${message}. Welcome, ${firstName}!`);
  window.location.href = destination;
}

const adminLoginForm = document.querySelector("#admin-login-form");
const loginForm = document.querySelector("#login-form");
const adminMode = new URLSearchParams(window.location.search).get("admin") === "1" ||
  new URLSearchParams(window.location.search).get("next") === "admin.html";
if (adminLoginForm && loginForm) {
  loginForm.hidden = adminMode;
  adminLoginForm.hidden = !adminMode;
  document.querySelector("#demo-login-note").hidden = adminMode;
  document.querySelector("#admin-login-switch").hidden = adminMode;
  document.querySelector("#admin-login-note").hidden = !adminMode;
  document.querySelector("#user-login-switch").hidden = !adminMode;
  document.querySelector("#register-link").hidden = adminMode;
}

const registerForm = document.querySelector("#register-form");
if (registerForm) {
  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(registerForm);
    const name = String(form.get("name") || "").trim();
    const username = String(form.get("username") || "").trim();
    const password = String(form.get("password") || "");
    const confirmPassword = String(form.get("confirmPassword") || "");
    const button = registerForm.querySelector("button[type=submit]");
    if (name.length < 2) return notify("Enter your full name.", "error");
    if (password.length < 8) return notify("Use a password with at least 8 characters.", "error");
    if (password !== confirmPassword) return notify("Passwords do not match.", "error");

    setLoading(button, true, "Creating account…");
    try {
      if (auth?.currentUser) await signOut(auth);
      clearDemoSession();
      const result = await apiRequest("/api/auth/demo/register", {
        method: "POST",
        body: { name, username, password, confirmPassword }
      });
      setDemoSession(result);
      welcome(result.user, "Account created");
    } catch (error) {
      notify(error.message, "error");
      setLoading(button, false);
    }
  });
}

if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(loginForm);
    const username = String(form.get("username") || "").trim();
    const password = String(form.get("password") || "");
    const rememberMe = loginForm.elements.rememberMe.checked;
    const button = loginForm.querySelector("button[type=submit]");
    setLoading(button, true, "Signing in…");
    try {
      if (auth?.currentUser) await signOut(auth);
      clearDemoSession();
      const result = await apiRequest("/api/auth/demo/login", {
        method: "POST",
        body: { username, password }
      });
      setDemoSession(result, rememberMe);
      welcome(result.user, "Signed in successfully");
    } catch (error) {
      notify(error.message, "error");
      setLoading(button, false);
    }
  });
}

if (adminLoginForm) {
  adminLoginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(adminLoginForm);
    const email = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");
    const button = adminLoginForm.querySelector("button[type=submit]");
    setLoading(button, true, "Verifying administrator…");
    try {
      if (!firebaseConfigured || !auth) {
        throw new Error("Firebase Authentication is not configured for administrator sign-in.");
      }
      clearDemoSession();
      if (auth.currentUser) await signOut(auth);
      const credential = await signInWithEmailAndPassword(auth, email, password);
      const token = await credential.user.getIdTokenResult(true);
      if (token.claims.admin !== true) {
        await signOut(auth);
        throw new Error("This Firebase account is not authorized as an administrator.");
      }
      await apiRequest("/api/auth/login", {
        method: "POST",
        body: { name: credential.user.displayName || "" }
      });
      welcome(credential.user, "Administrator signed in", "admin.html");
    } catch (error) {
      if (auth?.currentUser) {
        try {
          await signOut(auth);
        } catch (signOutError) {
          console.error("Could not clear the rejected administrator session.", signOutError);
        }
      }
      clearDemoSession();
      notify(error.message || "Administrator sign-in failed.", "error");
      setLoading(button, false);
    }
  });
}
