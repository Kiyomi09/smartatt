const Session = require("../models/Session");
const Attendance = require("../models/Attendance");
const { distanceInMeters } = require("../utils/geo");

const GEOFENCE_RADIUS = parseInt(process.env.GEOFENCE_RADIUS_METERS || "100", 10);

// Student scans the QR and submits { sessionId, token, lat, lng }
exports.markAttendance = async (req, res) => {
  try {
    const { sessionId, token, lat, lng } = req.body;
    const studentId = req.user.id;

    const session = await Session.findById(sessionId);
    if (!session || !session.isActive) {
      return res.status(400).json({ message: "This session is no longer active" });
    }

    // 1. The token must match the CURRENT one — rejects stale/screenshotted QR codes.
    if (session.currentToken !== token) {
      return res.status(400).json({
        message: "QR code has expired. Please scan the latest code on screen.",
      });
    }

    // 2. Optional GPS geofence check.
    if (session.location && session.location.lat != null && lat != null && lng != null) {
      const dist = distanceInMeters(session.location.lat, session.location.lng, lat, lng);
      if (dist > GEOFENCE_RADIUS) {
        return res.status(400).json({
          message: `You appear to be outside the classroom (${Math.round(dist)}m away).`,
        });
      }
    }

    // 3. Prevent duplicate marking (the DB's unique index is the final safety net).
    const existing = await Attendance.findOne({ session: sessionId, student: studentId });
    if (existing) {
      return res.status(400).json({ message: "Attendance already marked for this session" });
    }

    const record = await Attendance.create({
      session: sessionId,
      student: studentId,
      location: lat != null && lng != null ? { lat, lng } : undefined,
    });

    // Populate student details so the dashboard can render the name immediately.
    await record.populate("student", "name email rollNumber");

    // Push a live update to every teacher dashboard watching this session —
    // this is what makes the "Present" list update instantly, with no polling.
    const io = req.app.get("io");
    if (io) {
      io.to(`session:${sessionId}`).emit("attendance:new", record);
    }

    res.status(201).json({ message: "Attendance marked successfully", record });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ message: "Attendance already marked for this session" });
    }
    res.status(500).json({ message: "Could not mark attendance", error: err.message });
  }
};

// A student's own attendance history across all sessions
exports.getMyAttendance = async (req, res) => {
  try {
    const records = await Attendance.find({ student: req.user.id })
      .populate("session", "className startedAt")
      .sort({ markedAt: -1 });
    res.json(records);
  } catch (err) {
    res.status(500).json({ message: "Could not fetch attendance", error: err.message });
  }
};
