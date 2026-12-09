// frontend/src/pages/LandingPage.jsx
import React, { useEffect, useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { useTranslation } from "../context/LanguageContext";
import DarkModeToggle from "../components/DarkModeToggle";
import BottomNavBar from "../components/BottomNavBar";
import ProfileDrawer from "../components/ProfileDrawer";
import API from "../utils/api";
import { showAlert } from "../context/AlertContext";
import { socket } from "../socket";
import "../styles/global.css";
import { requestNotificationPermission, showQuizReadyNotification, showQuizStartedNotification } from "../utils/notifications";
import { io } from "socket.io-client";
import Aurora from '@/components/reactbits/Aurora';
import SplitText from '@/components/reactbits/SplitText';
import GradientButton from '@/components/kokonutui/gradient-button';
import CardFlip from '@/components/kokonutui/card-flip';

export default function LandingPage() {
  const { user } = useContext(AuthContext);
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [quizState, setQuizState] = useState("loading");
  const [joinedCount, setJoinedCount] = useState(0);
  const [quizReady, setQuizReady] = useState(false);
  const [readyMessage, setReadyMessage] = useState("");
  const [quizClass, setQuizClass] = useState(null);
  const [eligible, setEligible] = useState(false);
  const [countdown, setCountdown] = useState({ hours: 0, minutes: 0, seconds: 0 });
  const totalStudents = 2000;

  const [hasParentalConsent, setHasParentalConsent] = useState(false); // for age 13-17

  // Listen for quiz state changes via socket
  useEffect(() => {
    // Connect socket if not connected
    if (!socket.connected) {
      socket.connect();
    }

    // Join today's quiz room
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    socket.emit('join-quiz', today);

    // Listen for quiz state changes
    const handleQuizStateChanged = (data) => {
      console.log('LandingPage: Quiz state changed:', data);
      if (data.quizDate === today) {
        setQuizState(data.toState);
      }
    };

    socket.on('quiz-state-changed', handleQuizStateChanged);

    // Initial status fetch
    const fetchInitialStatus = async () => {
      try {
        const res = await API.get('/quiz/status');
        setQuizState(res.data.state);
      } catch (error) {
        console.error('Failed to fetch initial quiz status:', error);
        setQuizState('ERROR');
      }
    };

    fetchInitialStatus();

    return () => {
      socket.off('quiz-state-changed', handleQuizStateChanged);
      socket.emit('leave-quiz', today);
    };
  }, []);

  // Check user eligibility if logged in
  useEffect(() => {
    if (!user) return;

    const checkEligibility = async () => {
      try {
        const res = await API.get('/payments/me/eligibility');
        setEligible(res.data.eligible);
      } catch (error) {
        console.error('Failed to check eligibility:', error);
      }
    };

    checkEligibility();
  }, [user]);

  // Load joined count and quiz class
  useEffect(() => {
    const loadQuizInfo = async () => {
      try {
        // Load joined count
        try {
          const countResponse = await API.get('/payments/today-paid-count');
          if (countResponse.data && typeof countResponse.data.count === 'number') {
            setJoinedCount(countResponse.data.count);
          }
        } catch (error) {
          console.warn('Failed to load joined count:', error?.response?.data?.message || error.message);
        }

        // Load quiz class if user is logged in
        if (user) {
          try {
            const quizResponse = await API.get('/quiz/today');
            if (quizResponse.data?.exists && quizResponse.data?.quiz) {
              const quizData = quizResponse.data.quiz;
              const classToShow = quizData.classGrade || user?.classGrade || 'ALL';
              setQuizClass(classToShow);
            } else {
              setQuizClass(user?.classGrade || null);
            }
          } catch (error) {
            if (error?.response?.status === 401) {
              setQuizClass(user?.classGrade || null);
            } else {
              console.warn('Failed to load quiz info:', error?.response?.data?.message || error.message);
              setQuizClass(user?.classGrade || null);
            }
          }
        } else {
          setQuizClass(null);
        }
      } catch (error) {
        console.warn('Error loading quiz info:', error);
      }
    };

    loadQuizInfo();
    const interval = setInterval(async () => {
      try {
        const response = await API.get('/payments/today-paid-count');
        if (response.data && typeof response.data.count === 'number') {
          setJoinedCount(response.data.count);
        }
      } catch (error) {
        // Silent fail
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [user]);

  // Listen for quiz ready notifications
  useEffect(() => {
    // Notification permission
    requestNotificationPermission();

    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

    const handleQuizReady = (data) => {
      if (data.quizDate === today) {
        setQuizReady(true);
        setReadyMessage(t('quizReady'));
        showQuizReadyNotification();
        setTimeout(() => setQuizReady(false), 8000);
      }
    };

    const handleQuizStarted = (data) => {
      if (data.quizDate === today) {
        setQuizState('LIVE');
        setQuizReady(false);
        showQuizStartedNotification();
      }
    };

    socket.on('quiz-ready', handleQuizReady);
    socket.on('quiz-started', handleQuizStarted);

    return () => {
      socket.off('quiz-ready', handleQuizReady);
      socket.off('quiz-started', handleQuizStarted);
    };
  }, [t]);

  // Notifications when user is logged in
  useEffect(() => {
    if (!user) return;

    // When socket is already connected we emit the user id
    if (socket.connected) {
      socket.emit('identify', user._id);
    } else {
      socket.on('connect', () => {
        socket.emit('identify', user._id);
      });
    }

    // Listen for payment success notification
    const handlePaymentSuccess = (data) => {
      if (data.userId === user._id) {
        showAlert('success', 'Payment successful! You are now eligible for today\'s quiz.');
        setEligible(true);
      }
    };
    socket.on('payment-success', handlePaymentSuccess);

    // Listen for quiz reminders
    socket.on('quiz-reminder', (data) => {
      if (data.userId === user._id) {
        showAlert('info', 'Quiz starting soon! Get ready.');
      }
    });

    return () => {
      socket.off('payment-success', handlePaymentSuccess);
      socket.off('quiz-reminder', handlePaymentSuccess);
    };
  }, [user, showAlert]);

  // Ensure socket connects and disconnects
  useEffect(() => {
    if (!socket.connected) {
      socket.connect();
    }

    socket.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason);
    });

    return () => {
      if (socket.connected) {
        socket.disconnect();
      }
    };
  }, [user]);

  // Countdown timer for upcoming quiz (8 PM IST)
  useEffect(() => {
    const calculateCountdown = () => {
      const now = new Date();
      const today = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
      
      // Calculate 8:00 PM IST
      const quizTime = new Date(today + 'T20:00:00');
      const diffMs = quizTime - now;

      if (diffMs <= 0) {
        setCountdown({ hours: 0, minutes: 0, seconds: 0 });
        return;
      }

      const totalSeconds = Math.floor(diffMs / 1000);
      const hours = Math.floor(totalSeconds / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      setCountdown({ hours, minutes, seconds });
    };

    // Calculate immediately
    calculateCountdown();

    // Update every second
    const interval = setInterval(calculateCountdown, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleJoin = async () => {
    if (!user) {
      navigate("/login");
      return;
    }

    // If already eligible, go to quiz or home based on state
    if (eligible) {
      if (quizState === 'LIVE') {
        navigate('/quiz');
      } else {
        navigate('/');
      }
      return;
    }

    // Not eligible, go to payment
    navigate('/payment');
  };

  // Load Razorpay script once
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);
    return () => document.body.removeChild(script);
  }, []);

  const isMinor = user?.age && user.age < 18;
  const requiresConsent = user?.age && user.age >= 13 && user.age < 18;

  // Helper components
  const CountdownBlock = ({ value, label }) => (
    <div className="flex flex-col items-center">
      <div className="bg-white/10 backdrop-blur-sm rounded-lg w-20 h-20 flex items-center justify-center text-3xl font-bold text-white">
        {String(value).padStart(2, '0')}
      </div>
      <div className="text-xs uppercase tracking-wider mt-2 text-white/80">{label}</div>
    </div>
  );

  const StatusBadge = ({ icon, text, label }) => (
    <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-full text-sm">
      <span>{icon}</span>
      <span className="font-medium">{text}</span>
      <span className="text-white/60 text-xs">{label}</span>
    </div>
  );

  return (
    <>
      <header className="header">
        <div className="logo">
          <img src="/imgs/logo-DME2.png" alt="Logo" />
        </div>
        <DarkModeToggle />
      </header>

      {/* Quiz Ready Banner */}
      {quizReady && (
        <div className="bg-gradient-to-r from-indigo-500 to-violet-500 text-white py-3 text-center font-bold text-lg animate-pulse">
          🔔 {readyMessage}
        </div>
      )}

      {/* Hero Section */}
      <div className="relative overflow-hidden min-h-[80vh] flex items-center justify-center bg-gradient-to-br from-[#0f172a] via-[#312e81] to-[#6366f1]">
        {/* Aurora background (WebGL; degrades to the gradient when unavailable) */}
        <div className="absolute inset-0 z-0 pointer-events-none opacity-90 mix-blend-screen">
          <Aurora
            colorStops={['#6366f1', '#8b5cf6', '#6366f1']}
            amplitude={1.2}
            speed={0.8}
            blend={0.6}
            scale={1.2}
            className="absolute inset-0"
          />
        </div>
        {/* Keep copy legible even if WebGL is unavailable */}
        <div className="absolute inset-0 z-0 pointer-events-none bg-[radial-gradient(120%_90%_at_50%_45%,rgba(0,0,0,0.15),rgba(0,0,0,0.45))]" />

        {/* Content overlay */}
        <div className="max-w-7xl mx-auto px-4 relative z-10 text-center text-white">
          <div className="max-w-3xl mx-auto">
            {/* Main headline */}
            <h1 className="text-4xl md:text-6xl font-bold mb-4 text-white">
              <SplitText
                text="Daily Mind Education"
                tag="span"
                effect="rise"
                duration={1.5}
                stagger={0.05}
                from={{ opacity: 0, y: 30 }}
                to={{ opacity: 1, y: 0 }}
                ease="elastic.out(1, 0.5)"
                threshold={0.5}
              />
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-white/90">
              <SplitText
                text="Compete. Learn. Win."
                tag="span"
                delay={0.5}
                splitType="words"
                effect="fade"
                duration={1}
                stagger={0.1}
              />
            </p>

            {/* Class badge */}
            {quizClass && (
              <div className="inline-block bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full text-sm font-medium mb-8">
                Class {quizClass === '10th' ? '10th' : quizClass === '12th' ? '12th' : 'All'}
              </div>
            )}

            {/* Countdown */}
            <div className="flex justify-center space-x-4 mb-8">
              <CountdownBlock value={countdown.hours} label="Hours" />
              <CountdownBlock value={countdown.minutes} label="Minutes" />
              <CountdownBlock value={countdown.seconds} label="Seconds" />
            </div>

            {/* Status Badge */}
            <div className="mb-8">
              {quizState === 'loading' && <StatusBadge icon="⏳" text={t('loading')} label="Status" />}
              {quizState === 'NO_QUIZ' && <StatusBadge icon="🚫" text={t('noQuiz')} label={t('today')} />}
              {quizState === 'DRAFT' && <StatusBadge icon="📝" text="Draft" label="Mode" />}
              {quizState === 'SCHEDULED' && <StatusBadge icon="📅" text="Scheduled" label="For Later" />}
              {quizState === 'LOCKED' && <StatusBadge icon="🔒" text="Locked" label="Starting Soon" />}
              {quizState === 'PAYMENT_CLOSED' && <StatusBadge icon="🚫" text="Payments Closed" label="Locked" />}
              {quizState === 'LIVE' && <StatusBadge icon="🎯" text="Live" label="Now" />}
              {(quizState === 'ENDED' || quizState === 'RESULT_PUBLISHED') && <StatusBadge icon="🏁" text="Ended" label="Results Out" />}
              {quizState === 'ERROR' && <StatusBadge icon="❌" text="Error" label="Loading Status" />}
            </div>

            {/* Progress bar */}
            <div className="w-full max-w-md mx-auto mb-8">
              <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white/80 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min((joinedCount / totalStudents) * 100, 100)}%` }}
                />
              </div>
              <div className="text-center mt-2 text-sm font-medium">
                {joinedCount}+ {t('studentsEnrolled')}
              </div>
            </div>

            {/* Join Button */}
            <div className="mt-6">
              <GradientButton
                variant="indigo"
                onClick={handleJoin}
                className="text-lg px-8 py-3"
              >
                {user
                  ? eligible
                    ? quizState === 'LIVE'
                      ? t('joinQuiz')
                      : t('viewQuiz')
                    : t('pay5')
                  : 'LOGIN'}
              </GradientButton>
            </div>
          </div>
        </div>
      </div>

      {/* Flip Cards (Kokonut UI CardFlip) */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-center text-3xl md:text-4xl font-bold mb-10">
            Why students choose Daily Mind Education
          </h2>
          <div className="flex flex-wrap justify-center gap-8">
            <CardFlip
              label="Daily Practice"
              front={
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white">
                  <div className="text-4xl mb-3">🎯</div>
                  <h3 className="text-xl font-bold text-white">Daily Practice</h3>
                  <p className="text-sm text-white/85 mt-2">Sharpen skills with daily quizzes</p>
                  <p className="text-xs text-white/70 mt-4">Drag or press arrow keys to flip</p>
                </div>
              }
              back={
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center rounded-2xl bg-white text-gray-900">
                  <h3 className="text-lg font-bold mb-2">Sharpen skills daily</h3>
                  <p className="text-sm text-gray-600">
                    Attempt timed quizzes every day, track accuracy, and climb the rankings.
                  </p>
                </div>
              }
            />
            <CardFlip
              label="Scholarships"
              front={
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white">
                  <div className="text-4xl mb-3">🏆</div>
                  <h3 className="text-xl font-bold text-white">Scholarships</h3>
                  <p className="text-sm text-white/85 mt-2">Academic rewards & skill scholarships</p>
                  <p className="text-xs text-white/70 mt-4">Drag or press arrow keys to flip</p>
                </div>
              }
              back={
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center rounded-2xl bg-white text-gray-900">
                  <h3 className="text-lg font-bold mb-2">Top performers win</h3>
                  <p className="text-sm text-gray-600">
                    20 top performers; academic scholarships up to ₹10,000 and skill-based rewards.
                  </p>
                </div>
              }
            />
            <CardFlip
              label="Free Notes"
              front={
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white">
                  <div className="text-4xl mb-3">📘</div>
                  <h3 className="text-xl font-bold text-white">Free Notes</h3>
                  <p className="text-sm text-white/85 mt-2">Study material that never costs a rupee</p>
                  <p className="text-xs text-white/70 mt-4">Drag or press arrow keys to flip</p>
                </div>
              }
              back={
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center rounded-2xl bg-white text-gray-900">
                  <h3 className="text-lg font-bold mb-2">Learn for free</h3>
                  <p className="text-sm text-gray-600">
                    Free notes for participants, plus quiz practice — no hidden fees beyond the ₹5 entry.
                  </p>
                </div>
              }
            />
          </div>
        </div>
      </section>

      {/* Info Box */}
      <div className="info-box">
        <h3>
          ✨✨✨✨✨{" "}
          <span className="highlight">
            {t('Golden Opportunity ')}
            {t('For Students ✨✨✨✨')}
          </span>{" "}
          ✨
        </h3>

        <p>
          <strong>{t('competitionDesc')}</strong>
        </p>

        <p>{t('competitionLevels')}</p>
        <ul>
          <li>📘 {t('level10')}</li>
          <li>📗 {t('level12')}</li>
        </ul>

        <p>
          <strong>{t('participateDesc')}</strong>
        </p>

        <p>
          🏆 {t('winnersTitle')}
        </p>
        <ul>
          <li>🥇 {t('firstPrize')}</li>
          <li>🥈 {t('secondPrize')}</li>
          <li>🥉 {t('thirdPrize')}</li>
        </ul>

        <p>
          🔸 {t('remainingWinners')}
        </p>

        <p>
          📘 <strong>{t('freeNotes')}</strong>
        </p>

        <p className="fee">
          <strong>{t('administrativeFee')}</strong>
        </p>

        <div className="contact">
          <p>
            📲 <strong>{t('contactInfo')}</strong>
          </p>
          <p>
            📧 <strong>{t('contactEmail')}</strong>
          </p>
          <div className="t-and-c">
            <h6>{t('ageVerification')}</h6>
            <h6>{t('stateRestrictions')}</h6>
            <h6>
              {t('regulations')}
            </h6>
            {/* Legal notice for landing */}
            <div style={{ margin: '16px', padding: '12px', backgroundColor: '#fff6f6', border: '1px solid #f5c6cb', borderRadius: '8px' }}>
              <p style={{ fontWeight: 'bold', color: '#a94442' }}>
                Participation in paid contests is strictly prohibited for residents of Andhra Pradesh, Assam, Odisha, Telangana, Tamil Nadu, Nagaland, and Sikkim.
              </p>
              <p style={{ fontSize: '14px' }}>
                You must be 18+ to pay the entry fee. If you are between 13 and 17 years old, you confirm that you have verifiable parental consent. Transaction subject to Indian regulations and terms.
              </p>
            </div>
          </div>
        </div>
      </div>

      <ProfileDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <BottomNavBar onProfileClick={() => setDrawerOpen(true)} />
    </>
  );
}
