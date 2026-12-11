import React, { useState, useEffect, useRef, useMemo, memo } from "react";
import { fetchWithJobPolling } from "../../utils/asyncJob";
import * as sound from "../../utils/audio";
import { StudyNotesContent } from "./components/StudyNotesContent";
import RechargeOverlay from "../SoloStudy/RechargeOverlay";
import { getBackendUrl } from "../../services/apiClient";
import { parseMarkdownToHTML } from "../../utils/markdown";

const BACKEND_URL = getBackendUrl();

const MemoizedQuestionHTML = memo(({ htmlContent, isDarkMode }) => {
  return (
    <div 
      className={`study-notes-document ${isDarkMode ? "notes-dark" : "notes-light"}`}
      style={{ fontSize: "18px", lineHeight: "1.5", margin: "0 0 24px 0", color: isDarkMode ? "#fff" : "#0f172a", fontWeight: "700", userSelect: "text" }}
      dangerouslySetInnerHTML={{ __html: htmlContent }}
    />
  );
});

export default function NoteModePage({ roadmap, username, onBack, isDarkMode, onUpdateRoadmap }) {
  // Flatten milestones for easy access
  const allLevels = [
    roadmap.level1, roadmap.level2, roadmap.level3,
    roadmap.level4, roadmap.level5, roadmap.level6,
    roadmap.level7, roadmap.level8, roadmap.level9,
    roadmap.level10, roadmap.level11, roadmap.level12
  ].filter(Boolean);

  const allMilestones = allLevels.flatMap(lvl => lvl.milestones || []);
  
  const [activeMilestone, setActiveMilestone] = useState(allMilestones[0] || null);
  const [notesCache, setNotesCache] = useState({}); // milestoneId -> notes
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGeneratingQuestions, setIsGeneratingQuestions] = useState(false);
  const [genLog, setGenLog] = useState("");
  const [activeSubtopicIdx, setActiveSubtopicIdx] = useState(0);
  const [isFabExpanded, setIsFabExpanded] = useState(false);
  const [showQuestionsPane, setShowQuestionsPane] = useState(true);
  const audioRef = useRef(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [currentQuestions, setCurrentQuestions] = useState([]);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);
  const [userAnswers, setUserAnswers] = useState(() => {
    const saved = localStorage.getItem('kaevrix_practice_answers_' + username);
    return saved ? JSON.parse(saved) : {};
  });
  useEffect(() => {
    localStorage.setItem('kaevrix_practice_answers_' + username, JSON.stringify(userAnswers));
  }, [userAnswers, username]);

  useEffect(() => {
    const fetchSavedQuestions = async () => {
      if (!activeMilestone || !roadmap.topic) return;
      const levelNum = getActiveMilestoneLevelNum();
      if (!levelNum) return;
      
      const currentSubtopic = activeMilestone.keyPoints?.[activeSubtopicIdx];
      if (!currentSubtopic) return;

      try {
        const res = await fetch(`${BACKEND_URL}/api/practice-sheet?topic=${encodeURIComponent(roadmap.topic)}&level=${levelNum}`, {
          headers: { "Authorization": `Bearer ${localStorage.getItem("kaevrix_token")}` }
        });
        const data = await res.json();
        if (data.exists && data.sheet && data.sheet.milestones) {
          const msObj = data.sheet.milestones.find(m => m.milestoneId === activeMilestone.id);
          if (msObj && msObj.questions) {
            const subtopicQs = msObj.questions.filter(q => q.subtopicTitle === currentSubtopic);
            setCurrentQuestions(subtopicQs);
            setActiveQuestionIdx(0);
          } else {
            setCurrentQuestions([]);
            setActiveQuestionIdx(0);
          }
        } else {
          setCurrentQuestions([]);
          setActiveQuestionIdx(0);
        }
      } catch (err) {
        console.error("Failed to fetch saved questions", err);
      }
    };
    fetchSavedQuestions();
  }, [activeMilestone, activeSubtopicIdx, roadmap.topic]);

  const [showImportModal, setShowImportModal] = useState(false);
  const [importJson, setImportJson] = useState("");
  const [importError, setImportError] = useState("");

  
  const getActiveMilestoneLevelNum = () => {
    if (!activeMilestone) return null;
    for (let i = 1; i <= 12; i++) {
      const level = roadmap[`level${i}`];
      if (level && level.milestones && level.milestones.find(m => m.id === activeMilestone.id)) return i;
    }
    return null;
  };

  const toggleSubtopicCompletion = () => {
    if (!activeMilestone) return;
    const currentSubtopic = activeMilestone.keyPoints?.[activeSubtopicIdx];
    if (!currentSubtopic) return;
    
    if (!onUpdateRoadmap) return;
    const newRoadmap = JSON.parse(JSON.stringify(roadmap));
    let updated = false;
    for (let i = 1; i <= 12; i++) {
      const level = newRoadmap[`level${i}`];
      if (level && level.milestones) {
        for (let m of level.milestones) {
          if (m.id === activeMilestone.id) {
            if (!m.completedSubtopics) m.completedSubtopics = [];
            if (!m.completedSubtopics.includes(currentSubtopic)) {
              m.completedSubtopics.push(currentSubtopic);
            }
            updated = true;
            break;
          }
        }
      }
      if (updated) break;
    }
    if (updated) {
      onUpdateRoadmap(newRoadmap);
      setActiveMilestone(prev => {
        const next = JSON.parse(JSON.stringify(prev));
        if (!next.completedSubtopics) next.completedSubtopics = [];
        if (!next.completedSubtopics.includes(currentSubtopic)) {
          next.completedSubtopics.push(currentSubtopic);
        }
        return next;
      });
      sound.playCorrect();
    }
  };

  const handleGenerateQuestions = async () => {
    if (!activeMilestone) return;
    const currentSubtopic = activeMilestone.keyPoints?.[activeSubtopicIdx];
    if (!currentSubtopic) return;
    const levelNum = getActiveMilestoneLevelNum();
    if (!levelNum) return;

    setIsGeneratingQuestions(true);
    setShowQuestionsPane(true);
    setGenLog("Searching 2026 data and generating interview questions...");
    
    try {
      sound.playClockTick();
      const res = await fetchWithJobPolling(`${BACKEND_URL}/api/pathfinder/subtopic-questions`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("kaevrix_token")}`
        },
        body: JSON.stringify({ 
          topic: roadmap.topic, 
          level: levelNum,
          milestone: activeMilestone, 
          subtopic: currentSubtopic
        }),
        onProgress: (p) => {
          if (p.stage) setGenLog(p.stage);
        }
      });
      const data = await res.json();
      setCurrentQuestions(data || []);
      setActiveQuestionIdx(0);
      setShowQuestionsPane(true);
      sound.playVictory();
    } catch (err) {
      console.error(err);
      alert("Failed to generate questions: " + err.message);
    } finally {
      setIsGeneratingQuestions(false);
      setGenLog("");
      setIsFabExpanded(false);
    }
  };

  const updateMilestoneNotes = (milestoneId, newNotes) => {
    if (!onUpdateRoadmap) return;
    const newRoadmap = JSON.parse(JSON.stringify(roadmap));
    let updated = false;
    for (let i = 1; i <= 12; i++) {
      const level = newRoadmap[`level${i}`];
      if (level && level.milestones) {
        for (let m of level.milestones) {
          if (m.id === milestoneId) {
            m.studyNotes = newNotes;
            updated = true;
            break;
          }
        }
      }
      if (updated) break;
    }
    if (updated) {
      onUpdateRoadmap(newRoadmap);
    }
  };

  const handleImportNotes = () => {
    try {
      const parsed = JSON.parse(importJson);
      if (!parsed.notes) {
        throw new Error("JSON must contain a 'notes' field containing the markdown string.");
      }
      if (!activeMilestone) {
        throw new Error("Please select a milestone from the sidebar first.");
      }
      setNotesCache(prev => ({ ...prev, [activeMilestone.id]: parsed.notes }));
      updateMilestoneNotes(activeMilestone.id, parsed.notes);
      setShowImportModal(false);
      setImportJson("");
      setImportError("");
    } catch (e) {
      setImportError("Invalid JSON: " + e.message);
    }
  };

  // ═══ Timer & Recharge ═══
  const RECHARGE_THRESHOLD = 1200; // 20 minutes
  const [studyElapsedSec, setStudyElapsedSec] = useState(0);
  const [isRecharging, setIsRecharging] = useState(false);
  const studyTimerRef = useRef(null);

  useEffect(() => {
    if (isRecharging) {
      if (studyTimerRef.current) clearInterval(studyTimerRef.current);
      return;
    }
    studyTimerRef.current = setInterval(() => {
      setStudyElapsedSec(prev => prev + 1);
    }, 1000);
    return () => clearInterval(studyTimerRef.current);
  }, [isRecharging]);

  useEffect(() => {
    if (studyElapsedSec >= RECHARGE_THRESHOLD && !isRecharging) {
      setIsRecharging(true);
    }
  }, [studyElapsedSec, isRecharging]);

  // Format time (MM:SS)
  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const activeQuestionText = currentQuestions[activeQuestionIdx]?.question;
  const activeQuestionHtml = useMemo(() => {
    console.log("activeQuestionHtml useMemo running!");
    if (!activeQuestionText) return "";
    return parseMarkdownToHTML(activeQuestionText, isDarkMode);
  }, [activeQuestionText, isDarkMode]);

  const handleGenerate = async () => {
    if (!activeMilestone) return;
    setIsGenerating(true);
    setGenLog("Initiating web search and generating interview prep guide...");
    
    // Load answers for personalization
    const answersKey = `kaevrix_roadmap_answers_${username}`;
    const savedAnswers = localStorage.getItem(answersKey);
    const answers = savedAnswers ? JSON.parse(savedAnswers) : [];

    try {
      sound.playClockTick();
      const res = await fetchWithJobPolling(`${BACKEND_URL}/api/pathfinder/study-notes`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("kaevrix_token")}`
        },
        body: JSON.stringify({ 
          topic: roadmap.topic, 
          milestone: activeMilestone, 
          answers, 
          noteStyle: "interview" 
        }),
        onProgress: (p) => {
          if (p.stage) setGenLog(p.stage);
        }
      });
      const data = await res.json();
      setNotesCache(prev => ({ ...prev, [activeMilestone.id]: data.notes }));
      updateMilestoneNotes(activeMilestone.id, data.notes);
      sound.playVictory();
    } catch (err) {
      console.error(err);
      alert("Failed to generate notes: " + err.message);
    } finally {
      setIsGenerating(false);
      setGenLog("");
    }
  };

  // Pre-load from milestone if it already has studyNotes
  useEffect(() => {
    if (activeMilestone && activeMilestone.studyNotes && !notesCache[activeMilestone.id]) {
      setNotesCache(prev => ({ ...prev, [activeMilestone.id]: activeMilestone.studyNotes }));
    }
    setActiveSubtopicIdx(0);
  }, [activeMilestone]);

  const rawNotes = activeMilestone ? notesCache[activeMilestone.id] : null;
  let parsedNotes = rawNotes;
  if (typeof rawNotes === "string" && rawNotes.trim().startsWith("{")) {
    try { parsedNotes = JSON.parse(rawNotes); } catch(e) {}
  }
  
  let activeNotes = null;
  if (parsedNotes) {
    if (typeof parsedNotes === "object") {
      const subtopicKey = activeMilestone?.keyPoints?.[activeSubtopicIdx];
      // Note: the JSON format has { "notes": { "Subtopic": "..." } } or just { "Subtopic": "..." }
      const notesObj = parsedNotes.notes && typeof parsedNotes.notes === "object" ? parsedNotes.notes : parsedNotes;
      activeNotes = subtopicKey && notesObj[subtopicKey] ? notesObj[subtopicKey] : (Object.values(notesObj)[0] || null);
    } else {
      activeNotes = parsedNotes;
    }
  }

  if (isRecharging) {
    return <RechargeOverlay onComplete={() => {
      setIsRecharging(false);
      setStudyElapsedSec(0);
    }} />;
  }

  return (
    <div style={{ 
      display: "flex", 
      position: "fixed",
      top: 0, left: 0, right: 0, bottom: 0,
      zIndex: 100, // ensure it covers navigation
      background: isDarkMode ? "#030712" : "#f8fafc", 
      color: isDarkMode ? "#f8fafc" : "#0f172a", 
      fontFamily: "var(--font-primary)" 
    }}>
      {/* Left Sidebar */}
      <div style={{
        width: "300px",
        borderRight: isDarkMode ? "1px solid rgba(255,255,255,0.1)" : "1px solid #e2e8f0",
        display: "flex",
        flexDirection: "column",
        background: isDarkMode ? "#090d16" : "#ffffff",
        overflowY: "auto"
      }}>
        <div style={{ padding: "24px", borderBottom: isDarkMode ? "1px solid rgba(255,255,255,0.1)" : "1px solid #e2e8f0", display: "flex", alignItems: "center", gap: "12px" }}>
          <button onClick={onBack} style={{
            background: "transparent", border: "none", color: "var(--text-muted)", cursor: "pointer", display: "flex", alignItems: "center"
          }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          </button>
          <div>
            <h2 style={{ fontSize: "16px", fontWeight: "bold", margin: 0 }}>Note Mode</h2>
            <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>{roadmap.topic}</div>
          </div>
        </div>

        <div style={{ padding: "16px" }}>
          {allLevels.map((lvl, lIdx) => (
            <div key={lIdx} style={{ marginBottom: "24px" }}>
              <div style={{ fontSize: "12px", fontWeight: "bold", color: lvl.color || "#3b82f6", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "8px" }}>
                Level {lIdx + 1}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {lvl.milestones?.map((m) => {
                  const isActive = activeMilestone?.id === m.id;
                  return (
                    <div key={m.id} style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                      <button
                        onClick={() => setActiveMilestone(m)}
                        style={{
                          textAlign: "left",
                          padding: "12px",
                          background: isActive ? (isDarkMode ? "rgba(59, 130, 246, 0.15)" : "#eff6ff") : "transparent",
                          border: isActive ? `1px solid ${isDarkMode ? "rgba(59, 130, 246, 0.3)" : "#bfdbfe"}` : "1px solid transparent",
                          borderRadius: "8px",
                          color: isActive ? (isDarkMode ? "#60a5fa" : "#2563eb") : (isDarkMode ? "#94a3b8" : "#475569"),
                          cursor: "pointer",
                          transition: "all 0.2s",
                          fontSize: "13px",
                          fontWeight: isActive ? "700" : "500",
                          boxShadow: isActive ? "0 2px 10px rgba(59, 130, 246, 0.1)" : "none"
                        }}
                      >
                        {m.title}
                      </button>
                      
                      {/* Subtopics (Key Points) shown only for active milestone */}
                      {isActive && m.keyPoints && m.keyPoints.length > 0 && (
                        <div style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "6px",
                          padding: "8px 12px 8px 24px",
                          borderLeft: `2px solid ${isDarkMode ? "rgba(59, 130, 246, 0.3)" : "#bfdbfe"}`,
                          marginLeft: "12px",
                          marginTop: "2px",
                          marginBottom: "8px"
                        }}>
                          {m.keyPoints.map((kp, idx) => {
                            const isSubActive = activeSubtopicIdx === idx;
                            return (
                              <button
                                key={idx}
                                onClick={() => setActiveSubtopicIdx(idx)}
                                style={{
                                  background: "transparent", border: "none", textAlign: "left", cursor: "pointer",
                                  fontSize: "12px", padding: "4px 0", display: "flex", alignItems: "flex-start", gap: "6px",
                                  lineHeight: "1.4", transition: "color 0.2s",
                                  color: isSubActive ? (isDarkMode ? "#60a5fa" : "#2563eb") : (isDarkMode ? "#cbd5e1" : "#64748b"),
                                  fontWeight: isSubActive ? "bold" : "normal"
                                }}
                              >
                                <span style={{ color: isSubActive ? (isDarkMode ? "#60a5fa" : "#3b82f6") : (isDarkMode ? "#475569" : "#cbd5e1"), fontSize: "14px", marginTop: "-1px" }}>
                                  {isSubActive ? "▶" : "▹"}
                                </span>
                                <span>{kp}</span>
                                {m.completedSubtopics?.includes(kp) && (
                                  <svg style={{marginLeft: "auto"}} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={isDarkMode ? "#94a3b8" : "#475569"} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Container */}
      <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
        
        {/* Middle Area */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", position: "relative", overflow: "hidden" }}>
        
        {/* Header */}
        <div style={{
          padding: "24px 40px",
          borderBottom: isDarkMode ? "1px solid rgba(255,255,255,0.1)" : "1px solid #e2e8f0",
          display: "flex", justifyContent: "space-between", alignItems: "center",
          background: isDarkMode ? "#090d16" : "#ffffff",
        }}>
          <div>
            <h1 style={{ fontSize: "24px", fontWeight: "800", margin: "0" }}>
              {activeMilestone ? activeMilestone.title : "Select a milestone"}
            </h1>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            {/* Audio Player */}
            <audio ref={audioRef} src="/songs/song16.mp3" loop />
            <button
              onClick={() => {
                if (isPlayingAudio) {
                  audioRef.current?.pause();
                  setIsPlayingAudio(false);
                } else {
                  audioRef.current?.play().catch(e => console.error("Audio play failed:", e));
                  setIsPlayingAudio(true);
                }
              }}
              style={{
                background: isDarkMode ? "rgba(255, 255, 255, 0.05)" : "#f1f5f9",
                border: "none",
                padding: "8px 16px",
                borderRadius: "12px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                cursor: "pointer",
                color: isDarkMode ? "#fff" : "#000",
                fontSize: "14px",
                fontWeight: "bold"
              }}
            >
              {isPlayingAudio ? "⏸ Pause Song" : "▶️ Play Song"}
            </button>

            {/* Timer Widget */}
            <div style={{
              background: isDarkMode ? "rgba(255, 255, 255, 0.05)" : "#f1f5f9",
              padding: "8px 16px",
              borderRadius: "12px",
              display: "flex",
              alignItems: "center",
              gap: "12px",
            }}>
              <div>
                <div style={{ fontSize: "10px", fontWeight: "bold", letterSpacing: "1px", color: "var(--text-muted)", textTransform: "uppercase" }}>Focus</div>
                <div style={{ fontSize: "18px", fontWeight: "900", fontFamily: "monospace", color: isDarkMode ? "#fff" : "#000" }}>
                  {formatTime(studyElapsedSec)}
                </div>
              </div>
              <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: isDarkMode ? "rgba(59, 130, 246, 0.2)" : "#dbeafe", display: "flex", alignItems: "center", justifyContent: "center", color: "#3b82f6" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              </div>
            </div>

            {/* Settings Button */}
            <button 
              onClick={() => setShowImportModal(true)}
              style={{
                width: "40px", height: "40px", borderRadius: "12px", 
                background: isDarkMode ? "rgba(255, 255, 255, 0.05)" : "#f1f5f9",
                border: "none", color: "var(--text-muted)", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                transition: "all 0.2s"
              }}
              onMouseOver={(e) => e.currentTarget.style.color = isDarkMode ? "#fff" : "#000"}
              onMouseOut={(e) => e.currentTarget.style.color = "var(--text-muted)"}
              title="Import External Notes"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div style={{ 
          flex: 1, overflowY: "auto", padding: "40px", 
          paddingRight: showQuestionsPane ? "clamp(320px, calc(30% + 40px), 400px)" : "40px", 
          transition: "padding-right 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)", 
          position: "relative" 
        }}>
          {isGenerating ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", opacity: 0.7 }}>
              <div style={{ fontSize: "40px", animation: "spin 2s linear infinite", marginBottom: "16px" }}>⚙️</div>
              <div style={{ fontSize: "18px", fontWeight: "bold" }}>Synthesizing Interview Guide</div>
              <div style={{ fontSize: "14px", color: "var(--text-muted)", marginTop: "8px" }}>{genLog}</div>
            </div>
          ) : activeNotes ? (
            <div style={{ maxWidth: "800px", margin: "0 auto" }}>
              <StudyNotesContent notes={activeNotes} isDarkMode={isDarkMode} />
              
              
              {activeMilestone?.keyPoints?.[activeSubtopicIdx] && !activeMilestone.completedSubtopics?.includes(activeMilestone.keyPoints[activeSubtopicIdx]) && (
                <div style={{ marginTop: "60px", marginBottom: "40px", display: "flex", justifyContent: "center", position: "relative" }}>
                  <div style={{ position: "absolute", top: 0, left: "50%", transform: "translate(-50%, -20%)", width: "150px", height: "50px", background: "#3b82f6", filter: "blur(40px)", opacity: 0.3, zIndex: 0 }}></div>
                  <button
                    onClick={toggleSubtopicCompletion}
                    style={{
                      position: "relative", zIndex: 1,
                      padding: "14px 28px",
                      borderRadius: "16px",
                      border: isDarkMode ? "1px solid rgba(255,255,255,0.1)" : "1px solid rgba(0,0,0,0.05)",
                      background: isDarkMode ? "rgba(30, 41, 59, 0.7)" : "#ffffff",
                      backdropFilter: "blur(10px)",
                      color: isDarkMode ? "#f8fafc" : "#0f172a",
                      fontSize: "15px",
                      fontWeight: "700",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      boxShadow: "0 10px 30px -10px rgba(59, 130, 246, 0.3)",
                      transition: "all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)",
                      overflow: "hidden"
                    }}
                    onMouseOver={(e) => { e.currentTarget.style.transform = "scale(1.03) translateY(-2px)"; e.currentTarget.style.boxShadow = "0 20px 40px -10px rgba(59, 130, 246, 0.5)"; }}
                    onMouseOut={(e) => { e.currentTarget.style.transform = "scale(1) translateY(0)"; e.currentTarget.style.boxShadow = "0 10px 30px -10px rgba(59, 130, 246, 0.3)"; }}
                  >
                    <div style={{ background: "linear-gradient(135deg, #3b82f6, #8b5cf6)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="url(#blueGrad)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ WebkitTextFillColor: "initial", stroke: "#3b82f6" }}>
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </div>
                    <span style={{ background: "linear-gradient(135deg, #3b82f6, #8b5cf6)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Mark Subtopic as Finished</span>
                  </button>
                </div>
              )}

            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", color: "var(--text-muted)" }}>
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" style={{ marginBottom: "16px", opacity: 0.5 }}>
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
              <div>No interview prep guide generated yet.</div>
              <div style={{ fontSize: "14px" }}>Click Generate to create a highly-targeted interview guide for this topic.</div>
            </div>
          )}
        </div>

        {/* Floating Generate Button */}
        
        
        {/* Morphing FAB */}
        <div style={{
          position: "absolute",
          bottom: "48px",
          left: "24px",
          zIndex: 50,
        }}>
          <div
            style={{
              width: "64px",
              height: isFabExpanded ? "180px" : "64px",
              background: isGenerating ? "#334155" : (isFabExpanded ? (isDarkMode ? "#1e293b" : "#ffffff") : "linear-gradient(270deg, #ea580c, #f97316, #fb923c, #ea580c)"),
              backgroundSize: "300% 300%",
              borderRadius: isFabExpanded ? "32px" : "50%",
              border: isFabExpanded ? (isDarkMode ? "1px solid rgba(255,255,255,0.1)" : "1px solid #e2e8f0") : "none",
              boxShadow: isFabExpanded ? "0 10px 25px rgba(0,0,0,0.1)" : "0 10px 25px rgba(234, 88, 12, 0.4)",
              transition: "all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              overflow: "hidden",
              position: "relative",
              cursor: (!isFabExpanded && !isGenerating) ? "pointer" : "default",
              animation: isGenerating ? "none" : (isFabExpanded ? "none" : "liquidBlob 4s ease-in-out infinite, liquidFlow 4s ease infinite"),
            }}
            onClick={() => { if(!isGenerating && !isFabExpanded) setIsFabExpanded(true); }}
            onMouseOver={(e) => { if (!isGenerating && !isFabExpanded) { e.currentTarget.style.transform = "scale(1.15)"; } }}
            onMouseOut={(e) => { if (!isGenerating && !isFabExpanded) { e.currentTarget.style.transform = "scale(1)"; } }}
          >
            {/* Expanded Content (Icons only, Vertical) */}
            <div style={{
              position: "absolute",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "12px",
              opacity: isFabExpanded ? 1 : 0,
              pointerEvents: isFabExpanded ? "auto" : "none",
              transition: "opacity 0.3s 0.2s"
            }}>
               <button 
                 onClick={(e) => { e.stopPropagation(); setIsFabExpanded(false); handleGenerate(); }}
                 disabled={isGenerating}
                 title="Generate Notes"
                 style={{
                   width: "44px", height: "44px", borderRadius: "50%", border: "none",
                   background: isDarkMode ? "rgba(234, 88, 12, 0.15)" : "#fff7ed",
                   color: "#ea580c", cursor: isGenerating ? "not-allowed" : "pointer",
                   display: "flex", alignItems: "center", justifyContent: "center",
                   transition: "transform 0.2s, background 0.2s"
                 }}
                 onMouseOver={(e) => e.currentTarget.style.transform = "scale(1.1)"}
                 onMouseOut={(e) => e.currentTarget.style.transform = "scale(1)"}
               >
                 <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
               </button>
               <button 
                 onClick={(e) => { e.stopPropagation(); setIsFabExpanded(false); handleGenerateQuestions(); }}
                 disabled={isGenerating}
                 title="Generate Interview Questions"
                 style={{
                   width: "44px", height: "44px", borderRadius: "50%", border: "none",
                   background: isDarkMode ? "rgba(16, 185, 129, 0.15)" : "#dcfce7",
                   color: "#10b981", cursor: isGenerating ? "not-allowed" : "pointer",
                   display: "flex", alignItems: "center", justifyContent: "center",
                   transition: "transform 0.2s, background 0.2s"
                 }}
                 onMouseOver={(e) => e.currentTarget.style.transform = "scale(1.1)"}
                 onMouseOut={(e) => e.currentTarget.style.transform = "scale(1)"}
               >
                 <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle></svg>
               </button>
               <div style={{ height: "1px", width: "32px", background: isDarkMode ? "rgba(255,255,255,0.1)" : "#e2e8f0", margin: "0" }}></div>
               <button onClick={(e) => { e.stopPropagation(); setIsFabExpanded(false); }} style={{ background: "transparent", border: "none", color: "var(--text-muted)", cursor: "pointer", marginTop: "2px" }}>✕</button>
            </div>

            {/* Collapsed Content */}
            <div 
              style={{
                position: "absolute",
                display: "flex", alignItems: "center", justifyContent: "center",
                opacity: isFabExpanded ? 0 : 1,
                pointerEvents: isFabExpanded ? "none" : "auto",
                transition: "opacity 0.2s",
                color: "#fff"
              }}
            >
              {isGenerating ? (
                <span style={{ animation: "spin 1s linear infinite", fontSize: "24px" }}>⚙️</span>
              ) : (
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.2))" }}>
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                </svg>
              )}
            </div>
          </div>
        </div>
        <style>{`
          @keyframes liquidBlob {
            0%, 100% { border-radius: 60% 40% 30% 70% / 60% 30% 70% 40%; }
            50% { border-radius: 30% 60% 70% 40% / 50% 60% 30% 60%; }
          }
          @keyframes liquidFlow {
            0% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }
          @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `}</style>
      </div> {/* End of Middle Area */}

        {/* Right Pane for Q&A */}
        <div style={{
             position: "fixed",
             right: showQuestionsPane ? "0" : "-600px",
             top: "0",
             bottom: "0",
             width: "30%", 
             minWidth: "320px", 
             maxWidth: "420px",
             background: isDarkMode ? "rgba(15, 23, 42, 0.85)" : "linear-gradient(145deg, rgba(248,250,252,0.95), rgba(241,245,249,0.95))",
             backdropFilter: "blur(24px)",
             WebkitBackdropFilter: "blur(24px)",
             display: "flex", flexDirection: "column",
             boxShadow: showQuestionsPane ? (isDarkMode ? "-20px 0 50px rgba(0,0,0,0.5)" : "-20px 0 60px rgba(15,23,42,0.08)") : "none",
             borderRadius: "24px 0 0 0",
             border: isDarkMode ? "1px solid rgba(255,255,255,0.1)" : "1px solid rgba(226, 232, 240, 0.8)",
             zIndex: 100,
             overflow: "hidden",
             transition: "right 0.4s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.4s"
          }}>
             {/* Header */}
             <div style={{ padding: "24px", borderBottom: isDarkMode ? "1px solid rgba(255,255,255,0.1)" : "1px solid rgba(0,0,0,0.05)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
               <div>
                 <h3 style={{ margin: 0, fontSize: "18px", fontWeight: "900", color: isDarkMode ? "#fff" : "#0f172a" }}>Interview Practice</h3>
                 <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "4px" }}>{activeMilestone?.keyPoints?.[activeSubtopicIdx]}</div>
               </div>
               <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                 {currentQuestions.length > 0 && (
                   <button 
                     onClick={() => {
                       navigator.clipboard.writeText(JSON.stringify({ questions: currentQuestions }, null, 2));
                       const btn = document.getElementById("copy-json-btn");
                       if(btn) {
                         const oldText = btn.innerText;
                         btn.innerText = "Copied!";
                         setTimeout(() => btn.innerText = oldText, 2000);
                       }
                     }}
                     id="copy-json-btn"
                     style={{
                       background: isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.05)", color: "var(--text-muted)", border: "none", borderRadius: "6px",
                       padding: "6px 12px", fontSize: "12px", fontWeight: "bold", cursor: "pointer", transition: "background 0.2s"
                     }}
                     onMouseOver={(e) => e.currentTarget.style.background = isDarkMode ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.1)"}
                     onMouseOut={(e) => e.currentTarget.style.background = isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.05)"}
                   >
                     Copy JSON
                   </button>
                 )}
                 <button onClick={() => setShowQuestionsPane(false)} style={{ background: "transparent", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "20px" }}>✕</button>
               </div>
             </div>
             
             {/* Body */}
             <div style={{ flex: 1, overflowY: "auto", padding: "32px 24px" }}>
               {currentQuestions.length > 0 && currentQuestions[activeQuestionIdx] ? (
                 <div>
                   <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                     <div style={{ fontSize: "12px", color: "#3b82f6", fontWeight: "bold", textTransform: "uppercase", background: "rgba(59, 130, 246, 0.1)", padding: "4px 10px", borderRadius: "12px" }}>
                       Question {activeQuestionIdx + 1} of {currentQuestions.length}
                     </div>
                     <div style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "bold" }}>
                       {currentQuestions[activeQuestionIdx].difficulty || "Medium"} • {currentQuestions[activeQuestionIdx].type === 'practical' ? 'Coding' : 'Theory'}
                     </div>
                   </div>
                   
                   <MemoizedQuestionHTML htmlContent={activeQuestionHtml} isDarkMode={isDarkMode} />
                   
                   <div style={{ fontSize: "14px", color: isDarkMode ? "#94a3b8" : "#334155", background: isDarkMode ? "rgba(255,255,255,0.05)" : "rgba(59, 130, 246, 0.05)", padding: "16px", borderRadius: "12px", marginBottom: "24px", fontStyle: "italic", borderLeft: "4px solid #3b82f6", userSelect: "text" }}>
                     💡 {currentQuestions[activeQuestionIdx].guidance}
                   </div>

                   <textarea
                     value={userAnswers[currentQuestions[activeQuestionIdx].id] || ""}
                     onChange={(e) => setUserAnswers({ ...userAnswers, [currentQuestions[activeQuestionIdx].id]: e.target.value })}
                     placeholder="Type your answer here..."
                     style={{
                       width: "100%", height: "200px",
                       background: isDarkMode ? "rgba(0,0,0,0.2)" : "#ffffff",
                       color: isDarkMode ? "#f8fafc" : "#0f172a",
                       border: isDarkMode ? "1px solid rgba(255,255,255,0.1)" : "1px solid #cbd5e1",
                       borderRadius: "16px", padding: "20px",
                       fontFamily: "var(--font-primary)", fontSize: "15px",
                       lineHeight: "1.5",
                       resize: "none", marginBottom: "32px",
                       boxShadow: "inset 0 2px 4px rgba(0,0,0,0.02)",
                       outline: "none",
                       transition: "border 0.2s"
                     }}
                     onFocus={(e) => e.target.style.border = "1px solid #3b82f6"}
                     onBlur={(e) => e.target.style.border = isDarkMode ? "1px solid rgba(255,255,255,0.1)" : "1px solid #cbd5e1"}
                   />
                   
                   <div style={{ display: "flex", gap: "16px" }}>
                     <button
                       onClick={() => {
                         if (activeQuestionIdx > 0) setActiveQuestionIdx(prev => prev - 1);
                       }}
                       style={{
                         flex: 1, padding: "14px", borderRadius: "12px", border: "1px solid " + (isDarkMode ? "rgba(255,255,255,0.1)" : "#cbd5e1"),
                         background: "transparent", color: "var(--text-muted)", cursor: activeQuestionIdx > 0 ? "pointer" : "not-allowed", fontWeight: "bold", fontSize: "15px",
                         transition: "all 0.2s", opacity: activeQuestionIdx > 0 ? 1 : 0.5
                       }}
                       disabled={activeQuestionIdx === 0}
                       onMouseOver={(e) => { if (activeQuestionIdx > 0) e.currentTarget.style.background = isDarkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)" }}
                       onMouseOut={(e) => e.currentTarget.style.background = "transparent"}
                     >
                       Back
                     </button>
                     <button
                       onClick={() => {
                         if (activeQuestionIdx < currentQuestions.length - 1) setActiveQuestionIdx(prev => prev + 1);
                         else alert("You've reached the end of the practice questions!");
                       }}
                       style={{
                         flex: 1, padding: "14px", borderRadius: "12px", border: "1px solid " + (isDarkMode ? "rgba(255,255,255,0.1)" : "#cbd5e1"),
                         background: "transparent", color: "var(--text-muted)", cursor: "pointer", fontWeight: "bold", fontSize: "15px",
                         transition: "all 0.2s"
                       }}
                       onMouseOver={(e) => e.currentTarget.style.background = isDarkMode ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"}
                       onMouseOut={(e) => e.currentTarget.style.background = "transparent"}
                     >
                       Skip
                     </button>
                     <button
                       onClick={() => {
                         // Save progress / continue
                         if (activeQuestionIdx < currentQuestions.length - 1) setActiveQuestionIdx(prev => prev + 1);
                         else {
                            alert("Practice complete! Awesome job.");
                            setShowQuestionsPane(false);
                         }
                       }}
                       style={{
                         flex: 2, padding: "14px", borderRadius: "12px", border: "none",
                         background: "#3b82f6", color: "#fff", cursor: "pointer", fontWeight: "bold", fontSize: "15px",
                         boxShadow: "0 4px 15px rgba(59, 130, 246, 0.4)", transition: "transform 0.2s"
                       }}
                       onMouseOver={(e) => e.currentTarget.style.transform = "scale(1.02)"}
                       onMouseOut={(e) => e.currentTarget.style.transform = "scale(1)"}
                     >
                       {activeQuestionIdx < currentQuestions.length - 1 ? "Save & Continue" : "Finish Practice"}
                     </button>
                   </div>
                 </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", color: "var(--text-muted)", textAlign: "center" }}>
                   {isGeneratingQuestions ? (
                     <div style={{ animation: "spin 1s linear infinite", fontSize: "32px", marginBottom: "16px" }}>⚙️</div>
                   ) : (
                     <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginBottom: "16px", opacity: 0.5 }}><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle></svg>
                   )}
                   <p style={{ margin: "0 0 8px 0", fontWeight: "bold", color: isDarkMode ? "#f8fafc" : "#0f172a" }}>
                     {isGeneratingQuestions ? "Analyzing topic..." : "No questions generated yet"}
                   </p>
                   <p style={{ margin: 0, fontSize: "14px", maxWidth: "250px" }}>
                     {isGeneratingQuestions ? "We're crafting the perfect interview questions for you." : "Use the orange action menu on the left to generate interview questions for this subtopic."}
                   </p>
                 </div>
               )}
             </div>
          </div>
        {/* Right Edge Hover Trigger */}
        <div 
          onMouseEnter={() => setShowQuestionsPane(true)}
          style={{
            position: "fixed",
            right: 0,
            bottom: "24px",
            width: showQuestionsPane ? "0" : "12px",
            height: "55vh",
            background: isDarkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)",
            borderTopLeftRadius: "12px",
            borderBottomLeftRadius: "12px",
            cursor: "pointer",
            transition: "width 0.2s 0.2s",
            zIndex: 99,
            display: "flex", alignItems: "center", justifyContent: "center"
          }}
        >
          {!showQuestionsPane && <div style={{ width: "3px", height: "30px", background: "var(--text-muted)", borderRadius: "2px", opacity: 0.5 }} />}
        </div>
        
        {showImportModal && (() => {
          const aiPrompt = `I am preparing for an interview. Please generate an interview-focused preparation guide for the topic: "${activeMilestone?.title || ''}".\nThe guide MUST cover the following subtopics:\n${activeMilestone?.keyPoints ? activeMilestone.keyPoints.map(kp => '- ' + kp).join('\n') : ''}\n\nFeel free to structure the markdown for each subtopic naturally. Write clearly, explain the concepts, provide code examples, and include high-yield interview questions where relevant. Don't feel boxed into a rigid template—just teach me what I need to know to pass the interview.\n\nCRITICAL: Your response MUST be ONLY a raw, valid JSON object containing a single key "notes" which is an object mapping EACH subtopic EXACTLY to its markdown string.\nEscape all newlines with \\n. Do not wrap in markdown blocks like \`\`\`json.\nExample Output:\n{\n  "notes": {\n    "${activeMilestone?.keyPoints?.[0] || 'Subtopic 1'}": "# ${activeMilestone?.keyPoints?.[0] || 'Subtopic 1'}\\n\\nHere is a natural explanation...\\n\\n\`\`\`javascript\\nconst example = true;\\n\`\`\`\\n\\n**Interview Question:** ...",\n    "${activeMilestone?.keyPoints?.[1] || 'Subtopic 2'}": "# ${activeMilestone?.keyPoints?.[1] || 'Subtopic 2'}\\n\\n..."\n  }\n}`;
          return (
          <div style={{
            position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
            background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)",
            zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center"
          }}>
            <div style={{
              background: isDarkMode ? "#0f172a" : "#ffffff",
              border: isDarkMode ? "1px solid rgba(255,255,255,0.1)" : "1px solid #e2e8f0",
              borderRadius: "16px",
              padding: "32px",
              width: "600px",
              maxWidth: "90vw",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)"
            }}>
              <h2 style={{ margin: "0 0 16px 0", fontSize: "20px" }}>Generate with External AI</h2>
              
              <div style={{ marginBottom: "16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                  <div style={{ fontSize: "14px", fontWeight: "bold", color: isDarkMode ? "#cbd5e1" : "#1e293b" }}>1. Copy this Prompt</div>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(aiPrompt);
                    }}
                    style={{ background: "#3b82f6", color: "#fff", border: "none", borderRadius: "6px", padding: "4px 12px", fontSize: "12px", cursor: "pointer", fontWeight: "bold" }}
                  >
                    Copy Prompt
                  </button>
                </div>
                <div style={{ 
                  background: isDarkMode ? "#1e293b" : "#f1f5f9", padding: "12px", borderRadius: "8px",
                  fontFamily: "monospace", fontSize: "12px", color: isDarkMode ? "#94a3b8" : "#475569",
                  whiteSpace: "pre-wrap", maxHeight: "120px", overflowY: "auto"
                }}>
                  {aiPrompt}
                </div>
              </div>

              <div style={{ fontSize: "14px", fontWeight: "bold", color: isDarkMode ? "#cbd5e1" : "#1e293b", marginBottom: "8px" }}>2. Paste JSON Response</div>
              <textarea
                value={importJson}
                onChange={(e) => setImportJson(e.target.value)}
                placeholder='{ "notes": "..." }'
                style={{
                  width: "100%", height: "160px",
                  background: isDarkMode ? "#020617" : "#fff",
                  color: isDarkMode ? "#fff" : "#000",
                  border: isDarkMode ? "1px solid rgba(255,255,255,0.1)" : "1px solid #cbd5e1",
                  borderRadius: "8px", padding: "16px",
                  fontFamily: "monospace", fontSize: "14px",
                  resize: "vertical", marginBottom: "16px"
                }}
              />
              
              {importError && (
                <div style={{ color: "#ef4444", fontSize: "14px", marginBottom: "16px", background: "rgba(239, 68, 68, 0.1)", padding: "12px", borderRadius: "8px" }}>
                  {importError}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px" }}>
                <button
                  onClick={() => { setShowImportModal(false); setImportError(""); }}
                  style={{
                    padding: "10px 20px", borderRadius: "8px", border: "none",
                    background: "transparent", color: "var(--text-muted)",
                    cursor: "pointer", fontWeight: "bold"
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleImportNotes}
                  style={{
                    padding: "10px 24px", borderRadius: "8px", border: "none",
                    background: "#3b82f6", color: "#fff",
                    cursor: "pointer", fontWeight: "bold"
                  }}
                >
                  Import Notes
                </button>
              </div>
            </div>
          </div>
          );
        })()}
      </div>
    </div>
  );
}
