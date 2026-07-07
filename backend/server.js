require("dotenv").config();
const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");
const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const sessionRoutes = require("./routes/sessionRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => res.send("Smart Attendance System API is running"));

app.use("/api/auth", authRoutes);
app.use("/api/sessions", sessionRoutes);
app.use("/api/attendance", attendanceRoutes);

// --- Real-time layer (Socket.io) ---
// Express apps normally run on their own HTTP server under the hood.
// Here we create that server explicitly so Socket.io can attach to the SAME port.
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: process.env.FRONTEND_ORIGIN || "*" },
});

io.on("connection", (socket) => {
  // Dashboards/scanners join a "room" named after the session they care about,
  // so events are only broadcast to clients watching that specific class.
  socket.on("session:join", (sessionId) => {
    socket.join(`session:${sessionId}`);
  });

  socket.on("session:leave", (sessionId) => {
    socket.leave(`session:${sessionId}`);
  });
});

// Expose io to route controllers via req.app.get("io")
app.set("io", io);

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
});
