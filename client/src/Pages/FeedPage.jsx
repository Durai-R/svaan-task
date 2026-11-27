import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import api, { baseUrl } from "../api/api";
import Comments from "../components/Comments";

const  FeedPage = ()=> {
  const navigate = useNavigate();

  const user = localStorage.getItem("user");

  const [posts, setPosts] = useState([]);
  const [caption, setCaption] = useState("");
  const [image, setImage] = useState(null);

  const [editId, setEditId] = useState(null);
  const [openPost, setOpenPost] = useState(null);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fileKey, setFileKey] = useState(0);

  const fetchPosts = async () => {
    setLoading(true);

    try {
      const response = await api.get(`/posts?page=${page}&limit=5`);

      setPosts(response.data.posts);
      setTotalPages(response.data.totalPages);
    } catch {
      setError("Unable to fetch posts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, [page]);

  const resetForm = () => {
    setCaption("");
    setImage(null);
    setEditId(null);
    setFileKey((prev) => prev + 1);
  };

  const savePost = async (e) => {
    e.preventDefault();

    setError("");

    if (!caption.trim()) {
      setError("Caption is required");
      return;
    }

    if (!editId && !image) {
      setError("Image is required");
      return;
    }

    const formData = new FormData();

    formData.append("caption", caption);

    if (image) {
      formData.append("image", image);
    }

    setSaving(true);

    try {
      if (editId) {
        await api.put(`/posts/${editId}`, formData);
      } else {
        await api.post("/posts", formData);
      }

      resetForm();

      if (!editId && page !== 1) {
        setPage(1);
      } else {
        await fetchPosts();
      }
    } catch (error) {
      setError(error.response?.data?.message || "Unable to save post");
    } finally {
      setSaving(false);
    }
  };

  const editPost = (post) => {
    setEditId(post._id);
    setCaption(post.caption);
    setImage(null);
    setFileKey((prev) => prev + 1);

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  const deletePost = async (id) => {
    if (!window.confirm("Delete this post?")) {
      return;
    }

    try {
      await api.delete(`/posts/${id}`);

      if (openPost === id) {
        setOpenPost(null);
      }

      if (posts.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        await fetchPosts();
      }
    } catch (error) {
      setError(error.response?.data?.message || "Unable to delete post");
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    navigate("/login");
  };

  return (
    <>
      <header>
        <h2>Mini Social Feed</h2>

        <div>
          <span>{user.name}</span>
          <button onClick={logout}>Logout</button>
        </div>
      </header>

      <main className="feed-container">
        {error && <p className="error">{error}</p>}

        <form className="post-card" onSubmit={savePost}>
          <h3>{editId ? "Edit Post" : "Create Post"}</h3>

          <textarea
            placeholder="What's on your mind?"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            maxLength={500}
            required
          />

          <small>{caption.length}/500</small>

          <input
            key={fileKey}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              setImage(e.target.files[0] || null);
            }}
          />

          <button disabled={saving}>
            {saving ? "Saving..." : editId ? "Update Post" : "Publish Post"}
          </button>

          {editId && (
            <button type="button" className="secondary" onClick={resetForm}>
              Cancel
            </button>
          )}
        </form>

        {loading && <p>Loading posts...</p>}

        {!loading && posts.length === 0 && <p>No posts available</p>}

        {posts.map((post) => (
          <article className="post-card" key={post._id}>
            <div className="post-header">
              <strong>{post.author.name}</strong>

              <small>{new Date(post.createdAt).toLocaleString()}</small>
            </div>

            <p>{post.caption}</p>

            <img
              className="post-image"
              src={`${baseUrl}${post.imageUrl}`}
              alt="User post"
            />

            <div className="actions">
              <button
                onClick={() =>
                  setOpenPost(openPost === post._id ? null : post._id)
                }
              >
                {openPost === post._id ? "Hide Comments" : "View Comments"}
              </button>

              {post.author._id === user.id && (
                <>
                  <button onClick={() => editPost(post)}>Edit</button>

                  <button
                    className="danger"
                    onClick={() => deletePost(post._id)}
                  >
                    Delete
                  </button>
                </>
              )}
            </div>

            {openPost === post._id && (
              <Comments key={post._id} postId={post._id} user={user} />
            )}
          </article>
        ))}

        <div className="pagination">
          <button
            disabled={page === 1}
            onClick={() => {
              setOpenPost(null);
              setPage((prev) => prev - 1);
            }}
          >
            Previous
          </button>

          <span>
            Page {page} of {Math.max(totalPages, 1)}
          </span>

          <button
            disabled={page >= totalPages}
            onClick={() => {
              setOpenPost(null);
              setPage((prev) => prev + 1);
            }}
          >
            Next
          </button>
        </div>
      </main>
    </>
  );
}

export default FeedPage;
