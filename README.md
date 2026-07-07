# Smart Attendance System (QR Code + Real-Time Updates)

A full-stack attendance system using a **rotating QR code** (to stop screenshot/proxy attendance), optional **GPS geofencing**, and **live real-time updates** via Socket.io.

## Stack
- **Backend:** Node.js, Express, MongoDB (Mongoose), JWT auth, Socket.io
- **Frontend:** React, `qrcode.react` (generate QR), `html5-qrcode` (scan QR), `socket.io-client` (live updates)

## How it works
1. Teacher logs in and starts a session for a class.
2. A QR code is displayed on screen, encoding `{sessionId, token}`. The token rotates automatically every 8 seconds (configurable).
3. Students log in on their own phones, open the scanner, and scan the code with their camera.
4. The backend checks the token is current, optionally checks the student's GPS is within range of the classroom, and records attendance (one entry per student per session — duplicates are blocked).
5. The moment a scan succeeds, the backend pushes a live update over Socket.io. The teacher's dashboard updates instantly — no refreshing, no polling delay.

## Prerequisites
- Node.js v18 or later
- npm
- A MongoDB database — either:
  - Local: install MongoDB and run `mongod`, or
  - Free cloud option: a [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (recommended if you don't want to install MongoDB locally)
- VS Code (or any code editor)

## Setup

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
```
Open `.env` and fill in:
- `MONGO_URI` — your MongoDB connection string
- `JWT_SECRET` — any long random string

Then start it:
```bash
npm run dev
```
You should see `✅ MongoDB connected` and `🚀 Server running on port 5000`.

### 2. Frontend
In a **second terminal**:
```bash
cd frontend
npm install
npm start
```
This opens `http://localhost:3000` automatically. By default it talks to `http://localhost:5000/api` — to point elsewhere, create `frontend/.env` with:
```
REACT_APP_API_URL=http://your-backend-url/api
```

## Usage
1. Go to `http://localhost:3000/signup` and create **two accounts**: one as a teacher, one as a student (use a second browser or an incognito window for the student).
2. **Teacher:** log in → start a session → allow location access if prompted (optional) → the QR code appears.
3. **Student:** log in → go to the scanner page → allow camera access → point the camera at the QR code on the teacher's screen.
4. The teacher's "Present" list updates within a second or two of a successful scan — no manual refresh needed.

## Configuration reference (`backend/.env`)
| Variable | Purpose | Default |
|---|---|---|
| `PORT` | Backend server port | `5000` |
| `MONGO_URI` | MongoDB connection string | — (required) |
| `JWT_SECRET` | Signing key for login tokens | — (required) |
| `TOKEN_ROTATE_SECONDS` | How often the QR token refreshes | `8` |
| `GEOFENCE_RADIUS_METERS` | Max allowed distance for a valid scan | `100` |
| `FRONTEND_ORIGIN` | Allowed CORS origin for the frontend | `*` |

## Notes for production
- Set `FRONTEND_ORIGIN` to your actual deployed frontend URL (not `*`) before going live.
- Deploy the backend somewhere that supports persistent WebSocket connections (Render, Railway, Fly.io — not every static host does).
- Deploy the frontend somewhere with free HTTPS (Vercel, Netlify) — camera and geolocation access are blocked by browsers on plain HTTP.
- Passwords are hashed with bcrypt; JWTs expire after 12 hours — adjust in `authController.js` if needed.
