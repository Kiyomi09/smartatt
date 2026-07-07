import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import api from "../api";
import Brand from "./Brand";
import { logout, exportRecordsToPDF } from "../utils";

export default function StudentScanner() {
  const [status, setStatus] = useState("");
  const [statusOk, setStatusOk] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [myAttendance, setMyAttendance] = useState([]);
  const scannerRef = useRef(null);
  const hasScannedRef = useRef(false);
  const navigate = useNavigate();

  const fetchMyAttendance = async () => {
    try {
      const { data } = await api.get("/attendance/mine");
      setMyAttendance(data);
    } catch (err) {
      // silently ignore — the scanner still works without the history list
    }
  };

  useEffect(() => {
    fetchMyAttendance();
  }, []);

  const exportMyAttendancePDF = () => {
    exportRecordsToPDF({
      title: "My Attendance Record",
      columns: ["Class", "Date", "Time"],
      rows: myAttendance.map((a) => [
        a.session?.className || "",
        new Date(a.markedAt).toLocaleDateString(),
        new Date(a.markedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      ]),
      fileName: `my-attendance-${new Date().toISOString().slice(0, 10)}.pdf`,
    });
  };

  const getLocation = () =>
    new Promise((resolve) => {
      if (!navigator.geolocation) return resolve({});
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => resolve({})
      );
    });

  const submitScan = async (decodedText) => {
    if (hasScannedRef.current) return;
    hasScannedRef.current = true;

    try {
      const { sessionId, token } = JSON.parse(decodedText);
      const { lat, lng } = await getLocation();

      const { data } = await api.post("/attendance/mark", { sessionId, token, lat, lng });
      setStatusOk(true);
      setStatus(data.message);
      fetchMyAttendance();
    } catch (err) {
      setStatusOk(false);
      setStatus(err.response?.data?.message || "Invalid QR code");
    } finally {
      stopScanner();
    }
  };

  const startScanner = async () => {
    setStatus("");
    hasScannedRef.current = false;
    setScanning(true);

    const scanner = new Html5Qrcode("qr-reader");
    scannerRef.current = scanner;

    try {
      await scanner.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: 230 },
        (decodedText) => submitScan(decodedText),
        () => {}
      );
    } catch (err) {
      setStatusOk(false);
      setStatus("Could not access camera: " + err.message);
      setScanning(false);
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        await scannerRef.current.clear();
      } catch (e) {
        // scanner may already be stopped — safe to ignore
      }
    }
    setScanning(false);
  };

  useEffect(() => {
    return () => {
      stopScanner();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="page-center">
      <div className="scan-shell">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
          <Brand />
          <button onClick={() => logout(navigate)} className="btn btn-outline">
            Log out
          </button>
        </div>
        <div className="eyebrow">Student check-in</div>
        <h1 className="page-title">Scan attendance QR</h1>
        <p className="page-subtitle">Point your camera at the code on your teacher's screen.</p>

        <div className="scan-camera viewfinder">
          <span className="vf-tr"></span>
          <span className="vf-bl"></span>
          <div id="qr-reader"></div>
          {!scanning && (
            <span style={{ color: "#9b96c9", fontSize: 14 }}>Camera preview will appear here</span>
          )}
        </div>

        {!scanning ? (
          <button onClick={startScanner} className="btn btn-teal">
            Start scanning
          </button>
        ) : (
          <button onClick={stopScanner} className="btn btn-outline">
            Stop
          </button>
        )}

        {status && (
          <div className={`scan-status ${statusOk ? "ok" : "fail"}`}>{status}</div>
        )}

        <div className="viewfinder card" style={{ marginTop: 28, width: "100%" }}>
          <span className="vf-tr"></span>
          <span className="vf-bl"></span>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
            <div>
              <div className="eyebrow">My record</div>
              <h2 className="page-title" style={{ fontSize: 22, marginBottom: 0 }}>
                Attendance history
              </h2>
            </div>
            <button
              onClick={exportMyAttendancePDF}
              className="btn btn-outline"
              disabled={myAttendance.length === 0}
            >
              Export PDF
            </button>
          </div>
          {myAttendance.length === 0 ? (
            <div className="roster-empty">No attendance recorded yet.</div>
          ) : (
            <ul className="roster">
              {myAttendance.map((a) => (
                <li className="roster-item" key={a._id}>
                  <div className="roster-info">
                    <div className="roster-name">{a.session?.className || "Unknown class"}</div>
                    <div className="roster-meta">
                      {new Date(a.markedAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="roster-time">
                    {new Date(a.markedAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
