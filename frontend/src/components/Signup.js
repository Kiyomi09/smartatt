import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api";
import Brand from "./Brand";

export default function Signup() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "student",
    rollNumber: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/signup", form);
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      navigate(data.user.role === "teacher" ? "/teacher" : "/student");
    } catch (err) {
      setError(err.response?.data?.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-center">
      <div className="viewfinder card card-sm">
        <span className="vf-tr"></span>
        <span className="vf-bl"></span>
        <Brand />
        <div className="eyebrow">Get started</div>
        <h1 className="page-title">Create an account</h1>
        <p className="page-subtitle">Choose your role — attendance flows are tailored to each.</p>

        <form onSubmit={handleSubmit}>
          <div className="field">
            <label htmlFor="name">Full name</label>
            <input
              id="name"
              className="input"
              placeholder="Jane Doe"
              value={form.name}
              onChange={update("name")}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="signup-email">Email</label>
            <input
              id="signup-email"
              className="input"
              type="email"
              placeholder="you@college.edu"
              value={form.email}
              onChange={update("email")}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="signup-password">Password</label>
            <input
              id="signup-password"
              className="input"
              type="password"
              placeholder="••••••••"
              value={form.password}
              onChange={update("password")}
              required
            />
          </div>
          <div className="field">
            <label htmlFor="role">I am a</label>
            <select id="role" className="input" value={form.role} onChange={update("role")}>
              <option value="student">Student</option>
              <option value="teacher">Teacher</option>
            </select>
          </div>
          {form.role === "student" && (
            <div className="field">
              <label htmlFor="rollNumber">Roll number</label>
              <input
                id="rollNumber"
                className="input"
                placeholder="e.g. CS21B045"
                value={form.rollNumber}
                onChange={update("rollNumber")}
              />
            </div>
          )}

          {error && <div className="alert alert-error">{error}</div>}

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Creating account…" : "Create account"}
          </button>
        </form>

        <div className="link-row">
          Already have an account? <Link to="/login">Log in</Link>
        </div>
      </div>
    </div>
  );
}
