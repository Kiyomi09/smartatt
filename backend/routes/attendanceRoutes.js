const express = require("express");
const router = express.Router();
const { protect, requireRole } = require("../middleware/auth");
const { markAttendance, getMyAttendance } = require("../controllers/attendanceController");

router.post("/mark", protect, requireRole("student"), markAttendance);
router.get("/mine", protect, requireRole("student"), getMyAttendance);

module.exports = router;
