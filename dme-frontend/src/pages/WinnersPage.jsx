// frontend/src/pages/WinnersPage.jsx
import React, { useState, useEffect, useContext, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import DarkModeToggle from "../components/DarkModeToggle";
import { AuthContext } from "../context/AuthContext";
import { useTranslation } from "../context/LanguageContext";
import API from "../utils/api";
import "../styles/global.css";
import { getImageURL } from "../utils/imageHelper";

export default function WinnersPage() {
  const { user } = useContext(AuthContext);
  const { t } = useTranslation();
  const { date } = useParams(); // Optional date parameter
  const [winners, setWinners] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const [selectedDate, setSelectedDate] = useState(date || new Date().toISOString().split("T")[0]);
  const [totalParticipants, setTotalParticipants] = useState(0);
  const [quizDate, setQuizDate] = useState(null);

  const autoRefreshRef = useRef(null);

  useEffect(() => {
    loadWinners(selectedDate);

    const today = new Date().toISOString().split("T")[0];
    if (selectedDate !== today) return;

    const timeout = setTimeout(() => {
      autoRefreshRef.current = setInterval(() => {
        loadWinners(selectedDate);
      }, 30000);
    }, 30 * 60 * 1000);

    return () => {
      clearTimeout(timeout);
      if (autoRefreshRef.current) {
        clearInterval(autoRefreshRef.current);
        autoRefreshRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDate]);

  const loadWinners = async (dateParam) => {
    try {
      setLoading(true);
      setError(null);

      const endpoint = "/quiz/winners";
      const params = dateParam ? { quizDate: dateParam } : {};
      const response = await API.get(endpoint, { params });

      if (response.data.winners && response.data.winners.length > 0) {
        setWinners(response.data.winners);
        setTotalParticipants(response.data.totalParticipants || 0);
        setQuizDate(response.data.quizDate);
      } else {
        setWinners([]);
        setTotalParticipants(0);
        setQuizDate(dateParam ? new Date(dateParam) : new Date());
      }
    } catch (err) {
      setError("Failed to load winners data");
      setWinners([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDateChange = (e) => {
    setSelectedDate(e.target.value);
  };

  const getMedalEmoji = (rank) => {
    if (rank === 1) return "🥇";
    if (rank === 2) return "🥈";
    if (rank === 3) return "🥉";
    return null;
  };

  const formatDate = (dateString) => {
    if (!dateString) return new Date().toLocaleDateString();
    try {
      const d = new Date(dateString);
      if (isNaN(d.getTime())) return "Invalid Date";
      return d.toLocaleDateString("en-IN", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    } catch (error) {
      return "Invalid Date";
    }
  };

  return (
    <>
      <header className="header">
        <div className="logo">
          <img src="/imgs/logo-DME2.png" alt="Logo" />
        </div>
        <DarkModeToggle />
        <h2>{t("WINNERS")}</h2>
      </header>

      <main className="winners-container">
        <section className="winners-hero">
          <div className="winners-trophy" aria-hidden="true">🏆</div>
          <p className="winners-eyebrow">Daily Mind Education</p>
          <h1>Quiz Results</h1>
          <p className="winners-sub">
            {t("top20Winners")} · {formatDate(quizDate)}
          </p>

          {totalParticipants > 0 && (
            <p className="winners-participants">
              <strong>{totalParticipants}</strong> participants today
            </p>
          )}

          <div className="winners-date">
            <label htmlFor="date-select">Select date</label>
            <input
              id="date-select"
              type="date"
              value={selectedDate}
              onChange={handleDateChange}
              max={new Date().toISOString().split("T")[0]}
            />
          </div>
        </section>

        {loading ? (
          <div className="winners-state">
            <div className="spinner" />
            <p>{t("loading")}…</p>
          </div>
        ) : error ? (
          <div className="winners-state">
            <div className="winners-state-icon">⚠️</div>
            <h3>{t("error")}</h3>
            <p>{error}</p>
            <button className="quiz-btn-primary" onClick={() => loadWinners(selectedDate)}>
              Try again
            </button>
          </div>
        ) : winners.length === 0 ? (
          <div className="winners-state">
            <div className="winners-state-icon">⏳</div>
            <h3>Results not published yet</h3>
            <p>Results for {formatDate(quizDate)} will be available after the quiz ends.</p>
            {selectedDate === new Date().toISOString().split("T")[0] && (
              <p className="winners-hint">Auto-refreshing — hang tight.</p>
            )}
          </div>
        ) : (
          <div className="winners-list">
            {winners.map((winner, index) => {
              const name = winner.user?.fullName || winner.user?.username || "Anonymous";
              const initial = name.charAt(0).toUpperCase();
              return (
                <div
                  key={winner._id || index}
                  className={`winner-card${winner.rank <= 3 ? ` top-${winner.rank}` : ""}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => winner.user?._id && navigate(`/user/${winner.user._id}/blogs`)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && winner.user?._id) {
                      navigate(`/user/${winner.user._id}/blogs`);
                    }
                  }}
                >
                  <div className="winner-rank">
                    {winner.rank <= 3 ? (
                      <span className="winner-medal">{getMedalEmoji(winner.rank)}</span>
                    ) : (
                      <span className="winner-rank-num">#{winner.rank}</span>
                    )}
                  </div>

                  <div className="winner-avatar">
                    {winner.user?.profileImage ? (
                      <img
                        src={getImageURL(winner.user.profileImage)}
                        alt={name}
                        onError={(e) => {
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    ) : (
                      <span>{initial}</span>
                    )}
                  </div>

                  <div className="winner-body">
                    <div className="winner-name-row">
                      <h3>{name}</h3>
                      {winner.rank <= 3 && (
                        <span className={`winner-badge rank-${winner.rank}`}>Winner</span>
                      )}
                    </div>
                    <div className="winner-stats">
                      <span><strong>{winner.score}</strong> pts</span>
                      <span><strong>{winner.correctAnswers}/{winner.totalQuestions}</strong> correct</span>
                      <span><strong>{winner.accuracy}%</strong> accuracy</span>
                      <span>
                        <strong>
                          {Math.floor((winner.timeSpent || 0) / 60)}m {(winner.timeSpent || 0) % 60}s
                        </strong>{" "}
                        time
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="winners-footer">
          <p>🎉 Congratulations to all winners!</p>
          <p className="winners-hint">Join tomorrow's quiz for your chance to win.</p>
          {user && (
            <button className="quiz-btn-primary" onClick={() => navigate("/quiz")}>
              {t("joinQuiz")}
            </button>
          )}
        </div>
      </main>
    </>
  );
}
