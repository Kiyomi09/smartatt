const jwt = require("jsonwebtoken");

// Verifies the JWT sent in the Authorization header and attaches the decoded
// { id, role } payload to req.user for downstream routes to use.
const protect = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Not authorized, no token" });
  }
  try {
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

// Restricts a route to a specific role (e.g., only teachers can start a session).
const requireRole = (role) => (req, res, next) => {
  if (req.user.role !== role) {
    return res.status(403).json({ message: `Only ${role}s can perform this action` });
  }
  next();
};

module.exports = { protect, requireRole };
