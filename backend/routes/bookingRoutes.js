const express = require("express");
const controller = require("../controllers/bookingController");
const { requireAuth, requireAdmin } = require("../middleware/authMiddleware");

const router = express.Router();
router.post("/", requireAuth, controller.create);
router.get("/my", requireAuth, controller.listMine);
router.get("/", requireAuth, requireAdmin, controller.listAll);
router.put("/:id/status", requireAuth, requireAdmin, controller.updateStatus);
router.delete("/:id", requireAuth, controller.cancel);

module.exports = router;
