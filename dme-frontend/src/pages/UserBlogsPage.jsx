// // frontend/src/pages/UserBlogsPage.jsx
// frontend/src/pages/UserBlogsPage.jsx
import React, { useEffect, useState, useContext, useCallback } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import API from "../utils/api";
import { AuthContext } from "../context/AuthContext";
import { useTranslation } from "../context/LanguageContext";
import BottomNavBar from "../components/BottomNavBar";
import ProfileDrawer from "../components/ProfileDrawer";
import DarkModeToggle from "../components/DarkModeToggle";
import "../styles/global.css";
import { getImageURL } from "../utils/imageHelper";

dayjs.extend(relativeTime);

export default function UserBlogsPage() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const highlightBlogId = searchParams.get("highlight");

  const { user } = useContext(AuthContext);
  const { t } = useTranslation();
  const [blogs, setBlogs] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [blogUser, setBlogUser] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("recent");
  // Live likes state
  const [totalLikesLive, setTotalLikesLive] = useState(0);
  const [statsStarAnim, setStatsStarAnim] = useState(false);

  const totalQuizzes = quizzes.length || 0;

  const joinedDate = blogUser?.createdAt
    ? dayjs(blogUser.createdAt).format("MMM D, YYYY")
    : "Recently";

  const totalBlogs = pagination?.totalBlogs || blogs.length;

  const loadUserBlogs = useCallback(async () => {
    if (!userId || userId === 'undefined') {
      setError("No blogs yet for this user.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const { data } = await API.get(
        `/blogs/user/${userId}?page=${page}&limit=10&sort=${sortBy}`
      );

      const fetchedBlogs = Array.isArray(data.blogs) ? data.blogs : [];
      const fetchedQuizzes = Array.isArray(data.quizzes) ? data.quizzes : [];

      // STEP 1 — Auto increment views once per visit
      for (const b of fetchedBlogs) {
        const key = `viewed_${b._id}`;
        if (!localStorage.getItem(key)) {
          try {
            await API.post(`/blogs/${b._id}/view`);
            localStorage.setItem(key, "1");
          } catch (err) {
          }
        }
      }

      // STEP 2 — Map blog data
      const mappedBlogs = fetchedBlogs.map((b) => ({
        ...b,
        likesCount: b.likesCount || 0,
        liked: b.liked || false,
      }));

      setBlogs(mappedBlogs);
      setQuizzes(fetchedQuizzes);
      setBlogUser(data.user);
      setPagination(data.pagination);
    } catch (err) {
      if (err.response?.status === 404 || err.response?.status === 500) {
        setError("No blogs yet for this user.");
      } else {
        setError(err.response?.data?.message || err.message || "Failed to load user blogs");
      }
      setBlogs([]);
      setQuizzes([]);
    } finally {
      setLoading(false);
    }
  }, [userId, page, sortBy, navigate]);

  useEffect(() => {
    loadUserBlogs();
  }, [loadUserBlogs]);

  // Update totalLikesLive whenever blogs change
  useEffect(() => {
    const likes = blogs.reduce((sum, blog) => sum + (blog.likesCount || 0), 0);
    setTotalLikesLive(likes);
  }, [blogs]);

  // Highlight blog if coming from notification
  useEffect(() => {
    if (highlightBlogId && blogs.length > 0) {
      setTimeout(() => {
        const element = document.getElementById(`blog-${highlightBlogId}`);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
          element.style.background = "#fff9e6";
          element.style.border = "2px solid #ffd700";
          setTimeout(() => {
            element.style.background = "";
            element.style.border = "";
          }, 3000);
        }
        navigate(`/user/${userId}/blogs`, { replace: true });
      }, 500);
    }
  }, [highlightBlogId, blogs, userId, navigate]);

  // Live like toggle with animation
  const toggleLike = async (id) => {
    try {
      if (!user) {
        window.location.href = "/login";
        return;
      }
      const { data } = await API.post(`/blogs/${id}/like`);
      setBlogs((prev) =>
        prev.map((b) =>
          b._id === id
            ? { ...b, liked: data.liked, likesCount: data.likesCount }
            : b
        )
      );
      // Animate stats star
      setStatsStarAnim(true);
      setTimeout(() => setStatsStarAnim(false), 600);
      // Update totalLikesLive instantly
      setTotalLikesLive((prev) =>
        data.liked ? prev + 1 : prev - 1
      );
    } catch (err) {
    }
  };

  const filteredBlogs = blogs.filter(
    (b) =>
      b.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <>
      <header className="header">
        <div className="logo">
          <img src="/imgs/logo-DME2.png" alt="Logo" />
        </div>
        <DarkModeToggle />
        <h2>{t("userNotes").toUpperCase()}</h2>
      </header>

      <div className="home-container">
        {blogUser && (
          <div
            className="glass-premium-card"
            style={{
              marginBottom: "25px",
              padding: "22px",
              background: "rgba(255, 255, 255, 0.15)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              borderRadius: "18px",
              border: "1px solid rgba(255, 255, 255, 0.25)",
              boxShadow: "0 10px 35px rgba(0,0,0,0.2)",
            }}
          >
            {/* TOP ROW: Avatar + Stats */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                flexWrap: "wrap",
                alignItems: "center",
              }}
            >
              {/* Avatar & Name */}
              <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
                <div style={{ position: "relative", width: 65, height: 65 }}>
                  {blogUser.profileImage ? (
                    <img
                      src={getImageURL(blogUser.profileImage)}
                      alt={blogUser.username || blogUser.fullName}
                      style={{
                        width: "65px",
                        height: "65px",
                        borderRadius: "50%",
                        objectFit: "cover",
                      }}
                      onError={(e) => (e.target.style.display = "none")}
                    />
                  ) : (
                    <div
                      style={{
                        width: "65px",
                        height: "65px",
                        borderRadius: "50%",
                        backgroundColor: "var(--color-primary)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "26px",
                        fontWeight: "bold",
                        color: "#fff",
                      }}
                    >
                      {(blogUser.fullName || blogUser.username || "U")
                        .charAt(0)
                        .toUpperCase()}
                    </div>
                  )}
                </div>

                <div>
                  <h3 style={{ margin: 0, fontSize: "19px", color: "#fff" }}>
                    {blogUser.fullName || blogUser.username || "Unknown User"}
                  </h3>
                  <p
                    style={{
                      margin: 0,
                      color: "rgba(255,255,255,0.7)",
                      fontSize: "14px",
                    }}
                  >
                    @{blogUser.username || "user"}
                  </p>
                </div>
              </div>

              {/* Stats: Likes + Blogs */}
              <div
                style={{
                  display: "flex",
                  gap: "40px",
                  alignItems: "center",
                  marginTop: "10px",
                }}
              >
                <div style={{ textAlign: "center" }}>
                  <div
                    style={{
                      fontSize: "22px",
                      fontWeight: "700",
                      background: "linear-gradient(45deg, gold, orange)",
                      WebkitBackgroundClip: "text",
                      WebkitTextFillColor: "transparent",
                      transition: "transform 0.3s",
                      transform: statsStarAnim ? "scale(1.25) rotate(-10deg)" : "none",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <span
                      style={{
                        marginRight: "6px",
                        fontSize: "15px",
                        transition: "transform 0.3s",
                        transform: statsStarAnim ? "scale(1.5) rotate(-20deg)" : "none",
                        filter: statsStarAnim ? "drop-shadow(0 0 6px gold)" : "none",
                      }}
                      aria-label="stats-star"
                    ></span>
                    {totalLikesLive}+
                  </div>
                  <div
                    style={{
                      fontSize: "12px",
                      letterSpacing: "1px",
                      color: "rgba(255,255,255,0.7)",
                      fontWeight: "500",
                    }}
                  >
                    LIKES
                  </div>
                </div>

                <div style={{ textAlign: "center" }}>
                  <div
                    style={{
                      fontSize: "22px",
                      fontWeight: "700",
                      background: "linear-gradient(45deg, #00f5ff, #008cff)",
                      WebkitBackgroundClip: "text",
                      WebkitTextFillColor: "transparent",
                    }}
                  >
                    {totalBlogs}+
                  </div>
                  <div
                    style={{
                      fontSize: "12px",
                      letterSpacing: "1px",
                      color: "rgba(255,255,255,0.7)",
                      fontWeight: "500",
                    }}
                  >
                    BLOGS
                  </div>
                </div>
              </div>
            </div>

            {/* DIVIDER */}
            <div
              style={{
                height: "1px",
                background: "rgba(255,255,255,0.15)",
                margin: "20px 0",
              }}
            />

            {/* BOTTOM ROW: Quizzes + Joined */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-around",
                flexWrap: "wrap",
                gap: "20px",
              }}
            >
              <div style={{ textAlign: "center" }}>
                <div
                  style={{
                    fontSize: "16px",
                    fontWeight: "700",
                    color: "#ffffff",
                  }}
                >
                  {totalQuizzes}
                </div>
                <div style={{ fontSize: "12px", color: "rgba(255,255,255,0.6)" }}>
                  QUIZZES
                </div>
              </div>

              <div style={{ textAlign: "center" }}>
                <div
                  style={{
                    fontSize: "16px",
                    fontWeight: "700",
                    color: "#ffffff",
                  }}
                >
                  {joinedDate}
                </div>
                <div style={{ fontSize: "12px", color: "rgba(255,255,255,0.6)" }}>
                  JOINED
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SEARCH + POSTS */}
        <h2
          style={{
            fontSize: "15px",
            fontWeight: "bold",
            color: "var(--color-primary)",
            margin: "5px 0 15px 0",
            letterSpacing: "0.5px",
          }}
        >
          📝 {blogUser?.fullName || blogUser?.username || "User"}'s {t("notes")}
        </h2>

        <input
          id="searchBar2"
          placeholder={t("search")}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            display: "block",
            width: "100%",
            maxWidth: "400px",
            margin: "0 auto 14px auto",
            padding: "10px 15px",
            fontSize: "16px",
            border: "1px solid gainsboro",
            borderRadius: "30px",
            outline: "none",
          }}
        />

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: "8px",
            margin: "0 auto 24px auto",
            flexWrap: "wrap",
          }}
        >
          {[
            { value: "recent", label: "Recent" },
            { value: "popular", label: "Popular" },
            { value: "oldest", label: "Oldest" },
          ].map((opt) => {
            const active = sortBy === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setSortBy(opt.value);
                  setPage(1);
                }}
                style={{
                  padding: "7px 16px",
                  borderRadius: "20px",
                  border: active ? "1px solid var(--color-primary, #2563eb)" : "1px solid #d1d5db",
                  background: active ? "var(--color-primary, #2563eb)" : "#ffffff",
                  color: active ? "#ffffff" : "#374151",
                  fontSize: "14px",
                  fontWeight: active ? "600" : "500",
                  cursor: "pointer",
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div id="postListHome">
          {loading && <p style={{ textAlign: "center" }}>⌛️{t("loadingNotes")}</p>}
          {error && (
            <p style={{ textAlign: "center", color: "red" }}>
              {t("error")}: {error}
              {error.includes("not found") && (
                <>
                  <br />⌛️{t("redirectingToHome")}
                </>
              )}
            </p>
          )}

          {!loading &&
            !error &&
            filteredBlogs.length > 0 &&
            filteredBlogs.map((post) => (
              <div key={post._id} id={`blog-${post._id}`}>
                <PostCard post={post} onLike={() => toggleLike(post._id)} currentUser={user} />
              </div>
            ))}
        </div>

        {/* PAGINATION */}
        {pagination && pagination.totalPages > 1 && (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: "10px",
              marginTop: "20px",
            }}
          >
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={!pagination.hasPrev}
              style={{
                padding: "8px 16px",
                backgroundColor: pagination.hasPrev ? "var(--color-primary)" : "#ccc",
                color: "white",
                border: "none",
                borderRadius: "5px",
                cursor: pagination.hasPrev ? "pointer" : "not-allowed",
              }}
            >
              {t("previous")}
            </button>

            <span style={{ display: "flex", alignItems: "center" }}>
              {t("page")} {pagination.currentPage} {t("of")} {pagination.totalPages}
            </span>

            <button
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              disabled={!pagination.hasNext}
              style={{
                padding: "8px 16px",
                backgroundColor: pagination.hasNext ? "var(--color-primary)" : "#ccc",
                color: "white",
                border: "none",
                borderRadius: "5px",
                cursor: pagination.hasNext ? "pointer" : "not-allowed",
              }}
            >
              {t("next")}
            </button>
          </div>
        )}
      </div>

      <ProfileDrawer
        key={user?._id + "_" + (user?.profileImage || "no-image")}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />

      <BottomNavBar onProfileClick={() => setDrawerOpen(true)} />
    </>
  );
}

// ----------------------------------
// POSTCARD COMPONENT
// ----------------------------------
function PostCard({ post, onLike, currentUser }) {
  const [expanded, setExpanded] = useState(false);
  const [starAnim, setStarAnim] = useState(false);
  const isLong = post.content.length > 300;
  const shortContent = isLong ? post.content.slice(0, 300) + "..." : post.content;
  const timestamp = `${dayjs(post.createdAt).format("MMM D, YYYY")} • ${dayjs(
    post.createdAt
  ).fromNow()}`;

  const { t } = useTranslation();

  // Animate star on like
  const handleLike = () => {
    setStarAnim(true);
    onLike();
    setTimeout(() => setStarAnim(false), 600);
  };

  return (
    <div className="post-card" style={{ marginBottom: 16 }}>
      <div className="post-header">
        <div className="username">
          <div>
            {post.author?.fullName || post.author?.username || post.user?.fullName || post.user?.username || "Unknown"}
          </div>
          <div className="timestamp">{timestamp}</div>
        </div>
      </div>

      <div
        className="post-title"
        style={{
          fontWeight: "bold",
          marginBottom: "10px",
          fontSize: "18px",
        }}
      >
        {post.title}

        {post.pdfUrl && (
          <div className="pdf-link" style={{ marginTop: "10px" }}>
            <button
              onClick={async () => {
                if (!currentUser) {
                  window.location.href = "/login";
                  return;
                }
                try {
                  const paymentStatus = await API.get("/payments/quiz-status");
                  if (!paymentStatus.data.hasPaidEver) {
                    window.location.href = "/payment";
                    return;
                  }
                  const resp = await API.get(`/blogs/${post._id}/pdf`, { responseType: "blob" });
                  const blob = new Blob([resp.data], { type: resp.headers["content-type"] || "application/pdf" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  const safe = (post.title || "download").replace(/[^a-z0-9\-_\. ]/gi, "_").slice(0, 200);
                  a.download = `${safe}.pdf`;
                  document.body.appendChild(a);
                  a.click();
                  a.remove();
                  URL.revokeObjectURL(url);
                } catch (error) {
                  if (error.response?.status === 403) {
                    window.location.href = "/payment";
                  } else {
                  }
                }
              }}
              style={{
                color: "#007bff",
                textDecoration: "underline",
                background: "none",
                border: "none",
                cursor: "pointer",
                padding: 0,
                fontSize: "inherit",
              }}
            >
              📄 Click Here To Download PDF File
            </button>
          </div>
        )}
      </div>

      <div className={`post-content ${expanded ? "expanded" : isLong ? "collapsed" : ""}`}>
        <p className="note-preview" aria-label="note-preview">{expanded ? post.content : shortContent}</p>
        {!expanded && isLong && <div className="fade"></div>}
      </div>

      {isLong && (
        <div className="read-more" onClick={() => setExpanded((s) => !s)} style={{ cursor: "pointer" }}>
          {expanded ? "Show less" : "Read more"}
        </div>
      )}

      <div style={{ marginTop: "8px", display: "flex", alignItems: "center" }}>
        <span
          className="star-icon"
          onClick={handleLike}
          style={{
            color: post.liked ? "gold" : "gray",
            cursor: "pointer",
            fontSize: "22px",
            transition: "transform 0.3s",
            transform: starAnim ? "scale(1.5) rotate(-20deg)" : "none",
            filter: starAnim ? "drop-shadow(0 0 6px gold)" : "none",
          }}
          aria-label="post-star"
        >
          ⭐
        </span>
        <span className="star-count" style={{ marginLeft: "4px", fontSize: "18px", transition: "transform 0.3s", transform: starAnim ? "scale(1.2)" : "none", color: starAnim ? "gold" : undefined }}>{post.likesCount}</span>
        <span style={{ marginLeft: "15px", color: "#666" }}>👁{post.viewsCount || 0}</span>
      </div>
    </div>
  );
}



// import React, { useEffect, useState, useContext, useCallback } from "react";
// import { useParams, useNavigate, useSearchParams } from "react-router-dom";
// import dayjs from "dayjs";
// import relativeTime from "dayjs/plugin/relativeTime";
// import API from "../utils/api";
// import { AuthContext } from "../context/AuthContext";
// import { useTranslation } from "../context/LanguageContext";
// import BottomNavBar from "../components/BottomNavBar";
// import ProfileDrawer from "../components/ProfileDrawer";
// import DarkModeToggle from "../components/DarkModeToggle";
// import "../styles/global.css";
// import { getImageURL } from "../utils/imageHelper";

// dayjs.extend(relativeTime);

// export default function UserBlogsPage() {
//   const { userId } = useParams();
//   const navigate = useNavigate();
//   const [searchParams] = useSearchParams();
//   const highlightBlogId = searchParams.get('highlight');

//   const { user } = useContext(AuthContext);
//   const { t } = useTranslation();
//   const [blogs, setBlogs] = useState([]);
//   const [blogUser, setBlogUser] = useState(null);
//   const [drawerOpen, setDrawerOpen] = useState(false);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState(null);
//   const [page, setPage] = useState(1);
//   const [pagination, setPagination] = useState(null);
//   const [searchTerm, setSearchTerm] = useState("");
  

// const totalQuizzes =
//   blogUser?.quizHistory?.length ||
//   blogUser?.stats?.quizzes ||
//   0;

// const joinedDate = blogUser?.createdAt
//   ? dayjs(blogUser.createdAt).format("MMM D, YYYY")
//   : "Recently";

// const totalLikes = blogs.reduce(
//   (sum, blog) => sum + (blog.likesCount || 0),
//   0
// );

// const totalBlogs = pagination?.totalBlogs || blogs.length;
  
  
//   const loadUserBlogs = useCallback(async () => {
//     if (!userId) {
//       setError("Invalid user ID");
//       setLoading(false);
//       return;
//     }

//     try {
//       setLoading(true);
//       setError(null);

//       const { data } = await API.get(`/blogs/user/${userId}?page=${page}&limit=10`);

//       if (!data.blogs || !Array.isArray(data.blogs)) {
//         setBlogs([]);
//         setBlogUser(data.user || null);
//         return;
//       }

//       // STEP 1 — Update views automatically once per visit
//       // data.blogs.forEach(async (b) => {
//       //   const key = `viewed_${b._id}`;

//       //   if (!localStorage.getItem(key)) {
//       //     try {
//       //       await API.post(`/blogs/${b._id}/view`);
//       //       localStorage.setItem(key, "1");
//       //     } catch (err) {
//       //       console.log("Auto view update failed:", b._id, err);
//       //     }
//       //   }
//       // });
//       // STEP 1 — Update views automatically once per visit
// for (const b of data.blogs) {
//   const key = `viewed_${b._id}`;

//   if (!localStorage.getItem(key)) {
//     try {
//       await API.post(`/blogs/${b._id}/view`);
//       localStorage.setItem(key, "1");
//     } catch (err) {
//       console.log("Auto view update failed:", b._id, err);
//     }
//   }
// }

//       // STEP 2 — Map blog data
//       const mapped = data.blogs.map((b) => ({
//         ...b,
//         likesCount: b.likesCount || 0,
//         liked: b.liked || false,
//       }));

//       setBlogs(mapped);
//       setBlogUser(data.user);
//       setPagination(data.pagination);

//     } catch (err) {
//       setError(err.response?.data?.message || err.message || "Failed to load user blogs");
//       setBlogs([]);

//       if (err.response?.status === 404) {
//         setTimeout(() => navigate("/home"), 2000);
//       }
//     } finally {
//       setLoading(false);
//     }
//   }, [userId, page, sortBy, navigate]);

//   useEffect(() => {
//     loadUserBlogs();
//   }, [loadUserBlogs]);

//   // Scroll to highlighted blog when navigating from notification
//   useEffect(() => {
//     if (highlightBlogId && blogs.length > 0) {
//       setTimeout(() => {
//         const element = document.getElementById(`blog-${highlightBlogId}`);
//         if (element) {
//           element.scrollIntoView({ behavior: 'smooth', block: 'center' });
//           element.style.background = '#fff9e6';
//           element.style.border = '2px solid #ffd700';
//           setTimeout(() => {
//             element.style.background = '';
//             element.style.border = '';
//           }, 3000);
//         }
//         // Remove highlight from URL
//         navigate(`/user/${userId}/blogs`, { replace: true });
//       }, 500);
//     }
//   }, [highlightBlogId, blogs, userId, navigate]);

//   const toggleLike = async (id) => {
//     try {
//       if (!user) {
//         window.location.href = "/login";
//         return;
//       }

//       const { data } = await API.post(`/blogs/${id}/like`);

//       setBlogs((prev) =>
//         prev.map((b) =>
//           b._id === id
//             ? {
//                 ...b,
//                 liked: data.liked,
//                 likesCount: data.likesCount,
//               }
//             : b
//         )
//       );
//     } catch (err) {
//       console.error("Like toggle error:", err);
//     }
//   };

//   const filteredBlogs = blogs.filter(
//     (b) =>
//       b.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
//       b.content.toLowerCase().includes(searchTerm.toLowerCase())
//   );

//   return (
//     <>
//       <header className="header">
//         <div className="logo">
//           <img src="/imgs/logo-DME2.png" alt="Logo" />
//         </div>
//         <DarkModeToggle />
//         <h2>{t('userNotes').toUpperCase()}</h2>
//       </header>

// <div className="home-container">
//  {blogUser && (
//   <div
//     className="glass-premium-card"
//     style={{
//       marginBottom: "25px",
//       padding: "22px",
//       background: "rgba(255, 255, 255, 0.15)",
//       backdropFilter: "blur(12px)",
//       WebkitBackdropFilter: "blur(12px)",
//       borderRadius: "18px",
//       border: "1px solid rgba(255, 255, 255, 0.25)",
//       boxShadow: "0 10px 35px rgba(0,0,0,0.2)",
//     }}
//   >
//     {/* ================= TOP ROW ================= */}
//     <div
//       style={{
//         display: "flex",
//         justifyContent: "space-between",
//         flexWrap: "wrap",
//         alignItems: "center",
//       }}
//     >
//       {/* LEFT SIDE (Avatar + Name) */}
//       <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
//         <div style={{ position: "relative", width: 65, height: 65 }}>
//           <img
//             src={getImageURL(blogUser.profileImage)}
//             alt={blogUser.username || blogUser.fullName}
//             style={{
//               width: "65px",
//               height: "65px",
//               borderRadius: "50%",
//               objectFit: "cover",
//               display: blogUser.profileImage ? "block" : "none",
//             }}
//             onError={(e) => (e.target.style.display = "none")}
//           />

//           {!blogUser.profileImage && (
//             <div
//               style={{
//                 width: "65px",
//                 height: "65px",
//                 borderRadius: "50%",
//                 backgroundColor: "var(--color-primary)",
//                 display: "flex",
//                 alignItems: "center",
//                 justifyContent: "center",
//                 fontSize: "26px",
//                 fontWeight: "bold",
//                 color: "#fff",
//               }}
//             >
//               {(blogUser.fullName || blogUser.username || "U")
//                 .charAt(0)
//                 .toUpperCase()}
//             </div>
//           )}
//         </div>

//         <div>
//           <h3 style={{ margin: 0, fontSize: "19px", color: "#fff" }}>
//             {blogUser.fullName || blogUser.username || "Unknown User"}
//           </h3>
//           <p style={{ margin: 0, color: "rgba(255,255,255,0.7)", fontSize: "14px" }}>
//             @{blogUser.username || "user"}
//           </p>
//         </div>
//       </div>

//       {/* RIGHT SIDE (Likes + Blogs) */}
//       <div
//         style={{
//           display: "flex",
//           gap: "40px",
//           alignItems: "center",
//           marginTop: "10px",
//         }}
//       >
//         <div style={{ textAlign: "center" }}>
//           <div
//             style={{
//               fontSize: "22px",
//               fontWeight: "700",
//               background: "linear-gradient(45deg, gold, orange)",
//               WebkitBackgroundClip: "text",
//               WebkitTextFillColor: "transparent",
//             }}
//           >
//             {totalLikes}+
//           </div>
//           <div
//             style={{
//               fontSize: "12px",
//               letterSpacing: "1px",
//               color: "rgba(255,255,255,0.7)",
//               fontWeight: "500",
//             }}
//           >
//             LIKES
//           </div>
//         </div>

//         <div style={{ textAlign: "center" }}>
//           <div
//             style={{
//               fontSize: "22px",
//               fontWeight: "700",
//               background: "linear-gradient(45deg, #00f5ff, #008cff)",
//               WebkitBackgroundClip: "text",
//               WebkitTextFillColor: "transparent",
//             }}
//           >
//             {totalBlogs}+
//           </div>
//           <div
//             style={{
//               fontSize: "12px",
//               letterSpacing: "1px",
//               color: "rgba(255,255,255,0.7)",
//               fontWeight: "500",
//             }}
//           >
//             BLOGS
//           </div>
//         </div>
//       </div>
//     </div>

//     {/* ================= DIVIDER ================= */}
//     <div
//       style={{
//         height: "1px",
//         background: "rgba(255,255,255,0.15)",
//         margin: "20px 0",
//       }}
//     />

//     {/* ================= BOTTOM ROW ================= */}
//     <div
//       style={{
//         display: "flex",
//         justifyContent: "space-around",
//         flexWrap: "wrap",
//         gap: "20px",
//       }}
//     >
//       <div style={{ textAlign: "center" }}>
//         <div
//           style={{
//             fontSize: "18px",
//             fontWeight: "700",
//             color: "#ffffff",
//           }}
//         >
//           {totalQuizzes}
//         </div>
//         <div style={{ fontSize: "12px", color: "rgba(255,255,255,0.6)" }}>
//           QUIZZES
//         </div>
//       </div>

//       <div style={{ textAlign: "center" }}>
//         <div
//           style={{
//             fontSize: "18px",
//             fontWeight: "700",
//             color: "#ffffff",
//           }}
//         >
//           {joinedDate}
//         </div>
//         <div style={{ fontSize: "12px", color: "rgba(255,255,255,0.6)" }}>
//           JOINED
//         </div>
//       </div>
//     </div>
//   </div>
// )}





//   <h2
//     style={{
//       fontSize: "15px",
//       fontWeight: "bold",
//       color: "var(--color-primary)",
//       margin: "5px 0 15px 0",
//       letterSpacing: "0.5px",
//     }}
//   >
//     📝 {blogUser?.fullName || blogUser?.username || "User"}'s {t("notes")}
//   </h2>

//         <input
//           id="searchBar2"
//           placeholder={t('search')}
//           value={searchTerm}
//           onChange={(e) => setSearchTerm(e.target.value)}
//           style={{
//             display: "block",
//             width: "100%",
//             maxWidth: "400px",
//             margin: "0 auto 25px auto",
//             padding: "10px 15px",
//             fontSize: "16px",
//             border: "1px solid gainsboro",
//             borderRadius: "30px",
//             outline: "none",
//           }}
//         />

//         <div id="postListHome">
//           {loading && <p style={{ textAlign: "center" }}>⌛️{t('loadingNotes')}</p>}
//           {error && (
//             <p style={{ textAlign: "center", color: "red" }}>
//               {t('error')}: {error}
//               {error.includes("not found") && (
//                 <>
//                   <br />⌛️{t('redirectingToHome')}
//                 </>
//               )}
//             </p>
//           )}

//           {!loading &&
//             !error &&
//             filteredBlogs.length > 0 &&
//             filteredBlogs.map((post) => (
//               <div key={post._id} id={`blog-${post._id}`}>
//                 <PostCard post={post} onLike={() => toggleLike(post._id)} currentUser={user} />
//               </div>
//             ))}
//         </div>

//         {pagination && pagination.totalPages > 1 && (
//           <div
//             style={{
//               display: "flex",
//               justifyContent: "center",
//               gap: "10px",
//               marginTop: "20px",
//             }}
//           >
//             <button
//               onClick={() => setPage((p) => Math.max(1, p - 1))}
//               disabled={!pagination.hasPrev}
//                 style={{
//                 padding: "8px 16px",
//                 backgroundColor: pagination.hasPrev ? "var(--color-primary)" : "#ccc",
//                 color: "white",
//                 border: "none",
//                 borderRadius: "5px",
//                 cursor: pagination.hasPrev ? "pointer" : "not-allowed",
//               }}
//             >
//               {t('previous')}
//             </button>

//             <span style={{ display: "flex", alignItems: "center" }}>
//               {t('page')} {pagination.currentPage} {t('of')} {pagination.totalPages}
//             </span>

//             <button
//               onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
//               disabled={!pagination.hasNext}
//                 style={{
//                 padding: "8px 16px",
//                 backgroundColor: pagination.hasNext ? "var(--color-primary)" : "#ccc",
//                 color: "white",
//                 border: "none",
//                 borderRadius: "5px",
//                 cursor: pagination.hasNext ? "pointer" : "not-allowed",
//               }}
//             >
//               {t('next')}
//             </button>
//           </div>
//         )}
//       </div>
// {/* 
//       <ProfileDrawer
//         key={user?._id || "no-user"}
//         open={drawerOpen}
//         onClose={() => setDrawerOpen(false)}
//       /> */}
//       <ProfileDrawer
//   key={user?._id + "_" + (user?.profileImage || "no-image")}
//   open={drawerOpen}
//   onClose={() => setDrawerOpen(false)}
// />


//       <BottomNavBar onProfileClick={() => setDrawerOpen(true)} />
//     </>
//   );
// }

// // ----------------------------------
// // POSTCARD COMPONENT (final version)
// // ----------------------------------
// function PostCard({ post, onLike, currentUser }) {
//   const [expanded, setExpanded] = useState(false);
//   // const [localViews, setLocalViews] = useState(post.views || 0);
  

//   const isLong = post.content.length > 300;
//   const shortContent = isLong ? post.content.slice(0, 300) + "..." : post.content;

//   const timestamp = `${dayjs(post.createdAt).format("MMM D, YYYY")} • ${dayjs(
//     post.createdAt
//   ).fromNow()}`;

//   return (
//     <div className="post-card" style={{ marginBottom: 16 }}>
//       <div className="post-header">
//         <div className="username">
//           <div>
//             {post.author?.fullName ||
//               post.author?.username ||
//               post.user?.fullName ||
//               post.user?.username ||
//               "Unknown"}
//           </div>
//           <div className="timestamp">{timestamp}</div>
//         </div>
//       </div>

//       <div
//         className="post-title"
//         style={{
//           fontWeight: "bold",
//           marginBottom: "10px",
//           fontSize: "18px",
//         }}
//       >
//         {post.title}

//         {post.pdfUrl && (
//           <div className="pdf-link" style={{ marginTop: "10px" }}>
//             <button
//               onClick={async () => {
//                 if (!currentUser) {
//                   window.location.href = "/login";
//                   return;
//                 }
//                 try {
//                   const paymentStatus = await API.get("/payments/quiz-status");
//                   if (!paymentStatus.data.hasPaidEver) {
//                     window.location.href = "/payment";
//                     return;
//                   }
//                     // Request PDF from backend (backend proxies Cloudinary) and download blob
//                     const resp = await API.get(`/blogs/${post._id}/pdf`, { responseType: 'blob' });
//                     const blob = new Blob([resp.data], { type: resp.headers['content-type'] || 'application/pdf' });
//                     const url = URL.createObjectURL(blob);
//                     const a = document.createElement('a');
//                     a.href = url;
//                     // Use a safe filename from title
//                     const safe = (post.title || 'download').replace(/[^a-z0-9\-_\. ]/gi, '_').slice(0,200);
//                     a.download = `${safe}.pdf`;
//                     document.body.appendChild(a);
//                     a.click();
//                     a.remove();
//                     URL.revokeObjectURL(url);
//                 } catch (error) {
//                   console.error("PDF download check error:", error);
//                   if (error.response?.status === 403) {
//                     window.location.href = "/payment";
//                   } else {
//                   }
//                 }
//               }}
//               style={{
//                 color: "#007bff",
//                 textDecoration: "underline",
//                 background: "none",
//                 border: "none",
//                 cursor: "pointer",
//                 padding: 0,
//                 fontSize: "inherit"
//               }}
//             >
//               📄 Click Here To Download PDF File
//             </button>
//           </div>
//         )}
//       </div>

//       <div className={`post-content ${expanded ? "expanded" : isLong ? "collapsed" : ""}`}>
//         <p className="note-preview" aria-label="note-preview">
//           {expanded ? post.content : shortContent}
//         </p>
//         {!expanded && isLong && <div className="fade"></div>}
//       </div>

//       {isLong && (
//         <div
//           className="read-more"
//           onClick={() => setExpanded((s) => !s)}
//           style={{ cursor: "pointer" }}
//         >
//           {expanded ? "Show less" : "Read more"}
//         </div>
//       )}

//       <div style={{ marginTop: "8px" }}>
//         <span
//           className="star-icon"
//           onClick={onLike}
//           style={{
//             color: post.liked ? "gold" : "gray",
//             cursor: "pointer",
//           }}
//         >
//           ⭐
//         </span>

//         <span className="star-count" style={{ marginLeft: "4px" }}>
//           {post.likesCount}
//         </span>

//         <span style={{ marginLeft: "15px", color: "#666" }}>
//           👁{post.viewsCount || 0}
//         </span>
//       </div>
//     </div>
//   );
// }


