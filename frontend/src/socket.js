import { io } from "socket.io-client";

// Derive the socket server URL from the API URL (strip the trailing /api).
const SOCKET_URL =
  (process.env.REACT_APP_API_URL || "http://localhost:5000/api").replace("/api", "");

// A single shared connection reused across the whole app.
export const socket = io(SOCKET_URL, {
  autoConnect: true,
});
