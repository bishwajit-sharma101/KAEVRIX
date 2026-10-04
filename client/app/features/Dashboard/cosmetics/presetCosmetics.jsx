"use client";
import React from "react";

export const TIER_COLORS = {
  "Novice": "#64748b",
  "Adept": "#3b82f6",
  "Expert": "#10b981",
  "Master": "#f59e0b",
  "Legend": "var(--neon-pink)"
};

export const PRESET_COSMETICS = [
  { banner: "", avatarFrame: "", profileEffect: "" },
  { banner: "none", avatarFrame: "inferno-aura", profileEffect: "inferno" },
  { banner: "none", avatarFrame: "rage-aura", profileEffect: "rage" },
  { banner: "none", avatarFrame: "void-aura", profileEffect: "void" },
  { banner: "none", avatarFrame: "sakura-bunny", profileEffect: "sakura-dream" },
  { banner: "none", avatarFrame: "synth-ring", profileEffect: "cyberpunk-neon" },
  { banner: "none", avatarFrame: "vinyl-glow", profileEffect: "lofi-study" },
  
  // 8 New Archetype Presets
  { banner: "none", avatarFrame: "pixel-crown", profileEffect: "pixel-retro" },
  { banner: "none", avatarFrame: "vine-wreath", profileEffect: "cottagecore-forest" },
  { banner: "none", avatarFrame: "boba-ears", profileEffect: "boba-cafe" },
  { banner: "none", avatarFrame: "event-horizon", profileEffect: "blackhole" },
  { banner: "none", avatarFrame: "jelly-pulse", profileEffect: "abyssal-glow" },
  { banner: "none", avatarFrame: "clockwork-gears", profileEffect: "steampunk-gear" },
  { banner: "none", avatarFrame: "bat-wings", profileEffect: "crimson-moon" },
  { banner: "none", avatarFrame: "cyber-visor", profileEffect: "vapor-glitch" },
  
  { banner: "https://images.unsplash.com/photo-1620802051772-52055660890c?w=800", avatarFrame: "kawaii-clouds", profileEffect: "magical-girl" },
  { banner: "https://images.unsplash.com/photo-1561485132-59468cd0b553?w=800", avatarFrame: "lightning-strike", profileEffect: "thunder-storm" },
  { banner: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800", avatarFrame: "hologram-ring", profileEffect: "matrix-glitch" },
  { banner: "https://images.unsplash.com/photo-1483664852095-d6cc6870702d?w=800", avatarFrame: "frost-ring", profileEffect: "blizzard" },
  
  // 10 God Tier Presets
  { banner: "none", avatarFrame: "phoenix-feather", profileEffect: "phoenix-aura" },
  { banner: "none", avatarFrame: "chronos-dial", profileEffect: "temporal-rift" },
  { banner: "none", avatarFrame: "neon-matrix", profileEffect: "hyperdrive" },
  { banner: "none", avatarFrame: "ice-shards", profileEffect: "glacial-frost" },
  { banner: "none", avatarFrame: "stellar-halo", profileEffect: "galaxy-nebula" },
  { banner: "none", avatarFrame: "dragon-whisker", profileEffect: "emerald-dragon" },
  { banner: "none", avatarFrame: "solar-flare", profileEffect: "supernova-blast" },
  { banner: "none", avatarFrame: "shadow-mask", profileEffect: "shadow-reap" },
  { banner: "none", avatarFrame: "samurai-helmet", profileEffect: "cyber-samurai" },
  { banner: "none", avatarFrame: "runic-circle", profileEffect: "arcane-rift" }
];

export const getCatConfig = (effect) => {
  switch (effect) {
    case "inferno":
      return {
        primary: "#e64a19",
        secondary: "#d84315",
        accent: "#ffb74d",
        eye: "#ffd54f",
        accessory: "fire"
      };
    case "void":
      return {
        primary: "#4a148c",
        secondary: "#311b92",
        accent: "#ea80fc",
        eye: "#00e5ff",
        accessory: "void-shield"
      };
    case "rage":
      return {
        primary: "#3e2723",
        secondary: "#1b0000",
        accent: "#d50000",
        eye: "#ffffff",
        accessory: "rage-embers"
      };
    case "matrix-glitch":
      return {
        primary: "#1b5e20",
        secondary: "#00c853",
        accent: "#a5d6a7",
        eye: "#00e676",
        accessory: "binary"
      };
    case "sakura-dream":
      return {
        primary: "#fce4ec",
        secondary: "#f8bbd0",
        accent: "#ff4081",
        eye: "#ffffff",
        accessory: "flower"
      };
    case "cyberpunk-neon":
      return {
        primary: "#1a062c",
        secondary: "#ff00ff",
        accent: "#00ffff",
        eye: "#ff00ff",
        accessory: "cyber-headphones"
      };
    case "lofi-study":
      return {
        primary: "#5d4037",
        secondary: "#3e2723",
        accent: "#d7ccc8",
        eye: "#8d6e63",
        accessory: "headphones"
      };
    case "pixel-retro":
      return {
        primary: "#37474f",
        secondary: "#212121",
        accent: "#ffd54f",
        eye: "#00e5ff",
        accessory: "crown"
      };
    case "cottagecore-forest":
      return {
        primary: "#2e7d32",
        secondary: "#1b5e20",
        accent: "#c5e1a5",
        eye: "#ffd54f",
        accessory: "leaf"
      };
    case "boba-cafe":
      return {
        primary: "#d7ccc8",
        secondary: "#8d6e63",
        accent: "#5c3a21",
        eye: "#ff80ab",
        accessory: "boba"
      };
    case "blackhole":
      return {
        primary: "#0a0015",
        secondary: "#4a148c",
        accent: "#d500f9",
        eye: "#00e5ff",
        accessory: "blackhole-orbit"
      };
    case "abyssal-glow":
      return {
        primary: "#0d47a1",
        secondary: "#01579b",
        accent: "#00e5ff",
        eye: "#00ffff",
        accessory: "bubbles"
      };
    case "steampunk-gear":
      return {
        primary: "#4e342e",
        secondary: "#3e2723",
        accent: "#ffd54f",
        eye: "#ffb74d",
        accessory: "goggles"
      };
    case "crimson-moon":
      return {
        primary: "#110007",
        secondary: "#310000",
        accent: "#ff1744",
        eye: "#ff1744",
        accessory: "bat-wings"
      };
    case "vapor-glitch":
      return {
        primary: "#2e124d",
        secondary: "#ff007f",
        accent: "#00e5ff",
        eye: "#00e5ff",
        accessory: "visor"
      };
    case "phoenix-aura":
      return {
        primary: "#ff1744",
        secondary: "#ff3d00",
        accent: "#ffea00",
        eye: "#ffea00",
        accessory: "flame-wings"
      };
    case "temporal-rift":
      return {
        primary: "#00e5ff",
        secondary: "#00b0ff",
        accent: "#ffd54f",
        eye: "#ffd54f",
        accessory: "clock-hands"
      };
    case "hyperdrive":
      return {
        primary: "#00ffcc",
        secondary: "#00b0ff",
        accent: "#ff00ff",
        eye: "#ff00ff",
        accessory: "cyber-visor"
      };
    case "glacial-frost":
      return {
        primary: "#e0f7fa",
        secondary: "#80deea",
        accent: "#00e5ff",
        eye: "#00e5ff",
        accessory: "frost-crown"
      };
    case "galaxy-nebula":
      return {
        primary: "#b388ff",
        secondary: "#7c4dff",
        accent: "#e040fb",
        eye: "#ffffff",
        accessory: "moon-orbit"
      };
    case "emerald-dragon":
      return {
        primary: "#00e676",
        secondary: "#00c853",
        accent: "#ffd54f",
        eye: "#ffd54f",
        accessory: "dragon-horns"
      };
    case "supernova-blast":
      return {
        primary: "#ffea00",
        secondary: "#ff9100",
        accent: "#ff3d00",
        eye: "#ffffff",
        accessory: "sun-orbit"
      };
    case "shadow-reap":
      return {
        primary: "#9c27b0",
        secondary: "#4a148c",
        accent: "#b0bec5",
        eye: "#ff1744",
        accessory: "soul-lantern"
      };
    case "cyber-samurai":
      return {
        primary: "#ff007f",
        secondary: "#d500f9",
        accent: "#00f5ff",
        eye: "#00f5ff",
        accessory: "neon-katana"
      };
    case "arcane-rift":
      return {
        primary: "#3f51b5",
        secondary: "#1a237e",
        accent: "#ffb74d",
        eye: "#ffea00",
        accessory: "floating-grimoire"
      };
    default:
      return {
        primary: "#f97316",
        secondary: "#ea580c",
        accent: "#ffedd5",
        eye: "#ec4899",
        accessory: "none"
      };
  }
};

export const renderAccessory = (type, cfg, state) => {
  let ox = 0;
  let oy = 0;
  if (state === "sleep") {
    ox = 4;
    oy = 7;
  } else if (state === "play") {
    ox = 2;
    oy = 5;
  }

  switch (type) {
    case "crown":
      return (
        <g style={state === "sleep" ? { animation: "catSleepBreath 3s ease-in-out infinite", transformOrigin: "22px 24px" } : { animation: "catHeadBob 2s ease-in-out infinite", transformOrigin: "19px 16px" }}>
          <rect x={17 + ox} y={3 + oy} width="5" height="4" fill="#fbc02d" />
          <rect x={17 + ox} y={3 + oy} width="1" height="1" fill="transparent" />
          <rect x={19 + ox} y={3 + oy} width="1" height="1" fill="transparent" />
          <rect x={21 + ox} y={3 + oy} width="1" height="1" fill="transparent" />
          <rect x={18 + ox} y={4 + oy} width="1" height="1" fill="#d32f2f" />
          <rect x={20 + ox} y={4 + oy} width="1" height="1" fill="#1976d2" />
        </g>
      );
    case "leaf":
      return (
        <g style={state === "sleep" ? { animation: "catSleepBreath 3s ease-in-out infinite", transformOrigin: "22px 24px" } : { animation: "catHeadBob 2s ease-in-out infinite", transformOrigin: "19px 16px" }}>
          <rect x={16 + ox} y={5 + oy} width="7" height="2" fill="#4caf50" />
          <rect x={19 + ox} y={3 + oy} width="1" height="2" fill="#388e3c" />
        </g>
      );
    case "headphones":
    case "cyber-headphones":
      const color = type === "cyber-headphones" ? "#00ffff" : "#8d6e63";
      const cupColor = type === "cyber-headphones" ? "#ff00ff" : "#d7ccc8";
      return (
        <g style={state === "sleep" ? { animation: "catSleepBreath 3s ease-in-out infinite", transformOrigin: "22px 24px" } : { animation: "catHeadBob 2s ease-in-out infinite", transformOrigin: "19px 16px" }}>
          <rect x={16 + ox} y={6 + oy} width="7" height="1" fill={color} />
          <rect x={15 + ox} y={7 + oy} width="1" height="1" fill={color} />
          <rect x={23 + ox} y={7 + oy} width="1" height="1" fill={color} />
          <rect x={14 + ox} y={8 + oy} width="2" height="4" fill={cupColor} />
          <rect x={23 + ox} y={8 + oy} width="2" height="4" fill={cupColor} />
        </g>
      );
    case "goggles":
      return (
        <g style={state === "sleep" ? { animation: "catSleepBreath 3s ease-in-out infinite", transformOrigin: "22px 24px" } : { animation: "catHeadBob 2s ease-in-out infinite", transformOrigin: "19px 16px" }}>
          <rect x={15 + ox} y={8 + oy} width="9" height="3" fill="#8d6e63" />
          <rect x={16 + ox} y={9 + oy} width="2" height="2" fill="#ffd54f" />
          <rect x={21 + ox} y={9 + oy} width="2" height="2" fill="#ffd54f" />
          <rect x={17 + ox} y={10 + oy} width="1" height="1" fill="#fff" />
          <rect x={22 + ox} y={10 + oy} width="1" height="1" fill="#fff" />
        </g>
      );
    case "visor":
      return (
        <g style={state === "sleep" ? { animation: "catSleepBreath 3s ease-in-out infinite", transformOrigin: "22px 24px" } : { animation: "catHeadBob 2s ease-in-out infinite", transformOrigin: "19px 16px" }}>
          <rect x={15 + ox} y={10 + oy} width="9" height="2" fill="#ff007f" opacity="0.9" />
          <rect x={17 + ox} y={10 + oy} width="5" height="1" fill="#00e5ff" />
        </g>
      );
    case "flower":
      return (
        <g style={state === "sleep" ? { animation: "catSleepBreath 3s ease-in-out infinite", transformOrigin: "22px 24px" } : { animation: "catHeadBob 2s ease-in-out infinite", transformOrigin: "19px 16px" }}>
          <rect x={14 + ox} y={3 + oy} width="2" height="2" fill="#ff4081" />
          <rect x={13 + ox} y={4 + oy} width="1" height="1" fill="#fff" />
          <rect x={16 + ox} y={4 + oy} width="1" height="1" fill="#fff" />
          <rect x={15 + ox} y={2 + oy} width="1" height="1" fill="#fff" />
          <rect x={15 + ox} y={5 + oy} width="1" height="1" fill="#fff" />
        </g>
      );
    case "boba":
      return (
        <g style={state === "sleep" ? { animation: "catSleepBreath 3s ease-in-out infinite", transformOrigin: "22px 24px" } : {}}>
          <rect x={state === "sleep" ? 11 : 9} y={state === "sleep" ? 14 : 10} width="4" height="5" fill="#fbf3e6" rx="1" />
          <rect x={state === "sleep" ? 12 : 10} y={state === "sleep" ? 12 : 8} width="1" height="3" fill="#ff80ab" />
          <rect x={state === "sleep" ? 12 : 10} y={state === "sleep" ? 16 : 12} width="2" height="2" fill="#5c3a21" opacity="0.6" />
        </g>
      );
    case "fire":
      return (
        <g>
          <circle cx={state === "sleep" ? 3 : 3} cy={state === "sleep" ? 18 : 6} r="2" fill="#ff9800" style={{ animation: "steamRise 1.5s infinite" }} />
          <circle cx={state === "sleep" ? 5 : 5} cy={state === "sleep" ? 17 : 8} r="1" fill="#ffeb3b" style={{ animation: "steamRise 2s infinite 0.5s" }} />
        </g>
      );
    case "void-shield":
      return (
        <g>
          <circle cx="8" cy="18" r="3" fill="#ea80fc" opacity="0.3" filter="blur(1px)" style={{ animation: "fireflyFloat 3s infinite" }} />
          <circle cx="22" cy="14" r="2" fill="#00e5ff" opacity="0.4" filter="blur(1px)" style={{ animation: "fireflyFloat 4s infinite 1s" }} />
        </g>
      );
    case "rage-embers":
      return (
        <g>
          <rect x="10" y="12" width="1" height="1" fill="#ff1744" style={{ animation: "steamRise 1s infinite" }} />
          <rect x="18" y="10" width="1" height="1" fill="#ff5252" style={{ animation: "steamRise 1.5s infinite 0.5s" }} />
        </g>
      );
    case "binary":
      return (
        <g style={{ fontFamily: "monospace", fontSize: "4px", fill: "#00ff00", opacity: 0.8 }}>
          <text x={state === "sleep" ? "20" : "15"} y={state === "sleep" ? "10" : "4"}>1</text>
          <text x={state === "sleep" ? "24" : "20"} y={state === "sleep" ? "12" : "6"}>0</text>
        </g>
      );
    case "blackhole-orbit":
      return (
        <g>
          <circle cx={state === "sleep" ? "22" : "18"} cy={state === "sleep" ? "18" : "11"} r="5" fill="none" stroke="#d500f9" strokeWidth="1" strokeDasharray="2 2" style={{ animation: "electricSpin 3s linear infinite" }} />
        </g>
      );
    case "bubbles":
      return (
        <g>
          <circle cx={state === "sleep" ? "24" : "20"} cy={state === "sleep" ? "10" : "4"} r="1.5" fill="none" stroke="#00ffff" strokeWidth="0.5" style={{ animation: "steamRise 2s infinite" }} />
          <circle cx={state === "sleep" ? "20" : "16"} cy={state === "sleep" ? "12" : "6"} r="1" fill="none" stroke="#00e5ff" strokeWidth="0.5" style={{ animation: "steamRise 1.5s infinite 0.7s" }} />
        </g>
      );
    case "bat-wings":
      return (
        <g style={state === "sleep" ? { animation: "catSleepBreath 3s ease-in-out infinite", transformOrigin: "22px 24px" } : {}}>
          {/* Left bat wing */}
          <path d="M 6 13 Q 1 11, -1 15 Q 3 16, 5 15 Q 2 18, 3 20 Q 6 17, 8 16" fill="#110007" stroke="#ff1744" strokeWidth="0.5" opacity="0.9" style={{ animation: "batWingsFlutter 2.5s infinite", transformOrigin: "right center" }} />
          {/* Right bat wing */}
          <path d="M 26 13 Q 31 11, 33 15 Q 29 16, 27 15 Q 30 18, 29 20 Q 26 17, 24 16" fill="#110007" stroke="#ff1744" strokeWidth="0.5" opacity="0.9" style={{ animation: "batWingsFlutterRight 2.5s infinite", transformOrigin: "left center" }} />
        </g>
      );
    case "flame-wings":
      return (
        <g style={state === "sleep" ? { animation: "catSleepBreath 3s ease-in-out infinite", transformOrigin: "22px 24px" } : {}}>
          {/* Left fire wing */}
          <path d="M 6 12 C 1 10, 0 15, 2 16 C -1 18, 1 21, 5 19 C 3 22, 6 23, 8 18 Z" fill="#ff3d00" opacity="0.85" style={{ animation: "batWingsFlutter 2s infinite", transformOrigin: "right center" }} />
          <path d="M 6 12 C 3 11, 2 14, 3 15 C 1 16, 2 19, 5 17 C 4 19, 6 20, 7 16 Z" fill="#ffea00" opacity="0.95" style={{ animation: "batWingsFlutter 2s infinite", transformOrigin: "right center" }} />
          {/* Right fire wing */}
          <path d="M 26 12 C 31 10, 32 15, 30 16 C 33 18, 31 21, 27 19 C 29 22, 26 23, 24 18 Z" fill="#ff3d00" opacity="0.85" style={{ animation: "batWingsFlutterRight 2s infinite", transformOrigin: "left center" }} />
          <path d="M 26 12 C 29 11, 30 14, 29 15 C 31 16, 30 19, 27 17 C 28 19, 26 20, 25 16 Z" fill="#ffea00" opacity="0.95" style={{ animation: "batWingsFlutterRight 2s infinite", transformOrigin: "left center" }} />
        </g>
      );
    case "clock-hands":
      return (
        <g style={state === "sleep" ? { animation: "catSleepBreath 3s ease-in-out infinite", transformOrigin: "22px 24px" } : { animation: "catHeadBob 2s ease-in-out infinite", transformOrigin: "19px 16px" }}>
          {/* Monocle chain */}
          <path d={`M ${18 + ox} ${11 + oy} Q ${14 + ox} ${14 + oy}, ${16 + ox} ${18 + oy}`} fill="none" stroke="#ffd54f" strokeWidth="0.5" />
          {/* Monocle ring */}
          <circle cx={17 + ox} cy={11 + oy} r="3.2" fill="rgba(0, 229, 255, 0.2)" stroke="#ffd54f" strokeWidth="0.75" />
          {/* Inner rotating hand lines */}
          <line x1={17 + ox} y1={11 + oy} x2={17 + ox} y2={9.2 + oy} stroke="#ffd54f" strokeWidth="0.65" strokeLinecap="round" style={{ animation: "handRotateHour 10s linear infinite", transformOrigin: `${17 + ox}px ${11 + oy}px` }} />
          <line x1={17 + ox} y1={11 + oy} x2={19 + ox} y2={11 + oy} stroke="#00e5ff" strokeWidth="0.5" strokeLinecap="round" style={{ animation: "handRotateMinute 1.5s linear infinite", transformOrigin: `${17 + ox}px ${11 + oy}px` }} />
        </g>
      );
    case "cyber-visor":
      return (
        <g style={state === "sleep" ? { animation: "catSleepBreath 3s ease-in-out infinite", transformOrigin: "22px 24px" } : { animation: "catHeadBob 2s ease-in-out infinite", transformOrigin: "19px 16px" }}>
          {/* Visor body */}
          <polygon points={`${15 + ox},${9 + oy} ${23 + ox},${9 + oy} ${24 + ox},${12 + oy} ${14 + ox},${12 + oy}`} fill="rgba(0, 255, 204, 0.45)" stroke="#00ffcc" strokeWidth="0.75" />
          {/* Glowing cyber visor laser bar */}
          <line x1={16 + ox} y1={10.5 + oy} x2={22 + ox} y2={10.5 + oy} stroke="#ff00ff" strokeWidth="0.65" style={{ animation: "supernovaPulse 1s infinite" }} />
          {/* Cyber grid details */}
          <rect x={15.5 + ox} y={9.5 + oy} width="1.2" height="2" fill="#00ffcc" opacity="0.8" />
          <rect x={21.3 + ox} y={9.5 + oy} width="1.2" height="2" fill="#00ffcc" opacity="0.8" />
        </g>
      );
    case "frost-crown":
      return (
        <g style={state === "sleep" ? { animation: "catSleepBreath 3s ease-in-out infinite", transformOrigin: "22px 24px" } : { animation: "catHeadBob 2s ease-in-out infinite", transformOrigin: "19px 16px" }}>
          {/* Base band */}
          <rect x={16 + ox} y={5 + oy} width="7" height="1" fill="#80deea" />
          {/* Sharp spires */}
          <polygon points={`${16 + ox},${5 + oy} ${17.2 + ox},${1 + oy} ${18.5 + ox},${5 + oy}`} fill="#e0f7fa" stroke="#00e5ff" strokeWidth="0.25" />
          <polygon points={`${18 + ox},${5 + oy} ${19.5 + ox},${-1 + oy} ${21 + ox},${5 + oy}`} fill="#ffffff" stroke="#00e5ff" strokeWidth="0.25" />
          <polygon points={`${20.5 + ox},${5 + oy} ${21.8 + ox},${1 + oy} ${23 + ox},${5 + oy}`} fill="#e0f7fa" stroke="#00e5ff" strokeWidth="0.25" />
          {/* Sparkle dot */}
          <circle cx={19.5 + ox} cy={-2 + oy} r="0.75" fill="#fff" style={{ animation: "supernovaPulse 1.5s infinite" }} />
        </g>
      );
    case "moon-orbit":
      return (
        <g>
          <circle cx={state === "sleep" ? "22" : "18"} cy={state === "sleep" ? "16" : "9"} r="6" fill="none" stroke="#b388ff" strokeWidth="0.75" strokeDasharray="1.5, 1.5" style={{ animation: "electricSpin 4s linear infinite" }} />
          {/* Crescent moon shape orbiting */}
          <g style={{ animation: "electricSpin 4s linear infinite", transformOrigin: `${state === "sleep" ? 22 : 18}px ${state === "sleep" ? 16 : 9}px` }}>
            <path d={`M ${state === "sleep" ? 22 : 18} ${state === "sleep" ? 10 : 3} A 1.5 1.5 0 1 0 ${state === "sleep" ? 23.5 : 19.5} ${state === "sleep" ? 11.5 : 4.5} A 1.2 1.2 0 1 1 ${state === "sleep" ? 22 : 18} ${state === "sleep" ? 10 : 3}`} fill="#ffffff" filter="drop-shadow(0 0 2px #e040fb)" />
          </g>
        </g>
      );
    case "dragon-horns":
      return (
        <g style={state === "sleep" ? { animation: "catSleepBreath 3s ease-in-out infinite", transformOrigin: "22px 24px" } : { animation: "catHeadBob 2s ease-in-out infinite", transformOrigin: "19px 16px" }}>
          {/* Left horn curved path */}
          <path d={`M ${16 + ox} ${6 + oy} Q ${13 + ox} ${1 + oy}, ${11 + ox} ${3 + oy} Q ${14 + ox} ${4 + oy}, ${16 + ox} ${7 + oy}`} fill="#00e676" stroke="#00c853" strokeWidth="0.5" />
          {/* Right horn curved path */}
          <path d={`M ${23 + ox} ${6 + oy} Q ${26 + ox} ${1 + oy}, ${28 + ox} ${3 + oy} Q ${25 + ox} ${4 + oy}, ${23 + ox} ${7 + oy}`} fill="#00e676" stroke="#00c853" strokeWidth="0.5" />
        </g>
      );
    case "sun-orbit":
      return (
        <g>
          <circle cx={state === "sleep" ? "22" : "18"} cy={state === "sleep" ? "16" : "9"} r="7" fill="none" stroke="rgba(255, 234, 0, 0.25)" strokeWidth="0.5" style={{ animation: "electricSpin 3s linear infinite" }} />
          <g style={{ animation: "electricSpin 3s linear infinite", transformOrigin: `${state === "sleep" ? 22 : 18}px ${state === "sleep" ? 16 : 9}px` }}>
            {/* Mini Sun */}
            <circle cx={state === "sleep" ? 22 : 18} cy={state === "sleep" ? 9 : 2} r="2.2" fill="#ff9100" style={{ filter: "drop-shadow(0 0 3px #ff3d00)" }} />
            <circle cx={state === "sleep" ? 22 : 18} cy={state === "sleep" ? 9 : 2} r="1" fill="#ffea00" />
          </g>
        </g>
      );
    case "soul-lantern":
      return (
        <g style={state === "sleep" ? { animation: "catSleepBreath 3s ease-in-out infinite", transformOrigin: "22px 24px" } : { animation: "catHeadBob 2s ease-in-out infinite", transformOrigin: "19px 16px" }}>
          {/* Lantern Pole/Hook */}
          <rect x={12 + ox} y={5 + oy} width="1" height="4" fill="#37474f" />
          <rect x={9 + ox} y={5 + oy} width="4" height="1" fill="#37474f" />
          {/* Lantern Cap */}
          <path d={`M ${7 + ox} ${9 + oy} L ${12 + ox} ${9 + oy} L ${10 + ox} ${7 + oy} Z`} fill="#cfd8dc" />
          {/* Glass / Glow body */}
          <rect x={8 + ox} y={9 + oy} width="3" height="4" fill="rgba(156, 39, 176, 0.4)" stroke="#cfd8dc" strokeWidth="0.5" />
          {/* Soul Flame inside */}
          <circle cx={9.5 + ox} cy={11 + oy} r="1" fill="#e040fb" style={{ animation: "supernovaPulse 1.5s infinite" }} />
        </g>
      );
    case "neon-katana":
      return (
        <g style={state === "sleep" ? { animation: "catSleepBreath 3s ease-in-out infinite", transformOrigin: "22px 24px" } : {}}>
          {/* Handle (Tsuka) */}
          <rect x={state === "sleep" ? 4 : 2} y={state === "sleep" ? 17 : 13} width="3" height="1" fill="#1a1a1a" transform="rotate(-35, 10, 15)" />
          {/* Guard (Tsuba) */}
          <rect x={state === "sleep" ? 7 : 5} y={state === "sleep" ? 16 : 12} width="1" height="3" fill="#00f5ff" transform="rotate(-35, 10, 15)" />
          {/* Blade (glowing pink) */}
          <rect x={state === "sleep" ? 8 : 6} y={state === "sleep" ? 17 : 13} width="9" height="1" fill="#ff007f" transform="rotate(-35, 10, 15)" style={{ filter: "drop-shadow(0 0 2px #ff007f)" }} />
        </g>
      );
    case "floating-grimoire":
      return (
        <g style={{ animation: "kawaiiFloat 2s ease-in-out infinite" }}>
          {/* Book cover (back/spine) */}
          <rect x={state === "sleep" ? "7" : "5"} y={state === "sleep" ? "9" : "5"} width="8" height="6" fill="#1a237e" rx="0.5" stroke="#3f51b5" strokeWidth="0.5" />
          {/* Left page */}
          <polygon points={`${state === "sleep" ? 7.5 : 5.5},${state === "sleep" ? 14 : 10} ${state === "sleep" ? 11 : 9},${state === "sleep" ? 13.5 : 9.5} ${state === "sleep" ? 11 : 9},${state === "sleep" ? 9.5 : 5.5} ${state === "sleep" ? 7.5 : 5.5},${state === "sleep" ? 10 : 6}`} fill="#ffedd5" />
          {/* Right page */}
          <polygon points={`${state === "sleep" ? 14.5 : 12.5},${state === "sleep" ? 14 : 10} ${state === "sleep" ? 11 : 9},${state === "sleep" ? 13.5 : 9.5} ${state === "sleep" ? 11 : 9},${state === "sleep" ? 9.5 : 5.5} ${state === "sleep" ? 14.5 : 12.5},${state === "sleep" ? 10 : 6}`} fill="#ffedd5" />
          {/* Glowing runes rising from pages */}
          <circle cx={state === "sleep" ? "11" : "9"} cy={state === "sleep" ? "10" : "6"} r="1.2" fill="#ffb74d" style={{ animation: "supernovaPulse 1s infinite" }} />
        </g>
      );
    default:
      return null;
  }
};

export const renderSleepingCat = (cfg) => (
  <svg width="64px" height="64px" viewBox="0 0 32 32" style={{ imageRendering: "pixelated", shapeRendering: "crispEdges", overflow: "visible" }}>
    {renderAccessory(cfg.accessory, cfg, "sleep")}
    <rect x="5" y="20" width="5" height="3" fill={cfg.secondary} />
    <rect x="4" y="19" width="2" height="2" fill={cfg.secondary} />
    <rect x="9" y="18" width="14" height="6" fill={cfg.primary} style={{ animation: "catSleepBreath 3s ease-in-out infinite", transformOrigin: "bottom" }} />
    <rect x="13" y="18" width="1" height="4" fill={cfg.secondary} />
    <rect x="17" y="18" width="1" height="4" fill={cfg.secondary} />
    <g style={{ animation: "catSleepBreath 3s ease-in-out infinite", transformOrigin: "22px 24px" }}>
      <rect x="18" y="14" width="9" height="8" fill={cfg.primary} />
      <rect x="19" y="11" width="2" height="3" fill={cfg.primary} />
      <rect x="19" y="12" width="1" height="2" fill="#ff80ab" />
      <rect x="24" y="11" width="2" height="3" fill={cfg.primary} />
      <rect x="25" y="12" width="1" height="2" fill="#ff80ab" />
      <rect x="20" y="17" width="2" height="1" fill={cfg.secondary} />
      <rect x="24" y="17" width="2" height="1" fill={cfg.secondary} />
      <rect x="22" y="18" width="1" height="1" fill="#ff80ab" />
    </g>
    <rect x="11" y="22" width="3" height="2" fill={cfg.secondary} />
    <rect x="15" y="22" width="3" height="2" fill={cfg.secondary} />
  </svg>
);

export const renderIdleWalkCat = (cfg, isWalking) => (
  <svg width="64px" height="64px" viewBox="0 0 32 32" style={{ imageRendering: "pixelated", shapeRendering: "crispEdges", overflow: "visible" }}>
    {renderAccessory(cfg.accessory, cfg, "idle")}
    <g style={{ animation: "catTailWiggle 1.5s ease-in-out infinite", transformOrigin: "5px 16px" }}>
      <rect x="5" y="15" width="2" height="2" fill={cfg.primary} />
      <rect x="4" y="13" width="2" height="3" fill={cfg.primary} />
      <rect x="3" y="10" width="2" height="4" fill={cfg.primary} />
      <rect x="2" y="8" width="2" height="3" fill={cfg.primary} />
      <rect x="3" y="6" width="2" height="3" fill={cfg.primary} />
      <rect x="4" y="5" width="2" height="2" fill={cfg.secondary} />
    </g>
    <g style={isWalking ? { animation: "catBodyBob 0.4s ease-in-out infinite" } : {}}>
      <rect x="7" y="14" width="12" height="8" fill={cfg.primary} />
      <rect x="10" y="14" width="1" height="5" fill={cfg.secondary} />
      <rect x="13" y="14" width="1" height="5" fill={cfg.secondary} />
      <rect x="17" y="14" width="2" height="6" fill={cfg.accent} />
      <rect x="16" y="16" width="2" height="3" fill={cfg.accent} />
    </g>
    <g style={isWalking ? { animation: "catHeadBob 0.4s ease-in-out infinite", transformOrigin: "19px 16px" } : { animation: "catHeadBob 3s ease-in-out infinite", transformOrigin: "19px 16px" }}>
      <rect x="14" y="7" width="10" height="9" fill={cfg.primary} />
      <rect x="15" y="4" width="2" height="3" fill={cfg.primary} />
      <rect x="15" y="5" width="1" height="2" fill="#ff80ab" />
      <rect x="21" y="4" width="2" height="3" fill={cfg.primary} />
      <rect x="22" y="5" width="1" height="2" fill="#ff80ab" />
      <rect x="18" y="7" width="2" height="2" fill={cfg.secondary} />
      <rect x="16" y="10" width="2" height="2" fill={cfg.eye} style={{ animation: "catEyeBlink 4s infinite" }} />
      <rect x="21" y="10" width="2" height="2" fill={cfg.eye} style={{ animation: "catEyeBlink 4s infinite" }} />
      <rect x="19" y="12" width="1" height="1" fill="#ff80ab" />
      <rect x="18" y="13" width="3" height="1" fill={cfg.secondary} />
    </g>
    <g style={isWalking ? { animation: "catLeg1 0.4s ease-in-out infinite" } : {}}>
      <rect x="7" y="22" width="2" height="5" fill={cfg.secondary} />
    </g>
    <g style={isWalking ? { animation: "catLeg2 0.4s ease-in-out infinite" } : {}}>
      <rect x="9" y="22" width="2" height="5" fill={cfg.primary} />
    </g>
    <g style={isWalking ? { animation: "catLeg1 0.4s ease-in-out infinite" } : {}}>
      <rect x="15" y="22" width="2" height="5" fill={cfg.secondary} />
    </g>
    <g style={isWalking ? { animation: "catLeg2 0.4s ease-in-out infinite" } : {}}>
      <rect x="17" y="22" width="2" height="5" fill={cfg.primary} />
    </g>
  </svg>
);

export const renderPlayingCat = (cfg) => (
  <svg width="64px" height="64px" viewBox="0 0 32 32" style={{ imageRendering: "pixelated", shapeRendering: "crispEdges", overflow: "visible" }}>
    {renderAccessory(cfg.accessory, cfg, "play")}
    <g style={{ animation: "catTailWiggleFast 0.2s linear infinite", transformOrigin: "3px 18px" }}>
      <rect x="2" y="10" width="2" height="8" fill={cfg.primary} />
    </g>
    <rect x="6" y="17" width="14" height="7" fill={cfg.primary} />
    <rect x="9" y="17" width="1" height="5" fill={cfg.secondary} />
    <rect x="13" y="17" width="1" height="5" fill={cfg.secondary} />
    <rect x="18" y="17" width="3" height="5" fill={cfg.accent} />
    <g style={{ animation: "catHeadBob 0.3s ease-in-out infinite", transformOrigin: "20px 21px" }}>
      <rect x="16" y="12" width="9" height="9" fill={cfg.primary} />
      <rect x="17" y="9" width="3" height="3" fill={cfg.primary} />
      <rect x="18" y="10" width="1" height="2" fill="#ff80ab" />
      <rect x="22" y="9" width="3" height="3" fill={cfg.primary} />
      <rect x="23" y="10" width="1" height="2" fill="#ff80ab" />
      <rect x="18" y="15" width="2" height="2" fill={cfg.eye} />
      <rect x="22" y="15" width="2" height="2" fill={cfg.eye} />
      <rect x="21" y="17" width="1" height="1" fill="#ff80ab" />
    </g>
    <rect x="7" y="24" width="2" height="2" fill={cfg.secondary} />
    <rect x="9" y="24" width="2" height="2" fill={cfg.primary} />
    <rect x="16" y="24" width="2" height="2" fill={cfg.secondary} />
    <rect x="18" y="24" width="2" height="2" fill={cfg.primary} />
  </svg>
);

export const renderYarnBall = () => (
  <svg width="24px" height="24px" viewBox="0 0 16 16" style={{ imageRendering: "pixelated", shapeRendering: "crispEdges", animation: "yarnBallWobble 0.8s infinite" }}>
    <rect x="4" y="4" width="8" height="8" fill="#e91e63" rx="2" />
    <rect x="5" y="3" width="6" height="10" fill="#e91e63" />
    <rect x="3" y="5" width="10" height="6" fill="#e91e63" />
    <rect x="5" y="5" width="1" height="6" fill="#c2185b" />
    <rect x="7" y="4" width="1" height="8" fill="#f48fb1" />
    <rect x="9" y="4" width="1" height="8" fill="#c2185b" />
    <path d="M 12 12 Q 14 15, 15 11" stroke="#e91e63" strokeWidth="1.5" fill="none" />
  </svg>
);

