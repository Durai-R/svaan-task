import { useEffect, useState } from "react";
import { io } from "socket.io-client";

import api, { baseUrl } from "../api/api";

function Comments({ postId, user }) {
  const [comments, setComments] = useState([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    let active = true;

    setComments([]);

    const socket = io(baseUrl, {
      auth: {
        token: localStorage.getItem("token")
      }
    });

    const loadComments = async () => {
      try {
        const response = await api.get(`/posts/${postId}/comments`);

        if (active) {
          setComments(response.data);
        }
      } catch {
        if (active) setError("Unable to load comments");
      }
    };

    socket.on("connect", () => {
      socket.emit("post:join", { postId }, (result) => {
        if (active && result.success) {
          setConnected(true);
          loadComments();
        }
      });
    });

    socket.on("comment:created", (comment) => {
      setComments((prev) => {
        const exists = prev.some((item) => item._id === comment._id);

        if (exists) return prev;

        return [...prev, comment];
      });
    });

    socket.on("comment:deleted", (data) => {
      setComments((prev) => prev.filter((item) => item._id !== data.commentId));
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    socket.on("connect_error", () => {
      setConnected(false);
      setError("Real-time connection unavailable");
    });

    loadComments();

    return () => {
      active = false;

      socket.emit("post:leave", { postId });

      socket.disconnect();
    };
  }, [postId]);

  const addComment = async (e) => {
    e.preventDefault();

    if (!text.trim()) return;

    try {
      setError("");

      const response = await api.post(`/posts/${postId}/comments`, { text });

      setComments((prev) => {
        if (prev.some((item) => item._id === response.data._id)) {
          return prev;
        }

        return [...prev, response.data];
      });

      setText("");
    } catch (error) {
      setError(error.response?.data?.message || "Unable to add comment");
    }
  };

  const deleteComment = async (id) => {
    try {
      await api.delete(`/comments/${id}`);

      setComments((prev) => prev.filter((item) => item._id !== id));
    } catch (error) {
      setError(error.response?.data?.message || "Unable to delete comment");
    }
  };

  return (
    <div className="comments">
      <h4>Comments ({comments.length})</h4>

      <small>{connected ? "Live connected" : "Connecting..."}</small>

      {error && <p className="error">{error}</p>}

      {comments.length === 0 && <p>No comments yet</p>}

      {comments.map((comment) => (
        <div className="comment" key={comment._id}>
          <strong>{comment.author.name}</strong>

          <p>{comment.text}</p>

          <small>{new Date(comment.createdAt).toLocaleString()}</small>

          {comment.author._id === user.id && (
            <button
              className="danger"
              onClick={() => deleteComment(comment._id)}
            >
              Delete
            </button>
          )}
        </div>
      ))}

      <form onSubmit={addComment}>
        <input
          placeholder="Write a comment..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={300}
          required
        />

        <button disabled={!text.trim()}>Send</button>
      </form>
    </div>
  );
}

export default Comments;
