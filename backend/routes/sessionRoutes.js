const express = require("express");
const router = express.Router();
const { protect, requireRole } = require("../middleware/auth");
const {
  startSession,
  endSession,
  getCurrentToken,
  getSessionAttendance,
  getMySessions,
} = require("../controllers/sessionController");

router.post("/", protect, requireRole("teacher"), startSession);
router.get("/mine", protect, requireRole("teacher"), getMySessions);
router.put("/:id/end", protect, requireRole("teacher"), endSession);
router.get("/:id/token", protect, getCurrentToken);
router.get("/:id/attendance", protect, requireRole("teacher"), getSessionAttendance);

module.exports = router;
