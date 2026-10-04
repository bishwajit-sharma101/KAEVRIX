"use client";

import React from "react";

export function getStatusConfig(isDarkMode) {
  if (isDarkMode) {
    return {
      completed:  { bg: "rgba(212, 175, 55, 0.12)", border: "#d4af37", text: "#e5c158", icon: "✦", label: "Mastered" },
      active:     { bg: "rgba(245, 158, 11, 0.15)", border: "#f59e0b", text: "#f59e0b", icon: "✵", label: "Active Quest" },
      unlocked:   { bg: "rgba(138, 115, 67, 0.08)", border: "#8a7343", text: "#c5a85c", icon: "○", label: "Available" },
      locked:     { bg: "rgba(100, 90, 80, 0.04)", border: "rgba(138, 115, 67, 0.15)", text: "#7c7267", icon: "🔒", label: "Locked" },
      revision:   { bg: "rgba(234, 179, 8, 0.12)", border: "#eab308", text: "#eab308", icon: "↺", label: "Revision" },
    };
  } else {
    return {
      completed:  { bg: "#dcfce7", border: "#16a34a", text: "#16a34a", icon: "✓", label: "Completed" },
      active:     { bg: "#fff7ed", border: "#ff6a00", text: "#ff6a00", icon: "▶", label: "In Progress" },
      unlocked:   { bg: "#ffffff", border: "#e2e8f0", text: "#64748b", icon: "○", label: "Available" },
      locked:     { bg: "#f8fafc", border: "#e2e8f0", text: "#cbd5e1", icon: "🔒", label: "Locked" },
      revision:   { bg: "#fef9c3", border: "#ca8a04", text: "#ca8a04", icon: "↺", label: "Revision" },
    };
  }
}

export const LEVEL_META = {
  1: { emoji: "🌱", label: "Foundations", range: "Basic → Intermediate" },
  2: { emoji: "⚡", label: "Intermediate", range: "Intermediate → Advanced" },
  3: { emoji: "🔥", label: "Mastery",     range: "Advanced → God Tier" },
  4: { emoji: "🏛️", label: "Architecture", range: "Real World Mastery" },
  5: { emoji: "👑", label: "Supreme Mastery", range: "Interview Ready" },
  6: { emoji: "📍", label: "Level 6", range: "Advanced Topic" },
  7: { emoji: "📍", label: "Level 7", range: "Advanced Topic" },
  8: { emoji: "📍", label: "Level 8", range: "Advanced Topic" },
  9: { emoji: "📍", label: "Level 9", range: "Advanced Topic" },
  10: { emoji: "📍", label: "Level 10", range: "Advanced Topic" },
  11: { emoji: "📍", label: "Level 11", range: "Advanced Topic" },
  12: { emoji: "📍", label: "Level 12", range: "Advanced Topic" },
};

export const MINIMAL_TOPIC_EXAMPLE = JSON.stringify({
  "title": "Closures & Scope Chaining",
  "description": "Master lexical environments, inner functions retaining outer variable references, and memory encapsulation patterns.",
  "searchQuery": "JavaScript Closures tutorial depth",
  "estimatedMinutes": 45,
  "xpReward": 50,
  "keyPoints": [
    "Understand lexical environment creation during execution",
    "Identify inner function variable binding across outer scopes",
    "Implement memoization and private state variables using closures"
  ]
}, null, 2);

export const DETAILED_TOPIC_EXAMPLE = JSON.stringify({
  "title": "Closures & Scope Chaining",
  "description": "Master lexical environments, inner functions retaining outer variable references, and practical memory encapsulation patterns.",
  "searchQuery": "JavaScript Closures tutorial depth",
  "estimatedMinutes": 45,
  "xpReward": 60,
  "keyPoints": [
    "Understand lexical environment creation during execution",
    "Identify inner function variable binding across outer scopes",
    "Implement memoization and private state variables using closures"
  ],
  "studyNotes": "# Closures & Scope Chaining\n\nA closure is the combination of a function bundled together with references to its surrounding state (lexical environment).\n\n## Key Concepts\n- **Lexical Environment**: Created whenever a function block starts.\n- **Scope Chain**: Inner functions resolve identifiers by searching up outer scopes.",
  "adaptiveLesson": {
    "topicName": "Closures & Scope Chaining",
    "prerequisites": [
      {
        "id": "lexical_scope",
        "title": "Lexical Scope",
        "difficulty": "Beginner",
        "challenge": {
          "description": "Predict the variable resolution in nested functions.",
          "codeTemplate": "function outer() {\n  const x = 10;\n  return function inner() {\n    return x;\n  };\n}"
        },
        "explanation": {
          "story": "Lexical scope means functions resolve variables based on where they were declared in source code."
        }
      }
    ]
  }
}, null, 2);

export const getConstellationLayoutMobile = (n) => {
  if (n === 1) return [{x: 50, y: 50}];
  if (n === 2) return [{x: 35, y: 25}, {x: 65, y: 75}];
  if (n === 3) return [{x: 35, y: 15}, {x: 65, y: 50}, {x: 35, y: 85}];
  
  const coords = [];
  const startY = 8;
  const endY = 92;
  const stepY = (endY - startY) / (n - 1 || 1);
  
  for(let i = 0; i < n; i++) {
    const y = startY + (stepY * i);
    // Smooth winding snake path left and right around 50% center
    const angle = (i / (n - 1 || 1)) * Math.PI * 3;
    const x = 50 + Math.sin(angle) * 22; // alternate left and right by 22%
    coords.push({x, y});
  }
  return coords;
};

export const getConstellationLayoutDesktop = (n) => {
  if (n === 1) return [{x: 50, y: 50}];
  if (n === 2) return [{x: 20, y: 50}, {x: 80, y: 50}];
  if (n === 3) return [{x: 20, y: 80}, {x: 50, y: 20}, {x: 80, y: 80}]; // Triangle
  
  const coords = [];
  const startX = 10;
  const endX = 90;
  const stepX = (endX - startX) / (n - 1 || 1);
  for(let i=0; i<n; i++) {
    // 2 periods of sine wave over the path
    const progress = i / (n - 1 || 1);
    const angle = progress * Math.PI * 4; 
    let y = 50 + Math.sin(angle) * 35; // Oscillation between 15% and 85%
    
    // Add vertical organic jitter
    if (i % 2 === 0) y -= 5; else y += 5;
    y = Math.max(10, Math.min(90, y)); // Clamp safely
    
    let x = startX + (stepX * i);
    coords.push({x, y});
  }
  return coords;
};


export function MilestoneNode({ milestone, levelColor, onSelect, isSelected, isDarkMode, position }) {
  const statusConfig = getStatusConfig(isDarkMode);
  const cfg = statusConfig[milestone.status] || statusConfig.locked;
  const isClickable = milestone.status !== "locked";
  const isLocked = milestone.status === "locked";
  const isActive = milestone.status === "active";
  const isCompleted = milestone.status === "completed";

  // Different neon color for active/completed states
  const neonColor = isCompleted ? "#00f2fe" : (isActive ? "#ff007f" : levelColor);

  let medallionBg;
  if (isCompleted) {
    medallionBg = isDarkMode
      ? "radial-gradient(circle at 38% 35%, rgba(255,225,100,0.58) 0%, rgba(180,135,30,0.96) 42%, rgba(88,65,14,1) 100%)"
      : "radial-gradient(circle at 38% 35%, #fffde7 0%, #fef3c7 42%, #fde68a 100%)";
  } else if (isActive) {
    medallionBg = isDarkMode
      ? "radial-gradient(circle at 38% 35%, rgba(255,178,52,0.62) 0%, rgba(205,122,18,0.96) 42%, rgba(98,63,10,1) 100%)"
      : "radial-gradient(circle at 38% 35%, #fff7ed 0%, #ffedd5 42%, #fed7aa 100%)";
  } else if (isLocked) {
    medallionBg = isDarkMode
      ? "radial-gradient(circle at 38% 35%, rgba(60,58,54,0.72) 0%, rgba(38,36,32,0.96) 100%)"
      : "radial-gradient(circle at 38% 35%, #f8fafc 0%, #e2e8f0 100%)";
  } else {
    medallionBg = isDarkMode
      ? "radial-gradient(circle at 38% 35%, rgba(120,95,48,0.72) 0%, rgba(68,53,24,0.96) 100%)"
      : "radial-gradient(circle at 38% 35%, #fef9ee 0%, #fef3c7 100%)";
  }
  if (isSelected) {
    medallionBg = isDarkMode
      ? "radial-gradient(circle at 38% 35%, rgba(255,240,132,0.68) 0%, rgba(212,175,55,0.93) 42%, rgba(128,98,18,1) 100%)"
      : "radial-gradient(circle at 38% 35%, #fffbeb 0%, #fef3c7 42%, #fde68a 100%)";
  }

  const cornerColor = isLocked
    ? (isDarkMode ? "rgba(100,90,80,0.32)" : "rgba(185,175,160,0.5)")
    : isSelected ? (isDarkMode ? "#ffd700" : neonColor)
    : (isCompleted || isActive) ? neonColor
    : (isDarkMode ? "#8a7343" : "#c5a85c");

  const medallionBorder = isLocked
    ? `2px solid ${isDarkMode ? "rgba(100,90,80,0.25)" : "#cbd5e1"}`
    : isSelected ? `2.5px solid ${isDarkMode ? "#ffd700" : neonColor}`
    : `2px solid ${cornerColor}`;

  const medallionGlow = isLocked ? "none"
    : isSelected ? `0 0 38px ${neonColor}, 0 0 76px ${neonColor}77, inset 0 0 20px ${neonColor}44`
    : isActive ? `0 0 30px ${neonColor}cc, 0 0 60px ${neonColor}66`
    : isCompleted ? `0 0 24px ${neonColor}aa, 0 0 48px ${neonColor}55`
    : "none";

  return (
    <div style={{
      position: "absolute",
      left: `${position.x}%`,
      top: `${position.y}%`,
      transform: "translate(-50%, -50%)",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      zIndex: 10,
    }}>
      {/* Premium Cyberpunk Diamond Node */}
      <div 
        className="node-medallion-container" 
        onClick={() => isClickable && onSelect(milestone)}
        style={{ 
          position: "relative",
          cursor: isClickable ? "pointer" : "default",
          transition: "transform 0.22s cubic-bezier(0.4,0,0.2,1)",
        }}
        onMouseOver={e => {
          if (isClickable) e.currentTarget.style.transform = "scale(1.15)";
        }}
        onMouseOut={e => {
          e.currentTarget.style.transform = "none";
        }}
      >
        {/* Outer Rotating Glow Ring (if active) */}
        {isActive && (
          <div style={{
            position: "absolute", top: "-10px", left: "-10px", right: "-10px", bottom: "-10px",
            border: `2px dashed ${neonColor}`, borderRadius: "4px",
            transform: "rotate(45deg)", animation: "graceRotate 6s linear infinite",
            pointerEvents: "none", zIndex: 0,
          }} />
        )}

        {/* The Diamond Base */}
        <div style={{
          position: "relative", width: "56px", height: "56px",
          background: medallionBg,
          borderRadius: "12px", // rounded diamond
          transform: "rotate(45deg)",
          boxShadow: medallionGlow,
          border: medallionBorder,
          display: "flex", alignItems: "center", justifyContent: "center",
          zIndex: 2,
        }}>
          {/* Inner Dark Tech Core */}
          <div style={{
            width: "44px", height: "44px",
            background: isDarkMode ? "#0f172a" : "#ffffff",
            borderRadius: "8px",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: isDarkMode ? "inset 0 0 15px rgba(0,0,0,0.9), 0 0 5px rgba(0,0,0,0.5)" : "inset 0 0 8px rgba(0,0,0,0.06)"
          }}>
            {/* Un-rotated Icon Container */}
            <span style={{
              transform: "rotate(-45deg)", 
              color: isCompleted ? neonColor : (isActive ? neonColor : (isDarkMode ? "#64748b" : "#475569")),
              fontSize: "22px", fontWeight: "900",
              textShadow: (isCompleted || isActive) && isDarkMode ? `0 0 15px ${neonColor}` : "none"
            }}>
              {isCompleted ? "✓" : (isLocked ? "🔒" : "◈")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MilestoneNodeTimeline({ milestone, levelColor, isLastInLevel, onSelect, isSelected, index, isDarkMode }) {
  const statusConfig = getStatusConfig(isDarkMode);
  const cfg = statusConfig[milestone.status] || statusConfig.locked;
  const isClickable = milestone.status !== "locked";
  const isEven = index % 2 === 0;
  const isLocked = milestone.status === "locked";
  const isActive = milestone.status === "active";
  const isCompleted = milestone.status === "completed";

  let medallionBg;
  if (isCompleted) {
    medallionBg = isDarkMode
      ? "radial-gradient(circle at 38% 35%, rgba(255,225,100,0.58) 0%, rgba(180,135,30,0.96) 42%, rgba(88,65,14,1) 100%)"
      : "radial-gradient(circle at 38% 35%, #fffde7 0%, #fef3c7 42%, #fde68a 100%)";
  } else if (isActive) {
    medallionBg = isDarkMode
      ? "radial-gradient(circle at 38% 35%, rgba(255,178,52,0.62) 0%, rgba(205,122,18,0.96) 42%, rgba(98,63,10,1) 100%)"
      : "radial-gradient(circle at 38% 35%, #fff7ed 0%, #ffedd5 42%, #fed7aa 100%)";
  } else if (isLocked) {
    medallionBg = isDarkMode
      ? "radial-gradient(circle at 38% 35%, rgba(60,58,54,0.72) 0%, rgba(38,36,32,0.96) 100%)"
      : "radial-gradient(circle at 38% 35%, #f8fafc 0%, #e2e8f0 100%)";
  } else {
    medallionBg = isDarkMode
      ? "radial-gradient(circle at 38% 35%, rgba(120,95,48,0.72) 0%, rgba(68,53,24,0.96) 100%)"
      : "radial-gradient(circle at 38% 35%, #fef9ee 0%, #fef3c7 100%)";
  }
  if (isSelected) {
    medallionBg = isDarkMode
      ? "radial-gradient(circle at 38% 35%, rgba(255,240,132,0.68) 0%, rgba(212,175,55,0.93) 42%, rgba(128,98,18,1) 100%)"
      : "radial-gradient(circle at 38% 35%, #fffbeb 0%, #fef3c7 42%, #fde68a 100%)";
  }

  const cornerColor = isLocked
    ? (isDarkMode ? "rgba(100,90,80,0.32)" : "rgba(185,175,160,0.5)")
    : isSelected ? (isDarkMode ? "#ffd700" : levelColor)
    : (isCompleted || isActive) ? levelColor
    : (isDarkMode ? "#8a7343" : "#c5a85c");

  const medallionBorder = isLocked
    ? `2px solid ${isDarkMode ? "rgba(100,90,80,0.25)" : "#cbd5e1"}`
    : isSelected ? `2.5px solid ${isDarkMode ? "#ffd700" : levelColor}`
    : `2px solid ${cornerColor}`;

  const medallionGlow = isLocked ? "none"
    : isSelected ? `0 0 28px ${levelColor}, 0 0 56px ${levelColor}55, inset 0 0 16px ${levelColor}33`
    : isActive ? `0 0 20px ${levelColor}bb, 0 0 40px ${levelColor}44`
    : isCompleted ? `0 0 14px ${levelColor}88, 0 0 28px ${levelColor}33`
    : "none";

  const labelBg = isSelected
    ? (isDarkMode ? "rgba(212,175,55,0.11)" : "rgba(254,243,199,0.55)")
    : (isDarkMode ? "rgba(22,16,8,0.75)" : "#ffffff");

  const titleColor = isLocked
    ? (isDarkMode ? "#7c7267" : "#94a3b8")
    : isSelected ? (isDarkMode ? "#ffd700" : levelColor)
    : (isDarkMode ? "#f3e2b4" : "#78350f");

  const sideAccentActive = (isCompleted || isActive) ? levelColor + "cc" : (isDarkMode ? "rgba(138,115,67,0.22)" : "rgba(0,0,0,0.07)");
  const sideAccentSelected = isDarkMode ? "#ffd700" : levelColor;

  return (
    <div className="node-row">
      {!isLastInLevel && (
        <div className="node-connector" style={{
          width: "3px",
          background: isCompleted
            ? `linear-gradient(to bottom, ${levelColor}ee, ${levelColor}77)`
            : (isDarkMode
                ? "repeating-linear-gradient(to bottom, rgba(212,175,55,0.48) 0, rgba(212,175,55,0.48) 4px, transparent 4px, transparent 10px)"
                : "repeating-linear-gradient(to bottom, rgba(180,140,60,0.48) 0, rgba(180,140,60,0.48) 4px, transparent 4px, transparent 10px)"),
          boxShadow: isCompleted ? `0 0 9px ${levelColor}bb` : "none",
        }} />
      )}

      {isEven ? (
        <div
          className="node-label-card align-left"
          onClick={() => isClickable && onSelect(milestone)}
          style={{
            cursor: isClickable ? "pointer" : "default",
            opacity: isLocked ? 0.38 : 1,
            background: labelBg,
            border: `1.5px solid ${isDarkMode ? "rgba(138,115,67,0.18)" : "rgba(0,0,0,0.06)"}`,
            borderRight: `3px solid ${isSelected ? sideAccentSelected : sideAccentActive}`,
            boxShadow: isSelected ? `0 4px 22px ${levelColor}20, -4px 0 18px ${levelColor}15` : "none",
            backdropFilter: isDarkMode ? "blur(10px)" : "none",
          }}
          onMouseOver={e => {
            if (isClickable && !isSelected) {
              e.currentTarget.style.background = isDarkMode ? "rgba(212,175,55,0.09)" : "rgba(254,243,199,0.5)";
              e.currentTarget.style.borderRightColor = levelColor;
            }
          }}
          onMouseOut={e => {
            if (!isSelected) {
              e.currentTarget.style.background = labelBg;
              e.currentTarget.style.borderRightColor = sideAccentActive;
            }
          }}
        >
          {milestone.isRevision && (
            <div style={{
              background: "rgba(234,179,8,0.18)", border: "1px solid rgba(234,179,8,0.5)",
              color: "#eab308", fontSize: "8px", fontWeight: "900",
              padding: "1px 7px", borderRadius: "8px", letterSpacing: "0.5px",
              marginBottom: "5px", display: "inline-block"
            }}>REVISION</div>
          )}
          <div style={{ fontSize: "13px", fontWeight: "800", color: titleColor, fontFamily: "var(--font-outfit)", marginBottom: "4px", lineHeight: "1.3" }}>
            {milestone.title}
          </div>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", lineHeight: "1.45", overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
            {milestone.description}
          </div>
          <div style={{ display: "flex", gap: "8px", marginTop: "7px", alignItems: "center", justifyContent: "flex-end" }}>
            {milestone.estimatedMinutes && (
              <span style={{ fontSize: "10px", color: "var(--text-muted)", fontFamily: "monospace" }}>⏱ {milestone.estimatedMinutes}m</span>
            )}
            {milestone.xpReward && (
              <span style={{ fontSize: "10px", fontWeight: "800", color: isDarkMode ? "#d4af37" : "#b45309" }}>+{milestone.xpReward} XP</span>
            )}
          </div>
        </div>
      ) : (
        <div className="node-spacer" />
      )}

      {/* Center: Elden Ring Grace Node */}
      <div className="node-medallion-container">
        {/* Rotating arc ring — active only */}
        {isActive && (
          <div style={{
            position: "absolute",
            top: "-15px", left: "-15px", right: "-15px", bottom: "-15px",
            borderRadius: "50%",
            border: `1.5px solid ${levelColor}`,
            borderTopColor: "transparent",
            borderLeftColor: "transparent",
            animation: "graceRotate 3.5s linear infinite",
            pointerEvents: "none",
            zIndex: 4,
          }} />
        )}
        {/* Halo pulse ring */}
        {(isActive || isCompleted) && (
          <div style={{
            position: "absolute",
            top: "-8px", left: "-8px", right: "-8px", bottom: "-8px",
            borderRadius: "50%",
            border: `1px solid ${levelColor}55`,
            animation: isActive ? "gracePulse 1.8s ease-in-out infinite" : "none",
            pointerEvents: "none",
          }} />
        )}
        {/* Main clickable orb */}
        <div
          onClick={() => isClickable && onSelect(milestone)}
          style={{
            position: "relative",
            width: "76px", height: "76px",
            borderRadius: "50%",
            background: medallionBg,
            border: medallionBorder,
            boxShadow: medallionGlow,
            cursor: isClickable ? "pointer" : "default",
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "transform 0.22s cubic-bezier(0.4,0,0.2,1), box-shadow 0.22s",
            zIndex: 2,
          }}
          onMouseOver={e => {
            if (isClickable) {
              e.currentTarget.style.transform = "scale(1.12)";
              e.currentTarget.style.boxShadow = `0 0 26px ${levelColor}, 0 0 52px ${levelColor}55`;
            }
          }}
          onMouseOut={e => {
            e.currentTarget.style.transform = "none";
            e.currentTarget.style.boxShadow = medallionGlow;
          }}
        >
          {/* Inner dashed decorative ring */}
          <div style={{
            position: "absolute", top: "7px", left: "7px", right: "7px", bottom: "7px",
            borderRadius: "50%",
            border: `1px dashed ${isDarkMode ? "rgba(212,175,55,0.3)" : "rgba(180,140,60,0.45)"}`,
            pointerEvents: "none",
          }} />
          {/* Status icon */}
          <span style={{
            fontSize: isLocked ? "15px" : "20px",
            color: isLocked
              ? (isDarkMode ? "rgba(180,168,155,0.28)" : "rgba(150,150,150,0.35)")
              : isSelected ? (isDarkMode ? "#ffd700" : levelColor)
              : cfg.text,
            fontWeight: "900",
            fontFamily: "var(--font-outfit)",
            textShadow: (!isLocked && (isActive || isCompleted || isSelected)) ? `0 0 10px ${levelColor}` : "none",
            position: "relative", zIndex: 1,
          }}>
            {cfg.icon}
          </span>
          {/* 4 corner diamond points: N / S / W / E */}
          {!isLocked && [
            { top: "-8px", left: "50%", transform: "translateX(-50%) rotate(45deg)" },
            { bottom: "-8px", left: "50%", transform: "translateX(-50%) rotate(45deg)" },
            { left: "-8px", top: "50%", transform: "translateY(-50%) rotate(45deg)" },
            { right: "-8px", top: "50%", transform: "translateY(-50%) rotate(45deg)" },
          ].map((pos, i) => (
            <div key={i} style={{
              position: "absolute",
              width: "12px", height: "12px",
              background: cornerColor,
              boxShadow: `0 0 7px ${cornerColor}${(isSelected || isActive || isCompleted) ? "dd" : "77"}`,
              pointerEvents: "none",
              ...pos,
            }} />
          ))}
        </div>
      </div>

      {/* Right label */}
      {!isEven ? (
        <div
          className="node-label-card align-right"
          onClick={() => isClickable && onSelect(milestone)}
          style={{
            cursor: isClickable ? "pointer" : "default",
            opacity: isLocked ? 0.38 : 1,
            background: labelBg,
            border: `1.5px solid ${isDarkMode ? "rgba(138,115,67,0.18)" : "rgba(0,0,0,0.06)"}`,
            borderLeft: `3px solid ${isSelected ? sideAccentSelected : sideAccentActive}`,
            boxShadow: isSelected ? `0 4px 22px ${levelColor}20, 4px 0 18px ${levelColor}15` : "none",
            backdropFilter: isDarkMode ? "blur(10px)" : "none",
          }}
          onMouseOver={e => {
            if (isClickable && !isSelected) {
              e.currentTarget.style.background = isDarkMode ? "rgba(212,175,55,0.09)" : "rgba(254,243,199,0.5)";
              e.currentTarget.style.borderLeftColor = levelColor;
            }
          }}
          onMouseOut={e => {
            if (!isSelected) {
              e.currentTarget.style.background = labelBg;
              e.currentTarget.style.borderLeftColor = sideAccentActive;
            }
          }}
        >
          {milestone.isRevision && (
            <div style={{
              background: "rgba(234,179,8,0.18)", border: "1px solid rgba(234,179,8,0.5)",
              color: "#eab308", fontSize: "8px", fontWeight: "900",
              padding: "1px 7px", borderRadius: "8px", letterSpacing: "0.5px",
              marginBottom: "5px", display: "inline-block"
            }}>REVISION</div>
          )}
          <div style={{ fontSize: "13px", fontWeight: "800", color: titleColor, fontFamily: "var(--font-outfit)", marginBottom: "4px", lineHeight: "1.3" }}>
            {milestone.title}
          </div>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", lineHeight: "1.45", overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
            {milestone.description}
          </div>
          <div style={{ display: "flex", gap: "8px", marginTop: "7px", alignItems: "center" }}>
            {milestone.estimatedMinutes && (
              <span style={{ fontSize: "10px", color: "var(--text-muted)", fontFamily: "monospace" }}>⏱ {milestone.estimatedMinutes}m</span>
            )}
            {milestone.xpReward && (
              <span style={{ fontSize: "10px", fontWeight: "800", color: isDarkMode ? "#d4af37" : "#b45309" }}>+{milestone.xpReward} XP</span>
            )}
          </div>
        </div>
      ) : (
        <div className="node-spacer" />
      )}
    </div>
  );
}

