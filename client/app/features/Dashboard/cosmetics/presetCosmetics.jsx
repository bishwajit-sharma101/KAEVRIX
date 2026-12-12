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
  { banner: "none", avatarFrame: "vinyl-glow", profileEffect: "lofi-study" },
  { banner: "none", avatarFrame: "boba-ears", profileEffect: "boba-cafe" }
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
    case "lofi-study":
      return {
        primary: "#5d4037",
        secondary: "#3e2723",
        accent: "#d7ccc8",
        eye: "#8d6e63",
        accessory: "headphones"
      };
    case "boba-cafe":
      return {
        primary: "#d7ccc8",
        secondary: "#8d6e63",
        accent: "#5c3a21",
        eye: "#ff80ab",
        accessory: "boba"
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
    case "headphones":
      return (
        <g style={state === "sleep" ? { animation: "catSleepBreath 3s ease-in-out infinite", transformOrigin: "22px 24px" } : { animation: "catHeadBob 2s ease-in-out infinite", transformOrigin: "19px 16px" }}>
          <rect x={16 + ox} y={6 + oy} width="7" height="1" fill="#8d6e63" />
          <rect x={15 + ox} y={7 + oy} width="1" height="1" fill="#8d6e63" />
          <rect x={23 + ox} y={7 + oy} width="1" height="1" fill="#8d6e63" />
          <rect x={14 + ox} y={8 + oy} width="2" height="4" fill="#d7ccc8" />
          <rect x={23 + ox} y={8 + oy} width="2" height="4" fill="#d7ccc8" />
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
          <circle cx={3} cy={state === "sleep" ? 18 : 6} r="2" fill="#ff9800" style={{ animation: "steamRise 1.5s infinite" }} />
          <circle cx={5} cy={state === "sleep" ? 17 : 8} r="1" fill="#ffeb3b" style={{ animation: "steamRise 2s infinite 0.5s" }} />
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

