import { getInitialUser } from "./firebase.js";

const SESSION_KEY = "locallyDemoSession";

function dispatchSessionChange() {
  window.dispatchEvent(new Event("demo-auth-changed"));
}

export function getDemoSession() {
  for (const storage of [localStorage, sessionStorage]) {
    const stored = storage.getItem(SESSION_KEY);
    if (!stored) continue;

    let session;
    try {
      session = JSON.parse(stored);
    } catch (error) {
      console.error("Could not read the saved demo session.", error);
      storage.removeItem(SESSION_KEY);
      continue;
    }

    if (!session || typeof session.token !== "string" ||
        typeof session.expiresAt !== "number" || !session.user ||
        typeof session.user.uid !== "string" ||
        typeof session.user.username !== "string") {
      storage.removeItem(SESSION_KEY);
      continue;
    }
    if (Date.now() >= session.expiresAt) {
      clearDemoSession();
      return null;
    }
    return session;
  }
  return null;
}

export function setDemoSession(result, rememberMe = false) {
  if (!result || typeof result.token !== "string" ||
      typeof result.expiresIn !== "number" || !result.user ||
      typeof result.user.uid !== "string" ||
      typeof result.user.username !== "string" ||
      typeof result.user.name !== "string") {
    throw new Error("The server returned an invalid sign-in response.");
  }

  const session = {
    token: result.token,
    expiresAt: Date.now() + result.expiresIn * 1000,
    user: {
      uid: result.user.uid,
      name: result.user.name,
      username: result.user.username,
      role: "user",
      authType: "demo"
    }
  };
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  (rememberMe ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(session));
  dispatchSessionChange();
}

export function clearDemoSession() {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  dispatchSessionChange();
}

export async function getCurrentUser() {
  const demoSession = getDemoSession();
  if (demoSession) return demoSession.user;

  const firebaseUser = await getInitialUser();
  if (!firebaseUser) return null;
  const token = await firebaseUser.getIdTokenResult();
  return {
    uid: firebaseUser.uid,
    name: firebaseUser.displayName || firebaseUser.email || "User",
    email: firebaseUser.email || "",
    role: token.claims.admin === true ? "admin" : "user",
    authType: "firebase"
  };
}
