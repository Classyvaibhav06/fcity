// frontend/src/pages/WinnersPage.jsx
// At the top of your file
import * as motion from "motion/react-client";
import React, { useState, useEffect, useContext, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Confetti from "react-confetti";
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
  const [myResult, setMyResult] = useState(null);
  const [availableDates, setAvailableDates] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  const [selectedDate, setSelectedDate] = useState(date || new Date().toISOString().split('T')[0]);
  const [totalParticipants, setTotalParticipants] = useState(0);
  const [quizDate, setQuizDate] = useState(null);
  const [resultPublished, setResultPublished] = useState(false);
  const [autoRefreshTimer, setAutoRefreshTimer] = useState(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [windowDimensions, setWindowDimensions] = useState({ width: window.innerWidth, height: window.innerHeight });
  const [confettiSource, setConfettiSource] = useState({
    x: window.innerWidth / 2,
    y: window.innerHeight / 3,
    w: 12,
    h: 12,
  });
  const trophyRef = useRef(null);

  const autoRefreshRef = useRef(null);

  // Handle window resize for confetti
  useEffect(() => {
    const handleResize = () => {
      setWindowDimensions({ width: window.innerWidth, height: window.innerHeight });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Trigger confetti on page load, bursting from behind the trophy
  useEffect(() => {
    setShowConfetti(true);
    const frame = requestAnimationFrame(() => {
      const rect = trophyRef.current?.getBoundingClientRect();
      if (rect) {
        setConfettiSource({
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
          w: 12,
          h: 12,
        });
      }
    });
    const timer = setTimeout(() => setShowConfetti(false), 4500);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, []);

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
  }, [selectedDate]);

  const loadWinners = async (dateParam) => {
    try {
      setLoading(true);
      setError(null);
      
      const endpoint = '/quiz/winners';
      const params = dateParam ? { quizDate: dateParam } : {};
      const response = await API.get(endpoint, { params });
      
      setMyResult(response.data.myResult || null);
      if (Array.isArray(response.data.availableDates)) {
        setAvailableDates(response.data.availableDates);
      }

      if (response.data.winners && response.data.winners.length > 0) {
        setWinners(response.data.winners);
        setTotalParticipants(response.data.totalParticipants || 0);
        setQuizDate(response.data.quizDate);
        setResultPublished(true);
      } else {
        setWinners([]);
        setTotalParticipants(0);
        setQuizDate(dateParam ? new Date(dateParam) : new Date());
        setResultPublished(false);
      }
    } catch (error) {
      setError("Failed to load winners data");
      setWinners([]);
      setMyResult(null);
      setResultPublished(false);
    } finally {
      setLoading(false);
    }
  };

  const handleDateChange = (e) => {
    setSelectedDate(e.target.value);
  };

  // const getPrizeAmount = (rank) => {
  //   if (rank === 1 || rank === 2) return "10,000";
  //   if (rank === 3 || rank === 4) return "5,000";
  //   if (rank === 5 || rank === 6) return "2,500";
  //   return "500";
  // };

  const getMedalEmoji = (rank) => {
    if (rank === 1) return "🥇";
    if (rank === 2) return "🥈";
    if (rank === 3) return "🥉";
    return null;
  };

  const formatDate = (dateString) => {
    if (!dateString) return new Date().toLocaleDateString();
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'Invalid Date';
      return date.toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  return (
    <>
      {/* Single refined confetti burst from behind the trophy */}
      {showConfetti && (
        <div className="premium-confetti" aria-hidden="true">
          <Confetti
            width={windowDimensions.width}
            height={windowDimensions.height}
            numberOfPieces={55}
            recycle={false}
            gravity={0.38}
            friction={0.94}
            wind={0.005}
            initialVelocityX={{ min: -5, max: 5 }}
            initialVelocityY={{ min: -10, max: -5 }}
            colors={['#FFD166', '#F6BD60', '#E63946', '#FFFFFF', '#D4AF37']}
            confettiSource={confettiSource}
            style={{ position: 'fixed', inset: 0, zIndex: 5, pointerEvents: 'none' }}
          />
        </div>
      )}

      <header className="header">
        <div className="logo">
          <img src="/imgs/logo-DME2.png" alt="Logo" />
        </div>
        <DarkModeToggle />
        <h2>{t('WINNERS')}</h2>
      </header>

      <div className="winners-container">
        <div className="winners-header">
          {/* <div className="wnr-container"> */}
          <h2>Quiz Results</h2>
          <h2>Daily Mind Education</h2>
          {/* <div className="trophy-icon" aria-label="Trophy">
            <img alt="quiz" src="https://img.icons8.com/?size=100&amp;id=cRDlJeszVWm0&amp;format=png&amp;color=000000" ></img>
          <p>Top 20 Winners - {formatDate(quizDate)}</p>
          </div> */}

<div className="confetti-area-center trophy-stage" ref={trophyRef}>
  <div className="trophy-halo" />
  <div className="trophy-rays" />

  <motion.div
    className="premium-trophy-enter"
    initial={{ opacity: 0, scale: 0.55, y: 24, rotate: -14 }}
    animate={{ opacity: 1, scale: 1, y: 0, rotate: 0 }}
    transition={{ type: 'spring', stiffness: 170, damping: 13, delay: 0.15 }}
  >
    <div className="premium-trophy">
      <svg viewBox="0 0 120 120" role="img" aria-label="Trophy">
        <defs>
          <linearGradient id="dmeGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFF3B0" />
            <stop offset="45%" stopColor="#F5C451" />
            <stop offset="100%" stopColor="#B8860B" />
          </linearGradient>
          <linearGradient id="dmeGoldDark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D4A017" />
            <stop offset="100%" stopColor="#8A5A00" />
          </linearGradient>
          <radialGradient id="dmeGlow">
            <stop offset="0%" stopColor="#FFE9A8" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#FFE9A8" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="60" cy="58" r="52" fill="url(#dmeGlow)" />
        <path d="M33 28 H24 a14 14 0 0 0 0 28 h9" fill="none" stroke="url(#dmeGoldDark)" strokeWidth="7" strokeLinecap="round" />
        <path d="M87 28 H96 a14 14 0 0 1 0 28 h-9" fill="none" stroke="url(#dmeGoldDark)" strokeWidth="7" strokeLinecap="round" />
        <path d="M36 24 h48 v22 c0 17-10 28-24 28S36 63 36 46Z" fill="url(#dmeGold)" stroke="#8A5A00" strokeWidth="2" />
        <path d="M42 30 h36 v14 c0 11-7 19-18 19S42 55 42 44Z" fill="rgba(255,255,255,0.18)" />
        <rect x="55" y="73" width="10" height="14" rx="3" fill="url(#dmeGoldDark)" />
        <rect x="42" y="86" width="36" height="8" rx="4" fill="url(#dmeGold)" />
        <rect x="36" y="94" width="48" height="8" rx="4" fill="url(#dmeGoldDark)" />
        <path d="M60 8 l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5Z" fill="#FFF3B0" />
        <circle cx="24" cy="16" r="2.5" fill="#FFE9A8" />
        <circle cx="98" cy="20" r="2" fill="#FFE9A8" />
      </svg>
    </div>
  </motion.div>

  <motion.p
    className="trophy-caption"
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: 0.55, duration: 0.5 }}
  >
    {t('top20Winners')} - {formatDate(quizDate)}
  </motion.p>
</div>


          {/* <p>Total 50 Questions Answered</p> */}
          <h3>Congratulations To The Winners!</h3>

<div className="credits-wrapper">
  <div className="credits-scroll">
    {[
      "Pramod Kumar - 25 (5 min 48 sec)",
      "Gulshan Singh Rajput - 25 (5 min 50 sec)",
      "Suman Kumar - 25 (6 min 02 sec)",
      "Suraj Kumar - 25 (6 min 02 sec)",
      "Rajesh Maraiya - 25 (6 min 02 sec)",
      "Monam Kumari - 25 (6 min 02 sec)"
    ].map((name, i) => (
      <motion.div
        key={i}
        className="winnerr"
        initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ delay: 0.6 + i * 0.09, duration: 0.45 }}
      >
        {name}
      </motion.div>
    ))}

    {/* duplicate list for seamless loop */}
    {[
      "Pramod Kumar - 25 (5 min 48 sec)",
      "Gulshan Singh Rajput - 25 (5 min 50 sec)",
      "Suman Kumar - 25 (6 min 02 sec)",
      "Suraj Kumar - 25 (6 min 02 sec)",
      "Rajesh Maraiya - 25 (6 min 02 sec)",
      "Monam Kumari - 25 (6 min 02 sec)"
    ].map((name, i) => (
      <motion.div
        key={"dup_" + i}
        className="winnerr"
        initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
        transition={{ delay: 1.15 + i * 0.09, duration: 0.45 }}
      >
        {name}
      </motion.div>
    ))}
  </div>
</div>


          {/* </div> */}
          
          {/* Date Selector */}
          <div style={{ margin: '20px 0' }}>
            <label htmlFor="date-select" style={{ marginRight: '10px', fontWeight: 'bold' }}>
              Select Date:
            </label>
            <input
              id="date-select"
              type="date"
              value={selectedDate}
              onChange={handleDateChange}
              max={new Date().toISOString().split('T')[0]}
              style={{
                padding: '8px',
                borderRadius: '5px',
                border: '1px solid #ddd',
                fontSize: '16px'
              }}
            />
          </div>

          {/* Past Quiz Switcher Pills */}
          {availableDates.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px', marginBottom: '16px' }}>
              {availableDates.map((item) => (
                <button
                  key={item.quizDate}
                  type="button"
                  onClick={() => setSelectedDate(item.quizDate)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '18px',
                    border: selectedDate === item.quizDate ? '2px solid #660000' : '1px solid #ccc',
                    backgroundColor: selectedDate === item.quizDate ? '#660000' : '#fff',
                    color: selectedDate === item.quizDate ? '#fff' : '#333',
                    cursor: 'pointer',
                    fontSize: '13px',
                    fontWeight: selectedDate === item.quizDate ? 'bold' : 'normal'
                  }}
                >
                  {item.quizDate}
                </button>
              ))}
            </div>
          )}

          {/* Personal Result Card for Paid Users Outside Top 20 (or Blurred Lock for Unpaid) */}
          {myResult && myResult.paid && !myResult.inTop20 && (
            <div style={{
              backgroundColor: '#fff8e1',
              border: '2px solid #f5b301',
              borderRadius: '14px',
              padding: '16px',
              marginBottom: '20px',
              textAlign: 'center'
            }}>
              <h4 style={{ margin: '0 0 8px', color: '#660000' }}>Your Quiz Result</h4>
              <div style={{ fontSize: '24px', color: '#f5b301', marginBottom: '6px' }}>
                {'★'.repeat(myResult.stars || 0)}
                <span style={{ color: '#ccc' }}>{'☆'.repeat(5 - (myResult.stars || 0))}</span>
              </div>
              <p style={{ margin: '4px 0', fontWeight: 'bold', color: '#333' }}>
                Rank #{myResult.rank || 'N/A'} • Score: {myResult.score} • {myResult.stars} / 5 Stars
              </p>
              <p style={{ margin: 0, fontSize: '12px', color: '#666' }}>
                (Top 20 are displayed in the leaderboard below)
              </p>
            </div>
          )}

          {myResult && myResult.locked && (
            <div style={{
              position: 'relative',
              overflow: 'hidden',
              border: '1px solid #ddd',
              borderRadius: '14px',
              padding: '20px',
              marginBottom: '20px',
              textAlign: 'center'
            }}>
              <div style={{ filter: 'blur(8px)', userSelect: 'none', pointerEvents: 'none' }}>
                <div style={{ fontSize: '24px', color: '#f5b301' }}>★★★★☆</div>
                <p style={{ fontWeight: 'bold', margin: '6px 0' }}>You scored 4 out of 5 stars</p>
              </div>
              <div style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(255,255,255,0.5)'
              }}>
                <span style={{ fontSize: '28px' }}>🔒</span>
                <span style={{ fontWeight: 'bold', fontSize: '14px', color: '#222' }}>
                  Unpaid Attempt — Scorecard Locked
                </span>
              </div>
            </div>
          )}

          {totalParticipants > 0 && (
            <div style={{ 
              backgroundColor: '#f8f9fa', 
              padding: '15px', 
              borderRadius: '50px',
              marginBottom: '20px',
              textAlign: 'center',
              border: 'double 4px',
              color: 'lightgray',
            }}>
              <p style={{ margin: 0, fontSize: '18px', fontWeight: 'bold', color: 'rgb(0 123 255)' }}>
                Total Participants: {totalParticipants}
              </p>
            </div>
          )}
        </div>

        {loading ? (
          <div className="loading" style={{ textAlign: 'center', padding: '40px' }}>
            <div style={{ fontSize: '18px' }}>⌛️{t('loading')}...</div>
          </div>
        ) : error ? (
          <div style={{ textAlign: 'center', padding: '40px', color: '#dc3545' }}>
            <h3>{t('error')}</h3>
            <p>{error}</p>
            <button 
              onClick={() => loadWinners(selectedDate)}
              style={{
                padding: '10px 20px',
                backgroundColor: '#007bff',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer'
              }}
            >
              Try Again
            </button>
          </div>
        ) : winners.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <h3>⏳ Yet Results Not Published...</h3>
            <p>Results For {formatDate(quizDate)} Will Be Available After The Quiz Ends.</p>
            {selectedDate === new Date().toISOString().split('T')[0] && (
              <p style={{ color: '#666', fontSize: '14px' }}>Automatic Refreshing Please wait...</p>
            )}
            <p>Select From A Different Date Or Wait For The Results.</p>
          </div>
        ) : (
//           <div className="winners-list">
//             {winners.map((winner, index) => (
//               <div 
//                 key={index} 
//                 className={`winner-card ${winner.rank <= 3 ? 'top-three' : ''}`}
//                 style={{
//                   display: 'flex',
//                   alignItems: 'center',
//                   padding: '15px',
//                   margin: '10px 0',
//                   backgroundColor: winner.rank <= 3 ? '#ffffffff' : '#fff',
//                   border: winner.rank <= 3 ? '2px solid #ffffffff' : '1px solid #ffffffff',
//                   borderRadius: '10px',
//                   boxShadow: winner.rank <= 3 ? '0 4px 8px rgba(0, 0, 0, 0.1)' : '0 2px 4px rgba(0, 0, 0, 0.05)'
//                 }}
//               >

//                 <div className="rank" style={{ marginRight: '20px', minWidth: '60px' }}>
//                   {winner.rank <= 3 ? (
//                     <span className="medal" style={{ fontSize: '30px' }}>
//                       {getMedalEmoji(winner.rank)}
//                     </span>
//                   ) : (
//                     <span 
//                       className="rank-number" 
//                       style={{ 
//                         fontSize: '24px', 
//                         fontWeight: 'bold',
//                         color: '#6c757d'
//                       }}
//                     >
//                       #{winner.rank}
//                     </span>
//                   )}
//                 </div>
                
//                 <div className="winner-info" style={{ flex: 1 }}>
//                   <div style={{ display: 'flex', alignItems: 'center', marginBottom: '5px',  }}>
//                     {winner.user.profileImage ? (
//                       <img 
//                         src={`http://localhost:5000/images/${winner.user.profileImage}`}
//                         alt="Profile"
//                         style={{
//                           width: '40px',
//                           height: '40px',
//                           borderRadius: '50%',
//                           marginRight: '10px',
//                           objectFit: 'cover'
//                         }}
//                         onError={(e) => {
//                           e.target.style.display = 'none';
//                         }}
//                       />
//                     ) : (
//                       <div 
//                         style={{
//                           width: '40px',
//                           height: '40px',
//                           borderRadius: '50%',
//                           backgroundColor: '#007bff',
//                           color: 'white',
//                           display: 'flex',
//                           alignItems: 'center',
//                           justifyContent: 'center',
//                           marginRight: '10px',
//                           fontSize: '16px',
//                           fontWeight: 'bold'
//                         }}
//                       >
//                         {winner.user.fullName?.charAt(0)?.toUpperCase() || winner.user.username?.charAt(0)?.toUpperCase() || 'U'}
//                       </div>
//                     )}
//                     {/* <h3 style={{ margin: 0, fontSize: '18px' }}>
//                       {winner.user.fullName || winner.user.username || 'Anonymous'}
//                       </h3> */}
//                     {/* <h3 className={winner.rank === 1 ? "shimmer" : ""} style={{ margin: 0, fontSize: '18px' }}>
//   {winner.user.fullName || winner.user.username || 'Anonymous'}
  
//   {winner.rank === 1 && <span className="badge gold">GOLD</span>}
//   {winner.rank === 2 && <span className="badge silver">SILVER</span>}
//   {winner.rank === 3 && <span className="badge bronze">BRONZE</span>}
//   </h3> */}

//   {winner.rank === 1 && <span className="crown">👑</span>}
// <h3 className={winner.rank === 1 ? "shimmer" : ""} style={{ margin: 0, fontSize: '13px', position: 'relative' }}>

//   {winner.user.fullName || winner.user.username || 'Anonymous'}
//   {winner.rank === 1 && <span className="badge gold">WINNER</span>}
//   {winner.rank === 2 && <span className="badge silver">WINNER</span>}
//   {winner.rank === 3 && <span className="badge bronze">WINNER</span>}

// </h3>

//                   </div>
                  
//                   <div style={{ display: 'flex', gap: '2px', fontSize: '14px', color: '#6c757d' }}>
//                     <span>Score: <strong>{winner.score}</strong></span>
//                     <span>Correct: <strong>{winner.correctAnswers}/{winner.totalQuestions}</strong></span>
//                     <span>Accuracy: <strong>{winner.accuracy}%</strong></span>
//                     <span>Time: <strong>{Math.floor(winner.timeSpent / 60)}m {winner.timeSpent % 60}s</strong></span>
//                   </div>
//                 </div>
                
//               </div>
//             ))}
//           </div>
<div className="winners-list">
  {winners.map((winner, index) => (
    <motion.div
      key={index}
      className={`winner-card ${winner.rank <= 3 ? 'top-three' : ''}`}
      whileHover={{ scale: 1.02, boxShadow: "0 8px 16px rgba(0,0,0,0.2)" }}
      whileTap={{ scale: 0.98 }}
      style={{
        display: 'flex',
        alignItems: 'center',
        padding: '15px',
        margin: '10px 0',
        backgroundColor: winner.rank <= 3 ? '#ffffffff' : '#fff',
        border: winner.rank <= 3 ? '2px solid #ffffffff' : '1px solid #ffffffff',
        borderRadius: '10px',
        boxShadow: winner.rank <= 3 ? '0 4px 8px rgba(0, 0, 0, 0.1)' : '0 2px 4px rgba(0, 0, 0, 0.05)',
        cursor: 'pointer',
      }}
      tabIndex={0}
      onClick={() => {
        if (winner.user && winner.user._id) {
          navigate(`/user/${winner.user._id}/blogs`);
        } else {
        }
      }}
    >
      {/* The rest of your winner content stays the same */}
      <div className="rank" style={{ marginRight: '20px', minWidth: '60px' }}>
        {winner.rank <= 3 ? (
          <span className="medal" style={{ fontSize: '30px' }}>
            {getMedalEmoji(winner.rank)}
          </span>
        ) : (
          <span 
            className="rank-number" 
            style={{ fontSize: '24px', fontWeight: 'bold', color: '#6c757d' }}
          >
            #{winner.rank}
          </span>
        )}
      </div>

      <div className="winner-info" style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: '5px' }}>
          {winner.user.profileImage ? (
            <img 
              src={getImageURL(winner.user.profileImage)}
              alt="Profile"
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                marginRight: '10px',
                objectFit: 'cover'
              }}
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          ) : (
            <div 
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                backgroundColor: '#007bff',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: '10px',
                fontSize: '16px',
                fontWeight: 'bold'
              }}
            >
              {winner.user.fullName?.charAt(0)?.toUpperCase() || winner.user.username?.charAt(0)?.toUpperCase() || 'U'}
            </div>
          )}

          {winner.rank === 1 && <span className="crown">👑</span>}
          <h3 className={winner.rank === 1 ? "shimmer" : ""} style={{ margin: 0, fontSize: '13px', position: 'relative', flex: 1, textAlign: 'right' }}>
            {winner.user.fullName || winner.user.username || 'Anonymous'}
          </h3>
          {winner.rank === 1 && <span className="badge gold">WINNER</span>}
          {winner.rank === 2 && <span className="badge silver">WINNER</span>}
          {winner.rank === 3 && <span className="badge bronze">WINNER</span>}
        </div>
        
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', fontSize: '14px', color: '#6c757d' }}>
          <span>{t('score')}: <strong>{winner.score}</strong></span>
          <span>Correct: <strong>{winner.correctAnswers ?? winner.score ?? 0}/{winner.totalQuestions ?? 50}</strong></span>
          <span>{t('accuracy')}: <strong>{winner.accuracy}%</strong></span>
          <span>{t('time')}: <strong>{Math.floor((winner.timeSpent ?? winner.totalTimeSec ?? 0) / 60)}m {(winner.timeSpent ?? winner.totalTimeSec ?? 0) % 60}s</strong></span>
        </div>
      </div>
    </motion.div>
  ))}
</div>

        )}

        <div className="winners-footer" style={{ textAlign: 'center', marginTop: '1px', padding: '20px' }}>
          <p style={{ fontSize: '11px', marginBottom: '1px' }}>🎉 Congratulations to all winners!</p>
          <p style={{ color: '#6c757d' }}>Join tomorrow's quiz for your chance to win!</p>
          
          {user && (
            <div style={{ marginTop: '20px' }}>
              <button 
                onClick={() => navigate('/quiz')}
                style={{
                  padding: '12px 24px',
                  backgroundColor: '#007bff',
                  color: 'white',
                  border: 'none',
                  borderRadius: '25px',
                  fontSize: '16px',
                  cursor: 'pointer',
                  fontWeight: 'bold'
                }}
              >
                {t('joinQuiz')}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}



