import { useState, useEffect, useLayoutEffect, useRef } from "react";
import * as sound from "../../utils/audio";
import { CHARACTER_CLASSES } from "../../utils/characterClasses";
import { getBlobatarUrl } from "../../utils/avatar";

const BACKEND_URL = typeof window !== "undefined" && ["localhost", "127.0.0.1", "::1", "[::1]"].includes(window.location.hostname)
  ? `http://${window.location.hostname === "localhost" ? "127.0.0.1" : window.location.hostname}:5000`
  : "";
const getAvatarUrl = (seed) => getBlobatarUrl(seed);

import { CLASS_COLORS, CLASS_ICONS, CLASS_STATS, PATHFINDER_QUESTIONS, RETRO_TIPS } from "../../utils/authConstants";

export function useWelcomeState({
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
  // Theme styling toggle state: "workspace" or "retro-game"
  const [portalStyle, setPortalStyle] = useState(() => localStorage.getItem("kaevrix_portal_style") || "workspace");
  const [showMusicSettings, setShowMusicSettings] = useState(false);
  
  const [authMode, setAuthMode] = useState("menu"); // menu, signin, signup
  const [retroShowForm, setRetroShowForm] = useState(false);
  const [retroTipIdx, setRetroTipIdx] = useState(0);

  useEffect(() => {
    const tipInterval = setInterval(() => {
      setRetroTipIdx(prev => (prev + 1) % RETRO_TIPS.length);
    }, 6000);
    return () => clearInterval(tipInterval);
  }, []);
    
  return { /* TODO: all state */ };
}