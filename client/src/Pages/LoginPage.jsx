import React from "react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import CryptoJS from "crypto-js";
import api from "../api/api";
const encryptKey = import.meta.env.VITE_LOGIN_ENCRYPTION_KEY
const LoginPage = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: "",
    password: ""
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const handleChange = (e) => {
    setForm((prev) => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };
  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");
    try {
      const encryptPass = CryptoJS.AES.encrypt(
        form.password,
        encryptKey
      ).toString();

      const response = await api.post("auth/login", {
        email: form.email,
        password: encryptPass
      });
      console.log(response)
      localStorage.setItem("token", response.data.token);
      localStorage.setItem(
        "user",
        response.data.user
      );
      console.log("jjjjj")
      navigate("/")
    } catch (error) {
      console.log(error)
      setError(error.response.data.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="auth-container">
      <form onSubmit={handleSubmit}>
        <h2>Login</h2>
        {error && <p className="error">{error}</p>}
        <input
          name="email"
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={handleChange}
          required
        />
        <input
          name="password"
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={handleChange}
          required
        />

        <button disabled={loading}>
          {loading ? "Logging in...." : "Login"}
        </button>

        <p>
          New user? <Link to={"/register"}>Register</Link>
        </p>
      </form>
    </div>
  );
};


export default LoginPage;