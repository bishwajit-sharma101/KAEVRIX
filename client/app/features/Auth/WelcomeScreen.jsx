import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { AlertCircle, ArrowLeft, Eye, EyeOff, KeyRound, Play, ShieldCheck, User } from "lucide-react";
import { fetchWithJobPolling } from "../../utils/asyncJob";
import * as sound from "../../utils/audio";
import { CHARACTER_CLASSES } from "../../utils/characterClasses";
import { UserAvatar } from "../../components/common/UserAvatar";

import { getBlobatarUrl } from "../../utils/avatar";
import { getBackendUrl } from "../../services/apiClient";

const BACKEND_URL = getBackendUrl();
const getAvatarUrl = (seed) => getBlobatarUrl(seed);

const CLASS_COLORS = [
  "#a855f7", // Purple (Doomscroller)
  "#f97316", // Orange (Speedrunner)
  "#3b82f6", // Blue (Streamsniper)
  "#ef4444", // Red (Edgelord)
  "#22c55e", // Green (Vibechecker)
  "#06b6d4", // Cyan (Glitchmancer)
  "#eab308", // Yellow (Sigmagrinder)
  "#8b5cf6", // Violet (NPC)
  "#f43f5e", // Rose (Brainiac)
  "#ec4899"  // Pink (Gachaaddict)
];

const CLASS_ICONS = ["🧠", "⚡", "🛡️", "👾", "🎯", "👁️", "⚔️", "🤖", "🧬", "🎲"];

const CLASS_STATS = {
  doomscroller: { focus: 40, speed: 50, disruption: 85, defense: 30, chaos: 60 },
  speedrunner: { focus: 75, speed: 99, disruption: 45, defense: 40, chaos: 50 },
  streamsniper: { focus: 80, speed: 60, disruption: 70, defense: 30, chaos: 65 },
  edgelord: { focus: 45, speed: 70, disruption: 90, defense: 20, chaos: 75 },
  vibechecker: { focus: 90, speed: 50, disruption: 10, defense: 99, chaos: 20 },
  glitchmancer: { focus: 50, speed: 60, disruption: 98, defense: 35, chaos: 80 },
  sigmagrinder: { focus: 95, speed: 75, disruption: 50, defense: 60, chaos: 30 },
  npc: { focus: 30, speed: 40, disruption: 75, defense: 50, chaos: 70 },
  brainiac: { focus: 99, speed: 65, disruption: 30, defense: 70, chaos: 25 },
  gachaaddict: { focus: 35, speed: 55, disruption: 60, defense: 40, chaos: 99 }
};

const PATHFINDER_QUESTIONS = [
  {
    id: "topic",
    question: "What do you want to learn?",
    hint: "Be specific — e.g. 'React & Next.js', 'Python Data Science', 'Guitar basics'",
    placeholder: "I want to learn..."
  },
  {
    id: "why",
    question: "Why do you want to learn this?",
    hint: "Your reason shapes the path — job, hobby, building a startup?",
    placeholder: "Because I want to..."
  },
  {
    id: "time",
    question: "How much time can you dedicate daily?",
    hint: "Be realistic — 30 min? 1 hour? 3 hours?",
    placeholder: "About... hours/day..."
  },
  {
    id: "background",
    question: "What is your current level with this?",
    hint: "Beginner? Some basic familiarity? Stuck at intermediate?",
    placeholder: "Right now I..."
  },
  {
    id: "goal",
    question: "What does success look like in 3 months?",
    hint: "A working project? Passing an interview? Freelance client?",
    placeholder: "In 3 months I want to..."
  }
];

export default function WelcomeScreen({
  onAuthSuccess,
  isDarkMode,
  setIsDarkMode,
  isMusicMuted,
  setIsMusicMuted,
  musicProfile,
  setMusicProfile,
  keepMusicInGame,
  setKeepMusicInGame
}) {
  const [showMusicSettings, setShowMusicSettings] = useState(false);

  const [authMode, setAuthMode] = useState("menu"); // menu, signin, signup

  const cycleMusicProfile = () => {
    sound.playClockTick();
    if (isMusicMuted) {
      setIsMusicMuted(false);
      localStorage.setItem("kaevrix_music_muted", "false");
      setMusicProfile(0);
      localStorage.setItem("kaevrix_music_profile", "0");
    } else if (musicProfile === sound.MUSIC_PROFILES.length - 1) {
      setIsMusicMuted(true);
      localStorage.setItem("kaevrix_music_muted", "true");
    } else {
      const nextProfile = musicProfile + 1;
      setMusicProfile(nextProfile);
      localStorage.setItem("kaevrix_music_profile", String(nextProfile));
    }
  };
  
  // Using opacity-based overlay background layers to completely avoid browser gradient rendering bugs

  // Sign In States
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [focusedField, setFocusedField] = useState(null); // null | "username" | "password"
  const [pokeCount, setPokeCount] = useState(0);
  const [isAvatarPoked, setIsAvatarPoked] = useState(false);
  const [isSubmitHovered, setIsSubmitHovered] = useState(false);
  const [isPasswordHovered, setIsPasswordHovered] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [recognizedClass, setRecognizedClass] = useState(null);
  const [recognizedAvatar, setRecognizedAvatar] = useState(null);

  // Sign Up States
  const [signUpStep, setSignUpStep] = useState(1); // 1: Class Selection, 2: Pathfinder Questions, 3: Credentials, 4: Loading
  const [selectedClassId, setSelectedClassId] = useState(
    () => localStorage.getItem("kaevrix_class") || "doomscroller"
  );
  const [onboardingQ, setOnboardingQ] = useState(0);
  const [onboardingAnswers, setOnboardingAnswers] = useState(Array(5).fill(""));
  const [onboardingInputVal, setOnboardingInputVal] = useState("");
  const [typedQuestion, setTypedQuestion] = useState("");
  const [isTypingQuestion, setIsTypingQuestion] = useState(false);

  useEffect(() => {
    if (authMode !== "signup" || signUpStep !== 2) return;
    const qText = PATHFINDER_QUESTIONS[onboardingQ]?.question || "";
    setTypedQuestion("");
    setIsTypingQuestion(true);
    let i = 0;
    const interval = setInterval(() => {
      if (i < qText.length) {
        setTypedQuestion(qText.slice(0, i + 1));
        i++;
      } else {
        setIsTypingQuestion(false);
        clearInterval(interval);
      }
    }, 25);
    return () => clearInterval(interval);
  }, [onboardingQ, signUpStep, authMode]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && (authMode === "signin" || (authMode === "signup" && signUpStep === 1))) {
        sound.playClockTick();
        setAuthMode("menu");
        setLoginUsername("");
        setLoginPassword("");
        setLoginError("");
        setShowLoginPassword(false);
        setFocusedField(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [authMode, signUpStep]);

  const handleQuestionNext = () => {
    if (!onboardingInputVal.trim()) return;
    sound.playClockTick();

    const newAnswers = [...onboardingAnswers];
    newAnswers[onboardingQ] = onboardingInputVal.trim();
    setOnboardingAnswers(newAnswers);

    if (onboardingQ < 4) {
      const nextQ = onboardingQ + 1;
      setOnboardingQ(nextQ);
      setOnboardingInputVal(newAnswers[nextQ] || "");
    } else {
      setSignUpStep(3);
    }
  };

  const handleQuestionBack = () => {
    sound.playClockTick();
    if (onboardingQ > 0) {
      const prevQ = onboardingQ - 1;
      setOnboardingQ(prevQ);
      setOnboardingInputVal(onboardingAnswers[prevQ] || "");
    } else {
      setSignUpStep(1);
    }
  };

  const handleQuestionKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleQuestionNext();
    }
  };
  const [avatarSeed, setAvatarSeed] = useState(() => Math.random().toString(36).substring(7));
  const savedAvatarInit = localStorage.getItem("kaevrix_avatar");
  const [avatar, setAvatar] = useState(
    () => savedAvatarInit && savedAvatarInit.includes("http") ? savedAvatarInit : getAvatarUrl(Math.random().toString(36).substring(7))
  );
  const [signUpUsername, setSignUpUsername] = useState("");
  const [signUpPassword, setSignUpPassword] = useState("");
  const [signUpError, setSignUpError] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  
  const [isGlitching, setIsGlitching] = useState(false);
  const [terminalLogs, setTerminalLogs] = useState([]);

  // Active hover indicator for retro arcade buttons
  const [hoveredButtonId, setHoveredButtonId] = useState(null);

  const classes = Object.values(CHARACTER_CLASSES);
  const enhancedClasses = classes.map((cls, index) => ({
    ...cls,
    themeColor: CLASS_COLORS[index % CLASS_COLORS.length],
    icon: CLASS_ICONS[index % CLASS_ICONS.length]
  }));

  const scrollRef = useRef(null);
  const [carouselDir, setCarouselDir] = useState(null); // 'left' | 'right' | null

  // Derive selected class index for carousel
  const selectedClassIdx = enhancedClasses.findIndex(c => c.id === selectedClassId);

  const navigateCarousel = (dir) => {
    sound.playClockTick(true);
    setCarouselDir(dir);
    setTimeout(() => {
      if (dir === 'right') {
        const nextIdx = (selectedClassIdx + 1) % enhancedClasses.length;
        setSelectedClassId(enhancedClasses[nextIdx].id);
      } else {
        const prevIdx = (selectedClassIdx - 1 + enhancedClasses.length) % enhancedClasses.length;
        setSelectedClassId(enhancedClasses[prevIdx].id);
      }
      setCarouselDir(null);
    }, 180);
  };

  // Keyboard arrow key navigation for character carousel
  useEffect(() => {
    if (authMode !== 'signup' || signUpStep !== 1) return;
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') navigateCarousel('left');
      if (e.key === 'ArrowRight') navigateCarousel('right');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [authMode, signUpStep, selectedClassIdx]);

  // Debounced check to recognize username and load their profile theme on the login screen
  useEffect(() => {
    if (authMode !== "signin") return;
    const cleanName = loginUsername.trim();
    if (cleanName.length < 3) {
      setRecognizedClass(null);
      setRecognizedAvatar(null);
      return;
    }

    const delayDebounce = setTimeout(() => {
      fetch(`${BACKEND_URL}/api/auth/theme/${cleanName}`)
        .then(res => {
          if (!res.ok) throw new Error("Not found");
          return res.json();
        })
        .then(data => {
          if (data && data.selectedClass) {
            sound.playWhoosh();
            setRecognizedClass(data.selectedClass);
            setRecognizedAvatar(data.avatar);
          }
        })
        .catch(() => {
          setRecognizedClass(null);
          setRecognizedAvatar(null);
        });
    }, 450);

    return () => clearTimeout(delayDebounce);
  }, [loginUsername, authMode]);

  // Sync avatar seed with selected class on Step 1 load
  useEffect(() => {
    const activeCls = enhancedClasses.find(c => c.id === selectedClassId);
    if (activeCls) {
      setAvatarSeed(activeCls.avatarSeed);
      setAvatar(getAvatarUrl(activeCls.avatarSeed));
    }
  }, [selectedClassId]);

  const handleShuffleAvatar = () => {
    sound.playGlitch();
    setIsGlitching(true);
    setTimeout(() => setIsGlitching(false), 300);
    const newSeed = Math.random().toString(36).substring(7);
    setAvatarSeed(newSeed);
    setAvatar(getAvatarUrl(newSeed));
  };

  const handleLoginSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!loginUsername.trim() || !loginPassword) return;

    sound.playClockTick();
    setLoginError("");
    setIsLoggingIn(true);

    try {
      const res = await fetch(`${BACKEND_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username: loginUsername, password: loginPassword })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Login failed");
      }
      
      sound.playMatchFound();
      onAuthSuccess(data.user, data.token);
    } catch (err) {
      setLoginError(err.message);
      sound.playIncorrect();
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!signUpUsername.trim() || !signUpPassword) return;
    if (signUpPassword.length < 4) {
      setSignUpError("Passkey must be at least 4 characters long");
      return;
    }

    sound.playClockTick();
    setSignUpError("");
    setIsRegistering(true);

    try {
      const res = await fetch(`${BACKEND_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ 
          username: signUpUsername, 
          password: signUpPassword,
          avatar,
          selectedClass: selectedClassId
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Registration failed");
      }

      setSignUpStep(4);
      startTerminalSequence(data);
    } catch (err) {
      setSignUpError(err.message);
      sound.playIncorrect();
      setIsRegistering(false);
    }
  };

  const startTerminalSequence = async (authPayload) => {
    const activeCls = enhancedClasses.find(c => c.id === selectedClassId) || enhancedClasses[0];
    
    // Check if user skipped pathfinder (topic is empty)
    const skippedPathfinder = !onboardingAnswers[0]?.trim();

    const initialLogs = [
      `>>> INITIATING NEURAL CONNECT v2.5...`,
      `>>> SHIELD PROTOCOLS ACTIVE.`,
      `>>> SYNTHESIZING CLASS LINK: [${activeCls.name.toUpperCase()}]... SUCCESS.`,
      `>>> REGISTERING GAMER TAG [${authPayload.user.username.toUpperCase()}]... SUCCESS.`,
    ];

    if (!skippedPathfinder) {
      initialLogs.push(`>>> CONNECTING TO PATHFINDER ENGINE...`);
      initialLogs.push(`>>> ANALYZING PROFILE GOALS...`);
      initialLogs.push(`>>> GENERATING CUSTOM SKILL ROADMAP...`);
    } else {
      initialLogs.push(`>>> PATHFINDER SKIPPED.`);
      initialLogs.push(`>>> DIRECT DEPLOYMENT TO ARENA AUTHORIZED.`);
    }

    setTerminalLogs([]);
    
    // Print initial logs
    for (let i = 0; i < initialLogs.length; i++) {
      sound.playClockTick(true);
      setTerminalLogs(prev => [...prev, initialLogs[i]]);
      await new Promise(r => setTimeout(r, 400));
    }

    if (skippedPathfinder) {
      // Don't call API, just clear/set a skipped state
      localStorage.setItem(`kaevrix_roadmap_progress_${authPayload.user.username}`, JSON.stringify({ skipped: true }));
      localStorage.setItem(`kaevrix_roadmap_answers_${authPayload.user.username}`, JSON.stringify([]));
      
      const successLogs = [
        `>>> CALIBRATING AVATAR MEMORY CORE... LOGGED.`,
        `>>> SYSTEM READY. ENTERING KAEVRIX ARENA...`
      ];

      for (let i = 0; i < successLogs.length; i++) {
        sound.playClockTick(true);
        setTerminalLogs(prev => [...prev, successLogs[i]]);
        await new Promise(r => setTimeout(r, 400));
      }

      setTimeout(() => {
        sound.playMatchFound();
        onAuthSuccess(authPayload.user, authPayload.token);
      }, 600);
      return;
    }

    try {
      const payload = PATHFINDER_QUESTIONS.map((q, i) => ({
        question: q.question,
        answer: onboardingAnswers[i]
      }));

      const res = await fetchWithJobPolling(`${BACKEND_URL}/api/pathfinder/generate`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${authPayload.token}`
        },
        body: JSON.stringify({ answers: payload })
      });

      const roadmap = await res.json();
      
      // Save to localStorage under both keys to make it immediately active
      localStorage.setItem(`kaevrix_roadmap_progress_${authPayload.user.username}`, JSON.stringify(roadmap));
      localStorage.setItem(`kaevrix_roadmap_answers_${authPayload.user.username}`, JSON.stringify(payload));
      localStorage.setItem(`kaevrix_roadmap_${authPayload.user.username}`, JSON.stringify(roadmap));

      const successLogs = [
        `>>> ROADMAP GENERATED SUCCESSFULLY. [${roadmap.totalVideosEstimated || 36} NODES, ${roadmap.totalEstimatedHours || 25} HOURS]`,
        `>>> CALIBRATING AVATAR MEMORY CORE... LOGGED.`,
        `>>> SYSTEM READY. ENTERING KAEVRIX ARENA...`
      ];

      for (let i = 0; i < successLogs.length; i++) {
        sound.playClockTick(true);
        setTerminalLogs(prev => [...prev, successLogs[i]]);
        await new Promise(r => setTimeout(r, 400));
      }

      setTimeout(() => {
        sound.playMatchFound();
        onAuthSuccess(authPayload.user, authPayload.token);
      }, 600);

    } catch (err) {
      console.error("Roadmap generation error:", err);
      const errorLogs = [
        `>>> PATHFINDER ERROR: GENERATION FAILED.`,
        `>>> DIRECT DEPLOYMENT TO ARENA AUTHORIZED...`,
        `>>> SYSTEM READY. ENTERING KAEVRIX ARENA...`
      ];

      for (let i = 0; i < errorLogs.length; i++) {
        sound.playIncorrect();
        setTerminalLogs(prev => [...prev, errorLogs[i]]);
        await new Promise(r => setTimeout(r, 450));
      }

      localStorage.setItem(`kaevrix_roadmap_progress_${authPayload.user.username}`, JSON.stringify({ skipped: true }));
      localStorage.setItem(`kaevrix_roadmap_answers_${authPayload.user.username}`, JSON.stringify([]));

      setTimeout(() => {
        sound.playMatchFound();
        onAuthSuccess(authPayload.user, authPayload.token);
      }, 600);
    }
  };

  const handleScrollLeft = () => {
    if (scrollRef.current) scrollRef.current.scrollBy({ left: -344, behavior: 'smooth' });
  };

  const handleScrollRight = () => {
    if (scrollRef.current) scrollRef.current.scrollBy({ left: 344, behavior: 'smooth' });
  };

  // Resolve current visual themes
  const activeClassIdToMatch = authMode === "signin" && recognizedClass ? recognizedClass : selectedClassId;
  const activeClass = enhancedClasses.find(c => c.id === activeClassIdToMatch) || enhancedClasses[0];

  const currentThemeColor = activeClass.themeColor;
  const classStats = CLASS_STATS[activeClass.id] || { focus: 50, speed: 50, disruption: 50, defense: 50, chaos: 50 };

  const overlayBg = isDarkMode 
    ? "radial-gradient(ellipse at top, #111827 0%, #000000 100%)" 
    : "radial-gradient(160deg, #fff7ed 0%, #ffedd5 55%, #ffe8cc 100%)";
  const textColor = isDarkMode ? "#ffffff" : "#1c0a00";
  const textMuted = isDarkMode ? "#cbd5e1" : "#78350f";
  const cardBgBase = isDarkMode ? "rgba(255,255,255,0.02)" : "rgba(255,255,255,0.7)";
  const cardBorder = isDarkMode ? "rgba(255,255,255,0.05)" : "rgba(255,106,0,0.2)";
  const inputBg = isDarkMode ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.95)";
  const labelColor = isDarkMode ? "#cbd5e1" : "#78350f";
  const footerBg = isDarkMode ? "rgba(0,0,0,0.6)" : "rgba(255,255,255,0.85)";
  // In light mode, glow is always orange (not class-based color which can be blue/purple)
  const ambientGlowColor = isDarkMode ? currentThemeColor : "#ff6a00";
  const isHidingFromPasskey = authMode === "signin" && (focusedField === "password" || (isPasswordHovered && focusedField !== "username"));

  const backButtonStyle = {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
    padding: "8px 12px",
    borderRadius: "8px",
    background: isDarkMode ? "rgba(255,255,255,0.04)" : "rgba(28,10,0,0.04)",
    border: `1.5px solid ${isDarkMode ? "rgba(255,255,255,0.12)" : "rgba(28,10,0,0.14)"}`,
    color: textColor,
    cursor: "pointer",
    fontSize: "13px",
    fontWeight: "600",
    transition: "transform 0.15s ease, border-color 0.15s ease, background 0.15s ease"
  };

  return (
    <div
      className="welcome-aaa-overlay"
      onMouseMove={(e) => {
        const x = (e.clientX / window.innerWidth - 0.5) * 2;
        const y = (e.clientY / window.innerHeight - 0.5) * 2;
        setParallax({ x, y });
      }}
      style={{ 
        position: "fixed", top: 0, left: 0, right: 0, bottom: 0, 
        display: "flex", flexDirection: "column", 
        overflowY: "auto", overflowX: "hidden", zIndex: 9999,
        fontFamily: "'Inter', sans-serif",
        color: textColor,
      }}
    >
      {/* Light Mode Gradient Layer */}
      <div style={{
        position: "absolute", inset: 0,
        background: "radial-gradient(160deg, #fff7ed 0%, #ffedd5 55%, #ffe0b2 100%)",
        opacity: isDarkMode ? 0 : 1,
        transition: "opacity 0.4s ease-in-out",
        pointerEvents: "none",
        zIndex: 0,
      }} />

      {/* Dark Mode Gradient Layer */}
      <div style={{
        position: "absolute", inset: 0,
        background: "radial-gradient(ellipse at 30% 20%, #1a2744 0%, #060c1a 70%)",
        opacity: isDarkMode ? 1 : 0,
        transition: "opacity 0.4s ease-in-out",
        pointerEvents: "none",
        zIndex: 0,
      }} />

      {/* Cyber Grid Background */}
      <div className="portal-cyber-grid" />

      {/* Light Mode Ambient Glow (Orange) */}
      <div style={{ 
        position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)", 
        width: "90%", height: "45%", 
        background: "radial-gradient(ellipse, rgba(255, 106, 0, 0.09) 0%, transparent 70%)", 
        filter: "blur(90px)", 
        opacity: isDarkMode ? 0 : 1,
        transition: "opacity 0.4s ease-in-out", 
        pointerEvents: "none",
        zIndex: 1
      }} />

      {/* Dark Mode Ambient Glow (Class Theme Color) */}
      <div style={{ 
        position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)", 
        width: "90%", height: "45%", 
        background: `radial-gradient(ellipse, ${currentThemeColor}2a 0%, transparent 70%)`, 
        filter: "blur(90px)", 
        opacity: isDarkMode ? 1 : 0,
        transition: "opacity 0.4s ease-in-out", 
        pointerEvents: "none",
        zIndex: 1
      }} />

      {/* Top-Left Back Button on Continue (clean, borderless) */}
      {authMode === "signin" && (
        <button
          type="button"
          onClick={() => { sound.playClockTick(); setAuthMode("menu"); setLoginUsername(""); setLoginPassword(""); setLoginError(""); setShowLoginPassword(false); setFocusedField(null); }}
          style={{
            position: "absolute",
            top: "24px",
            left: "24px",
            zIndex: 9999,
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: "4px 0",
            background: "transparent",
            border: "none",
            color: textMuted,
            cursor: "pointer",
            fontSize: "13px",
            fontWeight: "700",
            letterSpacing: "0.3px",
            transition: "color 0.15s ease, transform 0.15s ease",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.color = textColor; e.currentTarget.style.transform = "translateX(-3px)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = textMuted; e.currentTarget.style.transform = "translateX(0)"; }}
        >
          <ArrowLeft size={15} />
          <span>Back</span>
        </button>
      )}

      {/* Subtle multi-layer stage glow */}
      <div style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        zIndex: 2,
        background: `radial-gradient(600px circle at ${50 + parallax.x * 12}% ${50 + parallax.y * 12}%, ${ambientGlowColor}${isDarkMode ? "12" : "0c"}, transparent 70%)`,
        transition: "background 0.2s ease-out",
      }} />

      {/* Theme Toggle (Right) */}
      <button 
        onClick={() => setIsDarkMode(!isDarkMode)}
        style={{ position: "absolute", top: "20px", right: "20px", zIndex: 9999, background: isDarkMode ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.8)", border: `1px solid ${cardBorder}`, borderRadius: "50%", width: "40px", height: "40px", cursor: "pointer", fontSize: "20px", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s" }}
        title="Toggle Light/Dark Theme"
      >
        {isDarkMode ? "🌙" : "☀️"}
      </button>

      {/* Music Toggle (Right) */}
      <button 
        onClick={() => {
          sound.playClockTick();
          const nextMuted = !isMusicMuted;
          setIsMusicMuted(nextMuted);
          localStorage.setItem("kaevrix_music_muted", String(nextMuted));
        }}
        style={{ position: "absolute", top: "20px", right: "70px", zIndex: 9999, background: isDarkMode ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.8)", border: `1px solid ${cardBorder}`, borderRadius: "50%", width: "40px", height: "40px", cursor: "pointer", fontSize: "20px", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s" }}
        title={isMusicMuted ? "Unmute Ambient Music" : "Mute Ambient Music"}
      >
        {isMusicMuted ? "🔇" : "🔊"}
      </button>

      {/* Soundscape Console Container */}
      <div style={{ position: "absolute", top: "20px", right: "120px", zIndex: 9999, display: "flex", gap: "8px", alignItems: "center" }}>
        <button 
          onClick={() => { sound.playClockTick(); setShowMusicSettings(!showMusicSettings); }}
          style={{ background: isDarkMode ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.8)", border: `1px solid ${cardBorder}`, borderRadius: "50%", width: "40px", height: "40px", cursor: "pointer", fontSize: "20px", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s" }}
          title="Soundscape Console"
        >
          🎵
        </button>

        {showMusicSettings && (
          <div style={{
            position: "absolute", top: "50px", right: 0, zIndex: 10000,
            width: "280px", background: isDarkMode ? "#111827" : "#ffffff",
            border: "1px solid var(--neon-orange)", borderRadius: "16px",
            padding: "16px", boxShadow: "0 10px 25px rgba(0,0,0,0.15)",
            display: "flex", flexDirection: "column", gap: "12px",
            fontFamily: "var(--font-sans)",
            color: textColor
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--glass-border)", paddingBottom: "8px" }}>
              <span style={{ fontFamily: "var(--font-gamer)", fontSize: "12px", fontWeight: "900", color: "var(--neon-orange)", letterSpacing: "1px" }}>SOUNDSCAPE CONSOLE</span>
              <button 
                onClick={() => { sound.playClockTick(); setShowMusicSettings(false); }}
                style={{ background: "transparent", border: "none", color: textMuted, cursor: "pointer", fontSize: "14px" }}
              >
                ✕
              </button>
            </div>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <span style={{ fontSize: "11px", fontWeight: "bold", color: textMuted, letterSpacing: "0.5px" }}>SELECT STATION:</span>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px", maxHeight: "150px", overflowY: "auto", paddingRight: "4px" }}>
                {sound.MUSIC_PROFILES.map((p, idx) => {
                  const isActive = musicProfile === idx;
                  return (
                    <button
                      key={p.id}
                      onClick={() => {
                        sound.playClockTick();
                        setMusicProfile(idx);
                        localStorage.setItem("kaevrix_music_profile", String(idx));
                      }}
                      style={{
                        textAlign: "left", padding: "8px 12px", borderRadius: "8px",
                        background: isActive ? "var(--accent-gradient)" : "transparent",
                        border: `1px solid ${isActive ? "transparent" : "var(--glass-border)"}`,
                        color: isActive ? "#ffffff" : textColor,
                        cursor: "pointer", fontSize: "12px", transition: "all 0.2s"
                      }}
                    >
                      <div style={{ fontWeight: "bold" }}>{p.name}</div>
                      <div style={{ fontSize: "10px", opacity: isActive ? 0.9 : 0.6, marginTop: "2px" }}>{p.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px", borderTop: "1px solid var(--glass-border)", paddingTop: "10px", marginTop: "4px" }}>
              <input
                type="checkbox"
                id="keepMusicInGameWelcome"
                checked={keepMusicInGame}
                onChange={(e) => {
                  sound.playClockTick();
                  const val = e.target.checked;
                  setKeepMusicInGame(val);
                  localStorage.setItem("kaevrix_music_in_game", String(val));
                }}
                style={{ cursor: "pointer", accentColor: "var(--neon-orange)" }}
              />
              <label htmlFor="keepMusicInGameWelcome" style={{ fontSize: "11px", fontWeight: "600", color: textColor, cursor: "pointer" }}>
                Keep playing during matches
              </label>
            </div>
          </div>
        )}
      </div>

      {/* STEP 4 - NEURAL TERMINAL BOOTING (FULL SCREEN) */}
      {signUpStep === 4 && (
        <div style={{ flex: 1, display: "flex", justifyContent: "center", alignItems: "center", position: "relative", zIndex: 10 }}>
          <div style={{
            width: "100%", maxWidth: "600px", borderRadius: "20px",
            background: "#000000eb", border: `2.5px solid ${currentThemeColor}`,
            boxShadow: `0 0 45px ${currentThemeColor}44, inset 0 0 25px ${currentThemeColor}22`,
            padding: "40px", minHeight: "280px",
            fontFamily: "'Courier New', Courier, monospace"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", borderBottom: `1px solid ${currentThemeColor}55`, paddingBottom: "12px", marginBottom: "18px" }}>
              <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#ef4444" }} />
              <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#eab308" }} />
              <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: "#22c55e" }} />
              <span style={{ color: currentThemeColor, fontSize: "11px", fontWeight: "bold", marginLeft: "10px", letterSpacing: "1.5px" }}>KAEVRIX_ARENA_LOADER_v2.5.bin</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {terminalLogs.map((log, lIdx) => {
                if (!log || typeof log !== "string") return null;
                const isLast = lIdx === terminalLogs.length - 1;
                const isSuccess = log.includes("SUCCESS") || log.includes("SECURE") || log.includes("LOGGED") || log.includes("ACTIVE");
                return (
                  <div key={lIdx} style={{ 
                    fontSize: "13px", 
                    color: isLast ? "#10b981" : (isSuccess ? "#34d399" : `${currentThemeColor}dd`), 
                    fontWeight: isLast ? "800" : "500",
                    whiteSpace: "nowrap", overflow: "hidden",
                    borderRight: isLast ? "2px solid #10b981" : "none",
                    animation: isLast ? "caretBlink 0.8s steps(2, start) infinite" : "none"
                  }}>
                    {log}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {signUpStep !== 4 && (
        /* GAME INTERFACE: FULL-SCREEN SPLIT */
        <div style={{
          flex: 1,
          display: "flex",
          flexDirection: window.innerWidth < 900 ? "column" : "row",
          position: "relative",
          zIndex: 10,
          minHeight: 0,
        }}>

          {/* ══════════════════════════════════════════════
              LEFT PANEL — GAME MENU + AUTH FORMS
          ══════════════════════════════════════════════ */}
          <div style={{
            flex: "0 0 48%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "60px 60px 60px 80px",
            position: "relative",
            zIndex: 2,
          }}>
            {/* Kaevrix wordmark */}
            <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "8px" }}>
              <img
                src="/logo.png?v=2"
                alt="Kaevrix"
                style={{
                  width: "36px",
                  height: "36px",
                  objectFit: "contain",
                  animation: "logoFloat 3.4s ease-in-out infinite",
                }}
              />
              <span style={{
                fontFamily: "var(--font-gamer)", fontSize: "22px", fontWeight: "900",
                letterSpacing: "4px", color: textColor,
                textShadow: isDarkMode ? `0 0 20px ${currentThemeColor}88` : "none"
              }}>Kaevrix</span>
            </div>
            <div style={{ fontSize: "10px", fontWeight: "800", color: "#ff6a00", letterSpacing: "5px", textTransform: "uppercase", marginBottom: authMode === "menu" ? "36px" : "24px" }}>
              Watch · Quiz · Compete · Ascend
            </div>

            {/* ─── MAIN MENU (no form open) ─── */}
            {authMode === "menu" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div style={{ fontSize: "11px", fontWeight: "800", color: textMuted, letterSpacing: "4px", textTransform: "uppercase", marginBottom: "8px" }}>
                  — Select Mode —
                </div>

                {[
                  {
                    id: "continue",
                    icon: "▶",
                    label: "CONTINUE",
                    sub: "Sign In — Resume Your Journey",
                    action: () => { sound.playClockTick(); setAuthMode("signin"); }
                  },
                  {
                    id: "newgame",
                    icon: "+",
                    label: "NEW GAME",
                    sub: "Sign Up — Create Your Legend",
                    action: () => { sound.playClockTick(); setAuthMode("signup"); setSignUpStep(1); }
                  },
                  {
                    id: "darkmode",
                    icon: isDarkMode ? "🌙" : "☀️",
                    label: isDarkMode ? "DARK MODE" : "LIGHT MODE",
                    sub: "Toggle visual filter",
                    action: () => { sound.playClockTick(); setIsDarkMode(!isDarkMode); }
                  },
                  {
                    id: "music",
                    icon: isMusicMuted ? "🔇" : "🔊",
                    label: isMusicMuted ? "SOUNDTRACK: MUTED" : `SOUNDTRACK: ${sound.MUSIC_PROFILES[musicProfile].name.toUpperCase()}`,
                    sub: isMusicMuted ? "Click to play Lofi Study" : `Play next: ${musicProfile === sound.MUSIC_PROFILES.length - 1 ? "Muted" : sound.MUSIC_PROFILES[musicProfile + 1].name}`,
                    action: cycleMusicProfile
                  }
                ].map(item => (
                  <button
                    key={item.id}
                    onClick={item.action}
                    onMouseEnter={() => { sound.playClockTick(true); setHoveredButtonId(item.id); }}
                    onMouseLeave={() => setHoveredButtonId(null)}
                    style={{
                      textAlign: "left",
                      background: hoveredButtonId === item.id
                        ? isDarkMode ? `rgba(255,106,0,0.12)` : `rgba(255,106,0,0.08)`
                        : "transparent",
                      border: `2px solid ${hoveredButtonId === item.id ? currentThemeColor : (isDarkMode ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.08)")}`,
                      borderRadius: "16px",
                      padding: "18px 24px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "18px",
                      transition: "all 0.2s ease",
                      transform: hoveredButtonId === item.id ? "translateX(8px)" : "translateX(0)",
                      boxShadow: hoveredButtonId === item.id ? `0 0 20px ${currentThemeColor}22` : "none",
                    }}
                  >
                    <span style={{
                      width: "40px", height: "40px", borderRadius: "12px",
                      background: hoveredButtonId === item.id ? currentThemeColor : (isDarkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"),
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: "18px", fontWeight: "900", flexShrink: 0,
                      fontFamily: "var(--font-gamer)",
                      color: hoveredButtonId === item.id ? "#fff" : currentThemeColor,
                      transition: "all 0.2s",
                    }}>{item.icon}</span>
                    <div>
                      <div style={{
                        fontFamily: "var(--font-gamer)", fontSize: "20px", fontWeight: "900",
                        letterSpacing: "3px", color: hoveredButtonId === item.id ? currentThemeColor : textColor,
                        transition: "color 0.2s",
                      }}>{item.label}</div>
                      <div style={{ fontSize: "11px", color: textMuted, fontWeight: "600", letterSpacing: "1px", marginTop: "3px" }}>{item.sub}</div>
                    </div>
                  </button>
                ))}

                <div style={{ marginTop: "24px", borderTop: `1px solid ${isDarkMode ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"}`, paddingTop: "20px" }}>
                  <div style={{ fontSize: "10px", color: textMuted, letterSpacing: "2px", textTransform: "uppercase", fontWeight: "700" }}>
                    Ranked Arena · Class-Based Combat · Real-Time Duels
                  </div>
                </div>
              </div>
            )}

            {/* ─── SIGN IN FORM ─── */}
            {authMode === "signin" && (
              <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>
                <div style={{ marginBottom: "24px" }}>
                  <h1 style={{
                    fontFamily: "var(--font-gamer)", fontSize: "32px", fontWeight: "900",
                    letterSpacing: "2px", color: textColor, textTransform: "uppercase",
                    margin: 0, lineHeight: 1.15
                  }}>
                    CONTINUE
                  </h1>
                  <p style={{ fontSize: "14px", color: textMuted, margin: "8px 0 0 0", lineHeight: 1.5 }}>
                    Pick up right where you left off.
                  </p>
                </div>

                <form onSubmit={handleLoginSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  {loginError && (
                    <div style={{
                      background: "rgba(239,68,68,0.08)", border: "2px solid rgba(239,68,68,0.3)",
                      color: isDarkMode ? "#fca5a5" : "#b91c1c", padding: "12px 16px", borderRadius: "12px", fontSize: "14px",
                      fontWeight: "600", display: "flex", alignItems: "center", gap: "8px"
                    }}>
                      <AlertCircle size={16} style={{ flexShrink: 0 }} />
                      <span>{loginError}</span>
                    </div>
                  )}

                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                      <label htmlFor="kaevrix-login-tag" style={{ fontSize: "12px", fontWeight: "700", color: labelColor, letterSpacing: "0.6px", textTransform: "uppercase" }}>
                        Gamer Tag
                      </label>
                      {recognizedClass && (
                        <span style={{
                          display: "inline-flex", alignItems: "center", gap: "4px",
                          fontSize: "11px", fontWeight: "700", color: isDarkMode ? "#34d399" : "#047857",
                          background: "rgba(16,185,129,0.12)", padding: "2px 8px", borderRadius: "6px"
                        }}>
                          <ShieldCheck size={12} />
                          {activeClass.name}
                        </span>
                      )}
                    </div>
                    <div
                      style={{ position: "relative" }}
                      onMouseEnter={() => setIsPasswordHovered(true)}
                      onMouseLeave={() => setIsPasswordHovered(false)}
                    >
                      <User size={16} style={{ position: "absolute", left: "16px", top: "50%", transform: "translateY(-50%)", color: textMuted, pointerEvents: "none" }} />
                      <input
                        id="kaevrix-login-tag"
                        type="text"
                        value={loginUsername}
                        onChange={(e) => setLoginUsername(e.target.value)}
                        placeholder="Your gamer tag"
                        required
                        maxLength={15}
                        style={{
                          width: "100%", background: isDarkMode ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.65)",
                          border: `2px solid ${recognizedClass ? "#10b981" : (isDarkMode ? "rgba(255,255,255,0.12)" : "rgba(28,10,0,0.14)")}`,
                          color: textColor, padding: "14px 16px 14px 44px", borderRadius: "12px",
                          fontSize: "16px", fontWeight: "600", outline: "none", transition: "border-color 0.15s ease, box-shadow 0.15s ease",
                          boxSizing: "border-box"
                        }}
                        onFocus={(e) => { setFocusedField("username"); e.currentTarget.style.borderColor = ambientGlowColor; e.currentTarget.style.boxShadow = `0 0 0 3px ${ambientGlowColor}22`; }}
                        onBlur={(e) => { setFocusedField(null); e.currentTarget.style.borderColor = recognizedClass ? "#10b981" : (isDarkMode ? "rgba(255,255,255,0.12)" : "rgba(28,10,0,0.14)"); e.currentTarget.style.boxShadow = "none"; }}
                      />
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    <label htmlFor="kaevrix-login-passkey" style={{ fontSize: "12px", fontWeight: "700", color: labelColor, letterSpacing: "0.6px", textTransform: "uppercase" }}>
                      Passkey
                    </label>
                    <div
                      style={{ position: "relative" }}
                      onMouseEnter={() => setIsPasswordHovered(true)}
                      onMouseLeave={() => setIsPasswordHovered(false)}
                    >
                      <KeyRound size={16} style={{ position: "absolute", left: "16px", top: "50%", transform: "translateY(-50%)", color: textMuted, pointerEvents: "none" }} />
                      <input
                        id="kaevrix-login-passkey"
                        type={showLoginPassword ? "text" : "password"}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Your passkey"
                        required
                        style={{
                          width: "100%", background: isDarkMode ? "rgba(255,255,255,0.05)" : "rgba(255,255,255,0.65)",
                          border: `2px solid ${isDarkMode ? "rgba(255,255,255,0.12)" : "rgba(28,10,0,0.14)"}`,
                          color: textColor, padding: "14px 48px 14px 44px", borderRadius: "12px",
                          fontSize: "16px", fontWeight: "600", outline: "none", transition: "border-color 0.15s ease, box-shadow 0.15s ease",
                          boxSizing: "border-box"
                        }}
                        onFocus={(e) => { setFocusedField("password"); e.currentTarget.style.borderColor = ambientGlowColor; e.currentTarget.style.boxShadow = `0 0 0 3px ${ambientGlowColor}22`; }}
                        onBlur={(e) => { setFocusedField(null); e.currentTarget.style.borderColor = isDarkMode ? "rgba(255,255,255,0.12)" : "rgba(28,10,0,0.14)"; e.currentTarget.style.boxShadow = "none"; }}
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword((prev) => !prev)}
                        aria-label={showLoginPassword ? "Hide passkey" : "Show passkey"}
                        style={{
                          position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)",
                          background: "transparent", border: "none", color: textMuted, cursor: "pointer",
                          padding: "8px", display: "flex", alignItems: "center", justifyContent: "center"
                        }}
                      >
                        {showLoginPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoggingIn}
                    style={{
                      background: ambientGlowColor,
                      border: `2px solid ${isDarkMode ? "rgba(255,255,255,0.22)" : "#c2410c"}`,
                      borderRadius: "12px", padding: "16px 24px",
                      color: "#fff", fontSize: "15px", fontWeight: "800", letterSpacing: "1.2px",
                      textTransform: "uppercase", cursor: isLoggingIn ? "not-allowed" : "pointer",
                      boxShadow: isDarkMode
                        ? `0 4px 0 color-mix(in srgb, ${ambientGlowColor} 45%, #000), 0 10px 28px ${ambientGlowColor}50`
                        : `0 4px 0 #c2410c`,
                      transition: "transform 0.12s ease, box-shadow 0.12s ease, filter 0.15s ease",
                      marginTop: "8px",
                      opacity: isLoggingIn ? 0.7 : 1,
                      display: "flex", alignItems: "center", justifyContent: "center", gap: "8px"
                    }}
                    onMouseEnter={() => { if (!isLoggingIn) setIsSubmitHovered(true); }}
                    onMouseDown={(e) => {
                      if (!isLoggingIn) {
                        e.currentTarget.style.transform = "translateY(2px)";
                        e.currentTarget.style.boxShadow = isDarkMode
                          ? `0 2px 0 color-mix(in srgb, ${ambientGlowColor} 45%, #000), 0 4px 14px ${ambientGlowColor}40`
                          : "0 2px 0 #c2410c";
                      }
                    }}
                    onMouseUp={(e) => {
                      if (!isLoggingIn) {
                        e.currentTarget.style.transform = "translateY(0)";
                        e.currentTarget.style.boxShadow = isDarkMode
                          ? `0 4px 0 color-mix(in srgb, ${ambientGlowColor} 45%, #000), 0 10px 28px ${ambientGlowColor}50`
                          : "0 4px 0 #c2410c";
                      }
                    }}
                    onMouseLeave={(e) => {
                      setIsSubmitHovered(false);
                      e.currentTarget.style.transform = "translateY(0)";
                      e.currentTarget.style.boxShadow = isDarkMode
                        ? `0 4px 0 color-mix(in srgb, ${ambientGlowColor} 45%, #000), 0 10px 28px ${ambientGlowColor}50`
                        : "0 4px 0 #c2410c";
                    }}
                  >
                    <Play size={15} fill="currentColor" />
                    <span>{isLoggingIn ? "Entering..." : "Enter Arena"}</span>
                  </button>

                  <div style={{ textAlign: "center", marginTop: "8px", fontSize: "13px", color: textMuted }}>
                    New here?{" "}
                    <button
                      type="button"
                      onClick={() => { sound.playClockTick(); setAuthMode("signup"); setSignUpStep(1); }}
                      style={{ background: "transparent", border: "none", color: isDarkMode ? ambientGlowColor : "#c2410c", fontWeight: "700", cursor: "pointer", fontSize: "13px", padding: 0, textDecoration: "underline", textUnderlineOffset: "3px" }}
                    >
                      Start a New Game
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* ─── SIGN UP STEP 1 — CHARACTER SELECT ─── */}
            {authMode === "signup" && signUpStep === 1 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "0", minHeight: "0" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "18px" }}>
                  <button
                    type="button"
                    onClick={() => { sound.playClockTick(); setAuthMode("menu"); }}
                    style={backButtonStyle}
                    onMouseEnter={(e) => { e.currentTarget.style.color = textColor; e.currentTarget.style.borderColor = currentThemeColor; e.currentTarget.style.transform = "translateX(-2px)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = textMuted; e.currentTarget.style.borderColor = isDarkMode ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.09)"; e.currentTarget.style.transform = "translateX(0)"; }}
                  >
                    <ArrowLeft size={14} />
                    <span>Main Menu</span>
                  </button>
                  <span style={{ fontSize: "10px", fontWeight: "800", letterSpacing: "1.8px", color: textMuted, textTransform: "uppercase", opacity: 0.75 }}>
                    STEP 01 / 03
                  </span>
                </div>

                {/* Title */}
                <div style={{ marginBottom: "28px" }}>
                  <div style={{ fontFamily: "var(--font-gamer)", fontSize: "13px", fontWeight: "900", letterSpacing: "4px", color: textMuted, textTransform: "uppercase", marginBottom: "6px" }}>— Select Your Class —</div>
                  <div style={{ fontFamily: "var(--font-gamer)", fontSize: "28px", fontWeight: "900", letterSpacing: "2px", color: textColor }}>
                    {activeClass.name}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "8px" }}>
                    <div style={{ background: `${currentThemeColor}22`, border: `1px solid ${currentThemeColor}66`, borderRadius: "20px", padding: "4px 12px", fontSize: "11px", fontWeight: "800", color: currentThemeColor, letterSpacing: "1px", transition: "all 0.3s" }}>
                      {selectedClassIdx + 1} / {enhancedClasses.length}
                    </div>
                    <div style={{ fontSize: "11px", color: textMuted, letterSpacing: "0.5px" }}>Use arrows on right →</div>
                  </div>
                </div>

                {/* Description card */}
                <div style={{
                  background: isDarkMode ? `${currentThemeColor}0a` : `${currentThemeColor}08`,
                  border: `1.5px solid ${currentThemeColor}30`,
                  borderRadius: "16px", padding: "20px",
                  marginBottom: "28px", transition: "all 0.35s ease"
                }}>
                  <div style={{ fontSize: "12px", color: textMuted, lineHeight: "1.7", marginBottom: "18px" }}>
                    {activeClass.description}
                  </div>
                  {/* Stat bars */}
                  {[
                    { label: "FOCUS", value: classStats.focus },
                    { label: "SPEED", value: classStats.speed },
                    { label: "CHAOS", value: classStats.chaos },
                    { label: "DEFENSE", value: classStats.defense },
                  ].map(s => (
                    <div key={s.label} style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "9px" }}>
                      <span style={{ fontSize: "10px", color: textMuted, fontWeight: "800", letterSpacing: "1.5px", minWidth: "58px" }}>{s.label}</span>
                      <div style={{ flex: 1, height: "6px", background: isDarkMode ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.07)", borderRadius: "4px", overflow: "hidden" }}>
                        <div style={{
                          width: `${s.value}%`, height: "100%", borderRadius: "4px",
                          background: `linear-gradient(90deg, ${currentThemeColor} 0%, #ff8c00 100%)`,
                          transition: "width 0.45s cubic-bezier(0.4,0,0.2,1)",
                          boxShadow: `0 0 8px ${currentThemeColor}66`
                        }} />
                      </div>
                      <span style={{ fontSize: "11px", color: currentThemeColor, fontWeight: "900", minWidth: "26px", textAlign: "right", fontFamily: "var(--font-gamer)" }}>{s.value}</span>
                    </div>
                  ))}
                </div>

                {/* Unlock preview — first skill */}
                <div style={{ marginBottom: "24px", display: "flex", alignItems: "flex-start", gap: "12px" }}>
                  <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: `${currentThemeColor}22`, border: `1px solid ${currentThemeColor}44`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px", flexShrink: 0 }}>⚡</div>
                  <div>
                    <div style={{ fontSize: "10px", fontWeight: "800", color: textMuted, letterSpacing: "1px", textTransform: "uppercase", marginBottom: "3px" }}>STARTER SKILL</div>
                    <div style={{ fontSize: "13px", fontWeight: "800", color: currentThemeColor }}>{activeClass.skills[0]?.name}</div>
                    <div style={{ fontSize: "11px", color: textMuted, marginTop: "2px", lineHeight: "1.5" }}>{activeClass.skills[0]?.desc}</div>
                  </div>
                </div>

                <button
                  onClick={() => { sound.playClockTick(); setSignUpStep(2); }}
                  style={{
                    background: `linear-gradient(135deg, ${currentThemeColor} 0%, #ff8c00 100%)`,
                    border: "none", borderRadius: "14px", padding: "17px 20px",
                    color: "#fff", fontSize: "15px", fontWeight: "900", letterSpacing: "2px",
                    textTransform: "uppercase", cursor: "pointer",
                    boxShadow: `0 8px 30px ${currentThemeColor}40`, transition: "all 0.25s",
                    width: "100%"
                  }}
                  onMouseOver={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = `0 14px 40px ${currentThemeColor}55`; }}
                  onMouseOut={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = `0 8px 30px ${currentThemeColor}40`; }}
                >
                  ▶  LOCK IN — {activeClass.name.split("The ")[1] || activeClass.name}
                </button>

                <button
                  type="button"
                  onClick={() => { sound.playClockTick(); setSignUpStep(3); }}
                  style={{
                    background: "transparent",
                    border: `1.5px solid ${isDarkMode ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.15)"}`,
                    borderRadius: "14px",
                    padding: "12px 20px",
                    color: textColor,
                    fontSize: "13px",
                    fontWeight: "800",
                    letterSpacing: "1px",
                    cursor: "pointer",
                    transition: "all 0.2s",
                    width: "100%",
                    marginTop: "12px"
                  }}
                  onMouseOver={e => e.currentTarget.style.background = isDarkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)"}
                  onMouseOut={e => e.currentTarget.style.background = "transparent"}
                >
                  ⏭️ Skip Pathfinder & Create Account
                </button>

                <div style={{ textAlign: "center", marginTop: "14px" }}>
                  <span style={{ fontSize: "12px", color: textMuted }}>Already registered? </span>
                  <button type="button" onClick={() => { sound.playClockTick(); setAuthMode("signin"); }} style={{ background: "transparent", border: "none", color: currentThemeColor, fontWeight: "800", cursor: "pointer", fontSize: "12px", padding: 0 }}>
                    Sign In →
                  </button>
                </div>
              </div>
            )}



            {/* ─── SIGN UP STEP 2 — PATHFINDER QUESTIONS ─── */}
            {authMode === "signup" && signUpStep === 2 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "0" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "18px" }}>
                  <button
                    type="button"
                    onClick={handleQuestionBack}
                    style={backButtonStyle}
                    onMouseEnter={(e) => { e.currentTarget.style.color = textColor; e.currentTarget.style.borderColor = currentThemeColor; e.currentTarget.style.transform = "translateX(-2px)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = textMuted; e.currentTarget.style.borderColor = isDarkMode ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.09)"; e.currentTarget.style.transform = "translateX(0)"; }}
                  >
                    <ArrowLeft size={14} />
                    <span>Back</span>
                  </button>
                  <span style={{ fontSize: "10px", fontWeight: "800", letterSpacing: "1.8px", color: textMuted, textTransform: "uppercase", opacity: 0.75 }}>
                    STEP 02 / 03
                  </span>
                </div>

                <div style={{ marginBottom: "20px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                    <span style={{ fontSize: "11px", fontWeight: "800", color: labelColor, letterSpacing: "1px", textTransform: "uppercase" }}>
                      QUESTION {onboardingQ + 1} OF 5
                    </span>
                    <span style={{ fontSize: "12px", fontWeight: "800", color: currentThemeColor }}>
                      {Math.round(((onboardingQ) / 5) * 100)}% COMPLETE
                    </span>
                  </div>
                  <div style={{ height: "4px", background: isDarkMode ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)", borderRadius: "2px", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${((onboardingQ) / 5) * 100}%`, background: `linear-gradient(90deg, ${currentThemeColor} 0%, #ff8c00 100%)`, transition: "width 0.3s ease" }} />
                  </div>
                </div>

                <div style={{
                  background: isDarkMode ? `${currentThemeColor}05` : `${currentThemeColor}03`,
                  border: `1.5px solid ${currentThemeColor}20`,
                  borderRadius: "16px", padding: "24px",
                  marginBottom: "20px"
                }}>
                  <h2 style={{ fontSize: "20px", fontWeight: "800", color: textColor, marginBottom: "8px", lineHeight: "1.4", minHeight: "56px" }}>
                    {typedQuestion}
                    {isTypingQuestion && (
                      <span className="retro-arcade-blink" style={{ display: "inline-block", width: "2px", height: "20px", background: currentThemeColor, marginLeft: "2px", verticalAlign: "middle" }} />
                    )}
                  </h2>
                  <p style={{ color: textMuted, fontSize: "12px", marginBottom: "18px", lineHeight: "1.5" }}>
                    💡 {PATHFINDER_QUESTIONS[onboardingQ]?.hint}
                  </p>

                  <textarea
                    value={onboardingInputVal}
                    onChange={e => setOnboardingInputVal(e.target.value)}
                    onKeyDown={handleQuestionKeyDown}
                    placeholder={PATHFINDER_QUESTIONS[onboardingQ]?.placeholder}
                    rows={3}
                    style={{
                      width: "100%", background: isDarkMode ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
                      border: `1.5px solid ${isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.12)"}`,
                      color: textColor, padding: "14px 18px", borderRadius: "12px",
                      fontSize: "14px", fontWeight: "700", outline: "none", resize: "none",
                      fontFamily: "'Inter', sans-serif", lineHeight: "1.5", transition: "all 0.25s",
                      boxSizing: "border-box"
                    }}
                    onFocus={(e) => { e.currentTarget.style.borderColor = currentThemeColor; e.currentTarget.style.boxShadow = `0 0 0 3px ${currentThemeColor}18`; }}
                    onBlur={(e) => { e.currentTarget.style.borderColor = isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.12)"; e.currentTarget.style.boxShadow = "none"; }}
                  />
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                  <button
                    onClick={handleQuestionBack}
                    style={{
                      flex: 0.35, background: "transparent", border: `1.5px solid ${isDarkMode ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.12)"}`,
                      borderRadius: "12px", color: textMuted, fontWeight: "800", fontSize: "13px",
                      padding: "14px", cursor: "pointer", transition: "all 0.2s"
                    }}
                  >
                    BACK
                  </button>
                  <button
                    onClick={handleQuestionNext}
                    disabled={!onboardingInputVal.trim()}
                    style={{
                      flex: 1,
                      background: onboardingInputVal.trim() ? `linear-gradient(135deg, ${currentThemeColor} 0%, #ff8c00 100%)` : (isDarkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"),
                      border: "none", borderRadius: "12px",
                      color: onboardingInputVal.trim() ? "#fff" : textMuted,
                      fontSize: "14px", fontWeight: "900", letterSpacing: "1px",
                      textTransform: "uppercase", cursor: onboardingInputVal.trim() ? "pointer" : "not-allowed",
                      boxShadow: onboardingInputVal.trim() ? `0 6px 20px ${currentThemeColor}33` : "none",
                      transition: "all 0.25s"
                    }}
                  >
                    {onboardingQ === 4 ? "CONFIRM GOALS →" : "CONTINUE →"}
                  </button>
                </div>

                <div style={{ textAlign: "center", marginTop: "18px" }}>
                  <button
                    type="button"
                    onClick={() => { sound.playClockTick(); setSignUpStep(3); }}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: textMuted,
                      fontWeight: "700",
                      cursor: "pointer",
                      fontSize: "12px",
                      textDecoration: "underline",
                      padding: 0
                    }}
                  >
                    Skip Interview & Skip Directly to Account Creation
                  </button>
                </div>
              </div>
            )}

            {/* ─── SIGN UP STEP 3 — CREDENTIALS ─── */}
            {authMode === "signup" && signUpStep === 3 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "0" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "18px" }}>
                  <button
                    type="button"
                    onClick={() => { sound.playClockTick(); setSignUpStep(2); }}
                    style={backButtonStyle}
                    onMouseEnter={(e) => { e.currentTarget.style.color = textColor; e.currentTarget.style.borderColor = currentThemeColor; e.currentTarget.style.transform = "translateX(-2px)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = textMuted; e.currentTarget.style.borderColor = isDarkMode ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.09)"; e.currentTarget.style.transform = "translateX(0)"; }}
                  >
                    <ArrowLeft size={14} />
                    <span>Questions</span>
                  </button>
                  <span style={{ fontSize: "10px", fontWeight: "800", letterSpacing: "1.8px", color: textMuted, textTransform: "uppercase", opacity: 0.75 }}>
                    STEP 03 / 03
                  </span>
                </div>

                <div style={{ marginBottom: "22px" }}>
                  <div style={{ fontFamily: "var(--font-gamer)", fontSize: "24px", fontWeight: "900", letterSpacing: "3px", color: textColor }}>
                    NEW GAME
                  </div>
                  <div style={{ fontSize: "12px", color: textMuted, marginTop: "4px" }}>Set your gamer tag and passkey to begin</div>
                </div>

                <form onSubmit={handleRegisterSubmit} style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                  {signUpError && (
                    <div style={{ background: "rgba(239,68,68,0.08)", border: "1.5px solid rgba(239,68,68,0.25)", color: "#ef4444", padding: "12px 16px", borderRadius: "12px", fontSize: "13px", fontWeight: "700" }}>
                      🚨 {signUpError}
                    </div>
                  )}

                  {/* Avatar row */}
                  <div style={{ display: "flex", alignItems: "center", gap: "14px", background: isDarkMode ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)", border: `1.5px solid ${currentThemeColor}22`, borderRadius: "14px", padding: "14px 18px" }}>
                    <div style={{ width: "46px", height: "46px", borderRadius: "50%", background: isDarkMode ? "#0f172a" : "#fff", border: `2px solid ${currentThemeColor}`, overflow: "hidden", flexShrink: 0 }}>
                      <img src={avatar} alt="Avatar" className={isGlitching ? "glitch-active" : ""} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                    </div>
                    <div>
                      <div style={{ fontSize: "10px", color: textMuted, fontWeight: "800", letterSpacing: "1px", textTransform: "uppercase" }}>Identity Matrix</div>
                      <button type="button" onClick={handleShuffleAvatar} style={{ border: "none", background: "transparent", color: currentThemeColor, padding: 0, fontSize: "12px", fontWeight: "800", cursor: "pointer", marginTop: "2px" }}>
                        🎲 Re-Roll Avatar
                      </button>
                    </div>
                    <div style={{ marginLeft: "auto", background: `${currentThemeColor}22`, borderRadius: "8px", padding: "4px 10px", fontSize: "10px", color: currentThemeColor, fontWeight: "800", letterSpacing: "1px" }}>
                      {activeClass.icon} {activeClass.name.split("The ")[1] || activeClass.name}
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label style={{ fontSize: "11px", fontWeight: "800", color: labelColor, letterSpacing: "1px", textTransform: "uppercase" }}>Gamer Tag</label>
                    <div
                      style={{ position: "relative" }}
                      onMouseEnter={() => setIsPasswordHovered(true)}
                      onMouseLeave={() => setIsPasswordHovered(false)}
                    >
                      <span style={{ position: "absolute", left: "16px", top: "50%", transform: "translateY(-50%)", fontSize: "16px", opacity: 0.5 }}>👤</span>
                      <input
                        type="text"
                        value={signUpUsername}
                        onChange={(e) => setSignUpUsername(e.target.value)}
                        placeholder="Choose a unique tag..."
                        required
                        maxLength={15}
                        style={{
                          width: "100%", background: isDarkMode ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
                          border: `1.5px solid ${isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.12)"}`,
                          color: textColor, padding: "15px 20px 15px 46px", borderRadius: "14px",
                          fontSize: "15px", fontWeight: "700", outline: "none", transition: "all 0.25s", boxSizing: "border-box"
                        }}
                        onFocus={(e) => { e.currentTarget.style.borderColor = currentThemeColor; e.currentTarget.style.boxShadow = `0 0 0 3px ${currentThemeColor}18`; }}
                        onBlur={(e) => { e.currentTarget.style.borderColor = isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.12)"; e.currentTarget.style.boxShadow = "none"; }}
                      />
                    </div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label style={{ fontSize: "11px", fontWeight: "800", color: labelColor, letterSpacing: "1px", textTransform: "uppercase" }}>Passkey</label>
                    <div
                      style={{ position: "relative" }}
                      onMouseEnter={() => setIsPasswordHovered(true)}
                      onMouseLeave={() => setIsPasswordHovered(false)}
                    >
                      <span style={{ position: "absolute", left: "16px", top: "50%", transform: "translateY(-50%)", fontSize: "16px", opacity: 0.5 }}>🔑</span>
                      <input
                        type="password"
                        value={signUpPassword}
                        onChange={(e) => setSignUpPassword(e.target.value)}
                        placeholder="•••••••• (Min 4 chars)"
                        required
                        minLength={4}
                        style={{
                          width: "100%", background: isDarkMode ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
                          border: `1.5px solid ${isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.12)"}`,
                          color: textColor, padding: "15px 20px 15px 46px", borderRadius: "14px",
                          fontSize: "15px", fontWeight: "700", outline: "none", transition: "all 0.25s", boxSizing: "border-box"
                        }}
                        onFocus={(e) => { e.currentTarget.style.borderColor = currentThemeColor; e.currentTarget.style.boxShadow = `0 0 0 3px ${currentThemeColor}18`; }}
                        onBlur={(e) => { e.currentTarget.style.borderColor = isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.12)"; e.currentTarget.style.boxShadow = "none"; }}
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isRegistering}
                    style={{
                      background: `linear-gradient(135deg, ${currentThemeColor} 0%, #ff8c00 100%)`,
                      border: "none", borderRadius: "14px", padding: "17px 20px",
                      color: "#fff", fontSize: "15px", fontWeight: "900", letterSpacing: "2px",
                      textTransform: "uppercase", cursor: isRegistering ? "not-allowed" : "pointer",
                      boxShadow: `0 8px 30px ${currentThemeColor}40`,
                      transition: "all 0.25s", marginTop: "4px",
                      opacity: isRegistering ? 0.7 : 1,
                    }}
                    onMouseOver={(e) => { if (!isRegistering) { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = `0 12px 35px ${currentThemeColor}55`; } }}
                    onMouseOut={(e) => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = `0 8px 30px ${currentThemeColor}40`; }}
                  >
                    {isRegistering ? "CREATING..." : "▶  START NEW CAMPAIGN"}
                  </button>

                  <div style={{ textAlign: "center" }}>
                    <span style={{ fontSize: "12px", color: textMuted }}>Already registered? </span>
                    <button type="button" onClick={() => { sound.playClockTick(); setAuthMode("signin"); }} style={{ background: "transparent", border: "none", color: currentThemeColor, fontWeight: "800", cursor: "pointer", fontSize: "12px", padding: 0 }}>
                      Continue Saved Game →
                    </button>
                  </div>
                </form>
              </div>
            )}

          </div>

          {/* ══════════════════════════════════════════════
              RIGHT PANEL — GAME CHARACTER SHOWCASE
          ══════════════════════════════════════════════ */}
          <div style={{
            flex: 1,
            position: "relative",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}>
            {/* Light Mode Panel Background */}
            <div style={{
              position: "absolute", inset: 0,
              background: "radial-gradient(ellipse at center, rgba(255,106,0,0.07) 0%, transparent 65%)",
              opacity: isDarkMode ? 0 : 1,
              transition: "opacity 0.4s ease-in-out",
              pointerEvents: "none",
              zIndex: 0,
            }} />

            {/* Dark Mode Panel Background */}
            <div style={{
              position: "absolute", inset: 0,
              background: `radial-gradient(ellipse at center, ${currentThemeColor}0f 0%, transparent 65%)`,
              opacity: isDarkMode ? 1 : 0,
              transition: "opacity 0.4s ease-in-out",
              pointerEvents: "none",
              zIndex: 0,
            }} />

            {/* Decorative background orb (Light Mode) */}
            <div style={{
              position: "absolute",
              width: "420px", height: "420px",
              borderRadius: "50%",
              background: "radial-gradient(circle, rgba(255,106,0,0.07) 0%, transparent 70%)",
              filter: "blur(50px)",
              opacity: isDarkMode ? 0 : 1,
              transition: "opacity 0.4s ease-in-out",
              pointerEvents: "none",
              zIndex: 1,
            }} />

            {/* Decorative background orb (Dark Mode) */}
            <div style={{
              position: "absolute",
              width: "420px", height: "420px",
              borderRadius: "50%",
              background: `radial-gradient(circle, ${currentThemeColor}12 0%, transparent 70%)`,
              filter: "blur(50px)",
              opacity: isDarkMode ? 1 : 0,
              transition: "opacity 0.4s ease-in-out",
              pointerEvents: "none",
              zIndex: 1,
            }} />

            {/* Concentric ring decorations */}
            <div style={{
              position: "absolute",
              width: "380px", height: "380px",
              borderRadius: "50%",
              border: `1px solid ${ambientGlowColor}${isDarkMode ? "18" : "22"}`,
              animation: "portalOrbitalSpin 30s linear infinite",
              pointerEvents: "none",
              transition: "border-color 0.4s ease-in-out",
              zIndex: 2,
            }} />
            <div style={{
              position: "absolute",
              width: "280px", height: "280px",
              borderRadius: "50%",
              border: `1px dashed ${ambientGlowColor}${isDarkMode ? "22" : "18"}`,
              animation: "portalOrbitalSpin 20s linear infinite reverse",
              pointerEvents: "none",
              transition: "border-color 0.4s ease-in-out",
              zIndex: 2,
            }} />

            {/* Glowing projector pad at the bottom (Light Mode) */}
            <div style={{
              position: "absolute",
              bottom: "120px",
              width: "220px", height: "28px",
              background: "radial-gradient(ellipse, rgba(255,106,0,0.35) 0%, transparent 75%)",
              borderRadius: "50%",
              filter: "blur(8px)",
              opacity: isDarkMode ? 0 : 1,
              transition: "opacity 0.4s ease-in-out",
              pointerEvents: "none",
              zIndex: 2,
            }} />

            {/* Glowing projector pad at the bottom (Dark Mode) */}
            <div style={{
              position: "absolute",
              bottom: "120px",
              width: "220px", height: "28px",
              background: `radial-gradient(ellipse, ${currentThemeColor}99 0%, transparent 75%)`,
              borderRadius: "50%",
              filter: "blur(8px)",
              opacity: isDarkMode ? 1 : 0,
              transition: "opacity 0.4s ease-in-out",
              pointerEvents: "none",
              zIndex: 2,
            }} />

            {/* Light cone (Light Mode) */}
            <div style={{
              position: "absolute",
              bottom: "120px",
              width: "240px", height: "340px",
              background: "linear-gradient(to top, rgba(255,106,0,0.11) 0%, transparent 75%)",
              clipPath: "polygon(15% 0%, 85% 0%, 100% 100%, 0% 100%)",
              opacity: isDarkMode ? 0 : 1,
              transition: "opacity 0.4s ease-in-out",
              pointerEvents: "none",
              zIndex: 2,
            }} />

            {/* Light cone (Dark Mode) */}
            <div style={{
              position: "absolute",
              bottom: "120px",
              width: "240px", height: "340px",
              background: `linear-gradient(to top, ${currentThemeColor}25 0%, transparent 75%)`,
              clipPath: "polygon(15% 0%, 85% 0%, 100% 100%, 0% 100%)",
              opacity: isDarkMode ? 1 : 0,
              transition: "opacity 0.4s ease-in-out",
              pointerEvents: "none",
              zIndex: 2,
            }} />

            {/* ── CAROUSEL NAV ARROWS (only during class select) ── */}
            {authMode === "signup" && signUpStep === 1 && (
              <>
                {/* Left Arrow */}
                <button
                  onClick={() => navigateCarousel('left')}
                  style={{
                    position: "absolute", left: "16px", top: "50%", transform: "translateY(-50%)",
                    zIndex: 10, width: "52px", height: "52px", borderRadius: "50%",
                    background: isDarkMode ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.65)",
                    border: `2px solid ${currentThemeColor}88`,
                    color: currentThemeColor, fontSize: "26px", fontWeight: "900",
                    cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                    backdropFilter: "blur(8px)",
                    boxShadow: `0 0 20px ${currentThemeColor}44`,
                    transition: "all 0.2s ease",
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = currentThemeColor; e.currentTarget.style.color = "#fff"; e.currentTarget.style.transform = "translateY(-50%) scale(1.1)"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = isDarkMode ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.65)"; e.currentTarget.style.color = currentThemeColor; e.currentTarget.style.transform = "translateY(-50%) scale(1)"; }}
                >‹</button>

                {/* Right Arrow */}
                <button
                  onClick={() => navigateCarousel('right')}
                  style={{
                    position: "absolute", right: "16px", top: "50%", transform: "translateY(-50%)",
                    zIndex: 10, width: "52px", height: "52px", borderRadius: "50%",
                    background: isDarkMode ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.65)",
                    border: `2px solid ${currentThemeColor}88`,
                    color: currentThemeColor, fontSize: "26px", fontWeight: "900",
                    cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
                    backdropFilter: "blur(8px)",
                    boxShadow: `0 0 20px ${currentThemeColor}44`,
                    transition: "all 0.2s ease",
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = currentThemeColor; e.currentTarget.style.color = "#fff"; e.currentTarget.style.transform = "translateY(-50%) scale(1.1)"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = isDarkMode ? "rgba(0,0,0,0.55)" : "rgba(255,255,255,0.65)"; e.currentTarget.style.color = currentThemeColor; e.currentTarget.style.transform = "translateY(-50%) scale(1)"; }}
                >›</button>
              </>
            )}

            {/* Grounded Stage Horizon (Layer 1 — 0.25x parallax) */}
            <div style={{
              position: "absolute",
              bottom: "56px",
              width: "420px",
              height: "96px",
              borderRadius: "50%",
              background: isDarkMode
                ? `radial-gradient(ellipse at center, ${ambientGlowColor}24 0%, transparent 72%)`
                : `radial-gradient(ellipse at center, rgba(255,106,0,0.16) 0%, transparent 72%)`,
              borderTop: `1.5px solid ${isDarkMode ? `${ambientGlowColor}33` : "rgba(255,106,0,0.18)"}`,
              transform: `translate3d(${parallax.x * 5}px, ${parallax.y * 3}px, 0)`,
              transition: "transform 0.35s ease-out",
              pointerEvents: "none",
              zIndex: 1,
            }} />

            {/* Mid-ground peeking squad Blobatars (stationary, shown outside signup step 1) */}
            {!(authMode === "signup" && signUpStep === 1) && (
              <>
                <div style={{
                  position: "absolute",
                  bottom: "128px",
                  left: "calc(50% - 210px)",
                  width: "82px",
                  height: "82px",
                  opacity: isDarkMode ? 0.55 : 0.7,
                  filter: `drop-shadow(0 8px 16px ${isDarkMode ? "rgba(0,0,0,0.5)" : "rgba(255,106,0,0.18)"})`,
                  transform: isHidingFromPasskey
                    ? "perspective(500px) rotateY(32deg) translateX(8px) rotate(10deg)"
                    : `translateY(${isSubmitHovered ? -8 : 0}px) rotate(-8deg)`,
                  transition: "transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)",
                  pointerEvents: "none",
                  zIndex: 2,
                }}>
                  <div style={{ width: "100%", height: "100%", animation: "squadBreathe 3.4s ease-in-out infinite" }}>
                    <UserAvatar seed="speedrunner" size="full" gazeTarget={isHidingFromPasskey ? { x: 5000, y: 420 } : "rest"} alt="Squadmate" />
                  </div>
                </div>
                <div style={{
                  position: "absolute",
                  bottom: "136px",
                  right: "calc(50% - 215px)",
                  width: "74px",
                  height: "74px",
                  opacity: isDarkMode ? 0.5 : 0.65,
                  filter: `drop-shadow(0 8px 16px ${isDarkMode ? "rgba(0,0,0,0.5)" : "rgba(255,106,0,0.18)"})`,
                  transform: isHidingFromPasskey
                    ? "perspective(500px) rotateY(32deg) translateX(10px) rotate(14deg)"
                    : `translateY(${isSubmitHovered ? -10 : 0}px) rotate(9deg)`,
                  transition: "transform 0.4s cubic-bezier(0.22, 1, 0.36, 1)",
                  pointerEvents: "none",
                  zIndex: 2,
                }}>
                  <div style={{ width: "100%", height: "100%", animation: "squadBreathe 3.9s ease-in-out 0.9s infinite" }}>
                    <UserAvatar seed="vibechecker" size="full" gazeTarget={isHidingFromPasskey ? { x: 5000, y: 420 } : "rest"} alt="Squadmate" />
                  </div>
                </div>
              </>
            )}

            {/* Interactive character dialogue bubble on Continue */}
            {authMode === "signin" && (
              <div style={{
                position: "relative",
                zIndex: 5,
                marginBottom: "16px",
                padding: "10px 18px",
                borderRadius: "14px",
                background: isDarkMode ? "rgba(17,24,39,0.88)" : "rgba(255,255,255,0.92)",
                border: `2px solid ${loginError ? "#ef4444" : (recognizedClass ? "#10b981" : (isDarkMode ? "rgba(255,255,255,0.16)" : "rgba(28,10,0,0.14)"))}`,
                boxShadow: isDarkMode ? "0 8px 24px rgba(0,0,0,0.35)" : "0 6px 18px rgba(28,10,0,0.08)",
                fontSize: "13px",
                fontWeight: "600",
                color: loginError ? "#ef4444" : textColor,
                textAlign: "center",
                maxWidth: "280px",
                transform: `translate3d(${parallax.x * 14}px, ${parallax.y * 8}px, 0)`,
                transition: "transform 0.3s ease-out, border-color 0.2s ease",
              }}>
                {loginError
                  ? "Hmm, that didn’t match."
                  : isAvatarPoked
                    ? ["Hey, that tickles!", "Eyes on the arena!", "Ready when you are!"][pokeCount % 3]
                    : isSubmitHovered
                      ? "Let’s go!"
                      : isHidingFromPasskey
                        ? "Looking away—your secret’s safe."
                        : recognizedClass
                          ? `Welcome back, ${loginUsername.trim()}.`
                          : focusedField === "username"
                            ? "Who’s stepping into the arena?"
                            : "Ready for another round?"}
                <div style={{
                  position: "absolute",
                  bottom: "-7px",
                  left: "50%",
                  transform: "translateX(-50%) rotate(45deg)",
                  width: "10px",
                  height: "10px",
                  background: isDarkMode ? "rgba(17,24,39,0.95)" : "rgba(255,255,255,0.96)",
                  borderRight: `2px solid ${loginError ? "#ef4444" : (recognizedClass ? "#10b981" : (isDarkMode ? "rgba(255,255,255,0.16)" : "rgba(28,10,0,0.14)"))}`,
                  borderBottom: `2px solid ${loginError ? "#ef4444" : (recognizedClass ? "#10b981" : (isDarkMode ? "rgba(255,255,255,0.16)" : "rgba(28,10,0,0.14)"))}`,
                }} />
              </div>
            )}

            {/* Breathing & interactive gaze character avatar (Layer 2 — 0.8x parallax) */}
            <div
              className="retro-breathing-character"
              onClick={() => {
                sound.playClockTick();
                setPokeCount((c) => c + 1);
                setIsAvatarPoked(true);
                setTimeout(() => setIsAvatarPoked(false), 1200);
              }}
              title="Say hi!"
              style={{
              position: "relative",
              zIndex: 3,
              width: "260px", height: "260px",
              cursor: "pointer",
              filter: authMode === "signin"
                ? `drop-shadow(0 0 ${recognizedClass || isSubmitHovered ? "48px" : "40px"} ${recognizedClass ? "#10b98199" : `${ambientGlowColor}${isDarkMode ? "cc" : "88"}`})`
                : `drop-shadow(0 0 40px ${ambientGlowColor}${isDarkMode ? "bb" : "88"})`,
              transform: isAvatarPoked
                ? `translate3d(${parallax.x * 16}px, ${parallax.y * 10 - 8}px, 0) scale(1.08, 0.94)`
                : authMode === "signin"
                  ? (isHidingFromPasskey
                      ? `translate3d(${parallax.x * 16 + 22}px, ${parallax.y * 10}px, 0) perspective(700px) rotateY(34deg) rotate(8deg) scale(1.02)`
                      : isSubmitHovered
                        ? `translate3d(${parallax.x * 16}px, ${parallax.y * 10 - 8}px, 0) scale(1.08)`
                        : recognizedClass
                          ? `translate3d(${parallax.x * 16}px, ${parallax.y * 10 - 6}px, 0) scale(1.06)`
                          : `translate3d(${parallax.x * 16}px, ${parallax.y * 10 - 3}px, 0) scale(1.03)`)
                  : `translate3d(${parallax.x * 14}px, ${parallax.y * 8}px, 0) scale(1)`,
              transition: "transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), filter 0.35s ease",
              marginBottom: "20px",
              animation: loginError && authMode === "signin"
                ? "avatarHeadShake 0.4s ease"
                : (authMode === "signup" && signUpStep === 1 && carouselDir
                    ? `carouselSlide${carouselDir === 'right' ? 'Out' : 'In'} 0.2s ease`
                    : undefined),
            }}>
              <UserAvatar
                user={authMode === "signup" && signUpStep === 1
                  ? undefined
                  : (authMode === "signin" && recognizedAvatar ? recognizedAvatar : avatar)}
                seed={authMode === "signup" && signUpStep === 1
                  ? (activeClass.avatarSeed || activeClass.id)
                  : (authMode === "signin" && loginUsername.trim().length >= 3 ? loginUsername.trim() : activeClass.avatarSeed || activeClass.id)}
                size="full"
                interactiveGaze={true}
                gazeTarget={isHidingFromPasskey ? { x: 5000, y: 420 } : "pointer"}
                alt="Arena character"
                className={isGlitching ? "glitch-active" : ""}
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            </div>

            {/* Class badge under character */}
            <div style={{
              position: "relative", zIndex: 4,
              display: "flex", flexDirection: "column", alignItems: "center", gap: "6px",
            }}>
              <div style={{
                background: isDarkMode ? "rgba(0,0,0,0.7)" : "rgba(255,255,255,0.85)",
                border: `1.5px solid ${ambientGlowColor}`,
                borderRadius: "30px", padding: "8px 20px",
                display: "flex", alignItems: "center", gap: "8px",
                backdropFilter: "blur(12px)",
                boxShadow: `0 0 20px ${ambientGlowColor}33`,
              }}>
                <span style={{ fontSize: "16px" }}>{activeClass.icon}</span>
                <span style={{
                  fontFamily: "var(--font-gamer)", fontSize: "14px", fontWeight: "900",
                  letterSpacing: "2px", color: ambientGlowColor, textTransform: "uppercase"
                }}>{activeClass.name}</span>
              </div>
              {/* Dot indicators under class badge — only during Step 1 */}
              {authMode === "signup" && signUpStep === 1 ? (
                <div style={{ display: "flex", gap: "6px", marginTop: "4px" }}>
                  {enhancedClasses.map((c, i) => (
                    <button
                      key={c.id}
                      onClick={() => { sound.playClockTick(); setSelectedClassId(c.id); }}
                      style={{
                        width: i === selectedClassIdx ? "22px" : "7px", height: "7px",
                        borderRadius: "4px", border: "none", padding: 0, cursor: "pointer",
                        background: i === selectedClassIdx ? currentThemeColor : (isDarkMode ? "rgba(255,255,255,0.25)" : "rgba(0,0,0,0.18)"),
                        transition: "all 0.25s ease",
                      }}
                    />
                  ))}
                </div>
              ) : authMode === "signin" ? (
                <div style={{
                  fontSize: "11px",
                  color: recognizedClass ? "#10b981" : textMuted,
                  fontWeight: "700",
                  letterSpacing: "1px",
                }}>
                  {recognizedClass ? "Profile found" : "Continue journey"}
                </div>
              ) : (
                <div style={{ fontSize: "10px", color: "#10b981", fontWeight: "800", letterSpacing: "2px", textTransform: "uppercase" }}>
                  ● SYSTEM ONLINE
                </div>
              )}
            </div>

          </div>

        </div>
      )}

      <style>{`
        .class-carousel::-webkit-scrollbar {
          display: none;
        }
        @keyframes avatarHeadShake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px) rotate(-2deg); }
          40% { transform: translateX(8px) rotate(2deg); }
          60% { transform: translateX(-5px) rotate(-1deg); }
          80% { transform: translateX(5px) rotate(1deg); }
        }
        @keyframes logoFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-3px); }
        }
        @keyframes squadBreathe {
          0%, 100% { transform: scale(0.96); }
          50% { transform: scale(1.06); }
        }
      `}</style>
    </div>
  );
}
