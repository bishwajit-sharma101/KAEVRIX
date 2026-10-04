"use client";

import React, { useState, useEffect } from "react";
import { fetchWithJobPolling } from "../../../utils/asyncJob";
import * as sound from "../../../utils/audio";
import { trackTelemetry } from "../../../utils/telemetry.js";
import { StudyNotesContent } from "./StudyNotesContent";
import { getBackendUrl } from "../../../services/apiClient";

const BACKEND_URL = getBackendUrl();

const STUDY_GEN_LOGS = [
  "🔍 Extracting milestone concepts and keys...",
  "🎯 Aligning guide with onboarding goals...",
  "📚 Structuring deep theoretical breakdown...",
  "📋 Constructing syntax comparison matrices...",
  "💻 Formulating Before/After code examples...",
  "💼 Pinpointing core mock interview questions...",
  "⚡ Preparing interactive practice challenges...",
  "✨ Finalizing formatting and rendering guide..."
];

export function FullscreenNotesReader({ milestone, roadmapTopic, levelColor, onClose, onSearchDuel, onMarkComplete, username, onSaveNotes, isDarkMode }) {
  const [loading, setLoading] = useState(false);
  const [notes, setNotes] = useState(milestone.studyNotes || null);
  const [genStep, setGenStep] = useState(0);
  const [genLog, setGenLog] = useState([]);
  const [noteStyle, setNoteStyle] = useState("smart");

  // Load answers for personalization
  const answersKey = `kaevrix_roadmap_answers_${username}`;
  const savedAnswers = localStorage.getItem(answersKey);
  const answers = savedAnswers ? JSON.parse(savedAnswers) : [];
  const userReason = answers.find(a => a.question.toLowerCase().includes("why"))?.answer || "learning";

  // Migrate legacy arrows in existing studyNotes if any
  useEffect(() => {
    if (milestone?.studyNotes && (milestone.studyNotes.includes("→") || milestone.studyNotes.includes("->") || milestone.studyNotes.includes("=>"))) {
      const cleaned = milestone.studyNotes
        .replace(/[\u2192\u2794\u279c\u27a1]/g, "-->")
        .replace(/->/g, "-->")
        .replace(/=>/g, "==>");
      milestone.studyNotes = cleaned;
      setNotes(cleaned);
      if (onSaveNotes) {
        onSaveNotes(milestone.id, cleaned);
      }
    }
  }, [milestone]);



  const cleanMilestoneTitle = (title) => {
    if (!title) return "";
    const rawAns = answers && answers.length > 0 ? answers[0].answer : "";
    let cleaned = title;
    if (rawAns && rawAns.length > 20 && cleaned.includes(rawAns)) {
      cleaned = cleaned.replace(rawAns, "").trim() || "Module";
    }
    if (cleaned.length > 45) {
      const words = cleaned.split(" ");
      if (words.length > 4) {
        cleaned = "..." + words.slice(-4).join(" ");
      } else {
        cleaned = cleaned.substring(0, 45) + "...";
      }
    }
    return cleaned;
  };

  const handleGenerate = async () => {
    setLoading(true);
    setGenStep(0);
    setGenLog([STUDY_GEN_LOGS[0]]);

    // Log timer
    const logInterval = setInterval(() => {
      setGenStep(prev => {
        const next = prev + 1;
        if (next < STUDY_GEN_LOGS.length) {
          setGenLog(logs => [...logs, STUDY_GEN_LOGS[next]]);
          return next;
        } else {
          clearInterval(logInterval);
          return prev;
        }
      });
    }, 1200);

    try {
      sound.playClockTick();
      const res = await fetchWithJobPolling(`${BACKEND_URL}/api/pathfinder/study-notes`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("kaevrix_token")}`
        },
        body: JSON.stringify({ topic: roadmapTopic, milestone, answers, noteStyle })
      });
      const data = await res.json();
      clearInterval(logInterval);
      setNotes(data.notes);
      onSaveNotes(milestone.id, data.notes);
      sound.playCorrect();
    } catch (err) {
      clearInterval(logInterval);
      const fallback = `## ${cleanMilestoneTitle(milestone.title)}\n\n${cleanMilestoneTitle(milestone.description).replace("Get started with Module,", "Get started,")}\n\n${(milestone.keyPoints || []).map(p => `- ${p}`).join("\n")}`;
      setNotes(fallback);
      onSaveNotes(milestone.id, fallback);
    } finally {
      setLoading(false);
    }
  };

  const isCompleted = milestone.status === "completed";
  const cfg = getStatusConfig(isDarkMode)[milestone.status] || getStatusConfig(isDarkMode).locked;

  return (
    <div style={{
      position: "fixed",
      inset: 0,
      zIndex: 2000,
      background: "#f8fafc",
      display: "flex",
      flexDirection: "row",
      overflow: "hidden"
    }} className="animate-slideup">
      <style>{`
        @keyframes slideUp {
          from { transform: translateY(100vh); }
          to { transform: translateY(0); }
        }
        @keyframes pulse {
          0% { transform: scale(1); opacity: 0.8; }
          50% { transform: scale(1.05); opacity: 1; }
          100% { transform: scale(1); opacity: 0.8; }
        }
        .animate-slideup {
          animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-pulse-brain {
          animation: pulse 1.8s infinite ease-in-out;
        }
      `}</style>

      {/* Left Sidebar (Stats, checklist, action items) */}
      <div style={{
        width: "340px",
        background: "#ffffff",
        borderRight: "1px solid #e2e8f0",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        flexShrink: 0,
        boxSizing: "border-box"
      }}>
        {/* Top sidebar content */}
        <div style={{ padding: "32px", overflowY: "auto", flex: 1 }}>
          {/* Back button */}
          <button 
            onClick={onClose}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              background: "none",
              border: "none",
              color: "#64748b",
              fontWeight: "700",
              fontSize: "14px",
              cursor: "pointer",
              padding: "8px 12px",
              borderRadius: "8px",
              marginLeft: "-12px",
              transition: "all 0.2s"
            }}
            onMouseOver={e => { e.currentTarget.style.color = "#0f172a"; e.currentTarget.style.background = "#f1f5f9"; }}
            onMouseOut={e => { e.currentTarget.style.color = "#64748b"; e.currentTarget.style.background = "none"; }}
          >
            ← Back to Roadmap
          </button>

          <div style={{ marginTop: "28px" }}>
            <span style={{
              fontSize: "10px",
              fontWeight: "800",
              color: levelColor,
              background: `${levelColor}15`,
              padding: "4px 10px",
              borderRadius: "8px",
              textTransform: "uppercase",
              letterSpacing: "1px"
            }}>
              {cfg.label}
            </span>
            <h2 style={{ fontSize: "24px", fontWeight: "900", color: "#0f172a", marginTop: "12px", marginBottom: "8px", lineHeight: "1.25" }}>
              {cleanMilestoneTitle(milestone.title)}
            </h2>
            <p style={{ fontSize: "14px", color: "#64748b", lineHeight: "1.5", marginBottom: "24px" }}>
              {milestone.description}
            </p>
          </div>

          {/* Key Stats card */}
          <div style={{
            background: "#f8fafc",
            borderRadius: "16px",
            padding: "16px",
            border: "1px solid #e2e8f0",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "12px",
            marginBottom: "28px"
          }}>
            <div>
              <div style={{ fontSize: "10px", color: "#64748b", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.5px" }}>XP Reward</div>
              <div style={{ fontSize: "18px", fontWeight: "900", color: levelColor }}>+{milestone.xpReward || 50} XP</div>
            </div>
            <div>
              <div style={{ fontSize: "10px", color: "#64748b", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.5px" }}>Duration</div>
              <div style={{ fontSize: "18px", fontWeight: "900", color: "#0f172a" }}>⏱ {milestone.estimatedMinutes || 45}m</div>
            </div>
          </div>

          {/* Key points checklist */}
          {milestone.keyPoints?.length > 0 && (
            <div>
              <h3 style={{ fontSize: "11px", fontWeight: "800", color: "#64748b", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "12px" }}>
                📌 Key Objectives
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {milestone.keyPoints.map((pt, i) => (
                  <div key={i} style={{ display: "flex", gap: "10px", alignItems: "flex-start" }}>
                    <div style={{
                      width: "18px",
                      height: "18px",
                      borderRadius: "50%",
                      background: isCompleted ? "#10b981" : "#e2e8f0",
                      color: "#ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "10px",
                      fontWeight: "900",
                      marginTop: "2px",
                      flexShrink: 0
                    }}>
                      {isCompleted ? "✓" : i + 1}
                    </div>
                    <span style={{ fontSize: "13px", color: "#475569", lineHeight: "1.4" }}>{pt}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom actions block */}
        <div style={{
          padding: "24px 32px",
          borderTop: "1px solid #e2e8f0",
          background: "#fafafa",
          display: "flex",
          flexDirection: "column",
          gap: "12px"
        }}>
          {milestone.status !== "locked" && (
            <button
              onClick={() => { sound.playClockTick(); onSearchDuel(milestone); onClose(); }}
              style={{
                width: "100%",
                padding: "14px",
                borderRadius: "12px",
                border: "none",
                background: `linear-gradient(135deg, ${levelColor}, ${levelColor}dd)`,
                color: "#ffffff",
                fontWeight: "800",
                fontSize: "14px",
                cursor: "pointer",
                boxShadow: `0 6px 18px ${levelColor}35`,
                transition: "all 0.2s"
              }}
              onMouseOver={e => e.currentTarget.style.transform = "translateY(-1px)"}
              onMouseOut={e => e.currentTarget.style.transform = "none"}
            >
              ⚔️ Search & Duel Topic
            </button>
          )}

          {milestone.status === "unlocked" && (
            <button
              onClick={() => { sound.playClockTick(); onMarkComplete(milestone); onClose(); }}
              style={{
                width: "100%",
                padding: "14px",
                borderRadius: "12px",
                border: `1.5px solid ${levelColor}`,
                background: "#ffffff",
                color: levelColor,
                fontWeight: "700",
                fontSize: "14px",
                cursor: "pointer",
                transition: "all 0.2s"
              }}
              onMouseOver={e => { e.currentTarget.style.background = `${levelColor}08`; }}
              onMouseOut={e => { e.currentTarget.style.background = "#ffffff"; }}
            >
              ✓ Mark Complete
            </button>
          )}
        </div>
      </div>

      {/* Right Content Area (Detailed Study Notes) */}
      <div style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden"
      }}>
        {/* Fullscreen study notes header */}
        <div style={{
          background: `linear-gradient(135deg, ${levelColor} 0%, #1e1b4b 100%)`,
          padding: "24px 48px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexShrink: 0
        }}>
          <div>
            <div style={{ color: "rgba(255,255,255,0.7)", fontSize: "11px", fontWeight: "800", textTransform: "uppercase", letterSpacing: "1px" }}>
              Kaevrix Pathfinder Study Suite
            </div>
            <div style={{ color: "#ffffff", fontSize: "20px", fontWeight: "950", marginTop: "2px" }}>
              📖 {cleanMilestoneTitle(milestone.title)} Notes
            </div>
          </div>
          <button 
            onClick={onClose}
            style={{
              padding: "8px 16px",
              borderRadius: "8px",
              background: "rgba(255,255,255,0.15)",
              border: "1px solid rgba(255,255,255,0.25)",
              color: "#ffffff",
              fontWeight: "700",
              fontSize: "13px",
              cursor: "pointer",
              transition: "all 0.2s"
            }}
            onMouseOver={e => e.currentTarget.style.background = "rgba(255,255,255,0.25)"}
            onMouseOut={e => e.currentTarget.style.background = "rgba(255,255,255,0.15)"}
          >
            Close Guide
          </button>
        </div>

        {/* Scrollable Document Pane */}
        <div style={{
          flex: 1,
          overflowY: "auto",
          background: "#f1f5f9",
          padding: "48px"
        }}>
          <div style={{
            maxWidth: "880px",
            margin: "0 auto",
            background: "#ffffff",
            borderRadius: "24px",
            boxShadow: "0 10px 30px rgba(0,0,0,0.04)",
            border: "1px solid #e2e8f0",
            padding: "48px 64px",
            minHeight: "100%",
            boxSizing: "border-box"
          }}>
            {loading ? (
              /* Beautiful Generation Loader Screen */
              <div style={{
                height: "100%",
                minHeight: "400px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center"
              }}>
                <div 
                  className="animate-pulse-brain"
                  style={{
                    width: "90px",
                    height: "90px",
                    borderRadius: "50%",
                    background: `linear-gradient(135deg, ${levelColor}, #ff6a00)`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "44px",
                    color: "#ffffff",
                    boxShadow: `0 0 30px ${levelColor}55`,
                    marginBottom: "32px"
                  }}
                >
                  🧠
                </div>
                <h3 style={{ fontSize: "22px", fontWeight: "900", color: "#0f172a", marginBottom: "8px", textAlign: "center" }}>
                  Generating High-Fidelity Study Guide
                </h3>
                <p style={{ color: "#64748b", fontSize: "14px", marginBottom: "32px", textAlign: "center", maxWidth: "400px" }}>
                  Our AI engine is compiling detailed explanations, tables, before/after code blocks, and job interview questions...
                </p>

                {/* Clean SaaS-style progress log */}
                <div style={{
                  width: "100%",
                  maxWidth: "480px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px"
                }}>
                  {genLog.map((log, idx) => (
                    <div key={idx} style={{
                      fontSize: "13.5px",
                      fontWeight: "750",
                      fontFamily: "var(--font-outfit), sans-serif",
                      color: idx === genLog.length - 1 ? "#ea580c" : "#94a3b8",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      padding: "10px 14px",
                      borderRadius: "10px",
                      background: idx === genLog.length - 1 ? "rgba(234, 88, 12, 0.05)" : "transparent",
                      border: idx === genLog.length - 1 ? "1px solid rgba(234, 88, 12, 0.15)" : "1px solid transparent",
                      transition: "all 0.3s ease"
                    }}>
                      <span style={{ color: idx < genLog.length - 1 ? "#10b981" : "#ea580c" }}>
                        {idx < genLog.length - 1 ? "✓" : "⚡"}
                      </span>
                      {log}
                    </div>
                  ))}
                  {genStep < STUDY_GEN_LOGS.length - 1 && (
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "10px 14px" }}>
                      <div style={{
                        width: "6px",
                        height: "6px",
                        borderRadius: "50%",
                        background: "#ea580c",
                        animation: "pulse 0.8s infinite"
                      }} />
                      <span style={{ fontFamily: "var(--font-sans)", fontSize: "12px", color: "#64748b", fontWeight: "500" }}>
                        processing...
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ) : notes ? (
              <StudyNotesContent notes={notes} isDarkMode={isDarkMode} />
            ) : (
              /* Call to Action to Generate Notes */
              <div style={{
                height: "100%",
                minHeight: "350px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center"
              }}>
                <div style={{ fontSize: "52px", marginBottom: "20px" }}>✨</div>
                <h3 style={{ fontSize: "22px", fontWeight: "900", color: "#0f172a", marginBottom: "8px" }}>
                  Detailed Study Notes & Code Examples
                </h3>
                <p style={{ color: "#64748b", fontSize: "15px", maxWidth: "460px", marginBottom: "32px", lineHeight: "1.6" }}>
                  Unlock an exhaustive, personalized study guide tailored to your goal of <strong>"{userReason}"</strong>. Includes comparisons, bad vs. good code blocks, and mock interview questions.
                </p>

                {/* Note Style Toggle Switch */}
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  background: isDarkMode ? "rgba(0,0,0,0.2)" : "#f8fafc",
                  padding: "6px",
                  borderRadius: "16px",
                  border: isDarkMode ? "1px solid rgba(255,255,255,0.05)" : "1px solid #e2e8f0",
                  marginBottom: "24px"
                }}>
                  <button
                    onClick={() => setNoteStyle("basic")}
                    style={{
                      padding: "8px 20px",
                      borderRadius: "12px",
                      border: "none",
                      background: noteStyle === "basic" ? (isDarkMode ? "rgba(255, 106, 0, 0.15)" : "#ffedd5") : "transparent",
                      color: noteStyle === "basic" ? "#ff6a00" : (isDarkMode ? "#94a3b8" : "#64748b"),
                      fontWeight: noteStyle === "basic" ? "800" : "600",
                      fontSize: "13.5px",
                      cursor: "pointer",
                      transition: "all 0.2s"
                    }}
                  >
                    Basic Notes
                  </button>
                  <button
                    onClick={() => setNoteStyle("smart")}
                    style={{
                      padding: "8px 20px",
                      borderRadius: "12px",
                      border: "none",
                      background: noteStyle === "smart" ? (isDarkMode ? "rgba(255, 106, 0, 0.15)" : "#ffedd5") : "transparent",
                      color: noteStyle === "smart" ? "#ff6a00" : (isDarkMode ? "#94a3b8" : "#64748b"),
                      fontWeight: noteStyle === "smart" ? "800" : "600",
                      fontSize: "13.5px",
                      cursor: "pointer",
                      transition: "all 0.2s",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px"
                    }}
                  >
                    Smart Notes ✨
                  </button>
                  <button
                    onClick={() => setNoteStyle("visual")}
                    style={{
                      padding: "8px 20px",
                      borderRadius: "12px",
                      border: "none",
                      background: noteStyle === "visual" ? (isDarkMode ? "rgba(255, 106, 0, 0.15)" : "#ffedd5") : "transparent",
                      color: noteStyle === "visual" ? "#ff6a00" : (isDarkMode ? "#94a3b8" : "#64748b"),
                      fontWeight: noteStyle === "visual" ? "800" : "600",
                      fontSize: "13.5px",
                      cursor: "pointer",
                      transition: "all 0.2s",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px"
                    }}
                  >
                    Visual Stories 🎨
                  </button>
                </div>

                <button
                  onClick={handleGenerate}
                  style={{
                    padding: "16px 36px",
                    borderRadius: "14px",
                    border: "none",
                    background: `linear-gradient(135deg, ${levelColor}, #ea580c)`,
                    color: "#ffffff",
                    fontWeight: "800",
                    fontSize: "15px",
                    cursor: "pointer",
                    boxShadow: `0 8px 24px ${levelColor}35`,
                    transition: "all 0.2s"
                  }}
                  onMouseOver={e => e.currentTarget.style.transform = "translateY(-1px)"}
                  onMouseOut={e => e.currentTarget.style.transform = "none"}
                >
                  🧠 Generate Study Guide
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
export default FullscreenNotesReader;
