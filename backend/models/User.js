const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true }, // stored as a bcrypt hash, never plaintext
    role: { type: String, enum: ["student", "teacher"], required: true },
    rollNumber: { type: String, trim: true }, // only relevant for students
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
