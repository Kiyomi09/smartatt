const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema(
  {
    className: { type: String, required: true, trim: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    // The token currently encoded in the QR code on the teacher's screen.
    // Rotated automatically every TOKEN_ROTATE_SECONDS.
    currentToken: { type: String, required: true },
    tokenIssuedAt: { type: Date, default: Date.now },

    isActive: { type: Boolean, default: true },

    // Optional — used for GPS geofencing so a scan must originate near this point.
    location: {
      lat: { type: Number },
      lng: { type: Number },
    },

    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Session", sessionSchema);
