const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const CryptoJS = require("crypto-js");

const User = require("../models/User");
const auth = require("../middleware/auth");

const router = express.Router();

function decryptPassword(password) {
  const bytes = CryptoJS.AES.decrypt(
    password,
    process.env.LOGIN_ENCRYPTION_KEY
  );

  return bytes.toString(CryptoJS.enc.Utf8);
}

router.post("/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email already exists"
      });
    }

    let decryptedPassword;

    try {
      decryptedPassword = decryptPassword(password);
    } catch(error) {
    console.log(error)
      return res.status(400).json({
        message: "Invalid encrypted password"
      });
    }

    if (
      decryptedPassword.length < 6 ||
      Buffer.byteLength(decryptedPassword) > 72
    ) {
      return res.status(400).json({
        message: "Password must be 6 characters or more and at most 72 bytes"
      });
    }

    const passwordHash = await bcrypt.hash(decryptedPassword, 10);

    const user = await User.create({
      name,
      email: normalizedEmail,
      passwordHash
    });

    res.status(201).json({
      message: "Registration successful",
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    res
      .status(
        error.code === 11000
          ? 409
          : error.name === "ValidationError"
            ? 400
            : 500
      )
      .json({
        message: "Registration failed"
      });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password required"
      });
    }

    let decryptedPassword;

    try {
      decryptedPassword = decryptPassword(password);
    } catch {
      return res.status(400).json({
        message: "Invalid encrypted password"
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    }).select("+passwordHash");

    if (!user || !decryptedPassword) {
      return res.status(401).json({
        message: "Invalid credentials"
      });
    }

    const isMatch = await bcrypt.compare(decryptedPassword, user.passwordHash);

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid credentials"
      });
    }

    const token = jwt.sign(
      {
        id: user._id.toString()
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d"
      }
    );

    res.json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    res.status(500).json({
      message: "Login failed"
    });
  }
});

router.get("/me", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch user"
    });
  }
});

module.exports = router;
