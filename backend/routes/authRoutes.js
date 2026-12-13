const express = require("express");
const rateLimit = require("express-rate-limit");
const { getDb } = require("../config/firebaseAdmin");
const { requireAuth } = require("../middleware/authMiddleware");
const demoAuthController = require("../controllers/demoAuthController");

const router = express.Router();
const demoAuthLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Too many sign-in attempts. Please try again in 15 minutes." }
});

async function syncProfile(req, res) {
  if (req.user.demo) {
    return res.status(403).json({ error: "Demo accounts cannot use Firebase profile synchronization." });
  }
  const name = req.body && typeof req.body.name === "string" ? req.body.name.trim() : "";
  if (req.path === "/register" && (name.length < 2 || name.length > 100)) {
    return res.status(400).json({ error: "Name must be between 2 and 100 characters." });
  }
  if (name.length > 100) return res.status(400).json({ error: "Name cannot exceed 100 characters." });

  const db = getDb();
  const userRef = db.collection("users").doc(req.user.uid);
  const existing = await userRef.get();
  const existingProfile = existing.exists ? existing.data() : {};
  const now = new Date().toISOString();
  const profile = {
    name: name || req.user.name || existingProfile.name || "",
    email: req.user.email || "",
    role: req.user.admin === true ? "admin" : "user",
    updatedAt: now
  };
  if (!existingProfile.createdAt) profile.createdAt = now;
  await userRef.set(profile, { merge: true });
  return res.json({ user: { uid: req.user.uid, ...profile } });
}

router.post("/demo/register", demoAuthLimiter, demoAuthController.register);
router.post("/demo/login", demoAuthLimiter, demoAuthController.login);
router.post("/register", requireAuth, (req, res, next) =>
  syncProfile(req, res).catch(next)
);
router.post("/login", requireAuth, (req, res, next) =>
  syncProfile(req, res).catch(next)
);

module.exports = router;
