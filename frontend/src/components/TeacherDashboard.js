import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";
import QRDisplay from "./QRDisplay";
import Brand from "./Brand";
import { socket } from "../socket";
import { logout, exportRecordsToPDF } from "../utils";

function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "?";
}

export default function TeacherDashboard() {
  const [className, setClassName] = useState("");
  const [session, setSession] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);
  const navigate = useNavigate();

  const startSession = async (e) => {
    e.preventDefault();
    setError("");
    setStarting(true);
    try {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { data } = await api.post("/sessions", {
            className,
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
          setSession(data);
          setStarting(false);
        },
        async () => {
          const { data } = await api.post("/sessions", { className });
          setSession(data);
          setStarting(false);
        }
      );
    } catch (err) {
      setError(err.response?.data?.message || "Could not start session");
      setStarting(false);
    }
  };

  const endSession = async () => {
    await api.put(`/sessions/${session._id}/end`);
    setSession(null);
    setAttendance([]);
  };

  const exportAttendancePDF = () => {
    exportRecordsToPDF({
      title: `Attendance — ${session.className}`,
      columns: ["Name", "Roll No. / Email", "Time"],
      rows: attendance.map((a) => [
        a.student?.name || "",
        a.student?.rollNumber || a.student?.email || "",
        new Date(a.markedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      ]),
      fileName: `attendance-${session.className}-${new Date().toISOString().slice(0, 10)}.pdf`,
    });
  };

  useEffect(() => {
    if (!session) return;

    const fetchAttendance = async () => {
      const { data } = await api.get(`/sessions/${session._id}/attendance`);
      setAttendance(data);
    };
    fetchAttendance();

    socket.emit("session:join", session._id);

    const handleNewAttendance = (record) => {
      setAttendance((prev) => {
        if (prev.some((a) => a.student?._id === record.student?._id)) return prev;
        return [...prev, record];
      });
    };

    socket.on("attendance:new", handleNewAttendance);

    return () => {
      socket.emit("session:leave", session._id);
      socket.off("attendance:new", handleNewAttendance);
    };
  }, [session]);

  return (
    <div className="page-top">
      <div className="dash-shell">
        <div className="dash-header">
          <Brand />
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {session && <span className="stat-pill"><strong>{attendance.length}</strong> present</span>}
            <button onClick={() => logout(navigate)} className="btn btn-outline">
              Log out
            </button>
          </div>
        </div>

        {!session ? (
          <div className="viewfinder card card-md">
            <span className="vf-tr"></span>
            <span className="vf-bl"></span>
            <div className="eyebrow">Teacher dashboard</div>
            <h1 className="page-title">Start a session</h1>
            <p className="page-subtitle">
              Name the class and we'll generate a rotating QR code students can scan to check in.
            </p>
            <form onSubmit={startSession}>
              <div className="field">
                <label htmlFor="className">Class / subject name</label>
                <input
                  id="className"
                  className="input"
                  placeholder="e.g. CS301 — Networks"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  required
                />
              </div>
              {error && <div className="alert alert-error">{error}</div>}
              <button type="submit" className="btn btn-primary" disabled={starting}>
                {starting ? "Starting…" : "Start attendance session"}
              </button>
            </form>
          </div>
        ) : (
          <div className="dash-grid two-col">
            <div className="viewfinder card">
              <span className="vf-tr"></span>
              <span className="vf-bl"></span>
              <div className="eyebrow">Live session</div>
              <h2 className="page-title" style={{ fontSize: 22, marginBottom: 18 }}>
                {session.className}
              </h2>
              <QRDisplay sessionId={session._id} />
              <button
                onClick={endSession}
                className="btn btn-danger"
                style={{ marginTop: 20 }}
              >
                End session
              </button>
            </div>

            <div className="viewfinder card">
              <span className="vf-tr"></span>
              <span className="vf-bl"></span>
              <div className="eyebrow">Roster</div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
                <h2 className="page-title" style={{ fontSize: 22, marginBottom: 0 }}>
                  Present now
                </h2>
                <button
                  onClick={exportAttendancePDF}
                  className="btn btn-outline"
                  disabled={attendance.length === 0}
                >
                  Export PDF
                </button>
              </div>
              {attendance.length === 0 ? (
                <div className="roster-empty">
                  No one has scanned in yet — the list updates instantly as students check in.
                </div>
              ) : (
                <ul className="roster">
                  {attendance.map((a) => (
                    <li className="roster-item" key={a._id}>
                      <div className="roster-avatar">{initials(a.student?.name)}</div>
                      <div className="roster-info">
                        <div className="roster-name">{a.student?.name}</div>
                        <div className="roster-meta">
                          {a.student?.rollNumber || a.student?.email}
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
        )}
      </div>
    </div>
  );
}
