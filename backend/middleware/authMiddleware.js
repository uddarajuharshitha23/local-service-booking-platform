const { getAuthClient } = require("../config/firebaseAdmin");
const { isDemoToken, verifyDemoToken } = require("../config/demoAuth");

async function requireAuth(req, res, next) {
  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    return res.status(401).json({ error: "Sign in to continue." });
  }

  if (isDemoToken(match[1])) {
    try {
      const claims = verifyDemoToken(match[1]);
      if (typeof claims.sub !== "string" || typeof claims.name !== "string" ||
          typeof claims.username !== "string") {
        return res.status(401).json({ error: "Your session is invalid or expired. Please sign in again." });
      }
      req.user = {
        uid: claims.sub,
        name: claims.name,
        username: claims.username,
        admin: false,
        demo: true
      };
      return next();
    } catch (error) {
      if (error.status === 503) return next(error);
      return res.status(401).json({ error: "Your session is invalid or expired. Please sign in again." });
    }
  }

  let auth;
  try {
    auth = getAuthClient();
  } catch (error) {
    return next(error);
  }

  try {
    req.user = await auth.verifyIdToken(match[1]);
    return next();
  } catch (error) {
    return res.status(401).json({ error: "Your session is invalid or expired. Please sign in again." });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.admin !== true) {
    return res.status(403).json({ error: "Administrator access is required." });
  }
  return next();
}

module.exports = { requireAuth, requireAdmin };
