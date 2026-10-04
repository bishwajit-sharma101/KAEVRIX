import { useState, useEffect, useMemo } from "react";
import * as sound from "../../utils/audio";
import CommunityTab from "../Community/CommunityTab";
import { avatarService } from "../../utils/avatar";
import { UserAvatar } from "../../components/common/UserAvatar";
import { storageService } from "../../services/storageService";

import { 
  TIER_COLORS, 
  PRESET_COSMETICS,
  getCatConfig,
  renderSleepingCat,
  renderIdleWalkCat,
  renderPlayingCat,
  renderYarnBall
} from "./cosmetics/presetCosmetics";
import ProfileStyles from "./cosmetics/ProfileStyles";

export default function ProfilePanel({ 
  username, 
  selectedClass, 
  onSurpassLimits, 
  handleLogout,
  isDarkMode,
  setIsDarkMode,
  isMusicMuted,
  setIsMusicMuted,
  musicProfile,
  setMusicProfile,
  showSystemSettings,
  setShowSystemSettings
}) {
  const profileAccentColor = "#a855f7"; // premium neon purple/violet
  const profileAccentBg = "rgba(168, 85, 247, 0.15)";
  const profileAccentBorder = "1.5px solid #a855f7";

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cosmeticIndex, setCosmeticIndex] = useState(0);

  const profileEffect = profile?.cosmetics?.profileEffect;
  const avatarFrame = profile?.cosmetics?.avatarFrame;
  const blobatarSeed = profile?.cosmetics?.avatarSeed || storageService.getBlobatarSeed(username);

  const savedRoadmapStr = localStorage.getItem(`kaevrix_roadmap_progress_${username}`);
  const savedRoadmap = savedRoadmapStr ? JSON.parse(savedRoadmapStr) : null;
  const isHellMode = savedRoadmap?.difficulty === "Hell";

  useEffect(() => {
    fetchProfile();
  }, [username]);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const BACKEND_URL = typeof window !== "undefined" && ["localhost", "127.0.0.1", "::1", "[::1]"].includes(window.location.hostname)
        ? `http://${window.location.hostname === "localhost" ? "127.0.0.1" : window.location.hostname}:5000`
        : "";
      const res = await fetch(`${BACKEND_URL}/api/profile/${username}`);
      if (res.ok) {
        const data = await res.json();
        setProfile(data);
        
        // Auto-sync active cosmetic index
        if (data?.cosmetics) {
          const idx = PRESET_COSMETICS.findIndex(
            c => c.profileEffect === data.cosmetics.profileEffect &&
                 c.avatarFrame === data.cosmetics.avatarFrame &&
                 c.banner === data.cosmetics.banner
          );
          if (idx !== -1) {
            setCosmeticIndex(idx);
          }
        }
      }
    } catch (err) {
      console.error("Failed to load profile:", err);
    } finally {
      setLoading(false);
    }
  };

  // Companion state machine hooks
  const [companionState, setCompanionState] = useState("idle");
  const [companionX, setCompanionX] = useState(30); // percentage (15% to 85%)
  const [companionFacing, setCompanionFacing] = useState("right");
  const [targetX, setTargetX] = useState(30);
  const [yarnX, setYarnX] = useState(null);
  const [speechText, setSpeechText] = useState("");
  const [showSpeech, setShowSpeech] = useState(false);

  // Memoized background particle styles to prevent Math.random() recalculations on walk loop renders
  const particlesConfig = useMemo(() => {
    const configs = {};
    
    // Helper to generate N items with random values
    const makeRandomArray = (count, generator) => {
      const arr = [];
      for (let i = 0; i < count; i++) {
        arr.push(generator(i));
      }
      return arr;
    };

    configs["thunder-storm"] = makeRandomArray(30, () => ({
      left: (Math.random() * 120) - 10,
      height: 20 + Math.random() * 30,
      delay: Math.random(),
      duration: 0.2 + Math.random() * 0.3
    }));

    configs["inferno"] = makeRandomArray(40, () => ({
      left: Math.random() * 100,
      size: 4 + Math.random() * 8,
      color: Math.random() > 0.5 ? "#ffaa00" : "#ff3300",
      delay: Math.random() * 2,
      duration: 1 + Math.random() * 2
    }));

    configs["rage"] = makeRandomArray(50, () => ({
      left: Math.random() * 100,
      size: 4 + Math.random() * 10,
      color: Math.random() > 0.5 ? "#ff0000" : "#550000",
      delay: Math.random() * 2,
      duration: 0.5 + Math.random() * 1.5
    }));

    configs["void"] = makeRandomArray(30, () => ({
      left: Math.random() * 100,
      size: 10 + Math.random() * 20,
      color: Math.random() > 0.5 ? "rgba(138,43,226,0.8)" : "rgba(75,0,130,0.8)",
      delay: Math.random() * 2,
      duration: 2 + Math.random() * 3
    }));

    configs["matrix-glitch"] = makeRandomArray(20, () => ({
      left: Math.random() * 100,
      delay: Math.random() * 2,
      duration: 2 + Math.random() * 2
    }));

    configs["blizzard"] = makeRandomArray(40, () => ({
      left: Math.random() * 100,
      size: 4 + Math.random() * 6,
      delay: Math.random() * 2,
      duration: 1 + Math.random() * 2
    }));

    configs["magical-girl-hearts"] = makeRandomArray(8, () => ({
      top: Math.random() * 60,
      left: Math.random() * 100,
      fontSize: 20 + Math.random() * 40,
      delay: Math.random() * 2,
      duration: 3 + Math.random() * 3
    }));

    configs["magical-girl-sparkles"] = makeRandomArray(20, () => ({
      left: Math.random() * 100,
      delay: Math.random() * 3,
      duration: 2 + Math.random() * 2
    }));

    configs["sakura-dream"] = makeRandomArray(24, () => ({
      left: Math.random() * 100,
      fontSize: 12 + Math.random() * 16,
      delay: Math.random() * 5,
      duration: 4 + Math.random() * 5
    }));

    configs["lofi-notes"] = makeRandomArray(8, () => ({
      left: 15 + Math.random() * 70,
      fontSize: 18 + Math.random() * 12,
      delay: Math.random() * 6,
      duration: 6 + Math.random() * 4
    }));

    configs["lofi-dust"] = makeRandomArray(15, () => ({
      top: Math.random() * 100,
      left: Math.random() * 100,
      size: 2 + Math.random() * 4,
      delay: Math.random() * 4,
      duration: 8 + Math.random() * 6
    }));

    configs["pixel-retro"] = makeRandomArray(12, () => ({
      left: 10 + Math.random() * 80,
      delay: Math.random() * 4,
      duration: 3 + Math.random() * 3
    }));

    configs["cottagecore-leaves"] = makeRandomArray(16, () => ({
      left: Math.random() * 100,
      fontSize: 16 + Math.random() * 10,
      delay: Math.random() * 5,
      duration: 12 + Math.random() * 8
    }));

    configs["cottagecore-fireflies"] = makeRandomArray(12, () => ({
      top: 20 + Math.random() * 70,
      left: Math.random() * 100,
      delay: Math.random() * 2,
      duration: 4 + Math.random() * 3
    }));

    configs["boba-cafe-bubbles"] = makeRandomArray(16, () => ({
      left: 5 + Math.random() * 90,
      size: 12 + Math.random() * 12,
      delay: Math.random() * 4,
      duration: 4 + Math.random() * 3
    }));

    configs["boba-cafe-sparkles"] = makeRandomArray(10, () => ({
      top: 20 + Math.random() * 70,
      left: Math.random() * 100,
      duration: 2 + Math.random() * 2
    }));

    configs["blackhole"] = makeRandomArray(30, () => {
      const angle = Math.random() * Math.PI * 2;
      const distance = 250 + Math.random() * 350;
      const startX = Math.cos(angle) * distance;
      const startY = Math.sin(angle) * distance;
      return {
        startX,
        startY,
        delay: Math.random() * 2,
        duration: 1.5 + Math.random() * 1.5
      };
    });

    configs["abyssal-glow-bubbles"] = makeRandomArray(18, () => ({
      left: 5 + Math.random() * 90,
      size: 6 + Math.random() * 10,
      delay: Math.random() * 4,
      duration: 6 + Math.random() * 4
    }));

    configs["steampunk-gears"] = makeRandomArray(6, () => ({
      top: 10 + Math.random() * 80,
      left: 5 + Math.random() * 90,
      size: 20 + Math.random() * 20
    }));

    configs["steampunk-steam"] = makeRandomArray(8, () => ({
      left: 10 + Math.random() * 80,
      delay: Math.random() * 3,
      duration: 4 + Math.random() * 3
    }));

    configs["crimson-moon-petals"] = makeRandomArray(15, () => ({
      left: Math.random() * 100,
      delay: Math.random() * 4,
      duration: 5 + Math.random() * 4
    }));

    configs["crimson-moon-bats"] = makeRandomArray(5, (i) => ({
      top: 20 + Math.random() * 50,
      delay: i * 2
    }));

    configs["vapor-glitch-items"] = makeRandomArray(8, () => ({
      left: 15 + Math.random() * 70,
      delay: Math.random() * 5,
      duration: 4 + Math.random() * 4
    }));

    configs["phoenix-sparks"] = makeRandomArray(35, () => ({
      left: Math.random() * 100,
      size: 4 + Math.random() * 8,
      color: Math.random() > 0.5 ? "#ff1744" : "#ffea00",
      delay: Math.random() * 2,
      duration: 1 + Math.random() * 2
    }));

    configs["temporal-clocks"] = makeRandomArray(6, () => ({
      top: 10 + Math.random() * 80,
      left: 5 + Math.random() * 90,
      size: 16 + Math.random() * 14
    }));

    configs["hyper-stars"] = makeRandomArray(25, () => ({
      left: Math.random() * 100,
      height: 30 + Math.random() * 40,
      delay: Math.random(),
      duration: 0.15 + Math.random() * 0.25
    }));

    configs["glacial-snow"] = makeRandomArray(30, () => ({
      left: Math.random() * 100,
      size: 14 + Math.random() * 10,
      delay: Math.random() * 2,
      duration: 1.5 + Math.random() * 2.5
    }));

    configs["nebula-stars"] = makeRandomArray(20, () => ({
      top: Math.random() * 100,
      left: Math.random() * 100,
      size: 2 + Math.random() * 4,
      delay: Math.random() * 4,
      duration: 5 + Math.random() * 5
    }));

    configs["jade-smoke-puffs"] = makeRandomArray(8, () => ({
      left: 10 + Math.random() * 80,
      delay: Math.random() * 3,
      duration: 4 + Math.random() * 3
    }));

    configs["solar-flares"] = makeRandomArray(15, () => ({
      left: Math.random() * 100,
      size: 6 + Math.random() * 12,
      delay: Math.random() * 2,
      duration: 1 + Math.random() * 1.5
    }));

    configs["shadow-wisps"] = makeRandomArray(12, () => ({
      left: 10 + Math.random() * 80,
      size: 20 + Math.random() * 20,
      delay: Math.random() * 3,
      duration: 3 + Math.random() * 3
    }));

    configs["samurai-cyber-glyphs"] = makeRandomArray(8, () => ({
      top: 15 + Math.random() * 70,
      left: 5 + Math.random() * 90,
      size: 12 + Math.random() * 10
    }));

    configs["arcane-runes"] = makeRandomArray(10, () => ({
      left: 10 + Math.random() * 80,
      size: 14 + Math.random() * 12,
      delay: Math.random() * 3,
      duration: 3 + Math.random() * 3
    }));

    return configs;
  }, [profileEffect]);

  const backgroundEffectsElement = useMemo(() => (
    <>
      {/* Thunder Storm Effect */}
      {profileEffect === "thunder-storm" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "400px", pointerEvents: "none", zIndex: 1, overflow: "hidden" }}>
          <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", animation: "lightningFlash 5s infinite", mixBlendMode: "overlay" }} />
          {particlesConfig["thunder-storm"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", top: "-100px", left: p.left + "%", 
              width: "2px", height: p.height + "px", background: "rgba(255,255,255,0.4)",
              animation: "rainFall " + p.duration + "s linear " + p.delay + "s infinite"
            }} />
          ))}
        </div>
      )}

      {/* Inferno Effect */}
      {profileEffect === "inferno" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 0, overflow: "visible" }}>
          <div style={{ position: "absolute", bottom: 0, left: 0, width: "100%", height: "100%", background: "linear-gradient(to top, rgba(255,60,0,0.4), transparent)", mixBlendMode: "screen", WebkitMaskImage: "radial-gradient(ellipse at 50% 100%, black 30%, transparent 75%)", maskImage: "radial-gradient(ellipse at 50% 100%, black 30%, transparent 75%)" }} />
          {particlesConfig["inferno"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", bottom: "10px", left: p.left + "%", 
              width: p.size + "px", height: p.size + "px", 
              background: p.color, borderRadius: "50%", boxShadow: "0 0 10px " + p.color,
              animation: "fireEmber " + p.duration + "s ease-in " + p.delay + "s infinite"
            }} />
          ))}
        </div>
      )}

      {/* Rage Effect */}
      {profileEffect === "rage" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 0, overflow: "visible" }}>
          <div style={{ position: "absolute", bottom: 0, left: 0, width: "100%", height: "100%", background: "linear-gradient(to top, rgba(255,0,0,0.4), transparent)", mixBlendMode: "screen", WebkitMaskImage: "radial-gradient(ellipse at 50% 100%, black 30%, transparent 75%)", maskImage: "radial-gradient(ellipse at 50% 100%, black 30%, transparent 75%)" }} />
          {particlesConfig["rage"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", bottom: "10px", left: p.left + "%", 
              width: p.size + "px", height: p.size + "px", 
              background: p.color, borderRadius: "50%", boxShadow: "0 0 15px " + p.color,
              animation: "fireEmber " + p.duration + "s ease-in " + p.delay + "s infinite"
            }} />
          ))}
        </div>
      )}

      {/* Void Effect */}
      {profileEffect === "void" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 0, overflow: "visible" }}>
          <div style={{ position: "absolute", bottom: 0, left: 0, width: "100%", height: "100%", background: "linear-gradient(to top, rgba(138,43,226,0.5), transparent)", mixBlendMode: "screen", WebkitMaskImage: "radial-gradient(ellipse at 50% 100%, black 30%, transparent 75%)", maskImage: "radial-gradient(ellipse at 50% 100%, black 30%, transparent 75%)" }} />
          {particlesConfig["void"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", bottom: "10px", left: p.left + "%", 
              width: p.size + "px", height: p.size + "px", 
              background: p.color, borderRadius: "50%", filter: "blur(5px)",
              animation: "fireEmber " + p.duration + "s ease-in " + p.delay + "s infinite"
            }} />
          ))}
        </div>
      )}

      {/* Matrix Glitch Effect */}
      {profileEffect === "matrix-glitch" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1, overflow: "hidden" }}>
          <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "10px", background: "rgba(0, 255, 0, 0.4)", boxShadow: "0 0 20px #0f0", animation: "matrixScan 3s linear infinite" }} />
          {particlesConfig["matrix-glitch"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", top: "-50px", left: p.left + "%", color: "#0f0", fontSize: "14px", fontFamily: "monospace", textShadow: "0 0 5px #0f0",
              animation: "rainFall " + p.duration + "s linear " + p.delay + "s infinite"
            }}>10101101</div>
          ))}
        </div>
      )}

      {/* Blizzard Effect */}
      {profileEffect === "blizzard" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1, overflow: "hidden" }}>
          {particlesConfig["blizzard"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", top: "-20px", left: p.left + "%", width: p.size + "px", height: p.size + "px", 
              background: "#fff", borderRadius: "50%", boxShadow: "0 0 10px #fff", animation: "snowFall " + p.duration + "s linear " + p.delay + "s infinite"
            }} />
          ))}
        </div>
      )}

      {/* Magical Girl (Kawaii) Effect */}
      {profileEffect === "magical-girl" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1, overflow: "hidden" }}>
          <div style={{ 
            position: "absolute", top: "-50%", left: "-50%", width: "200%", height: "400px", 
            background: "conic-gradient(from 0deg, rgba(255,182,193,0.4) 0deg 15deg, transparent 15deg 30deg, rgba(173,216,230,0.4) 30deg 45deg, transparent 45deg 60deg, rgba(255,182,193,0.4) 60deg 75deg, transparent 75deg 90deg, rgba(173,216,230,0.4) 90deg 105deg, transparent 105deg 120deg, rgba(255,182,193,0.4) 120deg 135deg, transparent 135deg 150deg, rgba(173,216,230,0.4) 150deg 165deg, transparent 165deg 180deg, rgba(255,182,193,0.4) 180deg 195deg, transparent 195deg 210deg, rgba(173,216,230,0.4) 210deg 225deg, transparent 225deg 240deg, rgba(255,182,193,0.4) 240deg 255deg, transparent 255deg 270deg, rgba(173,216,230,0.4) 270deg 285deg, transparent 285deg 300deg, rgba(255,182,193,0.4) 300deg 315deg, transparent 315deg 330deg, rgba(173,216,230,0.4) 330deg 345deg, transparent 345deg 360deg)",
            animation: "sunburstSpin 30s linear infinite", mixBlendMode: "overlay"
          }} />
          {/* Floating Hearts */}
          {particlesConfig["magical-girl-hearts"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", 
              top: p.top + "%", left: p.left + "%", 
              opacity: 0.6,
              animation: "kawaiiFloat " + p.duration + "s ease-in-out " + p.delay + "s infinite"
            }}>
              <svg width={p.fontSize} height={p.fontSize} viewBox="0 0 24 24" fill="#ff4081" style={{ filter: "drop-shadow(0 0 5px #ff80ab)" }}>
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
              </svg>
            </div>
          ))}
          {/* Falling Sparkles */}
          {particlesConfig["magical-girl-sparkles"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", 
              top: "-20px", left: p.left + "%", 
              animation: "sparkleFall " + p.duration + "s linear " + p.delay + "s infinite"
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#ffd700" style={{ filter: "drop-shadow(0 0 4px #ffd700)" }}>
                <path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z"/>
              </svg>
            </div>
          ))}
        </div>
      )}

      {/* Sakura Dream Effect */}
      {profileEffect === "sakura-dream" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1, overflow: "hidden" }}>
          {particlesConfig["sakura-dream"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", top: "-20px", left: p.left + "%", 
              animation: "sakuraPetalFall " + p.duration + "s linear " + p.delay + "s infinite",
              opacity: 0.8
            }}>
              <svg width={p.fontSize} height={p.fontSize} viewBox="0 0 24 24">
                <g fill="#ff80ab" stroke="#ff4081" strokeWidth="0.5">
                  <path d="M 12 12 Q 9 6, 12 2 Q 15 6, 12 12 Z" />
                  <path d="M 12 12 Q 18 9, 22 12 Q 18 15, 12 12 Z" transform="rotate(72 12 12)" />
                  <path d="M 12 12 Q 15 18, 12 22 Q 9 18, 12 12 Z" transform="rotate(144 12 12)" />
                  <path d="M 12 12 Q 6 15, 2 12 Q 6 9, 12 12 Z" transform="rotate(216 12 12)" />
                  <path d="M 12 12 Q 6 6, 2 6 Q 6 2, 12 12 Z" transform="rotate(288 12 12)" />
                </g>
                <circle cx="12" cy="12" r="2" fill="#ffd54f" />
              </svg>
            </div>
          ))}
        </div>
      )}

      {/* Cyberpunk Neon Effect */}
      {profileEffect === "cyberpunk-neon" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 0, overflow: "hidden" }}>
          {/* Retro Neon Sun */}
          <div style={{ 
            position: "absolute", top: "40px", left: "50%",
            width: "320px", height: "160px", 
            background: "linear-gradient(to bottom, #ff007f 0%, #ffaa00 100%)",
            borderRadius: "160px 160px 0 0",
            animation: "synthwaveSunPulse 6s ease-in-out infinite",
            zIndex: -1
          }}>
            {/* Horizontal sun slices */}
            {[...Array(6)].map((_, i) => (
               <div key={i} style={{ 
                 position: "absolute", bottom: (i * 12) + "px", left: 0, width: "100%", height: (2 + i) + "px", background: "var(--bg-dark-base)" 
               }} />
            ))}
          </div>
          
          {/* Perspective Cyber Grid */}
          <div style={{ 
            position: "absolute", bottom: 0, left: "-50%", width: "200%", height: "350px", 
            backgroundImage: "linear-gradient(rgba(0, 255, 255, 0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 255, 255, 0.15) 1px, transparent 1px)",
            backgroundSize: "40px 40px",
            transformOrigin: "top center",
            animation: "cyberGridScroll 2s linear infinite",
            maskImage: "linear-gradient(to top, rgba(0,0,0,0.8), transparent)",
            WebkitMaskImage: "linear-gradient(to top, rgba(0,0,0,0.8), transparent)",
            opacity: 0.35, zIndex: -1
          }} />
        </div>
      )}

      {/* Lo-Fi Study Effect */}
      {profileEffect === "lofi-study" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1, overflow: "hidden" }}>
          {/* Warm Cafe Window Light Ray */}
          <div style={{ 
            position: "absolute", top: "-10%", left: "-10%", width: "60%", height: "120%", 
            background: "linear-gradient(105deg, rgba(245, 230, 211, 0.08) 0%, transparent 60%)",
            transformOrigin: "top left",
            animation: "warmLightRay 8s ease-in-out infinite",
            zIndex: -1
          }} />
          
          {/* Rising chill music notes */}
          {particlesConfig["lofi-notes"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", bottom: "-20px", left: p.left + "%", 
              animation: "lofiNotesRise " + p.duration + "s linear " + p.delay + "s infinite",
              opacity: 0.45
            }}>
              {i % 2 === 0 ? (
                <svg width={p.fontSize} height={p.fontSize} viewBox="0 0 24 24" fill="#f5e6d3">
                  <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/>
                </svg>
              ) : (
                <svg width={p.fontSize} height={p.fontSize} viewBox="0 0 24 24" fill="#f5e6d3">
                  <path d="M16 3h-7v11.05c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4v-7h5v4.05c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V3z"/>
                </svg>
              )}
            </div>
          ))}
          
          {/* Floating dust motes in the warm light */}
          {particlesConfig["lofi-dust"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", 
              top: p.top + "%", left: p.left + "%", 
              width: p.size + "px", height: p.size + "px", 
              background: "#f5e6d3", borderRadius: "50%",
              boxShadow: "0 0 6px #f5e6d3",
              animation: "dustFloat " + p.duration + "s ease-in-out " + p.delay + "s infinite",
              opacity: 0.35
            }} />
          ))}
        </div>
      )}

      {/* Pixel Retro Effect */}
      {profileEffect === "pixel-retro" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1, overflow: "hidden" }}>
          {/* Floating pixel coins and hearts */}
          {particlesConfig["pixel-retro"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", bottom: "-20px", left: p.left + "%", 
              animation: "pixelFloat " + p.duration + "s linear " + p.delay + "s infinite",
              fontFamily: "monospace"
            }}>
              {i % 2 === 0 ? (
                <svg width="20" height="20" viewBox="0 0 8 8" style={{ imageRendering: "pixelated", shapeRendering: "crispEdges" }}>
                  <path d="M2 1h4v1h1v4h-1v1h-4v-1h-1v-4h1z" fill="#ffd54f" />
                  <path d="M3 2h2v4h-2z" fill="#fbc02d" />
                  <rect x="4" y="3" width="1" height="2" fill="#fff" />
                </svg>
              ) : (
                <svg width="20" height="20" viewBox="0 0 8 8" style={{ imageRendering: "pixelated", shapeRendering: "crispEdges" }}>
                  <path d="M1 2h2v1h1v-1h2v1h1v3h-1v1h-1v1h-2v-1h-1v-1h-1z" fill="#ff1744" />
                  <rect x="2" y="2" width="1" height="1" fill="#ff5252" />
                </svg>
              )}
            </div>
          ))}
          {/* Pixel grid scan overlay */}
          <div style={{ position: "absolute", inset: 0, backgroundImage: "linear-gradient(rgba(18, 10, 42, 0.15) 2px, transparent 2px)", backgroundSize: "100% 4px", zIndex: 2 }} />
        </div>
      )}

      {/* Cottagecore Forest Effect */}
      {profileEffect === "cottagecore-forest" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1, overflow: "hidden" }}>
          {/* Falling Autumn Leaves */}
          {particlesConfig["cottagecore-leaves"]?.map((p, i) => {
            const leafColor = i % 3 === 0 ? "#e64a19" : i % 3 === 1 ? "#ffb74d" : "#8d6e63";
            return (
              <div key={i} style={{ 
                position: "absolute", top: "-20px", left: p.left + "%", 
                animation: "leafFall " + p.duration + "s linear " + p.delay + "s infinite",
                opacity: 0.75
              }}>
                <svg width={p.fontSize} height={p.fontSize} viewBox="0 0 24 24" fill={leafColor}>
                  <path d="M12 2C11.5 2 6 7 6 12C6 15.3 8.7 18 12 18C15.3 18 18 15.3 18 12C18 7 12.5 2 12 2ZM12 16C9.8 16 8 14.2 8 12C8 9.8 12 5.5 12 5.5C12 5.5 16 9.8 16 12C16 14.2 14.2 16 12 16Z"/>
                </svg>
              </div>
            );
          })}
          {/* Fireflies floating around */}
          {particlesConfig["cottagecore-fireflies"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", 
              top: p.top + "%", left: p.left + "%", 
              width: "6px", height: "6px", borderRadius: "50%", background: "#d4e157",
              boxShadow: "0 0 12px #d4e157",
              animation: "fireflyFloat " + p.duration + "s ease-in-out " + p.delay + "s infinite",
            }} />
          ))}
        </div>
      )}

      {/* Boba Cafe Effect */}
      {profileEffect === "boba-cafe" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1, overflow: "hidden" }}>
          {/* Floating Boba Bubbles */}
          {particlesConfig["boba-cafe-bubbles"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", bottom: "-30px", left: p.left + "%", 
              width: p.size + "px", height: p.size + "px", 
              background: "rgba(92, 58, 33, 0.65)", borderRadius: "50%",
              border: "1px solid rgba(255,255,255,0.4)",
              boxShadow: "inset -2px -2px 6px rgba(0,0,0,0.4)",
              animation: "bobaRise " + p.duration + "s ease-in " + p.delay + "s infinite"
            }} />
          ))}
          {/* Cute floating sparkles */}
          {particlesConfig["boba-cafe-sparkles"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", top: p.top + "%", left: p.left + "%", 
              animation: "kawaiiFloat " + p.duration + "s ease-in-out infinite"
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#ffd54f" style={{ filter: "drop-shadow(0 0 4px #ffd54f)" }}>
                <path d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z"/>
              </svg>
            </div>
          ))}
        </div>
      )}

      {/* Blackhole Effect */}
      {profileEffect === "blackhole" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 0, overflow: "hidden" }}>
          {/* Gravity pulls (stardust streams towards avatar center) */}
          {particlesConfig["blackhole"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", 
              top: "40%", left: "30%", 
              width: "4px", height: "4px", background: "cyan", borderRadius: "50%",
              boxShadow: "0 0 10px cyan",
              animation: "gravityPull " + p.duration + "s linear " + p.delay + "s infinite",
              "--startX": p.startX + "px",
              "--startY": p.startY + "px"
            }} />
          ))}
        </div>
      )}

      {/* Abyssal Glow Effect */}
      {profileEffect === "abyssal-glow" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1, overflow: "hidden" }}>
          {/* Deep marine rays */}
          <div style={{ 
            position: "absolute", top: "-10%", left: "20%", width: "50%", height: "120%", 
            background: "linear-gradient(105deg, rgba(0, 229, 255, 0.06) 0%, transparent 60%)",
            transformOrigin: "top left",
            animation: "abyssRay 9s ease-in-out infinite",
            zIndex: -1
          }} />
          {/* Bioluminescent rising bubbles */}
          {particlesConfig["abyssal-glow-bubbles"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", bottom: "-20px", left: p.left + "%", 
              width: p.size + "px", height: p.size + "px", 
              background: "transparent", border: "1.5px solid rgba(0, 255, 255, 0.3)", borderRadius: "50%",
              boxShadow: "0 0 8px rgba(0, 255, 255, 0.2)",
              animation: "bobaRise " + p.duration + "s ease-in-out " + p.delay + "s infinite"
            }} />
          ))}
        </div>
      )}

      {/* Steampunk Airship Effect */}
      {profileEffect === "steampunk-gear" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1, overflow: "hidden" }}>
          {/* Floating Clockwork gears */}
          {particlesConfig["steampunk-gears"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", 
              top: p.top + "%", left: p.left + "%", 
              animation: (i % 2 === 0 ? "gearSpinClockwise" : "gearSpinCounter") + " 10s linear infinite"
            }}>
              <svg width={p.size} height={p.size} viewBox="0 0 24 24" fill="none" stroke="rgba(255, 183, 77, 0.25)" strokeWidth="1.5">
                <circle cx="12" cy="12" r="5" />
                {[...Array(8)].map((_, j) => (
                  <rect key={j} x="10.5" y="1" width="3" height="3" fill="rgba(255, 183, 77, 0.25)" transform={`rotate(${j * 45} 12 12)`} />
                ))}
                <circle cx="12" cy="12" r="2" fill="transparent" />
              </svg>
            </div>
          ))}
          {/* Rising puffs of steam */}
          {particlesConfig["steampunk-steam"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", bottom: "-30px", left: p.left + "%", 
              width: "40px", height: "40px", background: "rgba(255,255,255,0.06)", borderRadius: "50%",
              filter: "blur(12px)",
              animation: "steamRise " + p.duration + "s ease-out " + p.delay + "s infinite"
            }} />
          ))}
        </div>
      )}

      {/* Crimson Moon Effect */}
      {profileEffect === "crimson-moon" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 0, overflow: "hidden" }}>
          {/* Red Eclipse Moon Glow */}
          <div style={{ 
            position: "absolute", top: "50px", right: "clamp(20px, 12vw, 120px)", 
            width: "100px", height: "100px", borderRadius: "50%", 
            background: "#080304", 
            border: "2px solid #ff1744",
            animation: "eclipseGlow 4s ease-in-out infinite",
            zIndex: -1
          }} />
          {/* Falling dark red rose petals */}
          {particlesConfig["crimson-moon-petals"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", top: "-20px", left: p.left + "%", 
              animation: "sakuraPetalFall " + p.duration + "s linear " + p.delay + "s infinite",
              opacity: 0.65
            }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#b71c1c">
                <path d="M12 2C9 2 6 4.5 6 8.5c0 3.5 2.5 6.5 6 11.5c3.5-5 6-8 6-11.5C18 4.5 15 2 12 2zm0 10c-1.9 0-3.5-1.6-3.5-3.5S10.1 5 12 5s3.5 1.6 3.5 3.5S13.9 12 12 12z"/>
              </svg>
            </div>
          ))}
          {/* Small flying bat silhouettes */}
          {particlesConfig["crimson-moon-bats"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", top: p.top + "%", left: "-50px",
              animation: "rainFall 6s linear " + p.delay + "s infinite",
              transform: "rotate(-75deg)"
            }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="rgba(26,0,5,0.75)" stroke="#ff1744" strokeWidth="0.5" style={{ filter: "drop-shadow(0 0 2px #ff1744)" }}>
                <path d="M 2 12 Q 10 10, 16 4 Q 18 10, 22 14 C 18 14, 15 17, 16 22 Q 11 18, 2 12 Z" />
              </svg>
            </div>
          ))}
        </div>
      )}

      {/* Vapor Glitch Effect */}
      {profileEffect === "vapor-glitch" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 0, overflow: "hidden" }}>
          {/* Horizontal glitch scanner line */}
          <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "2px", background: "#ff007f", boxShadow: "0 0 10px #ff007f", animation: "matrixScan 4s linear infinite" }} />
          {/* Scrolling horizontal grid background */}
          <div style={{ 
            position: "absolute", inset: 0, 
            backgroundImage: "linear-gradient(rgba(0, 229, 255, 0.08) 1px, transparent 1px)",
            backgroundSize: "100% 30px",
            animation: "scrollVaporGrid 3s linear infinite",
            zIndex: -1
          }} />
          {/* Floating retro neon items */}
          {particlesConfig["vapor-glitch-items"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", bottom: "-20px", left: p.left + "%", 
              animation: "pixelFloat " + p.duration + "s linear " + p.delay + "s infinite",
              opacity: 0.55
            }}>
              {i % 2 === 0 ? (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="#00e5ff" style={{ filter: "drop-shadow(0 0 4px #00e5ff)" }}>
                  <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V7l-4-4zm-7 16c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm3-10H5V5h10v4z"/>
                </svg>
              ) : (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="#ff007f" style={{ filter: "drop-shadow(0 0 4px #ff007f)" }}>
                  <path d="M2 22h20M12 22V10M12 10c-2-2-5-1-7 2c3-5 7-4 7-4M12 10c2-2 5-1 7 2c-3-5-7-4-7-4M12 10c1-3-1-6-4-7c4 2 4 5 4 5M12 10c-1-3 1-6 4-7c-4 2-4 5-4 5"/>
                </svg>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Phoenix Resurrection Effect */}
      {profileEffect === "phoenix-aura" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1, overflow: "hidden" }}>
          <div style={{ position: "absolute", bottom: 0, left: 0, width: "100%", height: "320px", background: "linear-gradient(to top, rgba(255,23,68,0.35), transparent)", mixBlendMode: "screen" }} />
          {particlesConfig["phoenix-sparks"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", bottom: "-20px", left: p.left + "%", 
              width: p.size + "px", height: p.size + "px", 
              background: p.color, borderRadius: "50%", boxShadow: "0 0 10px " + p.color,
              animation: "fireEmber " + p.duration + "s ease-in " + p.delay + "s infinite"
            }} />
          ))}
        </div>
      )}

      {/* Chronos Time Warp Effect */}
      {profileEffect === "temporal-rift" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1, overflow: "hidden" }}>
          {particlesConfig["temporal-clocks"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", top: p.top + "%", left: p.left + "%", 
              animation: (i % 2 === 0 ? "gearSpinClockwise" : "gearSpinCounter") + " 12s linear infinite"
            }}>
              <svg width={p.size} height={p.size} viewBox="0 0 24 24" fill="none" stroke="rgba(0, 229, 255, 0.25)" strokeWidth="1.5">
                <circle cx="12" cy="12" r="8" />
                <path d="M12 6v6l4 2" />
                <circle cx="12" cy="4" r="1" fill="rgba(0, 229, 255, 0.25)" />
                <circle cx="12" cy="20" r="1" fill="rgba(0, 229, 255, 0.25)" />
                <circle cx="4" cy="12" r="1" fill="rgba(0, 229, 255, 0.25)" />
                <circle cx="20" cy="12" r="1" fill="rgba(0, 229, 255, 0.25)" />
              </svg>
            </div>
          ))}
        </div>
      )}

      {/* Hyperdrive Overdrive Effect */}
      {profileEffect === "hyperdrive" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 0, overflow: "hidden" }}>
          {/* Neon lines speeding */}
          {particlesConfig["hyper-stars"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", left: p.left + "%", top: "-100px",
              width: "1.5px", height: p.height + "px", background: "linear-gradient(to bottom, #ff00ff, #00ffcc)",
              animation: "rainFall " + p.duration + "s linear " + p.delay + "s infinite"
            }} />
          ))}
        </div>
      )}

      {/* Glacial Overlord Effect */}
      {profileEffect === "glacial-frost" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1, overflow: "hidden" }}>
          {particlesConfig["glacial-snow"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", top: "-20px", left: p.left + "%", 
              animation: "snowFall " + p.duration + "s linear " + p.delay + "s infinite"
            }}>
              <svg width={p.size} height={p.size} viewBox="0 0 24 24" fill="none" stroke="rgba(0, 229, 255, 0.45)" strokeWidth="2">
                <line x1="12" y1="2" x2="12" y2="22" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <line x1="5" y1="5" x2="19" y2="19" />
                <line x1="5" y1="19" x2="19" y2="5" />
                <circle cx="12" cy="12" r="3" strokeWidth="1.5" />
              </svg>
            </div>
          ))}
        </div>
      )}

      {/* Galaxy Nebula Effect */}
      {profileEffect === "galaxy-nebula" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 0, overflow: "hidden" }}>
          {/* Swirling Nebula background layer */}
          <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 70% 30%, rgba(224,64,251,0.15), transparent 60%), radial-gradient(circle at 20% 80%, rgba(179,136,255,0.12), transparent 50%)", zIndex: -1 }} />
          {particlesConfig["nebula-stars"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", top: p.top + "%", left: p.left + "%", 
              width: p.size + "px", height: p.size + "px", background: "#fff", borderRadius: "50%",
              animation: "fireflyFloat " + p.duration + "s ease-in-out " + p.delay + "s infinite",
              boxShadow: "0 0 6px #fff"
            }} />
          ))}
        </div>
      )}

      {/* Divine Jade Dragon Effect */}
      {profileEffect === "emerald-dragon" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1, overflow: "hidden" }}>
          {/* Jade smoke rising */}
          {particlesConfig["jade-smoke-puffs"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", bottom: "-40px", left: p.left + "%", 
              width: "50px", height: "50px", background: "rgba(0, 230, 118, 0.08)", borderRadius: "50%",
              filter: "blur(15px)",
              animation: "steamRise " + p.duration + "s ease-out " + p.delay + "s infinite"
            }} />
          ))}
        </div>
      )}

      {/* Cosmic Supernova Effect */}
      {profileEffect === "supernova-blast" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 0, overflow: "hidden" }}>
          <div style={{ 
            position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)",
            width: "350px", height: "350px", background: "radial-gradient(circle, rgba(255,234,0,0.12) 0%, transparent 70%)",
            filter: "blur(20px)", zIndex: -1
          }} />
          {particlesConfig["solar-flares"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", bottom: "-20px", left: p.left + "%", 
              width: p.size + "px", height: p.size + "px", 
              background: "#ff3d00", borderRadius: "50%", boxShadow: "0 0 12px #ff3d00",
              animation: "fireEmber " + p.duration + "s ease-in " + p.delay + "s infinite"
            }} />
          ))}
        </div>
      )}

      {/* Grim Shadow Reaper Effect */}
      {profileEffect === "shadow-reap" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1, overflow: "hidden" }}>
          {particlesConfig["shadow-wisps"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", bottom: "-30px", left: p.left + "%", 
              width: p.size + "px", height: p.size + "px", background: "rgba(156, 39, 176, 0.15)", borderRadius: "50%",
              filter: "blur(8px)",
              animation: "steamRise " + p.duration + "s ease-out " + p.delay + "s infinite"
            }} />
          ))}
        </div>
      )}

      {/* Cyber Samurai Effect */}
      {profileEffect === "cyber-samurai" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 0, overflow: "hidden" }}>
          {/* Cyber sparks/slash grid */}
          <div style={{ position: "absolute", inset: 0, backgroundImage: "linear-gradient(rgba(255, 0, 127, 0.05) 1.5px, transparent 1.5px)", backgroundSize: "100% 25px", zIndex: -1 }} />
          {particlesConfig["samurai-cyber-glyphs"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", top: p.top + "%", left: p.left + "%", 
              animation: "cyberGlitch 5s infinite"
            }}>
              <svg width={p.size} height={p.size * 2} viewBox="0 0 10 20" fill="none" stroke="rgba(0, 245, 255, 0.35)" strokeWidth="1.5">
                <path d="M 7 2 L 2 10 L 8 10 L 3 18" />
              </svg>
            </div>
          ))}
        </div>
      )}

      {/* Arcane Overlord Effect */}
      {profileEffect === "arcane-rift" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1, overflow: "hidden" }}>
          {particlesConfig["arcane-runes"]?.map((p, i) => (
            <div key={i} style={{ 
              position: "absolute", bottom: "-30px", left: p.left + "%", 
              animation: "runeRise " + p.duration + "s ease-out " + p.delay + "s infinite"
            }}>
              <svg width={p.size} height={p.size} viewBox="0 0 24 24" fill="none" stroke="rgba(140, 158, 255, 0.45)" strokeWidth="1.5" style={{ transform: `rotate(${i * 36}deg)` }}>
                <circle cx="12" cy="12" r="10" />
                <polygon points="12,4 17,20 5,10 19,10 7,20" />
              </svg>
            </div>
          ))}
        </div>
      )}
    </>
  ), [profileEffect, particlesConfig]);

  // Auto-dismiss speech bubble
  useEffect(() => {
    if (showSpeech) {
      const timer = setTimeout(() => {
        setShowSpeech(false);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [showSpeech]);

  // Periodic Companion Decider Loop
  useEffect(() => {
    let deciderTimer;
    
    const tickDecider = () => {
      const delay = 6000 + Math.random() * 6000;
      
      deciderTimer = setTimeout(() => {
        setCompanionState(current => {
          if (current === "play" || yarnX !== null) {
            tickDecider();
            return current;
          }
          
          const rand = Math.random();
          if (rand < 0.45) {
            const newTarget = 15 + Math.random() * 70;
            setTargetX(newTarget);
            return "walk";
          } else if (rand < 0.75) {
            return "sleep";
          } else {
            return "idle";
          }
        });
        tickDecider();
      }, delay);
    };
    
    tickDecider();
    return () => clearTimeout(deciderTimer);
  }, [yarnX]);

  // Companion Movement Tick Loop
  useEffect(() => {
    const moveInterval = setInterval(() => {
      setCompanionState(state => {
        if (state === "sleep" || state === "idle") {
          return state;
        }
        
        let reached = false;
        setCompanionX(cx => {
          const diff = targetX - cx;
          const speed = state === "play" ? 1.5 : 0.7;
          
          if (Math.abs(diff) <= speed) {
            reached = true;
            return targetX;
          }
          
          const nextFacing = diff > 0 ? "right" : "left";
          setCompanionFacing(nextFacing);
          return cx + (diff > 0 ? speed : -speed);
        });
        
        if (reached) {
          if (state === "play") {
            setTimeout(() => {
              setYarnX(null);
              setCompanionState("idle");
            }, 4000);
            return "play";
          }
          return "idle";
        }
        
        return state;
      });
    }, 60);

    return () => clearInterval(moveInterval);
  }, [targetX, companionState]);

  // Interactive handler: click on floor to drop yarn
  const handleFloorClick = (e) => {
    if (e.target !== e.currentTarget) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentX = Math.max(15, Math.min(85, (clickX / rect.width) * 100));
    
    setYarnX(percentX);
    setTargetX(percentX);
    setCompanionState("play");
    
    if (sound && typeof sound.playClockTick === "function") {
      sound.playClockTick(true);
    }
  };

  // Interactive handler: click on cat
  const handleCatClick = (e) => {
    e.stopPropagation();
    
    const phrases = ["nya~", "purr...", "mew!", "*nuzzle*", "feed me!", "pet me!", "hug!", "hi master!", "zZZ... nya?"];
    const randomPhrase = phrases[Math.floor(Math.random() * phrases.length)];
    
    if (companionState === "sleep") {
      setCompanionState("idle");
      setSpeechText("yawn... hello!");
    } else {
      setSpeechText(randomPhrase);
      const oldState = companionState;
      setCompanionState("play");
      setTimeout(() => {
        setCompanionState(oldState);
      }, 1500);
    }
    
    setShowSpeech(true);
    if (sound && typeof sound.playCorrect === "function") {
      sound.playCorrect();
    }
  };

  const level = profile ? profile.level : 1;
  const xp = profile ? profile.xp : 0;
  const xpProgress = (xp % 200) / 200 * 100;
  const skills = profile?.skills || [];
  
  const totalMatches = profile ? profile.wins + profile.losses : 0;
  const winRate = totalMatches > 0 ? Math.round((profile.wins / totalMatches) * 100) : 0;
  const watchTime = Math.floor((profile?.totalWatchTime || 0) / 60);

  // Apply aura background and styling to document body dynamically
  useEffect(() => {
    document.body.style.transition = "background 0.5s ease, background-color 0.5s ease, color 0.5s ease";

    if (!profileEffect) {
      document.body.style.removeProperty("background");
      document.body.style.removeProperty("--text-light");
      document.body.style.removeProperty("--text-muted");
      document.body.style.removeProperty("--bg-dark-base");
      document.body.style.removeProperty("--bg-dark-surface");
      return;
    }

    if (["rage", "void", "inferno", "matrix-glitch", "blizzard", "thunder-storm", "cyberpunk-neon", "blackhole", "abyssal-glow", "steampunk-gear", "crimson-moon", "vapor-glitch", "phoenix-aura", "temporal-rift", "hyperdrive", "glacial-frost", "galaxy-nebula", "emerald-dragon", "supernova-blast", "shadow-reap", "cyber-samurai", "arcane-rift"].includes(profileEffect)) {
      document.body.style.setProperty("--text-light", "#ffffff");
      document.body.style.setProperty("--text-muted", "rgba(255, 255, 255, 0.6)");
      document.body.style.setProperty("--bg-dark-base", "rgba(0, 0, 0, 0.5)");
      document.body.style.setProperty("--bg-dark-surface", "rgba(0, 0, 0, 0.5)");
    } else if (profileEffect === "magical-girl") {
      document.body.style.setProperty("--text-light", "#d81b60");
      document.body.style.setProperty("--text-muted", "#f06292");
      document.body.style.setProperty("--bg-dark-base", "#ffe4e1");
      document.body.style.setProperty("--bg-dark-surface", "#fff0f5");
    } else if (profileEffect === "sakura-dream") {
      document.body.style.setProperty("--text-light", "#880e4f");
      document.body.style.setProperty("--text-muted", "#ad1457");
      document.body.style.setProperty("--bg-dark-base", "#fff3f5");
      document.body.style.setProperty("--bg-dark-surface", "#fff8fa");
    } else if (profileEffect === "lofi-study") {
      document.body.style.setProperty("--text-light", "#f5e6d3");
      document.body.style.setProperty("--text-muted", "#a89f91");
      document.body.style.setProperty("--bg-dark-base", "rgba(0, 0, 0, 0.4)");
      document.body.style.setProperty("--bg-dark-surface", "rgba(0, 0, 0, 0.4)");
    } else if (profileEffect === "pixel-retro") {
      document.body.style.setProperty("--text-light", "#ffeb3b");
      document.body.style.setProperty("--text-muted", "#80deea");
      document.body.style.setProperty("--bg-dark-base", "#120a2a");
      document.body.style.setProperty("--bg-dark-surface", "#1e113a");
    } else if (profileEffect === "cottagecore-forest") {
      document.body.style.setProperty("--text-light", "#f5f5dc");
      document.body.style.setProperty("--text-muted", "#aed581");
      document.body.style.setProperty("--bg-dark-base", "#0f140f");
      document.body.style.setProperty("--bg-dark-surface", "#161f16");
    } else if (profileEffect === "boba-cafe") {
      document.body.style.setProperty("--text-light", "#5c3a21");
      document.body.style.setProperty("--text-muted", "#a87c5b");
      document.body.style.setProperty("--bg-dark-base", "#fbf3e6");
      document.body.style.setProperty("--bg-dark-surface", "#fffdfa");
    }

    if (profileEffect === "rage") {
      document.body.style.background = "linear-gradient(135deg, #180909 0%, #0c0404 100%)";
    } else if (profileEffect === "void") {
      document.body.style.background = "linear-gradient(135deg, #130a1c 0%, #09040d 100%)";
    } else if (profileEffect === "inferno") {
      document.body.style.background = "linear-gradient(135deg, #1a0f08 0%, #0d0704 100%)";
    } else if (profileEffect === "matrix-glitch") {
      document.body.style.background = "linear-gradient(135deg, #090d09 0%, #040604 100%)";
      document.body.style.setProperty("--text-light", "#00ff00");
    } else if (profileEffect === "blizzard") {
      document.body.style.background = "linear-gradient(135deg, #0a111a 0%, #05080c 100%)";
    } else if (profileEffect === "thunder-storm") {
      document.body.style.background = "linear-gradient(135deg, #0d0f17 0%, #06070a 100%)";
    } else if (profileEffect === "magical-girl") {
      document.body.style.background = "linear-gradient(135deg, #fff5f7 0%, #ffebee 100%)";
    } else if (profileEffect === "sakura-dream") {
      document.body.style.background = "linear-gradient(135deg, #fff5f7 0%, #ffebee 100%)";
    } else if (profileEffect === "cyberpunk-neon") {
      document.body.style.background = "linear-gradient(135deg, #0d0614 0%, #030107 100%)";
      document.body.style.setProperty("--text-light", "#00ffff");
      document.body.style.setProperty("--text-muted", "#ff00ff");
    } else if (profileEffect === "lofi-study") {
      document.body.style.background = "linear-gradient(135deg, #131110 0%, #0b0a09 100%)";
    } else if (profileEffect === "pixel-retro") {
      document.body.style.background = "linear-gradient(135deg, #160c2e 0%, #080313 100%)";
    } else if (profileEffect === "cottagecore-forest") {
      document.body.style.background = "linear-gradient(135deg, #0e140e 0%, #050805 100%)";
    } else if (profileEffect === "boba-cafe") {
      document.body.style.background = "linear-gradient(135deg, #fdf5e6 0%, #f5deb3 100%)";
    } else if (profileEffect === "blackhole") {
      document.body.style.background = "radial-gradient(circle at center, #0c0014 0%, #000000 100%)";
    } else if (profileEffect === "abyssal-glow") {
      document.body.style.background = "linear-gradient(135deg, #030a18 0%, #010308 100%)";
      document.body.style.setProperty("--text-light", "#00ffff");
      document.body.style.setProperty("--text-muted", "#00b0ff");
    } else if (profileEffect === "steampunk-gear") {
      document.body.style.background = "linear-gradient(135deg, #17100e 0%, #0a0706 100%)";
      document.body.style.setProperty("--text-light", "#ffd54f");
      document.body.style.setProperty("--text-muted", "#ffb74d");
    } else if (profileEffect === "crimson-moon") {
      document.body.style.background = "linear-gradient(135deg, #120508 0%, #060203 100%)";
      document.body.style.setProperty("--text-light", "#ff1744");
      document.body.style.setProperty("--text-muted", "#b0bec5");
    } else if (profileEffect === "vapor-glitch") {
      document.body.style.background = "linear-gradient(135deg, #10061e 0%, #05020a 100%)";
      document.body.style.setProperty("--text-light", "#ff007f");
      document.body.style.setProperty("--text-muted", "#00e5ff");
    } else if (profileEffect === "phoenix-aura") {
      document.body.style.background = "radial-gradient(circle at center, #1b0408 0%, #050102 100%)";
      document.body.style.setProperty("--text-light", "#ff1744");
      document.body.style.setProperty("--text-muted", "#ffea00");
    } else if (profileEffect === "temporal-rift") {
      document.body.style.background = "linear-gradient(135deg, #021a1e 0%, #00090a 100%)";
      document.body.style.setProperty("--text-light", "#00e5ff");
      document.body.style.setProperty("--text-muted", "#ffd54f");
    } else if (profileEffect === "hyperdrive") {
      document.body.style.background = "radial-gradient(circle at center, #050c12 0%, #010305 100%)";
      document.body.style.setProperty("--text-light", "#00ffcc");
      document.body.style.setProperty("--text-muted", "#ff00ff");
    } else if (profileEffect === "glacial-frost") {
      document.body.style.background = "linear-gradient(135deg, #091724 0%, #02060c 100%)";
      document.body.style.setProperty("--text-light", "#e0f7fa");
      document.body.style.setProperty("--text-muted", "#00e5ff");
    } else if (profileEffect === "galaxy-nebula") {
      document.body.style.background = "radial-gradient(circle at center, #0d0826 0%, #020108 100%)";
      document.body.style.setProperty("--text-light", "#b388ff");
      document.body.style.setProperty("--text-muted", "#e040fb");
    } else if (profileEffect === "emerald-dragon") {
      document.body.style.background = "linear-gradient(135deg, #041a13 0%, #010806 100%)";
      document.body.style.setProperty("--text-light", "#00e676");
      document.body.style.setProperty("--text-muted", "#ffd54f");
    } else if (profileEffect === "supernova-blast") {
      document.body.style.background = "radial-gradient(circle at center, #260f04 0%, #080301 100%)";
      document.body.style.setProperty("--text-light", "#ffea00");
      document.body.style.setProperty("--text-muted", "#ff3d00");
    } else if (profileEffect === "shadow-reap") {
      document.body.style.background = "linear-gradient(135deg, #0f0214 0%, #040008 100%)";
      document.body.style.setProperty("--text-light", "#9c27b0");
      document.body.style.setProperty("--text-muted", "#b0bec5");
    } else if (profileEffect === "cyber-samurai") {
      document.body.style.background = "linear-gradient(135deg, #120314 0%, #040107 100%)";
      document.body.style.setProperty("--text-light", "#ff007f");
      document.body.style.setProperty("--text-muted", "#00f5ff");
    } else if (profileEffect === "arcane-rift") {
      document.body.style.background = "radial-gradient(circle at center, #0a0b26 0%, #020208 100%)";
      document.body.style.setProperty("--text-light", "#8c9eff");
      document.body.style.setProperty("--text-muted", "#ffb74d");
    }

    return () => {
      document.body.style.removeProperty("background");
      document.body.style.removeProperty("--text-light");
      document.body.style.removeProperty("--text-muted");
      document.body.style.removeProperty("--bg-dark-base");
      document.body.style.removeProperty("--bg-dark-surface");
      document.body.style.removeProperty("transition");
    };
  }, [profileEffect]);

  if (loading) {
    return (
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", height: "100%" }}>
        <div style={{ width: "2px", height: "40px", background: profileAccentColor, animation: "pulse 1s infinite" }} />
      </div>
    );
  }

  const handleCycleCosmetics = async () => {
    const nextIndex = (cosmeticIndex + 1) % PRESET_COSMETICS.length;
    const nextCosmetics = PRESET_COSMETICS[nextIndex];
    setCosmeticIndex(nextIndex);
    
    try {
      const BACKEND_URL = typeof window !== "undefined" && ["localhost", "127.0.0.1", "::1", "[::1]"].includes(window.location.hostname)
        ? `http://${window.location.hostname === "localhost" ? "127.0.0.1" : window.location.hostname}:5000`
        : "";
      const res = await fetch(`${BACKEND_URL}/api/profile/cosmetics`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("kaevrix_token")}`
        },
        body: JSON.stringify({ username, ...nextCosmetics })
      });
      if (res.ok) fetchProfile();
    } catch (err) {
      console.error(err);
    }
  };

  const handleRerollBlobatar = async () => {
    sound.playClockTick();
    const newSeed = avatarService.generateSeed();
    const newAvatar = avatarService.getBlobatarUrl(newSeed);
    
    storageService.setBlobatarSeed(username, newSeed);
    storageService.setItem(storageService.STORAGE_KEYS?.AVATAR || "kaevrix_avatar", newAvatar);
    setProfile(prev => prev ? { 
      ...prev, 
      avatar: newAvatar,
      cosmetics: { ...(prev.cosmetics || {}), avatarSeed: newSeed }
    } : prev);
    
    try {
      const BACKEND_URL = typeof window !== "undefined" && ["localhost", "127.0.0.1", "::1", "[::1]"].includes(window.location.hostname)
        ? `http://${window.location.hostname === "localhost" ? "127.0.0.1" : window.location.hostname}:5000`
        : "";
      const res = await fetch(`${BACKEND_URL}/api/profile/cosmetics`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("kaevrix_token")}`
        },
        body: JSON.stringify({ 
          username, 
          avatar: newAvatar,
          avatarSeed: newSeed
        })
      });
      if (res.ok) {
        sound.playCorrect();
        fetchProfile();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Helper for dynamic frame styling (fallback if no complex overlay)
  const getAvatarFrameStyle = (frame) => {
    if (frame === "neon-pulse") return { border: "3px solid var(--neon-blue)", boxShadow: "0 0 15px var(--neon-blue)", animation: "pulse 2s infinite" };
    return { border: `2px solid ${profileAccentColor}` }; // Default
  };

  const bannerUrl = profile?.cosmetics?.banner;
  const bannerBackground = bannerUrl === "none"
    ? "transparent"
    : bannerUrl 
      ? `url(${bannerUrl}) center/cover no-repeat` 
      : "linear-gradient(135deg, rgba(255,106,0,0.8) 0%, rgba(255,59,48,0.4) 100%)";

  const getRootStyle = () => {
    return { 
      flex: 1, overflowY: "auto", height: "100%", display: "flex", 
      flexDirection: "column", paddingBottom: "60px", position: "relative"
    };
  };

  

  return (
    
    <div style={getRootStyle()}>
      


      <ProfileStyles />

      {/* --- BANNER WITH BACKGROUND PROFILE EFFECTS --- */}
      <div style={{ 
        width: "100%", height: "240px", 
        background: bannerBackground,
        position: "relative",
        borderBottom: "1px solid rgba(255,255,255,0.1)",
        overflow: "visible"
      }}>
        {backgroundEffectsElement}
      </div>

      {/* 2. PROFILE BODY (No Boxes, Pure Layout) */}
      <div style={{ padding: "0 clamp(24px, 4vw, 60px)", position: "relative" }}>
        
        {/* Identity Row: Overlapping Avatar & Name */}
        <div style={{ display: "flex", flexFlow: "row wrap", alignItems: "flex-end", gap: "20px", marginTop: "-70px", marginBottom: "40px" }}>
          
          {/* Avatar Container with Intense Decorations */}
          <div style={{ 
            width: "min(160px, 35vw)", height: "min(160px, 35vw)", borderRadius: "50%", 
            background: "var(--bg-dark-base)", 
            padding: "8px", position: "relative", zIndex: 10,
            marginLeft: "clamp(10px, 2vw, 25px)"
          }}>
            
            {/* --- AVATAR EFFECTS --- */}
            
            {avatarFrame === "inferno-aura" && (
              <>
                <div style={{ position: "absolute", top: "-30px", left: "-30px", right: "-30px", bottom: "-30px", background: "linear-gradient(45deg, #ff0000, #ff7300, #fffb00)", mixBlendMode: "screen", filter: "blur(15px)", animation: "plasmaMorph 3s linear infinite", zIndex: -1 }} />
                <div style={{ position: "absolute", top: "-15px", left: "-15px", right: "-15px", bottom: "-15px", background: "linear-gradient(45deg, #ff7300, #ff0000)", mixBlendMode: "screen", filter: "blur(8px)", animation: "plasmaMorph 2s linear reverse infinite", zIndex: -1 }} />
              </>
            )}

            {avatarFrame === "rage-aura" && (
              <>
                <div style={{ position: "absolute", top: "-30px", left: "-30px", right: "-30px", bottom: "-30px", background: "linear-gradient(45deg, #8b0000, #ff0000, #330000)", mixBlendMode: "screen", filter: "blur(15px)", animation: "plasmaMorph 2s linear infinite", zIndex: -1 }} />
                <div style={{ position: "absolute", top: "-15px", left: "-15px", right: "-15px", bottom: "-15px", background: "linear-gradient(45deg, #ff0000, #8b0000)", mixBlendMode: "screen", filter: "blur(8px)", animation: "plasmaMorph 1.5s linear reverse infinite", zIndex: -1 }} />
              </>
            )}

            {avatarFrame === "void-aura" && (
              <>
                <div style={{ position: "absolute", top: "-35px", left: "-35px", right: "-35px", bottom: "-35px", background: "linear-gradient(45deg, #8a2be2, #4b0082, #ff00ff)", mixBlendMode: "screen", filter: "blur(20px)", animation: "plasmaMorph 4s linear infinite", zIndex: -1 }} />
                <div style={{ position: "absolute", top: "-20px", left: "-20px", right: "-20px", bottom: "-20px", background: "linear-gradient(45deg, #4b0082, #8a2be2)", mixBlendMode: "screen", filter: "blur(12px)", animation: "plasmaMorph 3s linear reverse infinite", zIndex: -1 }} />
              </>
            )}

            {avatarFrame === "lightning-strike" && (
              <>
                <div style={{ position: "absolute", top: "-15px", left: "-15px", right: "-15px", bottom: "-15px", border: "4px solid cyan", borderRadius: "50%", animation: "electricSpin 0.5s steps(4) infinite", filter: "blur(2px)", mixBlendMode: "screen" }} />
                <div style={{ position: "absolute", top: "-5px", left: "-5px", right: "-5px", bottom: "-5px", border: "2px solid white", borderRadius: "50%", animation: "electricArc 0.1s linear infinite" }} />
                <div style={{ position: "absolute", top: "-10px", left: "50%", width: "4px", height: "30px", background: "white", boxShadow: "0 0 10px cyan", transform: "translateX(-50%) rotate(45deg)", animation: "lightningFlash 1s infinite" }} />
              </>
            )}

            {avatarFrame === "kawaii-clouds" && (
              <>
                {/* Cloud Border */}
                <div style={{ position: "absolute", top: "-20px", left: "-20px", right: "-20px", bottom: "-20px", background: "white", borderRadius: "50%", filter: "drop-shadow(0 0 15px rgba(255,182,193,0.8))", animation: "cloudBounce 3s ease-in-out infinite", zIndex: -1 }}>
                  {[...Array(8)].map((_, i) => (
                    <div key={i} style={{ position: "absolute", width: "60px", height: "60px", background: "white", borderRadius: "50%", top: (Math.sin(i * Math.PI / 4) * 85 + 70) + "px", left: (Math.cos(i * Math.PI / 4) * 85 + 70) + "px" }} />
                  ))}
                </div>
                {/* Cute Ribbons */}
                <div style={{ position: "absolute", top: "35%", left: "-45px", animation: "kawaiiFloat 2s ease-in-out infinite" }}>
                  <svg width="40" height="40" viewBox="0 0 40 40" style={{ transform: "scaleX(-1) rotate(-15deg)", filter: "drop-shadow(0 0 4px #ff80ab)" }}>
                    <path d="M 20 20 C 15 10, 5 15, 10 20 C 5 25, 15 30, 20 20 Z" fill="#ff4081" />
                    <path d="M 20 20 C 25 10, 35 15, 30 20 C 35 25, 25 30, 20 20 Z" fill="#ff4081" />
                    <circle cx="20" cy="20" r="3" fill="#ffffff" />
                    <path d="M 18 22 C 14 30, 10 32, 12 35 C 15 32, 17 28, 19 23" fill="none" stroke="#ff4081" strokeWidth="2.5" />
                    <path d="M 22 22 C 26 30, 30 32, 28 35 C 25 32, 23 28, 21 23" fill="none" stroke="#ff4081" strokeWidth="2.5" />
                  </svg>
                </div>
                <div style={{ position: "absolute", top: "35%", right: "-45px", animation: "kawaiiFloat 2s ease-in-out 0.5s infinite" }}>
                  <svg width="40" height="40" viewBox="0 0 40 40" style={{ transform: "rotate(15deg)", filter: "drop-shadow(0 0 4px #ff80ab)" }}>
                    <path d="M 20 20 C 15 10, 5 15, 10 20 C 5 25, 15 30, 20 20 Z" fill="#ff4081" />
                    <path d="M 20 20 C 25 10, 35 15, 30 20 C 35 25, 25 30, 20 20 Z" fill="#ff4081" />
                    <circle cx="20" cy="20" r="3" fill="#ffffff" />
                    <path d="M 18 22 C 14 30, 10 32, 12 35 C 15 32, 17 28, 19 23" fill="none" stroke="#ff4081" strokeWidth="2.5" />
                    <path d="M 22 22 C 26 30, 30 32, 28 35 C 25 32, 23 28, 21 23" fill="none" stroke="#ff4081" strokeWidth="2.5" />
                  </svg>
                </div>
                {/* Extra Sparkles */}
                <div style={{ position: "absolute", top: "-10px", left: "0px", animation: "kawaiiFloat 1.5s ease-in-out 0.2s infinite" }}>
                  <svg width="24" height="24" viewBox="0 0 24 24">
                    <g fill="#ff80ab" stroke="#ff4081" strokeWidth="0.5">
                      <path d="M 12 12 Q 9 6, 12 2 Q 15 6, 12 12 Z" />
                      <path d="M 12 12 Q 18 9, 22 12 Q 18 15, 12 12 Z" transform="rotate(72 12 12)" />
                      <path d="M 12 12 Q 15 18, 12 22 Q 9 18, 12 12 Z" transform="rotate(144 12 12)" />
                      <path d="M 12 12 Q 6 15, 2 12 Q 6 9, 12 12 Z" transform="rotate(216 12 12)" />
                      <path d="M 12 12 Q 6 6, 2 6 Q 6 2, 12 12 Z" transform="rotate(288 12 12)" />
                    </g>
                    <circle cx="12" cy="12" r="2" fill="#ffd54f" />
                  </svg>
                </div>
                <div style={{ position: "absolute", bottom: "-10px", right: "0px", animation: "kawaiiFloat 1.8s ease-in-out 0.7s infinite" }}>
                  <svg width="24" height="24" viewBox="0 0 24 24">
                    <g fill="#ff80ab" stroke="#ff4081" strokeWidth="0.5">
                      <path d="M 12 12 Q 9 6, 12 2 Q 15 6, 12 12 Z" />
                      <path d="M 12 12 Q 18 9, 22 12 Q 18 15, 12 12 Z" transform="rotate(72 12 12)" />
                      <path d="M 12 12 Q 15 18, 12 22 Q 9 18, 12 12 Z" transform="rotate(144 12 12)" />
                      <path d="M 12 12 Q 6 15, 2 12 Q 6 9, 12 12 Z" transform="rotate(216 12 12)" />
                      <path d="M 12 12 Q 6 6, 2 6 Q 6 2, 12 12 Z" transform="rotate(288 12 12)" />
                    </g>
                    <circle cx="12" cy="12" r="2" fill="#ffd54f" />
                  </svg>
                </div>
              </>
            )}

            {avatarFrame === "hologram-ring" && (
              <>
                <div style={{ position: "absolute", top: "-10px", left: "-10px", right: "-10px", bottom: "-10px", border: "2px solid #0f0", borderRadius: "50%", animation: "hologramFlicker 2s infinite", filter: "blur(2px)", mixBlendMode: "screen" }} />
                <div style={{ position: "absolute", top: "-5px", left: "-5px", right: "-5px", bottom: "-5px", border: "4px dashed #0f0", borderRadius: "50%", animation: "electricSpin 4s linear infinite" }} />
                <div style={{ position: "absolute", top: "-20px", left: "0", right: "0", height: "5px", background: "#0f0", boxShadow: "0 0 15px #0f0", animation: "matrixScan 2s linear infinite" }} />
              </>
            )}

            {avatarFrame === "frost-ring" && (
              <>
                <div style={{ position: "absolute", top: "-15px", left: "-15px", right: "-15px", bottom: "-15px", border: "4px solid rgba(173,216,230,0.8)", borderRadius: "50%", filter: "blur(4px)", animation: "plasmaMorph 5s linear infinite" }} />
                <div style={{ position: "absolute", top: "-5px", left: "-5px", right: "-5px", bottom: "-5px", border: "2px dotted white", borderRadius: "50%", animation: "electricSpin 10s linear infinite" }} />
              </>
            )}

            {avatarFrame === "sakura-bunny" && (
              <>
                {/* Wiggling Bunny Ears */}
                <div style={{ 
                  position: "absolute", top: "-45px", left: "15px", width: "30px", height: "70px", 
                  background: "#ffffff", border: "5px solid #ff80ab", borderRadius: "50% 50% 0 0", 
                  transform: "rotate(-15deg)", transformOrigin: "bottom center", 
                  animation: "bunnyEarWiggle 3s ease-in-out infinite", zIndex: 1 
                }}>
                  <div style={{ width: "12px", height: "45px", background: "#ff80ab", borderRadius: "50% 50% 0 0", margin: "10px auto 0" }} />
                </div>
                <div style={{ 
                  position: "absolute", top: "-45px", right: "15px", width: "30px", height: "70px", 
                  background: "#ffffff", border: "5px solid #ff80ab", borderRadius: "50% 50% 0 0", 
                  transform: "rotate(15deg)", transformOrigin: "bottom center", 
                  animation: "bunnyEarWiggleRight 3s ease-in-out 0.3s infinite", zIndex: 1 
                }}>
                  <div style={{ width: "12px", height: "45px", background: "#ff80ab", borderRadius: "50% 50% 0 0", margin: "10px auto 0" }} />
                </div>
                {/* Spin Sakura Blossom outline */}
                <div style={{ 
                  position: "absolute", inset: "-15px", border: "4px dashed #ff80ab", borderRadius: "50%", 
                  animation: "sakuraSpin 15s linear infinite", filter: "drop-shadow(0 0 8px #ff80ab)" 
                }} />
                {/* Cute Floating Blossoms */}
                <div style={{ position: "absolute", top: "-5px", left: "-5px", animation: "kawaiiFloat 2s ease-in-out infinite" }}>
                  <svg width="24" height="24" viewBox="0 0 24 24">
                    <g fill="#ff80ab" stroke="#ff4081" strokeWidth="0.5">
                      <path d="M 12 12 Q 9 6, 12 2 Q 15 6, 12 12 Z" />
                      <path d="M 12 12 Q 18 9, 22 12 Q 18 15, 12 12 Z" transform="rotate(72 12 12)" />
                      <path d="M 12 12 Q 15 18, 12 22 Q 9 18, 12 12 Z" transform="rotate(144 12 12)" />
                      <path d="M 12 12 Q 6 15, 2 12 Q 6 9, 12 12 Z" transform="rotate(216 12 12)" />
                      <path d="M 12 12 Q 6 6, 2 6 Q 6 2, 12 12 Z" transform="rotate(288 12 12)" />
                    </g>
                    <circle cx="12" cy="12" r="2" fill="#ffd54f" />
                  </svg>
                </div>
                <div style={{ position: "absolute", bottom: "-5px", right: "-5px", animation: "kawaiiFloat 2.5s ease-in-out infinite" }}>
                  <svg width="24" height="24" viewBox="0 0 24 24">
                    <g fill="#ff80ab" stroke="#ff4081" strokeWidth="0.5">
                      <path d="M 12 12 Q 9 6, 12 2 Q 15 6, 12 12 Z" />
                      <path d="M 12 12 Q 18 9, 22 12 Q 18 15, 12 12 Z" transform="rotate(72 12 12)" />
                      <path d="M 12 12 Q 15 18, 12 22 Q 9 18, 12 12 Z" transform="rotate(144 12 12)" />
                      <path d="M 12 12 Q 6 15, 2 12 Q 6 9, 12 12 Z" transform="rotate(216 12 12)" />
                      <path d="M 12 12 Q 6 6, 2 6 Q 6 2, 12 12 Z" transform="rotate(288 12 12)" />
                    </g>
                    <circle cx="12" cy="12" r="2" fill="#ffd54f" />
                  </svg>
                </div>
              </>
            )}

            {avatarFrame === "synth-ring" && (
              <>
                {/* Cyan outer ring */}
                <div style={{ 
                  position: "absolute", inset: "-15px", border: "3px solid #00ffff", borderRadius: "50%", 
                  animation: "sakuraSpin 4s linear infinite, neonFlicker 3s infinite", zIndex: 1 
                }} />
                {/* Pink inner ring */}
                <div style={{ 
                  position: "absolute", inset: "-8px", border: "3px solid #ff00ff", borderRadius: "50%", 
                  animation: "sakuraSpin 6s linear reverse infinite, neonFlickerPink 4s infinite", zIndex: 1 
                }} />
                {/* Grid dots behind */}
                <div style={{ 
                  position: "absolute", inset: "-25px", background: "radial-gradient(circle, rgba(0,255,255,0.2) 2px, transparent 4px)", 
                  backgroundSize: "10px 10px", borderRadius: "50%", filter: "blur(2px)", zIndex: -1 
                }} />
              </>
            )}

            {avatarFrame === "vinyl-glow" && (
              <>
                {/* Rotating Vinyl Record Frame */}
                <div style={{ 
                  position: "absolute", inset: "-22px", 
                  background: "repeating-radial-gradient(circle, #1c1917, #1c1917 4px, #0c0a09 5px, #0c0a09 8px)", 
                  border: "2px solid #d97706", borderRadius: "50%", 
                  animation: "vinylSpin 12s linear infinite", 
                  boxShadow: "0 0 20px rgba(217,119,6,0.45)", zIndex: -1 
                }}>
                  <div style={{ position: "absolute", inset: "25px", border: "2px solid rgba(217,119,6,0.3)", borderRadius: "50%" }} />
                </div>
                {/* Floating gold music notes */}
                <div style={{ position: "absolute", top: "-10px", left: "-10px", animation: "kawaiiFloat 2s ease-in-out infinite" }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="#ffd54f" style={{ filter: "drop-shadow(0 0 3px #d97706)" }}>
                    <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
                  </svg>
                </div>
                <div style={{ position: "absolute", bottom: "-10px", right: "-10px", animation: "kawaiiFloat 3s ease-in-out infinite" }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="#ffd54f" style={{ filter: "drop-shadow(0 0 3px #d97706)" }}>
                    <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
                  </svg>
                </div>
              </>
            )}

            {avatarFrame === "pixel-crown" && (
              <>
                {/* 8-bit gold Crown floating */}
                <div style={{ position: "absolute", top: "-32px", left: "50%", transform: "translateX(-50%)", animation: "kawaiiFloat 3s ease-in-out infinite", zIndex: 11 }}>
                  <svg width="40" height="40" viewBox="0 0 16 16" style={{ imageRendering: "pixelated", shapeRendering: "crispEdges" }}>
                    <path d="M 2 12 L 14 12 L 14 10 L 13 10 L 13 8 L 11 8 L 11 10 L 9 10 L 9 6 L 7 6 L 7 10 L 5 10 L 5 8 L 3 8 L 3 10 L 2 10 Z" fill="#fbc02d" stroke="#f57f17" strokeWidth="0.5" />
                    <rect x="4" y="9" width="1" height="1" fill="#d32f2f" />
                    <rect x="8" y="7" width="1" height="1" fill="#1976d2" />
                    <rect x="11" y="9" width="1" height="1" fill="#388e3c" />
                  </svg>
                </div>
                <div style={{ position: "absolute", inset: "-12px", border: "4px dotted #ffeb3b", borderRadius: "50%", animation: "pixelSpinStep 8s steps(8) infinite" }} />
              </>
            )}

            {avatarFrame === "vine-wreath" && (
              <>
                {/* Mossy, leaf-woven border */}
                <div style={{ position: "absolute", inset: "-15px", border: "4px double #aed581", borderRadius: "50%", filter: "drop-shadow(0 0 5px rgba(174,213,129,0.5))", animation: "vinylSpin 25s linear infinite" }} />
                <div style={{ position: "absolute", top: "-14px", left: "50%", transform: "translateX(-50%)" }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#aed581" strokeWidth="2" strokeLinecap="round" style={{ transform: "rotate(90deg)" }}>
                    <path d="M2 22C2 22 8 18 12 12C16 6 22 2 22 2" />
                    <path d="M12 12 Q 10 7, 7 8 Q 10 11, 12 12 Z" fill="#aed581" />
                    <path d="M16 6 Q 14 2, 11 3 Q 14 7, 16 6 Z" fill="#aed581" />
                    <path d="M6 18 Q 4 13, 1 14 Q 4 17, 6 18 Z" fill="#aed581" />
                  </svg>
                </div>
                <div style={{ position: "absolute", bottom: "-14px", left: "50%", transform: "translateX(-50%)" }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#aed581" strokeWidth="2" strokeLinecap="round" style={{ transform: "rotate(-90deg)" }}>
                    <path d="M2 22C2 22 8 18 12 12C16 6 22 2 22 2" />
                    <path d="M12 12 Q 10 7, 7 8 Q 10 11, 12 12 Z" fill="#aed581" />
                    <path d="M16 6 Q 14 2, 11 3 Q 14 7, 16 6 Z" fill="#aed581" />
                    <path d="M6 18 Q 4 13, 1 14 Q 4 17, 6 18 Z" fill="#aed581" />
                  </svg>
                </div>
                <div style={{ position: "absolute", left: "-14px", top: "50%", transform: "translateY(-50%)" }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#aed581" strokeWidth="2" strokeLinecap="round" style={{ transform: "rotate(180deg)" }}>
                    <path d="M2 22C2 22 8 18 12 12C16 6 22 2 22 2" />
                    <path d="M12 12 Q 10 7, 7 8 Q 10 11, 12 12 Z" fill="#aed581" />
                    <path d="M16 6 Q 14 2, 11 3 Q 14 7, 16 6 Z" fill="#aed581" />
                    <path d="M6 18 Q 4 13, 1 14 Q 4 17, 6 18 Z" fill="#aed581" />
                  </svg>
                </div>
                <div style={{ position: "absolute", right: "-14px", top: "50%", transform: "translateY(-50%)" }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#aed581" strokeWidth="2" strokeLinecap="round">
                    <path d="M2 22C2 22 8 18 12 12C16 6 22 2 22 2" />
                    <path d="M12 12 Q 10 7, 7 8 Q 10 11, 12 12 Z" fill="#aed581" />
                    <path d="M16 6 Q 14 2, 11 3 Q 14 7, 16 6 Z" fill="#aed581" />
                    <path d="M6 18 Q 4 13, 1 14 Q 4 17, 6 18 Z" fill="#aed581" />
                  </svg>
                </div>
                {/* Glowing fireflies */}
                <div style={{ position: "absolute", top: "10px", left: "-5px", width: "5px", height: "5px", borderRadius: "50%", background: "#ffd54f", boxShadow: "0 0 8px #ffd54f", animation: "fireflyFloat 3s ease-in-out infinite" }} />
                <div style={{ position: "absolute", bottom: "10px", right: "-5px", width: "5px", height: "5px", borderRadius: "50%", background: "#ffd54f", boxShadow: "0 0 8px #ffd54f", animation: "fireflyFloat 4s ease-in-out 1s infinite" }} />
              </>
            )}

            {avatarFrame === "boba-ears" && (
              <>
                {/* Wiggling Cat ears */}
                <div style={{ position: "absolute", top: "-15px", left: "15px", width: "40px", height: "40px", background: "#fbf3e6", border: "4px solid #5c3a21", borderRightWidth: 0, borderBottomWidth: 0, borderRadius: "20px 0 0 0", transform: "skewY(-30deg) rotate(-15deg)", transformOrigin: "bottom right", animation: "catEarTwitch 5s ease-in-out infinite", zIndex: 1 }}>
                  <div style={{ position: "absolute", inset: "6px", background: "#ff80ab", borderRadius: "10px 0 0 0" }} />
                </div>
                <div style={{ position: "absolute", top: "-15px", right: "15px", width: "40px", height: "40px", background: "#fbf3e6", border: "4px solid #5c3a21", borderLeftWidth: 0, borderBottomWidth: 0, borderRadius: "0 20px 0 0", transform: "skewY(30deg) rotate(15deg)", transformOrigin: "bottom left", animation: "catEarTwitch 5s ease-in-out 0.2s infinite", zIndex: 1 }}>
                  <div style={{ position: "absolute", inset: "6px", background: "#ff80ab", borderRadius: "0 10px 0 0" }} />
                </div>
                <div style={{ position: "absolute", inset: "-10px", border: "4px dashed #5c3a21", borderRadius: "50%" }} />
                <div style={{ position: "absolute", bottom: "-14px", left: "0px" }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <line x1="14" y1="2" x2="11" y2="10" stroke="#ff80ab" strokeWidth="2.5" strokeLinecap="round" />
                    <path d="M 6 8 L 18 8 L 16 20 C 16 21, 15 22, 14 22 L 10 22 C 9 22, 8 21, 8 20 Z" fill="#fbf3e6" stroke="#5c3a21" strokeWidth="1.5" />
                    <path d="M 7.5 12 L 16.5 12 L 15.5 19 C 15.5 19.5, 15 20.5, 14 20.5 L 10 20.5 C 9 20.5, 8.5 19.5, 8.5 19 Z" fill="#a87c5b" />
                    <circle cx="10" cy="18" r="1.2" fill="#5c3a21" />
                    <circle cx="12" cy="16" r="1.2" fill="#5c3a21" />
                    <circle cx="14" cy="18" r="1.2" fill="#5c3a21" />
                  </svg>
                </div>
                <div style={{ position: "absolute", bottom: "-14px", right: "0px" }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                    <line x1="14" y1="2" x2="11" y2="10" stroke="#ff80ab" strokeWidth="2.5" strokeLinecap="round" />
                    <path d="M 6 8 L 18 8 L 16 20 C 16 21, 15 22, 14 22 L 10 22 C 9 22, 8 21, 8 20 Z" fill="#fbf3e6" stroke="#5c3a21" strokeWidth="1.5" />
                    <path d="M 7.5 12 L 16.5 12 L 15.5 19 C 15.5 19.5, 15 20.5, 14 20.5 L 10 20.5 C 9 20.5, 8.5 19.5, 8.5 19 Z" fill="#a87c5b" />
                    <circle cx="10" cy="18" r="1.2" fill="#5c3a21" />
                    <circle cx="12" cy="16" r="1.2" fill="#5c3a21" />
                    <circle cx="14" cy="18" r="1.2" fill="#5c3a21" />
                  </svg>
                </div>
              </>
            )}

            {avatarFrame === "event-horizon" && (
              <>
                {/* Swirling gravity vortex */}
                <div style={{ position: "absolute", inset: "-25px", background: "conic-gradient(from 0deg, #d500f9, #00e5ff, transparent 50%, #00e5ff, #d500f9)", borderRadius: "50%", filter: "blur(4px)", animation: "vinylSpin 3s linear infinite", zIndex: -1 }} />
                <div style={{ position: "absolute", inset: "-5px", border: "3px solid #000", borderRadius: "50%", boxShadow: "0 0 15px rgba(213,0,249,0.8)", zIndex: 1 }} />
              </>
            )}

            {avatarFrame === "jelly-pulse" && (
              <>
                {/* Bioluminescent pulse border */}
                <div style={{ position: "absolute", inset: "-15px", border: "4px solid #00ffff", borderRadius: "50%", animation: "jellyPulse 4s ease-in-out infinite", boxShadow: "0 0 15px rgba(0, 255, 255, 0.4)", zIndex: 1 }} />
                {/* Floating bioluminescent tentacles */}
                <div style={{ position: "absolute", bottom: "-25px", left: "20px", opacity: 0.8, animation: "kawaiiFloat 3s ease-in-out infinite" }}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" style={{ filter: "drop-shadow(0 0 4px #00ffff)" }}>
                    <path d="M 4 12 C 4 6, 20 6, 20 12 C 20 13, 4 13, 4 12 Z" fill="rgba(0, 255, 255, 0.5)" stroke="#00ffff" strokeWidth="1.5" />
                    <path d="M 7 13 Q 5 18, 7 22" stroke="#00ffff" strokeWidth="1" strokeLinecap="round" />
                    <path d="M 12 13 Q 12 19, 10 23" stroke="#00ffff" strokeWidth="1" strokeLinecap="round" />
                    <path d="M 17 13 Q 19 18, 17 22" stroke="#00ffff" strokeWidth="1" strokeLinecap="round" />
                  </svg>
                </div>
                <div style={{ position: "absolute", bottom: "-25px", right: "20px", opacity: 0.8, animation: "kawaiiFloat 3s ease-in-out 0.5s infinite" }}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" style={{ filter: "drop-shadow(0 0 4px #00ffff)" }}>
                    <path d="M 4 12 C 4 6, 20 6, 20 12 C 20 13, 4 13, 4 12 Z" fill="rgba(0, 255, 255, 0.5)" stroke="#00ffff" strokeWidth="1.5" />
                    <path d="M 7 13 Q 5 18, 7 22" stroke="#00ffff" strokeWidth="1" strokeLinecap="round" />
                    <path d="M 12 13 Q 12 19, 10 23" stroke="#00ffff" strokeWidth="1" strokeLinecap="round" />
                    <path d="M 17 13 Q 19 18, 17 22" stroke="#00ffff" strokeWidth="1" strokeLinecap="round" />
                  </svg>
                </div>
              </>
            )}

            {avatarFrame === "clockwork-gears" && (
              <>
                {/* Interlocking Gears */}
                <div style={{ position: "absolute", top: "-20px", left: "-20px", animation: "gearSpinClockwise 12s linear infinite" }}>
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#ffd54f" strokeWidth="1.5">
                    <circle cx="12" cy="12" r="6" />
                    {[...Array(8)].map((_, i) => (
                      <rect key={i} x="10.5" y="1" width="3" height="4" fill="#ffd54f" transform={`rotate(${i * 45} 12 12)`} />
                    ))}
                    <circle cx="12" cy="12" r="2.5" fill="var(--bg-dark-base)" />
                  </svg>
                </div>
                <div style={{ position: "absolute", bottom: "-20px", right: "-20px", animation: "gearSpinCounter 8s linear infinite" }}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ffb74d" strokeWidth="1.5">
                    <circle cx="12" cy="12" r="6" />
                    {[...Array(8)].map((_, i) => (
                      <rect key={i} x="10.5" y="1" width="3" height="4" fill="#ffb74d" transform={`rotate(${i * 45} 12 12)`} />
                    ))}
                    <circle cx="12" cy="12" r="2.5" fill="var(--bg-dark-base)" />
                  </svg>
                </div>
                <div style={{ position: "absolute", inset: "-10px", border: "4px solid #8d6e63", borderRadius: "50%", boxShadow: "inset 0 0 10px rgba(0,0,0,0.5), 0 0 10px rgba(255,213,79,0.3)" }} />
              </>
            )}

            {avatarFrame === "bat-wings" && (
              <>
                {/* Bat wings flanking */}
                <div style={{ position: "absolute", top: "30%", left: "-45px", animation: "batWingsFlutter 2.5s ease-in-out infinite", zIndex: 1 }}>
                  <svg width="35" height="35" viewBox="0 0 24 24" fill="#110007" stroke="#ff1744" strokeWidth="1" style={{ filter: "drop-shadow(0 0 3px #ff1744)" }}>
                    <path d="M 2 12 Q 10 10, 16 4 Q 18 10, 22 14 C 18 14, 15 17, 16 22 Q 11 18, 2 12 Z" />
                  </svg>
                </div>
                <div style={{ position: "absolute", top: "30%", right: "-45px", animation: "batWingsFlutterRight 2.5s ease-in-out 0.2s infinite", zIndex: 1 }}>
                  <svg width="35" height="35" viewBox="0 0 24 24" fill="#110007" stroke="#ff1744" strokeWidth="1" style={{ transform: "scaleX(-1)", filter: "drop-shadow(0 0 3px #ff1744)" }}>
                    <path d="M 2 12 Q 10 10, 16 4 Q 18 10, 22 14 C 18 14, 15 17, 16 22 Q 11 18, 2 12 Z" />
                  </svg>
                </div>
                <div style={{ position: "absolute", inset: "-12px", border: "3px solid #ff1744", borderRadius: "50%", boxShadow: "0 0 15px #ff1744", animation: "eclipseGlow 3s infinite" }} />
              </>
            )}

            {avatarFrame === "cyber-visor" && (
              <>
                {/* Cyber visor bar */}
                <div style={{ position: "absolute", inset: "-12px", border: "2px solid #00e5ff", borderRadius: "50%", zIndex: 1 }} />
                <div style={{ position: "absolute", top: "45%", left: "-15px", right: "-15px", height: "16px", background: "rgba(255, 0, 127, 0.8)", border: "1.5px solid #ff007f", borderRadius: "4px", boxShadow: "0 0 10px #ff007f", transform: "translateY(-50%)", animation: "glitchSlice 4s infinite", zIndex: 11 }} />
                <div style={{ position: "absolute", inset: "-20px", border: "2px dashed #ff007f", borderRadius: "50%", animation: "vinylSpin 20s linear infinite", opacity: 0.6 }} />
              </>
            )}

            {/* Phoenix Resurrection Frame (God Tier) */}
            {avatarFrame === "phoenix-feather" && (
              <div style={{ position: "absolute", inset: "-25px", pointerEvents: "none", zIndex: 10 }}>
                <svg width="100%" height="100%" viewBox="0 0 200 200" style={{ overflow: "visible" }}>
                  <defs>
                    <linearGradient id="phoenixGrad" x1="0%" y1="100%" x2="0%" y2="0%">
                      <stop offset="0%" stopColor="#d50000" />
                      <stop offset="50%" stopColor="#ff3d00" />
                      <stop offset="100%" stopColor="#ffea00" />
                    </linearGradient>
                    <filter id="phoenixGlow" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur stdDeviation="6" result="blur" />
                      <feComponentTransfer in="blur" result="glow">
                        <feFuncA type="linear" slope="1.8" />
                      </feComponentTransfer>
                      <feMerge>
                        <feMergeNode in="glow" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <g filter="url(#phoenixGlow)">
                    <circle cx="100" cy="100" r="88" fill="none" stroke="url(#phoenixGrad)" strokeWidth="3" opacity="0.9" />
                    <circle cx="100" cy="100" r="91" fill="none" stroke="#ff3d00" strokeWidth="1" strokeDasharray="10, 15" style={{ animation: "timeDialSpin 10s linear infinite" }} />
                    {[...Array(12)].map((_, i) => {
                      const angle = (i * 360) / 12;
                      const scale = 0.7 + (i % 3) * 0.15;
                      const duration = 1.2 + (i % 4) * 0.25;
                      return (
                        <path
                          key={i}
                          d="M 100 12 C 90 25, 110 25, 100 38 C 94 28, 106 28, 100 12 Z"
                          fill="url(#phoenixGrad)"
                          transform={`rotate(${angle} 100 100) translate(0 -5) scale(${scale})`}
                          style={{
                            animation: `supernovaPulse ${duration}s ease-in-out infinite`,
                            transformOrigin: "100px 100px"
                          }}
                        />
                      );
                    })}
                  </g>
                </svg>
              </div>
            )}

            {/* Chronos Time Warp Frame (God Tier) */}
            {avatarFrame === "chronos-dial" && (
              <div style={{ position: "absolute", inset: "-26px", pointerEvents: "none", zIndex: 10 }}>
                <svg width="100%" height="100%" viewBox="0 0 200 200" style={{ overflow: "visible" }}>
                  <defs>
                    <linearGradient id="chronosGold" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#ffe082" />
                      <stop offset="50%" stopColor="#ffd54f" />
                      <stop offset="100%" stopColor="#ffb300" />
                    </linearGradient>
                    <filter id="temporalGlow">
                      <feGaussianBlur stdDeviation="3" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <g filter="url(#temporalGlow)">
                    <circle cx="100" cy="100" r="92" fill="none" stroke="url(#chronosGold)" strokeWidth="4" />
                    <circle cx="100" cy="100" r="86" fill="none" stroke="#00e5ff" strokeWidth="1.5" strokeDasharray="3, 5" />
                    {[...Array(12)].map((_, i) => {
                      const angle = i * 30;
                      return (
                        <line
                          key={i}
                          x1="100" y1="8" x2="100" y2="16"
                          stroke="url(#chronosGold)"
                          strokeWidth={i % 3 === 0 ? "3.5" : "1.5"}
                          transform={`rotate(${angle} 100 100)`}
                        />
                      );
                    })}
                    <g transform="translate(165, 35) scale(0.65)">
                      <g style={{ animation: "gearSpinClockwise 8s linear infinite", transformOrigin: "0 0" }}>
                        <circle cx="0" cy="0" r="16" fill="none" stroke="url(#chronosGold)" strokeWidth="3" />
                        {[...Array(8)].map((_, j) => (
                          <rect key={j} x="-3" y="-20" width="6" height="8" fill="url(#chronosGold)" transform={`rotate(${j * 45})`} />
                        ))}
                      </g>
                    </g>
                    <g transform="translate(35, 165) scale(0.55)">
                      <g style={{ animation: "gearSpinCounter 6s linear infinite", transformOrigin: "0 0" }}>
                        <circle cx="0" cy="0" r="14" fill="none" stroke="#00e5ff" strokeWidth="2" />
                        {[...Array(6)].map((_, j) => (
                          <rect key={j} x="-2.5" y="-18" width="5" height="7" fill="#00e5ff" transform={`rotate(${j * 60})`} />
                        ))}
                      </g>
                    </g>
                    <g style={{ filter: "drop-shadow(0 0 3px #ffd54f)" }}>
                      <line x1="100" y1="100" x2="100" y2="52" stroke="url(#chronosGold)" strokeWidth="4" strokeLinecap="round" style={{ animation: "handRotateHour 20s linear infinite", transformOrigin: "100px 100px" }} />
                      <line x1="100" y1="100" x2="100" y2="38" stroke="#00e5ff" strokeWidth="2.5" strokeLinecap="round" style={{ animation: "handRotateMinute 3s linear infinite", transformOrigin: "100px 100px" }} />
                      <circle cx="100" cy="100" r="6" fill="#ffd54f" stroke="#fff" strokeWidth="1" />
                    </g>
                  </g>
                </svg>
              </div>
            )}

            {/* Hyperdrive Overdrive Frame (God Tier) */}
            {avatarFrame === "neon-matrix" && (
              <div style={{ position: "absolute", inset: "-22px", pointerEvents: "none", zIndex: 10 }}>
                <svg width="100%" height="100%" viewBox="0 0 200 200" style={{ overflow: "visible" }}>
                  <defs>
                    <linearGradient id="cyberCyan" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#00ffcc" />
                      <stop offset="100%" stopColor="#00b0ff" />
                    </linearGradient>
                    <linearGradient id="cyberPink" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#ff00ff" />
                      <stop offset="100%" stopColor="#9d00ff" />
                    </linearGradient>
                    <filter id="cyberGlow">
                      <feGaussianBlur stdDeviation="4" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <g filter="url(#cyberGlow)">
                    <polygon points="30,12 170,12 188,30 188,170 170,188 30,188 12,170 12,30" fill="none" stroke="url(#cyberPink)" strokeWidth="3" />
                    <polygon points="34,16 166,16 184,34 184,166 166,184 34,184 16,166 16,34" fill="none" stroke="url(#cyberCyan)" strokeWidth="1.5" strokeDasharray="30, 150" style={{ animation: "circuitFlow 4s linear infinite" }} />
                    <path d="M 12,50 L 12,30 L 30,12 L 50,12" fill="none" stroke="url(#cyberCyan)" strokeWidth="4" />
                    <path d="M 188,50 L 188,30 L 170,12 L 150,12" fill="none" stroke="url(#cyberCyan)" strokeWidth="4" />
                    <path d="M 12,150 L 12,170 L 30,188 L 50,188" fill="none" stroke="url(#cyberCyan)" strokeWidth="4" />
                    <path d="M 188,150 L 188,170 L 170,188 L 150,188" fill="none" stroke="url(#cyberCyan)" strokeWidth="4" />
                    <line x1="16" y1="20" x2="184" y2="20" stroke="#00ffcc" strokeWidth="1" opacity="0.8" style={{ animation: "matrixScan 2s linear infinite" }} />
                    <circle cx="20" cy="20" r="3" fill="#ff00ff" />
                    <circle cx="180" cy="20" r="3" fill="#ff00ff" />
                    <circle cx="20" cy="180" r="3" fill="#ff00ff" />
                    <circle cx="180" cy="180" r="3" fill="#ff00ff" />
                    <text x="100" y="178" fill="#00ffcc" fontSize="8" fontFamily="monospace" textAnchor="middle" letterSpacing="1" opacity="0.8" style={{ animation: "supernovaPulse 1.5s infinite" }}>SYS_ACTIVE</text>
                  </g>
                </svg>
              </div>
            )}

            {/* Glacial Overlord Frame (God Tier) */}
            {avatarFrame === "ice-shards" && (
              <div style={{ position: "absolute", inset: "-26px", pointerEvents: "none", zIndex: 10 }}>
                <svg width="100%" height="100%" viewBox="0 0 200 200" style={{ overflow: "visible" }}>
                  <defs>
                    <linearGradient id="iceGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#ffffff" />
                      <stop offset="50%" stopColor="#b2ebf2" />
                      <stop offset="100%" stopColor="#00e5ff" />
                    </linearGradient>
                    <filter id="iceGlow">
                      <feGaussianBlur stdDeviation="3" result="blur" />
                      <feColorMatrix type="matrix" values="0 0 0 0 0.0   0 0 0 0 0.9   0 0 0 0 1.0  0 0 0 1 0" />
                      <feMerge>
                        <feMergeNode />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <g filter="url(#iceGlow)">
                    <circle cx="100" cy="100" r="88" fill="none" stroke="rgba(224, 247, 250, 0.4)" strokeWidth="4" />
                    <circle cx="100" cy="100" r="92" fill="none" stroke="rgba(0, 229, 255, 0.6)" strokeWidth="1" strokeDasharray="5, 10" style={{ animation: "timeDialSpin 20s linear infinite" }} />
                    <g style={{ animation: "iceSharding 6s ease-in-out infinite", transformOrigin: "100px 100px" }}>
                      {[...Array(10)].map((_, i) => {
                        const angle = i * 36;
                        return (
                          <g key={i} transform={`rotate(${angle} 100 100) translate(100 10)`}>
                            <polygon points="0,-18 10,0 0,10 -10,0" fill="url(#iceGrad)" stroke="#ffffff" strokeWidth="0.75" opacity="0.9" />
                            <line x1="0" y1="-18" x2="0" y2="10" stroke="#ffffff" strokeWidth="0.5" opacity="0.6" />
                          </g>
                        );
                      })}
                    </g>
                    <g style={{ animation: "timeDialSpin 30s linear reverse infinite", transformOrigin: "100px 100px" }} opacity="0.8">
                      {[...Array(4)].map((_, i) => (
                        <path
                          key={i}
                          d="M 100 40 L 100 160 M 40 100 L 160 100"
                          stroke="#ffffff"
                          strokeWidth="1.5"
                          transform={`rotate(${i * 45} 100 100)`}
                        />
                      ))}
                    </g>
                  </g>
                </svg>
              </div>
            )}

            {/* Galaxy Nebula Frame (God Tier) */}
            {avatarFrame === "stellar-halo" && (
              <div style={{ position: "absolute", inset: "-26px", pointerEvents: "none", zIndex: 10 }}>
                <svg width="100%" height="100%" viewBox="0 0 200 200" style={{ overflow: "visible" }}>
                  <defs>
                    <linearGradient id="nebulaGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#e040fb" />
                      <stop offset="50%" stopColor="#7c4dff" />
                      <stop offset="100%" stopColor="#00e5ff" />
                    </linearGradient>
                    <filter id="cosmicBlur">
                      <feGaussianBlur stdDeviation="4" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <g filter="url(#cosmicBlur)">
                    <circle cx="100" cy="100" r="90" fill="none" stroke="url(#nebulaGrad)" strokeWidth="3" opacity="0.8" />
                    <g transform="rotate(25 100 100)">
                      <ellipse cx="100" cy="100" rx="104" ry="32" fill="none" stroke="url(#nebulaGrad)" strokeWidth="2.5" strokeDasharray="6, 12" style={{ animation: "timeDialSpin 25s linear infinite" }} />
                      <g style={{ animation: "timeDialSpin 8s linear infinite", transformOrigin: "100px 100px" }}>
                        <circle cx="100" cy="68" r="8" fill="#e040fb" stroke="#ffffff" strokeWidth="1" />
                        <ellipse cx="100" cy="68" rx="14" ry="4" fill="none" stroke="#00e5ff" strokeWidth="1" />
                      </g>
                      <g style={{ animation: "timeDialSpin 14s linear reverse infinite", transformOrigin: "100px 100px" }}>
                        <circle cx="100" cy="132" r="5" fill="#ffd54f" />
                      </g>
                    </g>
                    {[...Array(6)].map((_, i) => {
                      const angle = i * 60;
                      return (
                        <polygon
                          key={i}
                          points="100,6 102,12 108,12 103,15 105,21 100,17 95,21 97,15 92,12 98,12"
                          fill="#ffffff"
                          transform={`rotate(${angle} 100 100) translate(0 8)`}
                          style={{ animation: `supernovaPulse ${2 + (i % 2)}s infinite` }}
                        />
                      );
                    })}
                  </g>
                </svg>
              </div>
            )}

            {/* Divine Jade Dragon Frame (God Tier) */}
            {avatarFrame === "dragon-whisker" && (
              <div style={{ position: "absolute", inset: "-26px", pointerEvents: "none", zIndex: 10 }}>
                <svg width="100%" height="100%" viewBox="0 0 200 200" style={{ overflow: "visible" }}>
                  <defs>
                    <linearGradient id="jadeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#69f0ae" />
                      <stop offset="50%" stopColor="#00e676" />
                      <stop offset="100%" stopColor="#004d40" />
                    </linearGradient>
                    <filter id="dragonGlow">
                      <feGaussianBlur stdDeviation="4" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <g filter="url(#dragonGlow)">
                    <circle cx="100" cy="100" r="92" fill="none" stroke="url(#jadeGrad)" strokeWidth="3" />
                    <circle cx="100" cy="100" r="87" fill="none" stroke="#ffd54f" strokeWidth="1" strokeDasharray="8, 6" />
                    <path d="M 25 100 C 15 60, 40 25, 100 25 C 160 25, 185 60, 175 100" fill="none" stroke="url(#jadeGrad)" strokeWidth="6" strokeLinecap="round" />
                    <g transform="translate(100, 182)">
                      <path d="M -16 -12 L 16 -12 L 12 6 L 0 14 L -12 6 Z" fill="#004d40" stroke="url(#jadeGrad)" strokeWidth="2" />
                      <polygon points="0,-16 -6,-6 6,-6" fill="#ffd54f" />
                      <circle cx="-5" cy="-4" r="2.5" fill="#ffd54f" style={{ animation: "supernovaPulse 1.5s infinite" }} />
                      <circle cx="5" cy="-4" r="2.5" fill="#ffd54f" style={{ animation: "supernovaPulse 1.5s infinite" }} />
                    </g>
                    <g style={{ animation: "dragonWhiskerSwim 4s ease-in-out infinite", transformOrigin: "100px 182px" }}>
                      <path d="M 88 176 Q 60 185, 45 160 Q 60 165, 84 174" fill="none" stroke="#69f0ae" strokeWidth="1.5" strokeLinecap="round" />
                      <path d="M 112 176 Q 140 185, 155 160 Q 140 165, 116 174" fill="none" stroke="#69f0ae" strokeWidth="1.5" strokeLinecap="round" />
                    </g>
                  </g>
                </svg>
              </div>
            )}

            {/* Cosmic Supernova Frame (God Tier) */}
            {avatarFrame === "solar-flare" && (
              <div style={{ position: "absolute", inset: "-30px", pointerEvents: "none", zIndex: 10 }}>
                <svg width="100%" height="100%" viewBox="0 0 200 200" style={{ overflow: "visible" }}>
                  <defs>
                    <radialGradient id="solarBlast" cx="50%" cy="50%" r="50%">
                      <stop offset="60%" stopColor="#ffea00" stopOpacity="0.95" />
                      <stop offset="78%" stopColor="#ff9100" stopOpacity="0.75" />
                      <stop offset="92%" stopColor="#ff3d00" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#ff3d00" stopOpacity="0" />
                    </radialGradient>
                    <filter id="supernovaGlow">
                      <feGaussianBlur stdDeviation="8" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <g filter="url(#supernovaGlow)">
                    <path 
                      d="M 100 10 Q 120 30, 160 20 Q 145 65, 185 100 Q 145 135, 160 180 Q 120 170, 100 190 Q 80 170, 40 180 Q 55 135, 15 100 Q 55 65, 40 20 Q 80 30, 100 10 Z" 
                      fill="url(#solarBlast)" 
                      style={{ animation: "solarCorona 6s linear infinite", transformOrigin: "100px 100px" }} 
                    />
                    <circle cx="100" cy="100" r="82" fill="none" stroke="#ffea00" strokeWidth="4" style={{ animation: "supernovaPulse 2s infinite" }} />
                    {[...Array(6)].map((_, i) => {
                      const angle = i * 60;
                      return (
                        <path
                          key={i}
                          d="M 92 22 Q 100 4, 108 22"
                          fill="none"
                          stroke="#ff9100"
                          strokeWidth="2.5"
                          transform={`rotate(${angle} 100 100)`}
                          style={{ animation: "supernovaPulse 1.2s ease-in-out infinite", transformOrigin: "100px 100px" }}
                        />
                      );
                    })}
                  </g>
                </svg>
              </div>
            )}

            {/* Grim Shadow Reaper Frame (God Tier) */}
            {avatarFrame === "shadow-mask" && (
              <div style={{ position: "absolute", inset: "-26px", pointerEvents: "none", zIndex: 10 }}>
                <svg width="100%" height="100%" viewBox="0 0 200 200" style={{ overflow: "visible" }}>
                  <defs>
                    <linearGradient id="reaperGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#ba68c8" />
                      <stop offset="50%" stopColor="#4a148c" />
                      <stop offset="100%" stopColor="#12001e" />
                    </linearGradient>
                    <filter id="reaperGlow">
                      <feGaussianBlur stdDeviation="5" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <g filter="url(#reaperGlow)">
                    <circle cx="100" cy="100" r="90" fill="none" stroke="url(#reaperGrad)" strokeWidth="3" style={{ animation: "shadowMist 4s infinite" }} />
                    <circle cx="100" cy="100" r="86" fill="none" stroke="#ba68c8" strokeWidth="1" strokeDasharray="4 6" style={{ animation: "runeSpin 20s linear infinite" }} />
                    <g opacity="0.85">
                      <path d="M 30 50 Q 80 80, 170 170" fill="none" stroke="#b0bec5" strokeWidth="3.5" strokeLinecap="round" />
                      <path d="M 30 50 Q 15 30, 45 25 C 40 32, 42 45, 30 50 Z" fill="#9c27b0" stroke="#b0bec5" strokeWidth="1" />
                      <path d="M 170 50 Q 120 80, 30 170" fill="none" stroke="#b0bec5" strokeWidth="3.5" strokeLinecap="round" />
                      <path d="M 170 50 Q 185 30, 155 25 C 160 32, 158 45, 170 50 Z" fill="#9c27b0" stroke="#b0bec5" strokeWidth="1" />
                    </g>
                    <g transform="translate(100, 24)" style={{ filter: "drop-shadow(0 0 5px #e040fb)" }}>
                      <path d="M -14 -10 C -14 -18, 14 -18, 14 -10 L 10 4 L 0 10 L -10 4 Z" fill="#12001e" stroke="#ba68c8" strokeWidth="2" />
                      <circle cx="-5" cy="-7" r="2" fill="#ff1744" style={{ animation: "supernovaPulse 1.2s infinite" }} />
                      <circle cx="5" cy="-7" r="2" fill="#ff1744" style={{ animation: "supernovaPulse 1.2s infinite" }} />
                      <line x1="-8" y1="-2" x2="8" y2="-2" stroke="#ba68c8" strokeWidth="1.5" />
                      <polygon points="0,-4 -2,0 2,0" fill="#ba68c8" />
                      <line x1="-5" y1="2" x2="-5" y2="6" stroke="#ba68c8" strokeWidth="1" />
                      <line x1="0" y1="2" x2="0" y2="6" stroke="#ba68c8" strokeWidth="1" />
                      <line x1="5" y1="2" x2="5" y2="6" stroke="#ba68c8" strokeWidth="1" />
                    </g>
                  </g>
                </svg>
              </div>
            )}

            {/* Cyber Samurai Frame (God Tier) */}
            {avatarFrame === "samurai-helmet" && (
              <div style={{ position: "absolute", inset: "-26px", pointerEvents: "none", zIndex: 10 }}>
                <svg width="100%" height="100%" viewBox="0 0 200 200" style={{ overflow: "visible" }}>
                  <defs>
                    <linearGradient id="samuraiRed" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#ff007f" />
                      <stop offset="100%" stopColor="#a3003c" />
                    </linearGradient>
                    <filter id="samuraiGlow">
                      <feGaussianBlur stdDeviation="4" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <g filter="url(#samuraiGlow)">
                    <circle cx="100" cy="100" r="92" fill="none" stroke="url(#samuraiRed)" strokeWidth="3" />
                    <circle cx="100" cy="100" r="88" fill="none" stroke="#00f5ff" strokeWidth="1.5" strokeDasharray="30, 4" />
                    <g transform="translate(100, 22)">
                      <path d="M 0 10 L -25 -25 L -10 -15 L 0 10 Z" fill="#120314" stroke="url(#samuraiRed)" strokeWidth="2.5" />
                      <path d="M 0 10 L 25 -25 L 10 -15 L 0 10 Z" fill="#120314" stroke="url(#samuraiRed)" strokeWidth="2.5" />
                      <polygon points="-8,-8 0,-22 8,-8" fill="#00f5ff" />
                      <circle cx="0" cy="5" r="3" fill="#00f5ff" style={{ animation: "supernovaPulse 1s infinite" }} />
                    </g>
                    <g style={{ animation: "cyberGlitch 4s infinite" }}>
                      <rect x="25" y="90" width="150" height="20" fill="rgba(255, 0, 127, 0.4)" stroke="#ff007f" strokeWidth="1.5" rx="4" />
                      <line x1="30" y1="100" x2="170" y2="100" stroke="#00f5ff" strokeWidth="2" style={{ animation: "supernovaPulse 0.5s infinite" }} />
                    </g>
                    <g transform="translate(100, 180)">
                      <rect x="-35" y="-3" width="20" height="6" fill="#1a1a1a" stroke="url(#samuraiRed)" strokeWidth="1" transform="rotate(-25)" />
                      <rect x="-17" y="-7" width="2" height="14" fill="#00f5ff" transform="rotate(-25)" />
                      <rect x="15" y="-3" width="20" height="6" fill="#1a1a1a" stroke="url(#samuraiRed)" strokeWidth="1" transform="rotate(25)" />
                      <rect x="15" y="-7" width="2" height="14" fill="#00f5ff" transform="rotate(25)" />
                      <circle cx="0" cy="0" r="7" fill="#120314" stroke="#ff007f" strokeWidth="2" />
                      <polygon points="0,-4 3,3 -3,3" fill="#00f5ff" />
                    </g>
                  </g>
                </svg>
              </div>
            )}

            {/* Arcane Overlord Frame (God Tier) */}
            {avatarFrame === "runic-circle" && (
              <div style={{ position: "absolute", inset: "-26px", pointerEvents: "none", zIndex: 10 }}>
                <svg width="100%" height="100%" viewBox="0 0 200 200" style={{ overflow: "visible" }}>
                  <defs>
                    <linearGradient id="arcaneGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#3f51b5" />
                      <stop offset="50%" stopColor="#8c9eff" />
                      <stop offset="100%" stopColor="#ffb74d" />
                    </linearGradient>
                    <filter id="arcaneGlow">
                      <feGaussianBlur stdDeviation="4" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <g filter="url(#arcaneGlow)">
                    <circle cx="100" cy="100" r="92" fill="none" stroke="url(#arcaneGrad)" strokeWidth="2.5" />
                    <circle cx="100" cy="100" r="86" fill="none" stroke="#ffb74d" strokeWidth="1" strokeDasharray="4, 12" style={{ animation: "timeDialSpin 30s linear infinite" }} />
                    <g style={{ animation: "timeDialSpin 40s linear reverse infinite", transformOrigin: "100px 100px" }} opacity="0.65">
                      <polygon points="100,14 135,160 55,60 145,60 65,160" fill="none" stroke="url(#arcaneGrad)" strokeWidth="1.5" />
                    </g>
                    <g style={{ animation: "runeSpin 20s linear infinite", transformOrigin: "100px 100px" }}>
                      {[...Array(8)].map((_, i) => {
                        const angle = i * 45;
                        return (
                          <g key={i} transform={`rotate(${angle} 100 100) translate(0 -92)`}>
                            <polygon points="0,-8 2,-2 8,-2 3,1 5,7 0,3 -5,7 -3,1 -8,-2 -2,-2" fill="#ffb74d" stroke="#8c9eff" strokeWidth="0.5" transform="scale(0.85)" />
                          </g>
                        );
                      })}
                    </g>
                    <circle cx="100" cy="12" r="2.5" fill="#ffea00" style={{ animation: "supernovaPulse 1s infinite" }} />
                    <circle cx="100" cy="188" r="2.5" fill="#ffea00" style={{ animation: "supernovaPulse 1s infinite 0.5s" }} />
                    <circle cx="12" cy="100" r="2.5" fill="#ffea00" style={{ animation: "supernovaPulse 1s infinite 0.25s" }} />
                    <circle cx="188" cy="100" r="2.5" fill="#ffea00" style={{ animation: "supernovaPulse 1s infinite 0.75s" }} />
                  </g>
                </svg>
              </div>
            )}

            <div style={{ 
              width: "100%", height: "100%", borderRadius: "50%", overflow: "hidden",
              background: "var(--bg-dark-surface)", display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "60px", position: "relative", zIndex: 5,
              ...(!["lightning-strike", "inferno-aura", "rage-aura", "void-aura", "kawaii-clouds", "hologram-ring", "frost-ring", "sakura-bunny", "synth-ring", "vinyl-glow", "pixel-crown", "vine-wreath", "boba-ears", "event-horizon", "jelly-pulse", "clockwork-gears", "bat-wings", "cyber-visor", "phoenix-feather", "chronos-dial", "neon-matrix", "ice-shards", "stellar-halo", "dragon-whisker", "solar-flare", "shadow-mask", "samurai-helmet", "runic-circle"].includes(avatarFrame) ? getAvatarFrameStyle(avatarFrame) : { border: "2px solid transparent" })
            }}>
              <UserAvatar
                user={profile}
                seed={blobatarSeed}
                username={username}
                size="100%"
                interactiveGaze={true}
              />
            </div>
          </div>

          {/* Name & Title */}
          <div style={{ flex: "1 1 280px", paddingBottom: "10px", minWidth: "250px" }}>
            <h1 style={{ 
              margin: "0 0 8px 0", 
              fontSize: "calc(24px + 1.8vw)", 
              fontWeight: "950", 
              color: "#ffffff",
              WebkitTextFillColor: "#ffffff",
              fontFamily: "var(--font-outfit)", 
              letterSpacing: "2px",
              textShadow: "0 2px 10px rgba(255, 255, 255, 0.15)"
            }}>
              {username}
            </h1>
            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
              <span style={{ fontSize: "14px", fontWeight: "800", color: profileAccentColor, letterSpacing: "1px", textTransform: "uppercase" }}>Combatant Class</span>
              <span style={{ color: "var(--text-muted)", fontSize: "14px" }}>|</span>
              <span style={{ fontSize: "14px", fontWeight: "600", color: "var(--text-muted)" }}>Global Rank <strong style={{ color: "var(--text-light)" }}>{level}</strong></span>
              {(isHellMode || localStorage.getItem("hellMode") === "true") && (
                <>
                  <span style={{ color: "var(--text-muted)", fontSize: "14px" }}>|</span>
                  <span style={{ fontSize: "12px", fontWeight: "800", color: "#ef4444", border: "1px solid #ef4444", padding: "2px 8px", borderRadius: "12px", background: "rgba(239, 68, 68, 0.1)", letterSpacing: "1px" }}>🔥 HELL MODE</span>
                </>
              )}
            </div>
          </div>

          {/* Actions */}
          {username?.toLowerCase() !== localStorage.getItem("kaevrix_username")?.toLowerCase() && (
            <div style={{ paddingBottom: "20px", display: "flex", gap: "12px" }}>
              <button style={{ 
                background: profileAccentColor, color: "#fff", border: "none", 
                padding: "12px 24px", borderRadius: "30px", fontSize: "13px", fontWeight: "800", letterSpacing: "1px",
                cursor: "pointer", transition: "transform 0.2s"
              }} onMouseOver={e=>e.currentTarget.style.transform="scale(1.05)"} onMouseOut={e=>e.currentTarget.style.transform="scale(1)"}>
                ADD FRIEND
              </button>
              <button style={{ 
                background: "transparent", color: "var(--text-light)", border: "1px solid var(--text-muted)", 
                padding: "12px 24px", borderRadius: "30px", fontSize: "13px", fontWeight: "800", letterSpacing: "1px",
                cursor: "pointer", transition: "border-color 0.2s"
              }} onMouseOver={e=>e.currentTarget.style.borderColor="var(--text-light)"} onMouseOut={e=>e.currentTarget.style.borderColor="var(--text-muted)"}>
                MESSAGE
              </button>
            </div>
          )}
          {username?.toLowerCase() === localStorage.getItem("kaevrix_username")?.toLowerCase() && (
            <div style={{ paddingBottom: "20px", display: "flex", gap: "12px" }}>
              <button 
                onClick={() => {
                  sound.playMatchFound();
                  onSurpassLimits?.();
                }}
                style={{ 
                  background: "linear-gradient(135deg, rgba(255, 106, 0, 0.18) 0%, rgba(168, 85, 247, 0.22) 100%)", 
                  color: "#ffffff", 
                  border: "1.5px solid rgba(255, 106, 0, 0.6)", 
                  boxShadow: "0 0 15px rgba(255, 106, 0, 0.25)",
                  padding: "10px 22px", 
                  borderRadius: "30px", 
                  fontSize: "12px", 
                  fontWeight: "800", 
                  letterSpacing: "1.5px",
                  cursor: "pointer", 
                  transition: "all 0.25s ease",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontFamily: "var(--font-gamer)"
                }} 
                onMouseOver={e => { 
                  e.currentTarget.style.transform = "scale(1.06) translateY(-1px)"; 
                  e.currentTarget.style.boxShadow = "0 0 25px rgba(255, 106, 0, 0.45)"; 
                  e.currentTarget.style.borderColor = "var(--neon-orange)";
                }} 
                onMouseOut={e => { 
                  e.currentTarget.style.transform = "scale(1) translateY(0)"; 
                  e.currentTarget.style.boxShadow = "0 0 15px rgba(255, 106, 0, 0.25)"; 
                  e.currentTarget.style.borderColor = "rgba(255, 106, 0, 0.6)";
                }}
                title="Trigger full-screen cinematic motivation mode"
              >
                <span>⚡</span> MOTIVATION
              </button>
            </div>
          )}
        </div>

        {/* Level Progress (No Box) */}
        <div style={{ display: "flex", alignItems: "center", gap: "20px", marginBottom: "32px" }}>
          <div style={{ flex: 1, height: "2px", background: "rgba(128,128,128,0.2)", position: "relative" }}>
            <div style={{ position: "absolute", top: 0, left: 0, height: "100%", width: `${xpProgress}%`, background: profileAccentColor, boxShadow: `0 0 10px ${profileAccentColor}` }} />
          </div>
          <div style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "600", letterSpacing: "1px", fontFamily: "var(--font-gamer)" }}>
            {xp % 200} / 200 XP TO NEXT RANK
          </div>
        </div>

        {/* 3. TWO COLUMN STATS & SKILLS (NO BOXES) */}
        <div style={{ display: "flex", gap: "min(80px, 5vw)", alignItems: "flex-start", flexWrap: "wrap" }}>
          
          {/* Left Column: Stats */}
          <div style={{ flex: "1 1 300px", display: "flex", flexDirection: "column", gap: "40px" }}>
            <h3 style={{ margin: 0, fontSize: "12px", color: "var(--text-muted)", fontWeight: "800", letterSpacing: "4px", textTransform: "uppercase", borderBottom: "1px solid rgba(128,128,128,0.2)", paddingBottom: "12px" }}>
              Combat Analytics
            </h3>
            
            <div style={{ display: "flex", flexDirection: "row", flexWrap: "wrap", gap: "clamp(24px, 5vw, 48px)", alignItems: "center" }}>
              {/* Stat */}
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: "100px" }}>
                <div style={{ fontSize: "11px", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "4px" }}>Win Rate</div>
                <div style={{ fontSize: "48px", fontWeight: "900", color: "var(--text-light)", fontFamily: "var(--font-outfit)", lineHeight: 1 }}>
                  {winRate}<span style={{ fontSize: "20px", color: "var(--text-light)" }}>%</span>
                </div>
              </div>
              
              {/* Stat */}
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: "100px" }}>
                <div style={{ fontSize: "11px", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "4px" }}>W/L Spread</div>
                <div style={{ fontSize: "40px", fontWeight: "900", color: "var(--text-light)", fontFamily: "var(--font-outfit)", lineHeight: 1 }}>
                  {profile?.wins || 0} <span style={{ fontSize: "20px", color: "var(--text-muted)" }}>/</span> {profile?.losses || 0}
                </div>
              </div>

              {/* Stat */}
              <div style={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: "100px" }}>
                <div style={{ fontSize: "11px", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "4px" }}>Watch Time</div>
                <div style={{ fontSize: "40px", fontWeight: "900", color: "var(--text-light)", fontFamily: "var(--font-outfit)", lineHeight: 1 }}>
                  {watchTime} <span style={{ fontSize: "16px", color: "var(--text-light)", textTransform: "uppercase" }}>Minutes</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Skills */}
          <div style={{ flex: "2 1 400px", display: "flex", flexDirection: "column", gap: "40px" }}>
            <h3 style={{ margin: 0, fontSize: "12px", color: "var(--text-muted)", fontWeight: "800", letterSpacing: "4px", textTransform: "uppercase", borderBottom: "1px solid rgba(128,128,128,0.2)", paddingBottom: "12px" }}>
              Mastery Roles
            </h3>

            {skills.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
                {skills.sort((a, b) => b.xp - a.xp).map((skill, idx) => {
                  const tierColor = TIER_COLORS[skill.tier] || TIER_COLORS["Novice"];
                  return (
                    <div key={idx} style={{ display: "flex", alignItems: "center", gap: "20px" }}>
                      
                      {/* Name */}
                      <div style={{ flex: "0 0 140px", fontSize: "16px", fontWeight: "800", color: "var(--text-light)", letterSpacing: "1px" }}>
                        {skill.name}
                      </div>

                      {/* Tier Dot & Label */}
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", width: "100px" }}>
                        <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: tierColor, boxShadow: `0 0 8px ${tierColor}` }} />
                        <span style={{ fontSize: "12px", fontWeight: "800", color: tierColor, textTransform: "uppercase", letterSpacing: "1px" }}>{skill.tier}</span>
                      </div>

                      {/* Progress Line */}
                      <div style={{ flex: 1, display: "flex", alignItems: "center", gap: "16px" }}>
                        <div style={{ flex: 1, height: "2px", background: "rgba(128,128,128,0.2)", position: "relative" }}>
                          <div style={{ position: "absolute", top: 0, left: 0, height: "100%", width: skill.tier === "Legend" ? "100%" : `${(skill.xp % 5000) / 50}%`, background: tierColor }} />
                        </div>
                        <div style={{ fontSize: "12px", color: "var(--text-muted)", fontFamily: "var(--font-gamer)", width: "60px", textAlign: "right" }}>
                          {skill.xp.toLocaleString()} XP
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ fontSize: "14px", color: "var(--text-muted)", fontStyle: "italic", paddingTop: "10px" }}>
                Start watching tutorials to unlock mastery roles.
              </div>
            )}
          </div>
        </div>

      </div>

      {/* 4. PIXEL CAT COMPANION FOOTER AREA */}
      <div 
        onClick={handleFloorClick}
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          width: "100%",
          height: "80px",
          cursor: "cell",
          zIndex: 90
        }}
      >
        {/* Yarn Ball (if active) */}
        {yarnX !== null && (
          <div style={{
            position: "absolute",
            bottom: "10px",
            left: `${yarnX}%`,
            transform: "translateX(-50%)",
            pointerEvents: "none"
          }}>
            {renderYarnBall()}
          </div>
        )}

        {/* Cat Companion */}
        <div 
          onClick={handleCatClick}
          style={{
            position: "absolute",
            bottom: "5px",
            left: `${companionX}%`,
            transform: "translateX(-50%)",
            transition: companionState === "walk" || companionState === "play" ? "none" : "left 0.3s ease-out",
            pointerEvents: "auto",
            cursor: "pointer"
          }}
        >
          {/* Speech dialogue bubble */}
          {showSpeech && (
            <div style={{
              position: "absolute",
              bottom: "75px",
              left: "50%",
              transform: "translateX(-50%)",
              background: "var(--bg-dark-surface)",
              border: "2px solid var(--text-muted)",
              borderRadius: "8px",
              padding: "4px 8px",
              fontSize: "12px",
              fontWeight: "bold",
              color: "var(--text-light)",
              whiteSpace: "nowrap",
              boxShadow: "0 4px 10px rgba(0,0,0,0.5)",
              animation: "speechFade 2s forwards",
              zIndex: 110,
              pointerEvents: "none",
              fontFamily: "monospace"
            }}>
              {speechText}
              <div style={{
                position: "absolute",
                bottom: "-6px",
                left: "50%",
                transform: "translateX(-50%) rotate(45deg)",
                width: "8px",
                height: "8px",
                background: "var(--bg-dark-surface)",
                borderRight: "2px solid var(--text-muted)",
                borderBottom: "2px solid var(--text-muted)"
              }} />
            </div>
          )}

          {/* Sleeping Zzz particles */}
          {companionState === "sleep" && (
            <div style={{ position: "absolute", bottom: "60px", left: "50%", transform: "translateX(-50%)", pointerEvents: "none" }}>
              <span style={{ position: "absolute", fontSize: "10px", fontFamily: "monospace", color: "var(--text-muted)", animation: "zzzRise 3s infinite" }}>Z</span>
              <span style={{ position: "absolute", fontSize: "12px", fontFamily: "monospace", color: "var(--text-muted)", animation: "zzzRise 3s infinite 1s" }}>Z</span>
              <span style={{ position: "absolute", fontSize: "14px", fontFamily: "monospace", color: "var(--text-light)", animation: "zzzRise 3s infinite 2s" }}>Z</span>
            </div>
          )}

          {/* Render the SVG wrapped in mirroring scale */}
          <div style={{
            transform: `scaleX(${companionFacing === "left" ? -1 : 1})`,
            transformOrigin: "center"
          }}>
            {companionState === "sleep" && renderSleepingCat(getCatConfig(profileEffect))}
            {companionState === "play" && renderPlayingCat(getCatConfig(profileEffect))}
          </div>
        </div>
      </div>

      {/* 5. SYSTEM SETTINGS DRAWER PANEL */}
      {showSystemSettings && (
        <div 
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.15)",
            zIndex: 10000,
            animation: "fadeIn 0.25s ease-out",
            display: "flex",
            justifyContent: "flex-end"
          }}
          onClick={() => setShowSystemSettings(false)}
        >
          <div 
            className="hud-panel" 
            style={{ 
              width: "100%",
              maxWidth: "340px",
              height: "100%",
              padding: "30px 24px", 
              borderLeft: profileAccentBorder, 
              borderTop: "none", borderBottom: "none", borderRight: "none",
              borderRadius: "0px",
              position: "relative",
              background: "#0a0a0e",
              boxShadow: "-10px 0 40px rgba(0,0,0,0.35)",
              animation: "slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
              display: "flex",
              flexDirection: "column"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="hud-corner-bracket hud-bracket-bl" style={{ left: "10px", bottom: "10px" }} />
            <div className="hud-corner-bracket hud-bracket-tl" style={{ left: "10px", top: "10px" }} />

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1.5px solid var(--glass-border)", paddingBottom: "16px", marginBottom: "24px" }}>
              <h3 style={{ margin: 0, fontSize: "14px", color: "#ff6a00", fontWeight: "900", letterSpacing: "1.5px", textTransform: "uppercase", fontFamily: "var(--font-gamer)", display: "flex", alignItems: "center", gap: "8px" }}>
                <span>⚙️</span> System Settings
              </h3>
              <button 
                onClick={() => { sound.playClockTick(); setShowSystemSettings(false); }}
                style={{ background: "none", border: "none", color: "var(--text-muted)", fontSize: "18px", cursor: "pointer", fontWeight: "bold", padding: "4px" }}
              >
                ✕
              </button>
            </div>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "20px", flex: 1 }}>
              {/* Dark Theme */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-light)" }}>Theme Mode</span>
                <button 
                  onClick={() => { sound.playClockTick(); setIsDarkMode(!isDarkMode); }}
                  style={{ 
                    padding: "8px 16px", borderRadius: "20px", border: "1.5px solid var(--glass-border)",
                    background: "rgba(255,255,255,0.03)", color: "var(--text-light)", fontSize: "12px", 
                    fontWeight: "800", cursor: "pointer", display: "flex", gap: "8px", alignItems: "center",
                    fontFamily: "var(--font-gamer)", transition: "all 0.2s"
                  }}
                  onMouseOver={e => e.currentTarget.style.borderColor = profileAccentColor}
                  onMouseOut={e => e.currentTarget.style.borderColor = "var(--glass-border)"}
                >
                  <span>{isDarkMode ? "🌙" : "☀️"}</span>
                  <span>{isDarkMode ? "DARK" : "LIGHT"}</span>
                </button>
              </div>

              {/* Profile Theme Aesthetics */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-light)" }}>Profile Theme</span>
                <button 
                  onClick={() => { sound.playClockTick(); handleCycleCosmetics(); }}
                  style={{ 
                    padding: "8px 16px", borderRadius: "20px", border: "1.5px solid var(--glass-border)",
                    background: "rgba(255,255,255,0.03)", color: "var(--text-light)", fontSize: "12px", 
                    fontWeight: "800", cursor: "pointer", display: "flex", gap: "8px", alignItems: "center",
                    fontFamily: "var(--font-gamer)", transition: "all 0.2s"
                  }}
                  onMouseOver={e => e.currentTarget.style.borderColor = profileAccentColor}
                  onMouseOut={e => e.currentTarget.style.borderColor = "var(--glass-border)"}
                >
                  <span>🎨</span>
                  <span>CYCLE</span>
                </button>
              </div>

              {/* Reroll Avatar Matrix */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <span style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-light)" }}>Avatar Face</span>
                  <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Generate new Blobatar</span>
                </div>
                <button 
                  onClick={handleRerollBlobatar}
                  style={{ 
                    padding: "8px 16px", borderRadius: "20px", border: "1.5px solid var(--neon-orange)",
                    background: "rgba(255, 106, 0, 0.12)", color: "var(--neon-orange)", fontSize: "12px", 
                    fontWeight: "800", cursor: "pointer", display: "flex", gap: "8px", alignItems: "center",
                    fontFamily: "var(--font-gamer)", transition: "all 0.2s"
                  }}
                  onMouseOver={e => { e.currentTarget.style.background = "rgba(255, 106, 0, 0.25)"; e.currentTarget.style.transform = "scale(1.05)"; }}
                  onMouseOut={e => { e.currentTarget.style.background = "rgba(255, 106, 0, 0.12)"; e.currentTarget.style.transform = "scale(1)"; }}
                  title="Generate a new deterministic Blobatar geometric avatar"
                >
                  <span>🎲</span>
                  <span>REROLL</span>
                </button>
              </div>

              {/* Motivation Protocol */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <span style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-light)" }}>Motivation</span>
                  <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Fullscreen limit break</span>
                </div>
                <button 
                  onClick={() => {
                    sound.playMatchFound();
                    setShowSystemSettings(false);
                    onSurpassLimits?.();
                  }}
                  style={{ 
                    padding: "8px 16px", borderRadius: "20px", border: "1.5px solid #a855f7",
                    background: "rgba(168, 85, 247, 0.15)", color: "#c084fc", fontSize: "12px", 
                    fontWeight: "800", cursor: "pointer", display: "flex", gap: "8px", alignItems: "center",
                    fontFamily: "var(--font-gamer)", transition: "all 0.2s"
                  }}
                  onMouseOver={e => { e.currentTarget.style.background = "rgba(168, 85, 247, 0.3)"; e.currentTarget.style.transform = "scale(1.05)"; }}
                  onMouseOut={e => { e.currentTarget.style.background = "rgba(168, 85, 247, 0.15)"; e.currentTarget.style.transform = "scale(1)"; }}
                  title="Trigger full-screen cinematic motivation mode"
                >
                  <span>⚡</span>
                  <span>SURPASS</span>
                </button>
              </div>

              {/* Toggle ambient music */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-light)" }}>Ambient Music</span>
                <button 
                  onClick={() => { sound.playClockTick(); setIsMusicMuted(!isMusicMuted); }}
                  style={{ 
                    padding: "8px 16px", borderRadius: "20px", border: "1.5px solid var(--glass-border)",
                    background: "rgba(255,255,255,0.03)", color: "var(--text-light)", fontSize: "12px", 
                    fontWeight: "800", cursor: "pointer", display: "flex", gap: "8px", alignItems: "center",
                    fontFamily: "var(--font-gamer)", transition: "all 0.2s"
                  }}
                  onMouseOver={e => e.currentTarget.style.borderColor = profileAccentColor}
                  onMouseOut={e => e.currentTarget.style.borderColor = "var(--glass-border)"}
                >
                  <span>{isMusicMuted ? "🔇" : "🔊"}</span>
                  <span>{isMusicMuted ? "MUTED" : "ON"}</span>
                </button>
              </div>

              {/* Music Profile selection */}
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "4px" }}>
                <div style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-light)" }}>Soundtrack Station</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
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
                          padding: "6px 12px",
                          borderRadius: "12px",
                          border: isActive ? `1.5px solid ${profileAccentColor}` : "1px solid var(--glass-border)",
                          background: isActive ? profileAccentBg : "transparent",
                          color: isActive ? profileAccentColor : "var(--text-muted)",
                          fontSize: "11px",
                          fontWeight: "700",
                          cursor: "pointer",
                          fontFamily: "var(--font-gamer)",
                          transition: "all 0.2s"
                        }}
                      >
                        {p.name.toUpperCase()}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Logout Button */}
              {handleLogout && (
                <div style={{ borderTop: "1px solid var(--glass-border)", paddingTop: "20px", marginTop: "auto", display: "flex" }}>
                  <button 
                    onClick={() => { sound.playClockTick(); handleLogout(); }}
                    style={{ 
                      width: "100%",
                      background: "rgba(239, 68, 68, 0.04)", 
                      border: "1.5px solid rgba(239, 68, 68, 0.35)", 
                      color: "#ff7b7b", 
                      padding: "14px 20px", 
                      borderRadius: "6px", 
                      fontSize: "11px", 
                      fontWeight: "900", 
                      letterSpacing: "3px",
                      cursor: "pointer", 
                      display: "flex", 
                      alignItems: "center", 
                      justifyContent: "center", 
                      gap: "10px",
                      fontFamily: "var(--font-gamer)", 
                      textTransform: "uppercase",
                      transition: "all 0.25s cubic-bezier(0.16, 1, 0.3, 1)"
                    }}
                    onMouseOver={e => {
                      e.currentTarget.style.background = "rgba(239, 68, 68, 0.18)";
                      e.currentTarget.style.borderColor = "rgba(239, 68, 68, 0.85)";
                      e.currentTarget.style.color = "#ffffff";
                      e.currentTarget.style.boxShadow = "0 0 25px rgba(239, 68, 68, 0.25)";
                      e.currentTarget.style.transform = "translateY(-1px)";
                    }}
                    onMouseOut={e => {
                      e.currentTarget.style.background = "rgba(239, 68, 68, 0.04)";
                      e.currentTarget.style.borderColor = "rgba(239, 68, 68, 0.35)";
                      e.currentTarget.style.color = "#ff7b7b";
                      e.currentTarget.style.boxShadow = "none";
                      e.currentTarget.style.transform = "translateY(0)";
                    }}
                  >
                    <span>🚪</span> Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

