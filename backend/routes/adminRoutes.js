const express = require("express");
const { getDb } = require("../config/firebaseAdmin");
const { requireAuth, requireAdmin } = require("../middleware/authMiddleware");

const router = express.Router();
const bookingStatuses = ["Pending", "Confirmed", "Completed", "Cancelled"];
const maxRecentUsers = 200;

function publicUser(doc, authType) {
  const data = doc.data();
  return {
    id: doc.id,
    name: typeof data.name === "string" ? data.name : "",
    email: typeof data.email === "string" ? data.email : "",
    username: typeof data.username === "string" ? data.username : "",
    role: authType === "demo" ? "user" : (data.role === "admin" ? "admin" : "user"),
    authType,
    createdAt: typeof data.createdAt === "string" ? data.createdAt : ""
  };
}

router.get("/summary", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const db = getDb();
    const [firebaseUsers, demoUsers, totalBookings, ...statusCounts] = await Promise.all([
      db.collection("users").count().get(),
      db.collection("demoUsers").count().get(),
      db.collection("bookings").count().get(),
      ...bookingStatuses.map((status) =>
        db.collection("bookings").where("status", "==", status).count().get()
      )
    ]);

    return res.json({
      summary: {
        totalUsers: firebaseUsers.data().count + demoUsers.data().count,
        totalBookings: totalBookings.data().count,
        bookingStatuses: Object.fromEntries(bookingStatuses.map((status, index) => [
          status,
          statusCounts[index].data().count
        ]))
      }
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/users", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const db = getDb();
    const [firebaseUsers, demoUsers] = await Promise.all([
      db.collection("users").limit(maxRecentUsers).get(),
      db.collection("demoUsers").limit(maxRecentUsers).get()
    ]);
    const users = [
      ...firebaseUsers.docs.map((doc) => publicUser(doc, "firebase")),
      ...demoUsers.docs.map((doc) => publicUser(doc, "demo"))
    ].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, maxRecentUsers);
    return res.json({ users });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
