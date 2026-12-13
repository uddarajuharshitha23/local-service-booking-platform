import { auth } from "./firebase.js";
import { getDemoSession } from "./session.js";

const apiBase = window.LOCALLY_API_BASE_URL ||
  (window.location.port === "5500" ? "http://localhost:3000" : "");

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const request = { ...options, headers };
  if (request.body && typeof request.body !== "string") {
    headers.set("Content-Type", "application/json");
    request.body = JSON.stringify(request.body);
  }
  const demoSession = getDemoSession();
  if (demoSession) {
    headers.set("Authorization", `Bearer ${demoSession.token}`);
  } else if (auth?.currentUser) {
    headers.set("Authorization", `Bearer ${await auth.currentUser.getIdToken()}`);
  }

  let response;
  try {
    response = await fetch(`${apiBase}${path}`, request);
  } catch (error) {
    throw new Error("Could not reach the Local Service server. Start it with npm start and try again.");
  }
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.error || `The server returned ${response.status}.`);
  }
  return result;
}

