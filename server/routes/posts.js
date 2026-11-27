const express = require("express");
const Post = require("../models/Post");
const Comment = require("../models/Comment");
const auth = require("../middleware/auth");
const upload = require("../middleware/upload");
const router = express.Router();

router.post("/", auth, upload.single("image"), async (req, res) => {
  try {
    const { caption } = req.body;

    if (!caption?.trim() || !req.file) {
      return res.status(400).json({
        message: "Caption and image required"
      });
    }

    if (caption.length > 500) {
      return res.status(400).json({
        message: "Maximum 500 characters"
      });
    }

    const post = await Post.create({
      author: req.user.id,
      caption,
      imageUrl: `/uploads/${req.file.filename}`
    });

    await post.populate("author", "name");

    res.status(201).json(post);
  } catch (error) {
    res.status(500).json({
      message: "Unable to create post"
    });
  }
});


router.get("/", auth, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);

    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));

    const skip = (page - 1) * limit;

    const posts = await Post.find()
      .populate("author", "name")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Post.countDocuments();

    res.json({
      posts,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({
      message: "Unable to fetch posts"
    });
  }
});


router.get("/:id", auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).populate("author", "name");

    if (!post) {
      return res.status(404).json({
        message: "Post not found"
      });
    }

    res.json(post);
  } catch (error) {
    res.status(400).json({
      message: "Unable to fetch post"
    });
  }
});


router.put("/:id", auth, upload.single("image"), async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        message: "Post not found"
      });
    }

    if (post.author.toString() !== req.user.id) {
      return res.status(403).json({
        message: "Not authorized"
      });
    }

    if (req.body.caption !== undefined) {
      if (!req.body.caption.trim() || req.body.caption.length > 500) {
        return res.status(400).json({
          message: "Invalid caption"
        });
      }

      post.caption = req.body.caption;
    }

    if (req.file) {
      post.imageUrl = `/uploads/${req.file.filename}`;
    }

    await post.save();

    await post.populate("author", "name");

    res.json(post);
  } catch (error) {
    res.status(400).json({
      message: "Unable to update post"
    });
  }
});


router.delete("/:id", auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        message: "Post not found"
      });
    }

    if (post.author.toString() !== req.user.id) {
      return res.status(403).json({
        message: "Not authorized"
      });
    }

    await Comment.deleteMany({
      post: post._id
    });

    await post.deleteOne();

    res.json({
      message: "Post deleted successfully"
    });
  } catch (error) {
    res.status(400).json({
      message: "Unable to delete post"
    });
  }
});

module.exports = router;
