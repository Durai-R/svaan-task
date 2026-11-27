require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const http = require("http");
const jwt = require("jsonwebtoken");
const path = require("path");

const { Server } = require("socket.io");

const authRoutes = require("./routes/auth");
const postRoutes = require("./routes/posts");
const commentRoutes = require("./routes/comments");

const Post = require("./models/Post");
require('node:dns').promises.setServers(['8.8.8.8']);
const app = express();
const server = http.createServer(app);

app.use(
  cors({
    origin: [process.env.CLIENT_URL,"https://svaan-task.onrender.com"]
  })
);

app.use(express.json());

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const io = new Server(server, {
  cors: {
    origin: [process.env.CLIENT_URL,"https://svaan-task.onrender.com"],
    methods: ["GET", "POST"]
  }
});

app.set("io", io);

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error("Token required"));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    socket.user = decoded;

    next();
  } catch (error) {
    next(new Error("Invalid token"));
  }
});

io.on("connection", (socket) => {
  socket.on("post:join", async (data, callback) => {
    try {
      const postId = data?.postId;

      const post = await Post.findById(postId);

      if (!post) {
        if (callback) callback({ success: false });
        return;
      }

      socket.join(postId);

      if (callback) callback({ success: true });
    } catch {
      if (callback) callback({ success: false });
    }
  });

  socket.on("post:leave", (data) => {
    if (typeof data?.postId === "string") {
      socket.leave(data.postId);
    }
  });

  socket.on("disconnect", () => {
    console.log("Socket disconnected");
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/posts", postRoutes);
app.use("/api", commentRoutes);

app.use("/api", (req, res) => {
  res.status(404).json({
    message: "API not found"
  });
});

app.use(express.static(path.join(__dirname, "dist")));
app.get(/.*/, (req, res) => {
  res.sendFile(
    path.join(__dirname, "dist", "index.html")
  );
});
app.use((err, req, res, next) => {
  res.status(400).json({
    message: err.message
  });
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    server.listen(process.env.PORT || 5000, () => {
      console.log("Server start");
    });
  })
  .catch((err) => {
    console.log(err)
    console.error("Database connection failed");
  });
