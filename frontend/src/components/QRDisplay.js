import React, { useEffect, useState, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import api from "../api";

export default function QRDisplay({ sessionId }) {
  const [payload, setPayload] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const rotateSecondsRef = useRef(8);

  useEffect(() => {
    let pollTimer;
    let countdownTimer;

    const fetchToken = async () => {
      try {
        const { data } = await api.get(`/sessions/${sessionId}/token`);
        rotateSecondsRef.current = data.rotateSeconds;
        setPayload(JSON.stringify({ sessionId: data.sessionId, token: data.token }));
        setSecondsLeft(data.rotateSeconds);
      } catch (err) {
        console.error("Failed to fetch token", err);
      }
    };

    fetchToken();
    pollTimer = setInterval(fetchToken, rotateSecondsRef.current * 1000);
    countdownTimer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);

    return () => {
      clearInterval(pollTimer);
      clearInterval(countdownTimer);
    };
  }, [sessionId]);

  if (!payload) {
    return (
      <div className="qr-wrap">
        <p className="page-subtitle" style={{ margin: 0 }}>Loading QR code…</p>
      </div>
    );
  }

  return (
    <div className="qr-wrap">
      <div className="viewfinder qr-frame">
        <span className="vf-tr"></span>
        <span className="vf-bl"></span>
        <QRCodeSVG value={payload} size={220} fgColor="#090b0c" />
      </div>
      <div className="qr-countdown">
        <span className="pulse-dot"></span>
        Refreshes in {secondsLeft}s — keep this on screen
      </div>
    </div>
  );
}
