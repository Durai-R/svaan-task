const express = require("express");
const Comment = require("../models/Comment");
const Post = require("../models/Post");
const auth = require("../middleware/auth");
const router = express.Router();

router.post("/posts/:id/comments", auth, async (req, res) => {
  try {
    const { text } = req.body;
    const postId = req.params.id;

    if (typeof text !== "string" || !text.trim() || text.length > 300) {
      return res.status(400).json({
        message: "Comment must be 1 to 300 characters"
      });
    }

    const post = await Post.findById(postId);

    if (!post) {
      return res.status(404).json({
        message: "Post not found"
      });
    }

    const comment = await Comment.create({
      post: postId,
      author: req.user.id,
      text
    });

    await comment.populate("author", "name");

    const io = req.app.get("io");

    io.to(postId).emit("comment:created", comment);

    res.status(201).json(comment);
  } catch (error) {
    res.status(400).json({
      message: "Unable to add comment"
    });
  }
});

router.get("/posts/:id/comments", auth, async (req, res) => {
  try {
    const comments = await Comment.find({
      post: req.params.id
    })
      .populate("author", "name")
      .sort({ createdAt: 1 });

    res.json(comments);
  } catch (error) {
    res.status(400).json({
      message: "Unable to fetch comments"
    });
  }
});

router.delete("/comments/:id", auth, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({
        message: "Comment not found"
      });
    }

    if (comment.author.toString() !== req.user.id) {
      return res.status(403).json({
        message: "Not authorized"
      });
    }

    const postId = comment.post.toString();
    const commentId = comment._id.toString();

    await comment.deleteOne();

    const io = req.app.get("io");

    io.to(postId).emit("comment:deleted", {
      postId,
      commentId
    });

    res.json({
      message: "Comment deleted"
    });
  } catch (error) {
    res.status(400).json({
      message: "Unable to delete comment"
    });
  }
});

module.exports = router;
