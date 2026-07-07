const { v4: uuidv4 } = require("uuid");
const Session = require("../models/Session");
const Attendance = require("../models/Attendance");

const ROTATE_SECONDS = parseInt(process.env.TOKEN_ROTATE_SECONDS || "8", 10);

// Teacher starts a new attendance session for a class
exports.startSession = async (req, res) => {
  try {
    const { className, lat, lng } = req.body;

    const session = await Session.create({
      className,
      teacher: req.user.id,
      currentToken: uuidv4(),
      tokenIssuedAt: new Date(),
      location: lat != null && lng != null ? { lat, lng } : undefined,
    });

    res.status(201).json(session);
  } catch (err) {
    res.status(500).json({ message: "Could not start session", error: err.message });
  }
};

// Teacher ends a session — no further scans will be accepted afterward
exports.endSession = async (req, res) => {
  try {
    const session = await Session.findOneAndUpdate(
      { _id: req.params.id, teacher: req.user.id },
      { isActive: false, endedAt: new Date() },
      { new: true }
    );
    if (!session) return res.status(404).json({ message: "Session not found" });
    res.json(session);
  } catch (err) {
    res.status(500).json({ message: "Could not end session", error: err.message });
  }
};

// Returns the session's current token, rotating it first if it has expired.
// Called repeatedly by the teacher's QR display to keep the code fresh.
exports.getCurrentToken = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);
    if (!session || !session.isActive) {
      return res.status(404).json({ message: "Session not active" });
    }

    const secondsSinceIssued = (Date.now() - session.tokenIssuedAt.getTime()) / 1000;

    if (secondsSinceIssued >= ROTATE_SECONDS) {
      session.currentToken = uuidv4();
      session.tokenIssuedAt = new Date();
      await session.save();
    }

    res.json({
      sessionId: session._id,
      token: session.currentToken,
      rotateSeconds: ROTATE_SECONDS,
    });
  } catch (err) {
    res.status(500).json({ message: "Could not fetch token", error: err.message });
  }
};

// Full attendance list for a session (used on initial dashboard load)
exports.getSessionAttendance = async (req, res) => {
  try {
    const records = await Attendance.find({ session: req.params.id })
      .populate("student", "name email rollNumber")
      .sort({ markedAt: 1 });
    res.json(records);
  } catch (err) {
    res.status(500).json({ message: "Could not fetch attendance", error: err.message });
  }
};

// All sessions a teacher has started, most recent first
exports.getMySessions = async (req, res) => {
  try {
    const sessions = await Session.find({ teacher: req.user.id }).sort({ createdAt: -1 });
    res.json(sessions);
  } catch (err) {
    res.status(500).json({ message: "Could not fetch sessions", error: err.message });
  }
};
