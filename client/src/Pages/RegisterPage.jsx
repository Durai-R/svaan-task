import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import CryptoJs from "crypto-js";
import api from "../api/api";
const encryptKey = import.meta.env.VITE_LOGIN_ENCRYPTION_KEY

const RigisterPage = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({});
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
    setError("");
    setLoading(true);
    console.log(form)
    if(form.password.length < 8){
        setError("Password must be at least 8 characters")
    }
    try {
      const encrptPass = CryptoJs.AES.encrypt(
        form.password,
        encryptKey
      ).toString();
      await api.post("/auth/signup", {
        name: form.name,
        email: form.email,
        password: encrptPass
      });
      navigate("/login")
    } catch (err) {
        console.log(err)
        setError(err.reponse?.data?.message || "Registration Faild")
    } finally{
        setLoading(false)
    }
  };

  return (
    <>
      <div className="auth-container">
        <form onSubmit={handleSubmit}>
          <h2> Create Account</h2>
          {error && <p className="error">{error}</p>}
          <input
            name="name"
            placeholder="Enter name"
            value={form.name}
            onChange={handleChange}
            required
          />
          <input
            name="email"
            placeholder="Enter email"
            type="email"
            value={form.email}
            onChange={handleChange}
            required
          />
          <input
            name="password"
            type="password"
            placeholder="Enter password"
            value={form.password}
            onChange={handleChange}
            required
          />
          <button disabled={loading}>{loading ? "Regestering..." : "Register"}</button>

          <p>Already registered? <Link to={"/login"}>Login</Link></p>
        </form>
      </div>
    </>
  );
};

export default RigisterPage;
