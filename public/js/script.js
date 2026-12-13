import { auth, firebaseConfigured, onAuthStateChanged, signOut } from "./firebase.js";
import { clearDemoSession, getCurrentUser, getDemoSession } from "./session.js";

export function notify(message, type = "success") {
  let region = document.querySelector(".toast-region");
  if (!region) {
    region = document.createElement("div");
    region.className = "toast-region";
    region.setAttribute("aria-live", "polite");
    document.body.appendChild(region);
  }
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  region.appendChild(toast);
  window.setTimeout(() => toast.remove(), 6000);
}

export function setLoading(button, loading, label = "Please wait…") {
  if (!button) return;
  if (loading) {
    button.dataset.originalText = button.textContent;
    button.textContent = label;
    button.disabled = true;
  } else {
    button.textContent = button.dataset.originalText || button.textContent;
    button.disabled = false;
  }
}

export function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  }[char]));
}

function updateNavigation(user) {
  const navigation = document.querySelector(".nav-links");
  let adminLink = document.querySelector("[data-admin-link]");
  if (user?.role === "admin" && !adminLink && navigation) {
    adminLink = document.createElement("a");
    adminLink.href = "admin.html";
    adminLink.textContent = "Admin dashboard";
    adminLink.setAttribute("data-admin-link", "");
    navigation.appendChild(adminLink);
  }
  document.querySelectorAll("[data-auth-link]").forEach((link) => {
    link.hidden = Boolean(user);
  });
  document.querySelectorAll("[data-user-link]").forEach((link) => {
    link.hidden = !user;
  });
  document.querySelectorAll("[data-user-email]").forEach((element) => {
    element.textContent = user ? (user.email || user.username || "") : "";
  });
  if (adminLink) adminLink.hidden = !user || user.role !== "admin";
}

async function refreshNavigation() {
  try {
    updateNavigation(await getCurrentUser());
  } catch (error) {
    console.error("Could not read the current user session.", error);
    updateNavigation(getDemoSession()?.user || null);
  }
}

if (auth && firebaseConfigured) {
  onAuthStateChanged(auth, refreshNavigation, (error) => {
    console.error("Firebase Authentication state could not be read.", error);
    updateNavigation(getDemoSession()?.user || null);
  });
} else {
  refreshNavigation();
}
window.addEventListener("demo-auth-changed", refreshNavigation);
window.addEventListener("storage", (event) => {
  if (event.key === "locallyDemoSession") refreshNavigation();
});

const welcomeMessage = sessionStorage.getItem("locallyWelcomeMessage");
if (welcomeMessage) {
  sessionStorage.removeItem("locallyWelcomeMessage");
  const showWelcome = () => notify(welcomeMessage);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", showWelcome, { once: true });
  } else {
    showWelcome();
  }
}

document.addEventListener("click", async (event) => {
  const navToggle = event.target.closest(".nav-toggle");
  if (navToggle) {
    const links = document.querySelector(".nav-links");
    const expanded = navToggle.getAttribute("aria-expanded") === "true";
    navToggle.setAttribute("aria-expanded", String(!expanded));
    links?.classList.toggle("nav-open", !expanded);
    return;
  }
  const logoutButton = event.target.closest("[data-logout]");
  if (!logoutButton) return;
  logoutButton.disabled = true;
  try {
    clearDemoSession();
    if (auth?.currentUser) await signOut(auth);
    window.location.href = "index.html";
  } catch (error) {
    notify(error.message || "Could not sign out.", "error");
    logoutButton.disabled = false;
  }
});

document.addEventListener("error", (event) => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement)) return;
  image.hidden = true;
  image.parentElement?.classList.add("image-fallback");
}, true);
