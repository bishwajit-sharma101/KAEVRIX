"use client";

import React, { useState, useEffect, memo } from "react";
import { fetchWithJobPolling } from "../../utils/asyncJob";
import * as sound from "../../utils/audio";
import { parseMarkdownToHTML } from "../../utils/markdown";
import { trackTelemetry } from "../../utils/telemetry.js";
import BossBattleModal from "./BossBattleModal";
import CanvasRuneLoader from "../Shared/CanvasRuneLoader";
import { getBackendUrl } from "../../services/apiClient";

// Extracted Subcomponents & Layout Helpers
import {
  getStatusConfig,
  LEVEL_META,
  MINIMAL_TOPIC_EXAMPLE,
  DETAILED_TOPIC_EXAMPLE,
  getConstellationLayoutMobile,
  getConstellationLayoutDesktop,
  MilestoneNode,
  MilestoneNodeTimeline,
} from "./components/MilestoneNodes";
import { FullscreenNotesReader } from "./components/FullscreenNotesReader";
import { MilestoneDetailPanel } from "./components/MilestoneDetailPanel";
import { SoloLearningModal } from "./components/SoloLearningModal";
import { StudyNotesContent } from "./components/StudyNotesContent";

const BACKEND_URL = getBackendUrl();

export default function PathfinderRoadmap({ roadmap: initialRoadmap, username, onSearchDuel, onReset, onStartSoloStudy, isDarkMode, featureGates = {}, setLockedFeatureAlert, setStatus, practiceContext, setPracticeContext, onNoteMode }) {
  const storageKey = `kaevrix_roadmap_progress_${username}`;

  const [showJsonModal, setShowJsonModal] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  const [addTopicModalLevel, setAddTopicModalLevel] = useState(null);
  const [customTopicJsonInput, setCustomTopicJsonInput] = useState("");
  const [addTopicError, setAddTopicError] = useState("");

  const [showAdvancedSettingsModal, setShowAdvancedSettingsModal] = useState(false);
  const [advancedSelectedLevel, setAdvancedSelectedLevel] = useState("level1");
  const [advancedTab, setAdvancedTab] = useState("add"); // "add" or "edit"
  const [editingMilestoneId, setEditingMilestoneId] = useState("");
  const [isCreatingNewTopic, setIsCreatingNewTopic] = useState(true);

  const getExistingLevels = () => {
    if (!roadmap) return [];
    const levelKeys = ["level1", "level2", "level3", "level4", "level5", "level6", "level7", "level8", "level9", "level10", "level11", "level12"];
    const colors = ["#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#ef4444", "#0ea5e9", "#14b8a6", "#84cc16", "#eab308", "#f43f5e", "#06b6d4", "#a855f7"];
    const result = [];
    for (let i = 0; i < levelKeys.length; i++) {
      const k = levelKeys[i];
      const data = roadmap[k];
      if (data && (k === "level1" || (data.milestones && data.milestones.length > 0))) {
        result.push({
          key: k,
          num: i + 1,
          color: colors[i],
          title: data.title || LEVEL_META[i + 1]?.label || `Level ${i + 1}`,
          milestones: data.milestones || []
        });
      }
    }
    return result;
  };

  const [editorMode, setEditorMode] = useState("json"); // Only JSON now
  const [formTitle, setFormTitle] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formMinutes, setFormMinutes] = useState(45);
  const [formXp, setFormXp] = useState(50);
  const [formSearchQuery, setFormSearchQuery] = useState("");
  const [formKeyPoints, setFormKeyPoints] = useState("");
  const [formStatus, setFormStatus] = useState("locked");

  const syncFormToJson = (title, desc, min, xp, query, kp, status) => {
    const kpArr = kp ? kp.split("\n").map(s => s.replace(/^[-•*]\s*/, "").trim()).filter(Boolean) : [];
    const jsonObj = {
      title: title || "",
      description: desc || "",
      searchQuery: query || "",
      estimatedMinutes: Number(min) || 45,
      xpReward: Number(xp) || 50,
      status: status || "locked",
      keyPoints: kpArr
    };
    setCustomTopicJsonInput(JSON.stringify(jsonObj, null, 2));
  };

  const populateFormFromObject = (obj) => {
    if (!obj) {
      setFormTitle("");
      setFormDescription("");
      setFormMinutes(45);
      setFormXp(50);
      setFormSearchQuery("");
      setFormKeyPoints("");
      setFormStatus("locked");
      setCustomTopicJsonInput("");
      return;
    }
    if (typeof obj === "string") {
      const stringObj = {
        title: obj,
        description: `Learn ${obj} through interactive study and practice.`,
        searchQuery: obj,
        estimatedMinutes: 45,
        xpReward: 50,
        status: "locked",
        keyPoints: []
      };
      setFormTitle(obj);
      setFormDescription(stringObj.description);
      setFormMinutes(45);
      setFormXp(50);
      setFormSearchQuery(obj);
      setFormKeyPoints("");
      setFormStatus("locked");
      setCustomTopicJsonInput(JSON.stringify(stringObj, null, 2));
      return;
    }
    const resolvedTitle = obj.title || obj.topic || obj.topicTitle || obj.topicName || obj.label || obj.name || obj.concept || "";
    setFormTitle(resolvedTitle);
    setFormDescription(obj.description || obj.overview || "");
    setFormMinutes(obj.estimatedMinutes || 45);
    setFormXp(obj.xpReward || 50);
    setFormSearchQuery(obj.searchQuery || resolvedTitle || "");
    setFormKeyPoints(Array.isArray(obj.keyPoints) ? obj.keyPoints.join("\n") : "");
    setFormStatus(obj.status || "locked");

    const fullObj = {
      title: resolvedTitle,
      description: obj.description || obj.overview || "",
      searchQuery: obj.searchQuery || resolvedTitle || "",
      estimatedMinutes: obj.estimatedMinutes || 45,
      xpReward: obj.xpReward || 50,
      status: obj.status || "locked",
      keyPoints: obj.keyPoints || [],
      ...obj
    };
    setCustomTopicJsonInput(JSON.stringify(fullObj, null, 2));
  };

  const handleAddCustomTopic = (e, overrideLevelKey) => {
    if (e) e.preventDefault();
    setAddTopicError("");

    const targetKey = overrideLevelKey || addTopicModalLevel || advancedSelectedLevel || "level1";
    let jsonStr = customTopicJsonInput.trim();

    if (!jsonStr) {
      setAddTopicError("Please paste or enter a valid JSON payload.");
      return;
    }

    let parsed;
    try {
      parsed = JSON.parse(jsonStr);
    } catch (err) {
      setAddTopicError(`Invalid JSON syntax: ${err.message}`);
      return;
    }

    let itemsToAdd = [];
    let levelMetaUpdate = {};
    let isFullLevelPayload = false;

    if (Array.isArray(parsed)) {
      itemsToAdd = parsed;
    } else if (parsed && typeof parsed === "object") {
      if (Array.isArray(parsed.milestones)) {
        isFullLevelPayload = true;
        itemsToAdd = parsed.milestones;
        if (parsed.title) levelMetaUpdate.title = parsed.title;
        if (parsed.subtitle) levelMetaUpdate.subtitle = parsed.subtitle;
        if (parsed.color) levelMetaUpdate.color = parsed.color;
      } else {
        itemsToAdd = [parsed];
      }
    }

    if (itemsToAdd.length === 0) {
      setAddTopicError("No valid topic milestones found in the JSON payload.");
      return;
    }

    for (let i = 0; i < itemsToAdd.length; i++) {
      const item = itemsToAdd[i];
      if (!item || typeof item !== "object") {
        setAddTopicError(`Item ${i + 1} is not a valid JSON object.`);
        return;
      }
      const itemTitle = item.title || item.topic || item.topicTitle || item.topicName || item.label || item.name || item.concept;
      if (!itemTitle || typeof itemTitle !== "string" || !itemTitle.trim()) {
        setAddTopicError(`Item ${i + 1} must have a non-empty "title" string property.`);
        return;
      }
    }

    setRoadmap(prev => {
      if (!prev) return prev;
      const next = JSON.parse(JSON.stringify(prev));
      let targetLevel = next[targetKey];
      if (!targetLevel) {
        targetLevel = { title: `Level ${targetKey.replace("level", "")}`, milestones: [] };
        next[targetKey] = targetLevel;
      }

      if (levelMetaUpdate.title) targetLevel.title = levelMetaUpdate.title;
      if (levelMetaUpdate.subtitle) targetLevel.subtitle = levelMetaUpdate.subtitle;
      if (levelMetaUpdate.color) targetLevel.color = levelMetaUpdate.color;

      // If full level payload is pasted, replace old dummy milestones completely!
      if (isFullLevelPayload) {
        targetLevel.milestones = [];
      } else if (!targetLevel.milestones) {
        targetLevel.milestones = [];
      }

      itemsToAdd.forEach((item, idx) => {
        const itemTitle = (item.title || item.topic || item.topicTitle || item.topicName || item.label || item.name || item.concept || "").trim();
        const milestoneId = item.id || `ms-${targetKey}-${Date.now()}-${idx}`;
        const milestoneItem = {
          id: milestoneId,
          title: itemTitle,
          description: item.description || `Learn ${itemTitle} through interactive study and practice.`,
          searchQuery: item.searchQuery || `${prev.topic || ''} ${itemTitle}`,
          estimatedMinutes: Number(item.estimatedMinutes) || 45,
          status: item.status || (idx === 0 ? "unlocked" : "locked"),
          xpReward: Number(item.xpReward) || 50,
          keyPoints: Array.isArray(item.keyPoints) && item.keyPoints.length > 0 
            ? item.keyPoints 
            : [`Understand ${itemTitle} concepts`, `Practice real-world scenarios`],
          studyNotes: item.studyNotes || `# ${itemTitle}\n\n${item.description || "Custom study notes for this topic."}`,
          isRevision: !!item.isRevision,
          isEncrypted: false,
          ...(item.adaptiveLesson ? { adaptiveLesson: item.adaptiveLesson } : {})
        };
        targetLevel.milestones.push(milestoneItem);
      });

      // Persist to localStorage immediately
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch (_) {}

      return next;
    });

    sound.playLevelUp();
    setAddTopicModalLevel(null);
    setShowAdvancedSettingsModal(false);
    setEditingMilestoneId("");
    populateFormFromObject(null);
  };

  const handleUpdateExistingTopic = (e) => {
    if (e) e.preventDefault();
    setAddTopicError("");

    let jsonStr = customTopicJsonInput.trim();
    if (!jsonStr) {
      setAddTopicError("JSON input cannot be empty.");
      return;
    }

    let parsed;
    try {
      parsed = JSON.parse(jsonStr);
    } catch (err) {
      setAddTopicError(`Invalid JSON syntax: ${err.message}`);
      return;
    }

    // If user pasted a full level object or array of topics, delegate to handleAddCustomTopic!
    if (Array.isArray(parsed) || (parsed && typeof parsed === "object" && Array.isArray(parsed.milestones))) {
      return handleAddCustomTopic(e, advancedSelectedLevel);
    }

    if (!parsed || typeof parsed !== "object") {
      setAddTopicError("Updated topic JSON must be a single JSON object.");
      return;
    }

    const itemTitle = (parsed.title || parsed.topic || parsed.topicTitle || parsed.topicName || parsed.label || parsed.name || parsed.concept || "").trim();
    if (!itemTitle) {
      setAddTopicError("Topic object must have a non-empty 'title'.");
      return;
    }

    setRoadmap(prev => {
      if (!prev) return prev;
      const next = JSON.parse(JSON.stringify(prev));
      const targetLevel = next[advancedSelectedLevel];
      if (!targetLevel || !targetLevel.milestones) return prev;

      const idx = targetLevel.milestones.findIndex(m => m.id === editingMilestoneId);
      if (idx !== -1) {
        targetLevel.milestones[idx] = {
          ...targetLevel.milestones[idx],
          ...parsed,
          title: itemTitle,
          id: editingMilestoneId,
          isEncrypted: false
        };
        if (selectedMilestone && selectedMilestone.id === editingMilestoneId) {
          setSelectedMilestone({ ...targetLevel.milestones[idx] });
        }
      }

      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch (_) {}

      return next;
    });

    sound.playCorrect();
    setShowAdvancedSettingsModal(false);
    setAddTopicModalLevel(null);
    setEditingMilestoneId("");
    populateFormFromObject(null);
  };

  const handleDeleteExistingTopic = () => {
    if (!editingMilestoneId) return;
    if (!window.confirm("Are you sure you want to delete this topic from the level?")) return;
    setRoadmap(prev => {
      if (!prev) return prev;
      const next = JSON.parse(JSON.stringify(prev));
      const ms = next[advancedSelectedLevel]?.milestones || [];
      next[advancedSelectedLevel].milestones = ms.filter(m => m.id !== editingMilestoneId);
      return next;
    });
    sound.playClockTick();
    setEditingMilestoneId("");
    populateFormFromObject(null);
  };

  const handleAddNewLevel = () => {
    const existingLevels = getExistingLevels();
    let nextNum = existingLevels.length > 0 ? Math.max(...existingLevels.map(l => l.num)) + 1 : 1;
    
    if (nextNum > 12) {
      nextNum = -1;
      for (let i = 1; i <= 12; i++) {
        if (!existingLevels.some(l => l.num === i)) {
          nextNum = i;
          break;
        }
      }
    }
    
    if (nextNum === -1 || nextNum > 12) {
      setAddTopicError("Maximum level limit reached (Level 12).");
      return;
    }
    
    const nextKey = `level${nextNum}`;
    setRoadmap(prev => {
      if (!prev) return prev;
      const next = JSON.parse(JSON.stringify(prev));
      if (!next[nextKey]) {
        next[nextKey] = {
          title: LEVEL_META[nextNum]?.label || `Level ${nextNum}`,
          milestones: []
        };
      }
      return next;
    });
    setAdvancedSelectedLevel(nextKey);
    setIsCreatingNewTopic(true);
    setEditingMilestoneId("");
    populateFormFromObject(null);
    setAddTopicError("");
    sound.playLevelUp();
  };

  const [roadmap, setRoadmap] = useState(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try { return JSON.parse(saved); } catch { return initialRoadmap; }
    }
    return initialRoadmap;
  });

  const [selectedMilestone, setSelectedMilestone] = useState(() => {
    if (typeof window === "undefined") return null;
    try {
      const saved = sessionStorage.getItem("kaevrix_selected_milestone");
      return saved ? JSON.parse(saved) : null;
    } catch (_) { return null; }
  });
  const [expandedLevel, setExpandedLevel] = useState(() => {
    if (typeof window === "undefined") return 1;
    const saved = sessionStorage.getItem("kaevrix_expanded_level");
    return saved ? Number(saved) : 1;
  });
  const [viewingNotes, setViewingNotes] = useState(() => {
    if (typeof window === "undefined") return false;
    return sessionStorage.getItem("kaevrix_viewing_notes") === "true";
  });
  const [activeVideo, setActiveVideo] = useState(() => {
    if (typeof window === "undefined") return null;
    try {
      const saved = sessionStorage.getItem("kaevrix_active_video");
      return saved ? JSON.parse(saved) : null;
    } catch (_) { return null; }
  });
  const [bossBattleMilestone, setBossBattleMilestone] = useState(null);

  useEffect(() => {
    if (selectedMilestone) {
      sessionStorage.setItem("kaevrix_selected_milestone", JSON.stringify(selectedMilestone));
    } else {
      sessionStorage.removeItem("kaevrix_selected_milestone");
    }
  }, [selectedMilestone]);

  useEffect(() => {
    sessionStorage.setItem("kaevrix_expanded_level", expandedLevel);
  }, [expandedLevel]);

  useEffect(() => {
    sessionStorage.setItem("kaevrix_viewing_notes", viewingNotes ? "true" : "false");
  }, [viewingNotes]);

  useEffect(() => {
    if (activeVideo) {
      sessionStorage.setItem("kaevrix_active_video", JSON.stringify(activeVideo));
    } else {
      sessionStorage.removeItem("kaevrix_active_video");
    }
  }, [activeVideo]);

  useEffect(() => {
    if (roadmap) {
      trackTelemetry({
        eventType: "ROADMAP_VIEWED",
        roadmapId: roadmap._id || roadmap.id,
        topic: roadmap.topic
      });
    }
  }, [roadmap]);

  const [isMobileView, setIsMobileView] = useState(false);
  useEffect(() => {
    const handleResize = () => {
      setIsMobileView(window.innerWidth <= 768);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  
  const [decryptingLevel, setDecryptingLevel] = useState(null);
  const [decryptError, setDecryptError] = useState(null);

  const handleDecryptLevel = async (levelNum) => {
    if (decryptingLevel) return;
    setDecryptingLevel(levelNum);
    setDecryptError(null);
    try {
      sound.playClockTick();
      
      // Build context of previously completed levels
      const prevContext = [];
      if (levelNum > 1 && roadmap.level1) {
        prevContext.push(...roadmap.level1.milestones.map(m => m.title));
      }
      if (levelNum > 2 && roadmap.level2) {
        prevContext.push(...roadmap.level2.milestones.map(m => m.title));
      }

      const res = await fetchWithJobPolling(`${BACKEND_URL}/api/pathfinder/generate-level`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("kaevrix_token")}`
        },
        body: JSON.stringify({
          topic: roadmap.topic,
          level: levelNum,
          previousContext: prevContext.join(", ")
        })
      });

      if (!res.ok) {
        throw new Error("Failed to decrypt level. Neural link unstable.");
      }

      const data = await res.json();
      
      setRoadmap(prev => {
        const next = JSON.parse(JSON.stringify(prev));
        next[`level${levelNum}`].milestones = data.milestones;
        return next;
      });
      
      sound.playLevelUp();
    } catch (err) {
      console.error("[Decrypt] Error:", err);
      setDecryptError(err.message);
      sound.playError();
    } finally {
      setDecryptingLevel(null);
    }
  };

  const saveStudyNotes = (milestoneId, notesText) => {
    setRoadmap(prev => {
      const next = JSON.parse(JSON.stringify(prev));
      const levelsList = ["level1", "level2", "level3", "level4", "level5", "level6", "level7", "level8", "level9", "level10", "level11", "level12"];
      for (const lk of levelsList) {
        const ms = next[lk]?.milestones || [];
        for (let i = 0; i < ms.length; i++) {
          if (ms[i].id === milestoneId) {
            ms[i].studyNotes = notesText;
            break;
          }
        }
      }
      return next;
    });
  };

  const updateMilestoneData = (milestoneId, updates) => {
    setRoadmap(prev => {
      const next = JSON.parse(JSON.stringify(prev));
      const levelsList = ["level1", "level2", "level3", "level4", "level5", "level6", "level7", "level8", "level9", "level10", "level11", "level12"];
      for (const lk of levelsList) {
        const ms = next[lk]?.milestones || [];
        for (let i = 0; i < ms.length; i++) {
          if (ms[i].id === milestoneId) {
            Object.assign(ms[i], updates);
            // also update selectedMilestone if it's the one currently open
            if (selectedMilestone && selectedMilestone.id === milestoneId) {
              setSelectedMilestone(prevSelected => ({ ...prevSelected, ...updates }));
            }
            break;
          }
        }
      }
      return next;
    });
  };

  // Sync to localStorage whenever roadmap changes
  useEffect(() => {
    if (roadmap) {
      localStorage.setItem(storageKey, JSON.stringify(roadmap));
    }
  }, [roadmap, storageKey]);

  // Update roadmap with new initial if parent changes it
  useEffect(() => {
    if (initialRoadmap) {
      setRoadmap(initialRoadmap);
    }
  }, [initialRoadmap]);

  const getAllMilestones = () => { const ms = []; for (let i = 1; i <= 12; i++) { if (roadmap?.[`level${i}`]?.milestones) { ms.push(...roadmap[`level${i}`].milestones); } } return ms; };

  const completedCount = getAllMilestones().filter(m => m.status === "completed").length;
  const totalCount = getAllMilestones().length;
  const totalXpEarned = getAllMilestones().filter(m => m.status === "completed").reduce((s, m) => s + (m.xpReward || 0), 0);

  const markComplete = (milestone) => {
    sound.playCorrect();
    trackTelemetry({
      eventType: "ROADMAP_NODE_COMPLETED",
      roadmapId: roadmap?._id || roadmap?.id,
      topic: roadmap?.topic,
      metadata: {
        milestoneId: milestone.id,
        milestoneTitle: milestone.title
      }
    });
    setRoadmap(prev => {
      const next = JSON.parse(JSON.stringify(prev));
      const allLevels = ["level1", "level2", "level3", "level4", "level5", "level6", "level7", "level8", "level9", "level10", "level11", "level12"];

      let found = false;
      let nextUnlocked = false;

      for (const lk of allLevels) {
        const ms = next[lk]?.milestones || [];
        for (let i = 0; i < ms.length; i++) {
          if (ms[i].id === milestone.id) {
            ms[i].status = "completed";
            found = true;
            if (i + 1 < ms.length && ms[i + 1].status === "locked") {
              ms[i + 1].status = "unlocked";
              nextUnlocked = true;
            }
          }
        }

        if (found && !nextUnlocked) {
          const allDone = ms.every(m => m.status === "completed");
          if (allDone) {
            const nextLevelIdx = allLevels.indexOf(lk) + 1;
            if (nextLevelIdx < allLevels.length) {
              const nextMs = next[allLevels[nextLevelIdx]]?.milestones;
              if (nextMs?.[0]) {
                nextMs[0].status = "unlocked";
                setExpandedLevel(nextLevelIdx + 1);
              }
            }
          }
          break;
        }
      }

      return next;
    });
  };

  const handleBossVictory = (m, xpEarned) => {
    fetch(`${BACKEND_URL}/api/solo-xp`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${localStorage.getItem("kaevrix_token")}`
      },
      body: JSON.stringify({
        username,
        xpEarned,
        videoTitle: `Milestone Boss Defeated: ${m.title}`
      })
    }).catch(err => console.error("XP Award Error:", err));

    markComplete(m);
  };

  const getLevelData = (levelKey, levelNum) => {
    const data = roadmap?.[levelKey];
    if (!data) return null;
    const milestones = data.milestones || [];
    const completedInLevel = milestones.filter(m => m.status === "completed").length;
    const isLevelUnlocked = milestones.some(m => m.status !== "locked");
    return { ...data, milestones, completedInLevel, isLevelUnlocked, levelNum };
  };

  if (!roadmap) return null;

  const levels = getExistingLevels();

  return (
    <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "32px 20px" }}>
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes pulse {
          0% { transform: scale(1); opacity: 0.8; }
          50% { transform: scale(1.03); opacity: 1; }
          100% { transform: scale(1); opacity: 0.8; }
        }
        .spinner {
          display: inline-block;
          border: 2px solid #00f2fe;
          border-top-color: transparent;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }

        /* Elden Ring Constellation Path Styles */

        @keyframes graceRotate {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }

        @keyframes gracePulse {
          0%, 100% { opacity: 0.4; transform: scale(1); }
          50%       { opacity: 1;   transform: scale(1.07); }
        }

        .node-row {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          height: 92px;
          width: 100%;
        }

        .node-connector {
          position: absolute;
          top: 92px;
          left: 50%;
          transform: translateX(-50%);
          width: 3px;
          height: 50px;
          z-index: 0;
        }

        .node-medallion-container {
          position: relative;
          z-index: 2;
        }

        .node-label-card {
          position: absolute;
          width: 240px;
          padding: 10px 14px;
          border-radius: 12px;
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
          z-index: 3;
        }

        /* Left-aligned label */
        .node-label-card.align-left {
          right: calc(50% + 52px);
          text-align: right;
          align-items: flex-end;
        }

        /* Right-aligned label */
        .node-label-card.align-right {
          left: calc(50% + 52px);
          text-align: left;
          align-items: flex-start;
        }

        .node-spacer {
          width: 240px;
        }

        /* Responsive styling for mobile */
        @media (max-width: 640px) {
          .node-row {
            justify-content: flex-start;
            height: auto;
            min-height: 92px;
            padding-left: 24px;
            gap: 16px;
          }
          
          .node-connector {
            left: 62px; /* Center of 76px medallion at 24px left padding */
            top: 92px;
            height: calc(100% - 24px);
          }

          .node-label-card {
            position: static !important; /* Back to normal flow */
            width: auto !important;
            flex: 1;
            text-align: left !important;
            align-items: flex-start !important;
            border-left-width: 2.5px !important;
            border-right-width: 0px !important;
            margin: 0 !important;
          }
        }
      `}</style>

      {/* Top Header */}
      <div style={{ marginBottom: "32px" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: "16px" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
              <span style={{ 
                fontSize: "11px", 
                fontWeight: "900", 
                color: isDarkMode ? "#00f2fe" : "#ea580c", 
                background: isDarkMode ? "rgba(0,242,254,0.06)" : "#fff7ed", 
                padding: "4px 12px", 
                borderRadius: "20px", 
                border: isDarkMode ? "1px solid rgba(0,242,254,0.3)" : "1px solid #fed7aa", 
                textTransform: "uppercase", 
                letterSpacing: "1px", 
                boxShadow: isDarkMode ? "0 0 10px rgba(0,242,254,0.15)" : "none" 
              }}>
                🗺️ COGNITIVE PATHFINDER
              </span>
            </div>
            <h1 style={{ 
              fontSize: "32px", 
              fontWeight: "900", 
              color: "var(--text-light)", 
              marginBottom: "4px", 
              textShadow: isDarkMode ? "0 0 15px rgba(255,255,255,0.15)" : "none",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
              textOverflow: "ellipsis"
            }}>
              {roadmap.topic}
            </h1>
            <p style={{ 
              color: "var(--text-muted)", 
              fontSize: "15px", 
              maxWidth: "600px", 
              lineHeight: "1.5",
              display: "-webkit-box",
              WebkitLineClamp: 3,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
              textOverflow: "ellipsis"
            }}>
              {roadmap.summary}
            </p>
          </div>
          <div style={{ display: "flex", gap: "10px", flexShrink: 0 }}>
            {/* Reveal JSON Button */}
            <button
              onClick={() => {
                sound.playClockTick();
                setShowJsonModal(true);
              }}
              style={{
                padding: "10px 18px", borderRadius: "12px",
                border: isDarkMode ? "1.5px solid var(--glass-border)" : "1.5px solid #e2e8f0", 
                background: isDarkMode ? "var(--bg-dark-surface)" : "#ffffff",
                color: isDarkMode ? "#cbd5e1" : "#475569", fontSize: "13px", fontWeight: "700",
                cursor: "pointer", transition: "all 0.2s"
              }}
              onMouseOver={e => { e.currentTarget.style.borderColor = "#ff6a00"; }}
              onMouseOut={e => { e.currentTarget.style.borderColor = isDarkMode ? "var(--glass-border)" : "#e2e8f0"; }}
            >
              🔍 Reveal JSON
            </button>

            {/* Advanced Roadmap Settings Button */}
            <button
              onClick={() => {
                sound.playClockTick();
                setShowAdvancedSettingsModal(true);
                setAddTopicError("");
              }}
              style={{
                padding: "10px 18px", borderRadius: "12px",
                border: isDarkMode ? "1.5px solid var(--glass-border)" : "1.5px solid #e2e8f0", 
                background: isDarkMode ? "var(--bg-dark-surface)" : "#ffffff",
                color: isDarkMode ? "#cbd5e1" : "#475569", fontSize: "13px", fontWeight: "700",
                cursor: "pointer", transition: "all 0.2s"
              }}
              onMouseOver={e => { e.currentTarget.style.borderColor = "#8b5cf6"; }}
              onMouseOut={e => { e.currentTarget.style.borderColor = isDarkMode ? "var(--glass-border)" : "#e2e8f0"; }}
              title="Advanced Roadmap Manager (Level & Topic Controls)"
            >
              ⚙️ Settings
            </button>

            {/* Note Mode Button */}
            <button
              onClick={() => {
                sound.playClockTick();
                if (onNoteMode) onNoteMode();
              }}
              style={{
                padding: "10px 18px", borderRadius: "12px",
                border: "1px solid rgba(16, 185, 129, 0.3)", 
                background: "rgba(16, 185, 129, 0.1)",
                color: "#10b981", fontSize: "13px", fontWeight: "700",
                cursor: "pointer", transition: "all 0.2s"
              }}
              onMouseOver={e => { e.currentTarget.style.background = "rgba(16, 185, 129, 0.2)"; }}
              onMouseOut={e => { e.currentTarget.style.background = "rgba(16, 185, 129, 0.1)"; }}
            >
              📝 Note Mode
            </button>

            <button
              onClick={() => { sound.playClockTick(); onReset(); }}
              style={{
                padding: "10px 18px", borderRadius: "12px",
                border: isDarkMode ? "1.5px solid var(--glass-border)" : "1.5px solid #e2e8f0", 
                background: isDarkMode ? "var(--bg-dark-surface)" : "#ffffff",
                color: "var(--text-muted)", fontSize: "13px", fontWeight: "700",
                cursor: "pointer", transition: "all 0.2s"
              }}
              onMouseOver={e => { e.currentTarget.style.borderColor = "var(--neon-orange)"; e.currentTarget.style.color = "var(--text-light)"; }}
              onMouseOut={e => { e.currentTarget.style.borderColor = isDarkMode ? "var(--glass-border)" : "#e2e8f0"; e.currentTarget.style.color = "var(--text-muted)"; }}
            >
              🔄 New Roadmap
            </button>
          </div>
        </div>

        {/* Quest Board Stats */}
        {!isMobileView ? (
          <>
            {/* Desktop layout: original 4-card grid */}
            <div className="pathfinder-stats-grid">
              {[
                { label: "Campaign Progress", value: `${completedCount} / ${totalCount}`, sub: "Milestones Cleared", color: "#ff6a00", icon: "🗺️", progress: true },
                { label: "Bounty Reward", value: `+${totalXpEarned} XP`, sub: "Earned from milestones", color: "#eab308", icon: "🏆" },
                { label: "Intel Required", value: `${roadmap.totalVideosEstimated || (totalCount * 2)} Videos`, sub: "Training files to watch", color: "#3b82f6", icon: "🎬" },
                { label: "Campaign Duration", value: `${roadmap.totalEstimatedHours || Math.round((totalCount * 45) / 60)} Hours`, sub: "Total estimated study time", color: "#8b5cf6", icon: "⏱️" },
              ].map((s, i) => (
                <div key={i} className="pathfinder-stat-card" style={{
                  background: isDarkMode ? "var(--bg-dark-surface)" : "#ffffff", 
                  border: isDarkMode ? "1.5px solid var(--glass-border)" : "1.5px solid #e2e8f0",
                  boxShadow: isDarkMode ? "none" : "0 2px 8px rgba(0,0,0,0.04)",
                  transition: "all 0.2s"
                }}
                onMouseOver={e => { 
                  e.currentTarget.style.transform = "translateY(-2px)"; 
                  e.currentTarget.style.borderColor = s.color; 
                  e.currentTarget.style.boxShadow = isDarkMode ? `0 0 20px ${s.color}22` : `0 8px 16px rgba(0,0,0,0.08)`; 
                }}
                onMouseOut={e => { 
                  e.currentTarget.style.transform = "none"; 
                  e.currentTarget.style.borderColor = isDarkMode ? "var(--glass-border)" : "#e2e8f0"; 
                  e.currentTarget.style.boxShadow = isDarkMode ? "none" : "0 2px 8px rgba(0,0,0,0.04)"; 
                }}
                >
                  <div className="pathfinder-stat-icon-wrap" style={{
                    background: `${s.color}15`, 
                    color: s.color,
                    border: `1px solid ${s.color}33`, 
                    boxShadow: `0 0 10px ${s.color}11`
                  }}>
                    {s.icon}
                  </div>
                  <div className="pathfinder-stat-info">
                    <div className="pathfinder-stat-label">{s.label}</div>
                    <div className="pathfinder-stat-value" style={{ color: s.color }}>{s.value}</div>
                    <div className="pathfinder-stat-sub">{s.sub}</div>
                    {s.progress && (
                      <div className="pathfinder-stat-progress-bar">
                        <div style={{ height: "100%", width: `${(completedCount / totalCount) * 100}%`, background: `linear-gradient(90deg, ${s.color}, #ffb300)`, borderRadius: "2px", transition: "width 0.5s" }} />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          /* Mobile layout: unified conic gradient stats bar */
          (() => {
            const percent = Math.round((completedCount / totalCount) * 100) || 0;
            const durationVal = `${roadmap.totalEstimatedHours || Math.round((totalCount * 45) / 60)}H`;
            
            return (
              <div className="pathfinder-unified-stats" style={{
                background: isDarkMode ? "var(--bg-dark-surface)" : "#ffffff",
                border: isDarkMode ? "1.5px solid var(--glass-border)" : "1.5px solid #e2e8f0",
                boxShadow: isDarkMode ? "none" : "0 4px 12px rgba(0,0,0,0.03)",
                marginBottom: "18px"
              }}>
                {/* Progress Section */}
                <div className="pathfinder-unified-stat-item">
                  <div style={{
                    width: "44px",
                    height: "44px",
                    borderRadius: "50%",
                    background: `conic-gradient(var(--neon-orange) ${percent}%, ${isDarkMode ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"} ${percent}% 100%)`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    position: "relative",
                    flexShrink: 0
                  }}>
                    <div style={{
                      width: "34px",
                      height: "34px",
                      borderRadius: "50%",
                      background: isDarkMode ? "#0b0f19" : "#ffffff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "10px",
                      fontWeight: "900",
                      color: isDarkMode ? "#f8fafc" : "#0f172a"
                    }}>
                      {percent}%
                    </div>
                  </div>
                  <div className="pathfinder-unified-stat-info">
                    <div className="pathfinder-unified-stat-label">Progress</div>
                    <div className="pathfinder-unified-stat-value" style={{ color: "var(--neon-orange)" }}>{completedCount} / {totalCount}</div>
                  </div>
                </div>

                {/* Divider */}
                <div className="pathfinder-unified-divider" style={{ background: isDarkMode ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)" }} />

                {/* Reward Section */}
                <div className="pathfinder-unified-stat-item">
                  <div style={{ fontSize: "28px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    🏆
                  </div>
                  <div className="pathfinder-unified-stat-info">
                    <div className="pathfinder-unified-stat-label">Reward</div>
                    <div className="pathfinder-unified-stat-value" style={{ color: "#eab308" }}>+{totalXpEarned} XP</div>
                  </div>
                </div>

                {/* Divider */}
                <div className="pathfinder-unified-divider" style={{ background: isDarkMode ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)" }} />

                {/* Duration Section */}
                <div className="pathfinder-unified-stat-item">
                  <div style={{
                    width: "34px",
                    height: "34px",
                    borderRadius: "50%",
                    border: isDarkMode ? "2px solid rgba(255,255,255,0.2)" : "2px solid rgba(0,0,0,0.15)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: isDarkMode ? "#cbd5e1" : "#475569",
                    flexShrink: 0
                  }}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="12 6 12 12 16 14" />
                    </svg>
                  </div>
                  <div className="pathfinder-unified-stat-info">
                    <div className="pathfinder-unified-stat-label">Duration</div>
                    <div className="pathfinder-unified-stat-value" style={{ color: "#8b5cf6" }}>{durationVal}</div>
                  </div>
                </div>
              </div>
            );
          })()
        )}


        {/* Legend */}
        <div style={{ display: "flex", gap: "12px", marginBottom: "28px", flexWrap: "wrap" }}>
          {Object.entries(getStatusConfig(isDarkMode)).map(([key, cfg]) => (
            <div key={key} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: cfg.bg, border: `1.5px solid ${cfg.border}`, boxShadow: `0 0 6px ${cfg.border}` }} />
              <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "600" }}>{cfg.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Levels */}
      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        {levels.map(({ key, num, color }) => {
          const data = getLevelData(key, num);
          if (!data) return null;
          const isOpen = expandedLevel === num;
          const meta = LEVEL_META[num];

          return (
            <div key={key} style={{
              background: isDarkMode ? "var(--bg-dark-surface)" : "#ffffff", 
              borderRadius: "24px",
              border: isDarkMode 
                ? `1.5px solid ${data.isLevelUnlocked ? color + "66" : "var(--glass-border)"}`
                : `1.5px solid ${data.isLevelUnlocked ? color + "44" : "#e2e8f0"}`,
              overflow: "hidden",
              boxShadow: isDarkMode 
                ? (data.isLevelUnlocked ? `0 0 25px ${color}11` : "none")
                : (data.isLevelUnlocked ? `0 4px 20px ${color}11` : "0 2px 8px rgba(0,0,0,0.04)"),
              opacity: data.isLevelUnlocked ? 1 : 0.45,
              transition: "all 0.3s"
            }}>
              {/* Level header — clickable to expand */}
              <div
                onClick={() => { sound.playClockTick(); setExpandedLevel(isOpen ? 0 : num); }}
                className="pathfinder-level-header"
                style={{
                  background: data.isLevelUnlocked
                    ? (isDarkMode 
                        ? `linear-gradient(135deg, ${color}15 0%, transparent 100%)` 
                        : `linear-gradient(135deg, ${color}08 0%, transparent 100%)`)
                    : (isDarkMode ? "rgba(0,0,0,0.2)" : "#f8fafc"),
                  cursor: "pointer",
                  display: "flex", alignItems: "center", gap: "16px",
                  borderBottom: isOpen ? (isDarkMode ? "1px solid var(--glass-border)" : "1px solid #e2e8f0") : "none"
                }}
              >
                <div style={{
                  width: "48px", height: "48px", borderRadius: "14px",
                  background: data.isLevelUnlocked
                    ? `linear-gradient(135deg, ${color}, ${color}bb)`
                    : "rgba(100, 100, 100, 0.15)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "22px", flexShrink: 0,
                  boxShadow: data.isLevelUnlocked ? `0 0 15px ${color}44` : "none",
                  border: `1.5px solid ${data.isLevelUnlocked ? "rgba(255,255,255,0.2)" : "var(--glass-border)"}`
                }}>
                  {data.isLevelUnlocked ? (meta?.emoji || "📍") : "🔒"}
                </div>

                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "2px" }}>
                    <h2 style={{ fontSize: "18px", fontWeight: "900", color: "var(--text-light)", textShadow: isDarkMode ? "0 0 8px rgba(255,255,255,0.1)" : "none" }}>
                      {data.title}
                    </h2>
                    {!data.isLevelUnlocked && (
                      <span style={{ 
                        fontSize: "10px", 
                        fontWeight: "900", 
                        color: isDarkMode ? "var(--text-muted)" : "#94a3b8", 
                        background: isDarkMode ? "rgba(255,255,255,0.05)" : "#f1f5f9", 
                        padding: "2px 8px", 
                        borderRadius: "8px", 
                        border: isDarkMode ? "1px solid var(--glass-border)" : "1px solid #e2e8f0" 
                      }}>
                        🔒 LOCKED
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>{data.subtitle}</p>
                </div>

                {/* Level progress */}
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div style={{ fontSize: "16px", fontWeight: "900", color }}>
                    {data.completedInLevel} / {data.milestones.length}
                  </div>
                  <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>completed</div>
                  <div style={{ marginTop: "6px", width: "80px", height: "4px", background: isDarkMode ? "rgba(100, 100, 100, 0.15)" : "#e2e8f0", borderRadius: "2px", overflow: "hidden" }}>
                    <div style={{
                      height: "100%",
                      width: `${(data.completedInLevel / data.milestones.length) * 100}%`,
                      background: color, borderRadius: "2px", transition: "width 0.5s",
                      boxShadow: `0 0 6px ${color}`
                    }} />
                  </div>
                </div>



                <div style={{ transition: "transform 0.3s", transform: isOpen ? "rotate(180deg)" : "none" }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--text-muted)", display: "block" }}>
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </div>
              </div>

              {/* Milestones — shown when expanded */}
              {isOpen && (() => {
                // Swap layouts dynamically: horizontal sine wave for desktop, vertical snake for mobile
                const layout = !isMobileView 
                  ? getConstellationLayoutDesktop(data.milestones.length)
                  : getConstellationLayoutMobile(data.milestones.length);
                const isLevelComplete = data.completedInLevel === data.milestones.length;
                return (
                  <div className="pathfinder-constellation-container" style={{ 
                    padding: "32px 40px 40px 40px", 
                    background: "#09090b", // ALWAYS dark for gaming vibe
                    position: "relative",
                    overflow: "hidden",
                    borderBottomLeftRadius: "16px",
                    borderBottomRightRadius: "16px",
                    backgroundImage: `
                      radial-gradient(circle at 50% 50%, ${color}1a 0%, transparent 70%),
                      linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
                      linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)
                    `,
                    backgroundSize: '100% 100%, 40px 40px, 40px 40px'
                  }}>
                    {/* Header Bar inside expanded view */}
                    <div style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "16px",
                      position: "relative",
                      zIndex: 10
                    }}>
                      <span style={{ fontSize: "11px", fontWeight: "900", color: color, textTransform: "uppercase", letterSpacing: "1.2px" }}>
                        LEVEL {num} TOPICS ({data.milestones.length})
                      </span>
                    </div>
                    {/* gamified constellation skill path */}
                    <div style={{
                      position: "relative",
                      width: "100%",
                      height: !isMobileView ? "350px" : `${Math.max(380, data.milestones.length * 80)}px`,
                      margin: "20px 0",
                    }}>
                      {/* SVG Connecting Lines */}
                      <svg style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1, overflow: "visible" }}>
                        {data.milestones.map((milestone, idx) => {
                          const start = layout[idx];
                          const nextIdx = (idx + 1) % data.milestones.length;
                          const end = layout[nextIdx];
                          
                          // Only draw the final closing line if the level is complete and we have enough nodes for a polygon
                          if (idx === data.milestones.length - 1 && (!isLevelComplete || data.milestones.length < 3)) return null;

                          const isLineActive = milestone.status === "completed";
                          const lineNeon = "#00f2fe";
                          
                          return (
                            <line
                              key={`line-${idx}`}
                              x1={`${start.x}%`} y1={`${start.y}%`}
                              x2={`${end.x}%`} y2={`${end.y}%`}
                              stroke={isLineActive ? lineNeon : (isDarkMode ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)")}
                              strokeWidth={isLineActive ? "5" : "2"}
                              strokeDasharray={isLineActive ? "none" : "8, 8"}
                              style={{
                                filter: isLineActive ? `drop-shadow(0 0 15px ${lineNeon}) drop-shadow(0 0 30px ${lineNeon}88)` : "none",
                                transition: "all 0.5s ease"
                              }}
                            />
                          );
                        })}
                      </svg>

                      {/* Completion Emoji Overlay */}
                      {isLevelComplete && (
                        <div style={{
                          position: "absolute",
                          top: "50%", left: "50%",
                          transform: "translate(-50%, -50%)",
                          fontSize: "140px",
                          opacity: isDarkMode ? 0.2 : 0.1,
                          pointerEvents: "none",
                          zIndex: 0,
                          textShadow: `0 0 50px ${color}`,
                          animation: "gracePulse 3s infinite ease-in-out"
                        }}>
                          👌
                      </div>
                      )}

                      {/* Nodes */}
                      {data.milestones.map((milestone, idx) => (
                        <MilestoneNode
                          key={milestone.id}
                          milestone={milestone}
                          levelColor={color}
                          isSelected={selectedMilestone?.id === milestone.id}
                          onSelect={(m) => {
                            sound.playClockTick();
                            trackTelemetry({
                              eventType: "ROADMAP_NODE_OPENED",
                              roadmapId: roadmap?._id || roadmap?.id,
                              topic: roadmap?.topic,
                              metadata: {
                                milestoneId: m.id,
                                milestoneTitle: m.title,
                                status: m.status
                              }
                            });
                            setSelectedMilestone(m);
                          }}
                          isDarkMode={isDarkMode}
                          position={layout[idx]}
                        />
                      ))}
                    </div>

                    {/* Level completion or Decrypt Next Level message */}
                    {(() => {
                      if (data.completedInLevel !== data.milestones.length) return null;
                      
                      const nextLevelNum = data.levelNum + 1;
                      const nextLevelKey = `level${nextLevelNum}`;
                      const nextLevelData = roadmap[nextLevelKey];
                      const isNextEncrypted = nextLevelData?.milestones?.[0]?.isEncrypted;

                      if (isNextEncrypted) {
                        const isDecrypting = decryptingLevel === nextLevelNum;
                        return (
                          <div style={{
                            marginTop: "20px", padding: "20px",
                            background: isDarkMode ? `linear-gradient(135deg, #0b0f19, ${color}15)` : `linear-gradient(135deg, #f8fafc, ${color}10)`,
                            border: `1.5px solid ${color}44`,
                            borderRadius: "14px", textAlign: "center",
                            boxShadow: `0 0 25px ${color}11`
                          }}>
                            <div style={{ fontWeight: "800", color, fontSize: "16px", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "1px" }}>
                              Neural Link Established
                            </div>
                            <div style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "16px" }}>
                              You have mastered Level {data.levelNum}. Level {nextLevelNum} is currently encrypted.
                            </div>
                            
                            {decryptError && decryptingLevel === nextLevelNum && (
                              <div style={{ color: "#ef4444", fontSize: "12px", marginBottom: "12px" }}>
                                {decryptError}
                              </div>
                            )}

                            <button 
                              onClick={() => handleDecryptLevel(nextLevelNum)}
                              disabled={isDecrypting}
                              style={{
                                background: isDecrypting ? "#334155" : `linear-gradient(45deg, ${color}, #2563eb)`,
                                color: "#fff",
                                border: "none",
                                padding: "12px 24px",
                                borderRadius: "8px",
                                fontWeight: "bold",
                                fontSize: "14px",
                                cursor: isDecrypting ? "not-allowed" : "pointer",
                                display: "inline-flex", alignItems: "center", gap: "8px",
                                boxShadow: isDecrypting ? "none" : `0 4px 15px ${color}66`,
                                transition: "all 0.2s"
                              }}>
                              {isDecrypting ? (
                                <>
                                  <span style={{ animation: "spin 1s linear infinite" }}>⚙️</span> Decrypting Curriculum...
                                </>
                              ) : (
                                <>
                                  🔓 Decrypt Level {nextLevelNum}
                                </>
                              )}
                            </button>
                          </div>
                        );
                      }

                      return (
                        <div style={{
                          marginTop: "20px",
                          padding: "16px 20px",
                          background: `${color}15`,
                          border: `1.5px solid ${color}44`,
                          borderRadius: "14px",
                          display: "flex", alignItems: "center", gap: "12px",
                          boxShadow: `0 0 15px ${color}11`
                        }}>
                          <span style={{ fontSize: "24px" }}>🎉</span>
                          <div>
                            <div style={{ fontWeight: "800", color, fontSize: "15px" }}>Level Complete!</div>
                            <div style={{ fontSize: "13px", color: "var(--text-muted)" }}>
                              You've mastered all {data.milestones.length} milestones in this level.
                              {nextLevelData ? " Next level unlocked!" : " You've completed the roadmap!"}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                );
              })()}
            </div>
          );
        })}
      </div>

      {/* Milestone detail modal */}
      {selectedMilestone && !viewingNotes && (
        <MilestoneDetailPanel
          roadmapTopic={roadmap.topic}
          milestone={selectedMilestone}
          levelColor={
            roadmap.level1?.milestones?.find(m => m.id === selectedMilestone.id) ? "#10b981" :
            roadmap.level2?.milestones?.find(m => m.id === selectedMilestone.id) ? "#f59e0b" : "#8b5cf6"
          }
          onClose={() => setSelectedMilestone(null)}
          onSearchDuel={onSearchDuel}
          onMarkComplete={(m) => { markComplete(m); setSelectedMilestone(null); }}
          onUpdateMilestoneData={updateMilestoneData}
          onOpenNotes={() => {
            trackTelemetry({
              eventType: "ROADMAP_NODE_STARTED",
              roadmapId: roadmap?._id || roadmap?.id,
              topic: roadmap?.topic,
              metadata: {
                milestoneId: selectedMilestone.id,
                milestoneTitle: selectedMilestone.title,
                mode: "story"
              }
            });
            setViewingNotes(true);
          }}
          onSelectVideo={(video) => {
            trackTelemetry({
              eventType: "ROADMAP_NODE_STARTED",
              roadmapId: roadmap?._id || roadmap?.id,
              topic: roadmap?.topic,
              metadata: {
                milestoneId: selectedMilestone.id,
                milestoneTitle: selectedMilestone.title,
                mode: "video",
                videoId: video.id
              }
            });
            if (onStartSoloStudy) {
              onStartSoloStudy(video);
            }
            setSelectedMilestone(null);
          }}
          isDarkMode={isDarkMode}
          username={username}
          roadmap={roadmap}
          setStatus={setStatus}
          setPracticeContext={setPracticeContext}
          onChallengeBoss={(m) => {
            if (featureGates.SANCTUM_DISABLED) {
              if (setLockedFeatureAlert) setLockedFeatureAlert("sanctum");
              else alert("Sanctum boss battles are temporarily disabled for maintenance. Please try again later.");
              return;
            }
            trackTelemetry({
              eventType: "ROADMAP_NODE_STARTED",
              roadmapId: roadmap?._id || roadmap?.id,
              topic: roadmap?.topic,
              metadata: {
                milestoneId: selectedMilestone.id,
                milestoneTitle: selectedMilestone.title,
                mode: "boss"
              }
            });
            setBossBattleMilestone(m);
          }}
        />
      )}

      {/* Solo Learning Video / Quiz Modal Embed */}
      {activeVideo && selectedMilestone && (
        <SoloLearningModal
          video={activeVideo}
          milestone={selectedMilestone}
          username={username}
          isDarkMode={isDarkMode}
          onClose={() => setActiveVideo(null)}
          onMarkComplete={(m) => {
            markComplete(m);
            setSelectedMilestone(null);
            setActiveVideo(null);
          }}
        />
      )}

      {/* Fullscreen Notes Reader */}
      {viewingNotes && selectedMilestone && (
        <FullscreenNotesReader
          milestone={selectedMilestone}
          roadmapTopic={roadmap.topic}
          levelColor={
            roadmap.level1?.milestones?.find(m => m.id === selectedMilestone.id) ? "#10b981" :
            roadmap.level2?.milestones?.find(m => m.id === selectedMilestone.id) ? "#f59e0b" : "#8b5cf6"
          }
          username={username}
          onClose={() => {
            trackTelemetry({
              eventType: "ROADMAP_ABANDONED",
              roadmapId: roadmap?._id || roadmap?.id,
              topic: roadmap?.topic,
              metadata: {
                milestoneId: selectedMilestone.id,
                milestoneTitle: selectedMilestone.title
              }
            });
            setViewingNotes(false);
          }}
          onSearchDuel={onSearchDuel}
          onMarkComplete={(m) => { markComplete(m); setViewingNotes(false); setSelectedMilestone(null); }}
          onSaveNotes={saveStudyNotes}
          isDarkMode={isDarkMode}
        />
      )}

      {/* Kaevrix Boss Battle Modal */}
      {bossBattleMilestone && (
        <BossBattleModal
          topic={roadmap.topic}
          milestone={bossBattleMilestone}
          username={username}
          onClose={() => setBossBattleMilestone(null)}
          onVictory={(xpEarned) => handleBossVictory(bossBattleMilestone, xpEarned)}
        />
      )}

      {/* Reveal JSON Modal */}
      {showJsonModal && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: "rgba(3, 5, 10, 0.85)",
          backdropFilter: "blur(12px)",
          zIndex: 9999,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "20px"
        }}>
          <div style={{
            background: isDarkMode ? "#090d16" : "#ffffff",
            border: isDarkMode ? "1.5px solid rgba(255,255,255,0.08)" : "1.5px solid #e2e8f0",
            borderRadius: "20px",
            width: "100%",
            maxWidth: "760px",
            height: "80vh",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            boxShadow: "0 20px 40px rgba(0,0,0,0.5)"
          }}>
            {/* Modal Header */}
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "20px 24px",
              borderBottom: isDarkMode ? "1px solid rgba(255,255,255,0.06)" : "1px solid #f1f5f9"
            }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "900", color: isDarkMode ? "#fff" : "#0f172a" }}>
                  Roadmap Data Source (JSON)
                </h3>
                <span style={{ fontSize: "12px", color: "var(--text-muted)", display: "block", marginTop: "2px" }}>
                  Copy generated roadmap blueprint to clipboard
                </span>
              </div>

              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(JSON.stringify(roadmap, null, 2));
                    setCopiedJson(true);
                    sound.playMatchFound();
                    setTimeout(() => setCopiedJson(false), 2000);
                  }}
                  className="lesson-btn outline"
                  style={{
                    padding: "8px 16px",
                    fontSize: "12.5px",
                    fontWeight: "800",
                    background: copiedJson ? "rgba(16,185,129,0.1)" : "rgba(255,255,255,0.03)",
                    borderColor: copiedJson ? "#10b981" : "rgba(255,255,255,0.08)",
                    color: copiedJson ? "#10b981" : isDarkMode ? "#cbd5e1" : "#475569",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px"
                  }}
                >
                  {copiedJson ? "✅ Copied" : "📋 Copy JSON"}
                </button>

                <button
                  onClick={() => {
                    sound.playClockTick();
                    setShowJsonModal(false);
                  }}
                  className="lesson-btn outline"
                  style={{
                    padding: "8px 16px",
                    fontSize: "12.5px",
                    fontWeight: "800",
                    background: isDarkMode ? "rgba(239, 68, 68, 0.1)" : "rgba(239, 68, 68, 0.05)",
                    borderColor: "rgba(239, 68, 68, 0.3)",
                    color: "#f87171"
                  }}
                >
                  Close
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div style={{
              flex: 1,
              padding: "24px",
              overflowY: "auto",
              background: isDarkMode ? "#04060b" : "#f8fafc"
            }}>
              <pre style={{
                margin: 0,
                fontFamily: "'Consolas', 'Courier New', monospace",
                fontSize: "13px",
                color: isDarkMode ? "#38bdf8" : "#0284c7",
                whiteSpace: "pre-wrap",
                wordBreak: "break-all",
                lineHeight: "1.5"
              }}>
                {JSON.stringify(roadmap, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* Add Topic (JSON) Modal */}
      {addTopicModalLevel && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: "rgba(3, 5, 10, 0.85)",
          backdropFilter: "blur(12px)",
          zIndex: 9999,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "20px"
        }}>
          <div style={{
            background: isDarkMode ? "#090d16" : "#ffffff",
            border: isDarkMode ? "1.5px solid rgba(255,255,255,0.08)" : "1.5px solid #e2e8f0",
            borderRadius: "24px",
            width: "100%",
            maxWidth: "800px",
            height: "85vh",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            boxShadow: "0 25px 50px rgba(0,0,0,0.6)"
          }}>
            {/* Header */}
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "20px 24px",
              borderBottom: isDarkMode ? "1px solid rgba(255,255,255,0.06)" : "1px solid #f1f5f9"
            }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ fontSize: "18px" }}>➕</span>
                  <h3 style={{ margin: 0, fontSize: "17px", fontWeight: "900", color: isDarkMode ? "#fff" : "#0f172a" }}>
                    Add Topic to {roadmap[addTopicModalLevel]?.title || addTopicModalLevel?.toUpperCase()}
                  </h3>
                </div>
                <span style={{ fontSize: "12px", color: "var(--text-muted)", display: "block", marginTop: "2px" }}>
                  Paste JSON for a custom topic node or load an example template below
                </span>
              </div>

              <button
                onClick={() => {
                  sound.playClockTick();
                  setAddTopicModalLevel(null);
                  setAddTopicError("");
                }}
                className="lesson-btn outline"
                style={{
                  padding: "8px 16px",
                  fontSize: "12.5px",
                  fontWeight: "800",
                  background: isDarkMode ? "rgba(239, 68, 68, 0.1)" : "rgba(239, 68, 68, 0.05)",
                  borderColor: "rgba(239, 68, 68, 0.3)",
                  color: "#f87171"
                }}
              >
                Close
              </button>
            </div>

            {/* Template Toolbar */}
            <div style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "12px 24px",
              background: isDarkMode ? "rgba(255,255,255,0.02)" : "#f8fafc",
              borderBottom: isDarkMode ? "1px solid rgba(255,255,255,0.04)" : "1px solid #e2e8f0",
              gap: "10px",
              flexWrap: "wrap"
            }}>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={() => {
                    sound.playClockTick();
                    setCustomTopicJsonInput(MINIMAL_TOPIC_EXAMPLE);
                    setAddTopicError("");
                  }}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "8px",
                    border: "1px solid #3b82f6",
                    background: "rgba(59, 130, 246, 0.15)",
                    color: "#60a5fa",
                    fontSize: "12px",
                    fontWeight: "800",
                    cursor: "pointer"
                  }}
                >
                  📋 Load Standard Example
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sound.playClockTick();
                    setCustomTopicJsonInput(DETAILED_TOPIC_EXAMPLE);
                    setAddTopicError("");
                  }}
                  style={{
                    padding: "6px 14px",
                    borderRadius: "8px",
                    border: "1px solid #8b5cf6",
                    background: "rgba(139, 92, 246, 0.15)",
                    color: "#c084fc",
                    fontSize: "12px",
                    fontWeight: "800",
                    cursor: "pointer"
                  }}
                >
                  🌟 Load Detailed Example (Notes & Lesson)
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setCustomTopicJsonInput("");
                  setAddTopicError("");
                }}
                style={{
                  padding: "6px 12px",
                  borderRadius: "8px",
                  border: "1px solid rgba(255,255,255,0.1)",
                  background: "transparent",
                  color: "var(--text-muted)",
                  fontSize: "12px",
                  cursor: "pointer"
                }}
              >
                🧹 Clear Text
              </button>
            </div>

            {/* Content Body */}
            <div style={{
              flex: 1,
              padding: "20px 24px",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              overflowY: "auto",
              background: isDarkMode ? "#04060b" : "#ffffff"
            }}>
              {addTopicError && (
                <div style={{
                  padding: "12px 16px",
                  borderRadius: "10px",
                  background: "rgba(239, 68, 68, 0.15)",
                  border: "1px solid rgba(239, 68, 68, 0.4)",
                  color: "#f87171",
                  fontSize: "13px",
                  fontWeight: "700"
                }}>
                  ⚠️ {addTopicError}
                </div>
              )}

              <div style={{ fontSize: "12px", color: "var(--text-muted)", lineHeight: "1.5" }}>
                Fields: <code style={{ color: "#ff6a00" }}>title</code> (required), <code style={{ color: "#3b82f6" }}>description</code>, <code style={{ color: "#3b82f6" }}>searchQuery</code>, <code style={{ color: "#3b82f6" }}>estimatedMinutes</code>, <code style={{ color: "#3b82f6" }}>xpReward</code>, <code style={{ color: "#3b82f6" }}>keyPoints</code>, <code style={{ color: "#3b82f6" }}>studyNotes</code>, <code style={{ color: "#3b82f6" }}>adaptiveLesson</code>.
              </div>

              <textarea
                value={customTopicJsonInput}
                onChange={(e) => {
                  setCustomTopicJsonInput(e.target.value);
                  if (addTopicError) setAddTopicError("");
                }}
                placeholder={`Paste your topic JSON here...\n\nExample:\n{\n  "title": "Closures & Scope Chaining",\n  "description": "Master lexical environments...",\n  "estimatedMinutes": 45,\n  "xpReward": 50\n}`}
                style={{
                  flex: 1,
                  minHeight: "280px",
                  width: "100%",
                  padding: "16px",
                  borderRadius: "14px",
                  border: isDarkMode ? "1px solid rgba(255,255,255,0.1)" : "1px solid #cbd5e1",
                  background: isDarkMode ? "#090d16" : "#f8fafc",
                  color: isDarkMode ? "#e2e8f0" : "#0f172a",
                  fontFamily: "'Consolas', 'Courier New', monospace",
                  fontSize: "13px",
                  lineHeight: "1.5",
                  resize: "none",
                  outline: "none"
                }}
              />
            </div>

            {/* Footer Buttons */}
            <div style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "12px",
              padding: "16px 24px",
              borderTop: isDarkMode ? "1px solid rgba(255,255,255,0.06)" : "1px solid #f1f5f9",
              background: isDarkMode ? "rgba(255,255,255,0.01)" : "#ffffff"
            }}>
              <button
                type="button"
                onClick={() => {
                  setAddTopicModalLevel(null);
                  setAddTopicError("");
                }}
                className="lesson-btn outline"
                style={{ padding: "10px 20px" }}
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleAddCustomTopic}
                className="lesson-btn primary"
                style={{ padding: "10px 24px" }}
              >
                ✨ Save & Add Topic
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Immersive Topic Studio Overlay */}
      {showAdvancedSettingsModal && (
        <div style={{
          position: "fixed",
          top: 0, left: 0, right: 0, bottom: 0,
          background: "linear-gradient(180deg, #0f111a 0%, #04060b 100%)",
          zIndex: 99999,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
          color: "#f1f5f9"
        }}>
          {/* Studio Top Navigation Bar - Glassmorphism */}
          <header style={{
            height: "76px",
            padding: "0 32px",
            background: "rgba(10, 14, 23, 0.7)",
            backdropFilter: "blur(24px)",
            WebkitBackdropFilter: "blur(24px)",
            borderBottom: "1px solid rgba(255, 255, 255, 0.04)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
              <div style={{
                width: "44px", height: "44px", borderRadius: "14px",
                background: "linear-gradient(135deg, #FF3366 0%, #FF9933 100%)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "20px", boxShadow: "0 8px 24px rgba(255, 51, 102, 0.3)"
              }}>
                ✨
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: "18px", fontWeight: "800", color: "#ffffff", letterSpacing: "-0.5px" }}>
                  Roadmap Studio
                </h2>
                <div style={{ fontSize: "13px", color: "#94a3b8", display: "flex", alignItems: "center", gap: "8px", marginTop: "2px", fontWeight: "500" }}>
                  <span>{roadmap?.topic || "Learning Campaign"}</span>
                  <span style={{ opacity: 0.5 }}>•</span>
                  <span style={{ color: "#38bdf8", fontWeight: "600" }}>
                    {isCreatingNewTopic ? "Create Mode" : `Editing: ${formTitle || "Topic"}`}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              {!isCreatingNewTopic && editingMilestoneId && (
                <button
                  type="button"
                  onClick={handleDeleteExistingTopic}
                  style={{
                    padding: "10px 18px",
                    borderRadius: "10px",
                    background: "transparent",
                    border: "1px solid rgba(239, 68, 68, 0.3)",
                    color: "#f87171",
                    fontSize: "13px",
                    fontWeight: "700",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    transition: "all 0.2s"
                  }}
                  onMouseOver={e => { e.currentTarget.style.background = "rgba(239, 68, 68, 0.1)"; e.currentTarget.style.borderColor = "rgba(239, 68, 68, 0.5)"; }}
                  onMouseOut={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.borderColor = "rgba(239, 68, 68, 0.3)"; }}
                >
                  <span>🗑️</span> Delete
                </button>
              )}

              {isCreatingNewTopic ? (
                <button
                  type="button"
                  onClick={(e) => handleAddCustomTopic(e, advancedSelectedLevel)}
                  style={{
                    padding: "10px 24px",
                    borderRadius: "10px",
                    background: "linear-gradient(135deg, #FF3366 0%, #FF9933 100%)",
                    border: "none",
                    color: "#ffffff",
                    fontSize: "14px",
                    fontWeight: "800",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    boxShadow: "0 4px 12px rgba(255, 51, 102, 0.3)",
                    transition: "all 0.2s"
                  }}
                  onMouseOver={e => { e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.boxShadow = "0 6px 16px rgba(255, 51, 102, 0.4)"; }}
                  onMouseOut={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "0 4px 12px rgba(255, 51, 102, 0.3)"; }}
                >
                  <span>✨</span> Save & Append
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleUpdateExistingTopic}
                  style={{
                    padding: "10px 24px",
                    borderRadius: "10px",
                    background: "linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)",
                    border: "none",
                    color: "#ffffff",
                    fontSize: "14px",
                    fontWeight: "800",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    boxShadow: "0 4px 12px rgba(59, 130, 246, 0.3)",
                    transition: "all 0.2s"
                  }}
                  onMouseOver={e => { e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.boxShadow = "0 6px 16px rgba(59, 130, 246, 0.4)"; }}
                  onMouseOut={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "0 4px 12px rgba(59, 130, 246, 0.3)"; }}
                >
                  <span>💾</span> Save Changes
                </button>
              )}

              {/* Minimal Exit Button */}
              <button
                onClick={() => {
                  sound.playClockTick();
                  setShowAdvancedSettingsModal(false);
                  setAddTopicError("");
                }}
                style={{
                  width: "40px", height: "40px",
                  borderRadius: "10px",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  background: "rgba(255, 255, 255, 0.05)",
                  color: "#94a3b8",
                  fontSize: "16px",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  cursor: "pointer",
                  transition: "all 0.2s",
                  marginLeft: "8px"
                }}
                onMouseOut={e => { e.currentTarget.style.background = "rgba(255, 255, 255, 0.05)"; e.currentTarget.style.color = "#94a3b8"; e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.1)"; }}
              >
                ✕
              </button>
            </div>
          </header>

          {/* Studio Content Grid */}
          <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>

            {/* LEFT COLUMN: Level Tabs & Topic List Sidebar (380px width for spacious layout) */}
            <aside style={{
              width: "380px",
              background: "rgba(0, 0, 0, 0.25)",
              borderRight: "1px solid rgba(255, 255, 255, 0.04)",
              display: "flex",
              flexDirection: "column",
              flexShrink: 0,
              boxShadow: "inset -10px 0 20px rgba(0,0,0,0.15)"
            }}>
              {/* Dynamic Level Selector Tabs */}
              <div style={{ padding: "24px 24px 16px 24px", borderBottom: "1px solid rgba(255, 255, 255, 0.03)" }}>
                <div style={{ fontSize: "12px", fontWeight: "700", color: "#64748b", textTransform: "uppercase", letterSpacing: "1.5px", marginBottom: "16px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div style={{ width: "4px", height: "12px", background: "#3b82f6", borderRadius: "4px" }}></div>
                    Active Levels ({getExistingLevels().length})
                  </div>
                  <button
                    type="button"
                    onClick={handleAddNewLevel}
                    style={{
                      width: "28px", height: "28px", borderRadius: "8px",
                      background: "rgba(59, 130, 246, 0.15)",
                      border: "1px solid rgba(59, 130, 246, 0.3)",
                      color: "#60a5fa", fontSize: "16px", fontWeight: "700",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      cursor: "pointer", transition: "all 0.2s"
                    }}
                    title="Add New Level"
                    onMouseOver={e => { e.currentTarget.style.background = "rgba(59, 130, 246, 0.25)"; e.currentTarget.style.color = "#ffffff"; }}
                    onMouseOut={e => { e.currentTarget.style.background = "rgba(59, 130, 246, 0.15)"; e.currentTarget.style.color = "#60a5fa"; }}
                  >
                    +
                  </button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {getExistingLevels().map(({ key, num, color, title, milestones }) => {
                    const isLevelSelected = advancedSelectedLevel === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          sound.playClockTick();
                          setAdvancedSelectedLevel(key);
                          const levelMs = milestones || [];
                          if (levelMs.length > 0) {
                            setIsCreatingNewTopic(false);
                            setEditingMilestoneId(levelMs[0].id);
                            populateFormFromObject(levelMs[0]);
                          } else {
                            setIsCreatingNewTopic(true);
                            setEditingMilestoneId("");
                            populateFormFromObject(null);
                          }
                          setAddTopicError("");
                        }}
                        style={{
                          padding: "14px 18px",
                          borderRadius: "14px",
                          border: isLevelSelected ? `1px solid ${color}60` : "1px solid rgba(255,255,255,0.03)",
                          background: isLevelSelected ? `linear-gradient(90deg, ${color}20 0%, transparent 100%)` : "rgba(255,255,255,0.01)",
                          color: isLevelSelected ? "#ffffff" : "#94a3b8",
                          fontSize: "14px",
                          fontWeight: isLevelSelected ? "700" : "500",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          transition: "all 0.2s ease"
                        }}
                        onMouseOver={e => { if(!isLevelSelected) e.currentTarget.style.background = "rgba(255,255,255,0.03)"; }}
                        onMouseOut={e => { if(!isLevelSelected) e.currentTarget.style.background = "rgba(255,255,255,0.01)"; }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", overflow: "hidden" }}>
                          <span style={{ fontSize: "16px", filter: isLevelSelected ? "drop-shadow(0 0 8px rgba(255,255,255,0.4))" : "none" }}>
                            {LEVEL_META[num]?.emoji || "📍"}
                          </span>
                          <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            Level {num}: {title}
                          </span>
                        </div>
                        <span style={{
                          fontSize: "12px",
                          padding: "4px 10px",
                          borderRadius: "8px",
                          background: isLevelSelected ? `${color}30` : "rgba(255,255,255,0.05)",
                          color: isLevelSelected ? color : "#64748b",
                          fontWeight: "700",
                          flexShrink: 0
                        }}>
                          {milestones.length}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Topics List Container */}
              <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
                <div style={{ padding: "20px 24px 14px 24px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ fontSize: "12px", fontWeight: "700", color: "#64748b", textTransform: "uppercase", letterSpacing: "1.5px", display: "flex", alignItems: "center", gap: "8px" }}>
                    <div style={{ width: "4px", height: "12px", background: "#8b5cf6", borderRadius: "4px" }}></div>
                    Topics ({roadmap[advancedSelectedLevel]?.milestones?.length || 0})
                  </div>
                  {/* Action: Create New Topic Button inside header */}
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClockTick();
                      setIsCreatingNewTopic(true);
                      setEditingMilestoneId("");
                      populateFormFromObject(null);
                      setAddTopicError("");
                    }}
                    style={{
                      width: "36px", height: "36px", borderRadius: "10px",
                      background: "rgba(139, 92, 246, 0.15)",
                      border: "1px solid rgba(139, 92, 246, 0.3)",
                      color: "#c4b5fd", fontSize: "18px", fontWeight: "700",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      cursor: "pointer", transition: "all 0.2s"
                    }}
                    title="Create New Topic"
                    onMouseOver={e => { e.currentTarget.style.background = "rgba(139, 92, 246, 0.25)"; e.currentTarget.style.color = "#ffffff"; }}
                    onMouseOut={e => { e.currentTarget.style.background = "rgba(139, 92, 246, 0.15)"; e.currentTarget.style.color = "#c4b5fd"; }}
                  >
                    +
                  </button>
                </div>

                {/* Clickable Topics Cards List */}
                <div style={{ flex: 1, overflowY: "auto", padding: "0 24px 24px 24px", display: "flex", flexDirection: "column", gap: "14px" }}>
                  
                  {isCreatingNewTopic && (
                     <div style={{
                        padding: "20px",
                        borderRadius: "18px",
                        border: "1px solid rgba(139, 92, 246, 0.5)",
                        background: "rgba(139, 92, 246, 0.12)",
                        boxShadow: "0 8px 24px rgba(139, 92, 246, 0.2)",
                        position: "relative",
                        overflow: "hidden",
                        minHeight: "92px",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "center"
                      }}>
                        <div style={{ position: "absolute", top: 0, left: 0, bottom: 0, width: "4px", background: "#8b5cf6" }}></div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
                           <span style={{ fontSize: "11px", color: "#c4b5fd", fontWeight: "800", background: "rgba(139, 92, 246, 0.25)", padding: "4px 8px", borderRadius: "6px" }}>✨ NEW TOPIC</span>
                        </div>
                        <div style={{ fontSize: "15px", fontWeight: "800", color: "#ffffff" }}>
                          Drafting new concept...
                        </div>
                     </div>
                  )}

                  {(roadmap[advancedSelectedLevel]?.milestones || []).map((m, idx) => {
                    const isCardActive = !isCreatingNewTopic && editingMilestoneId === m.id;
                    const statusColor = m.status === "completed" ? "#10b981" : m.status === "unlocked" ? "#f59e0b" : "#64748b";
                    const statusBadgeText = m.status === "completed" ? "Mastered" : m.status === "unlocked" ? "Unlocked" : "Locked";
                    const statusIcon = m.status === "completed" ? "✦" : m.status === "unlocked" ? "🔓" : "🔒";

                    return (
                      <div
                        key={m.id || idx}
                        onClick={() => {
                          sound.playClockTick();
                          setIsCreatingNewTopic(false);
                          setEditingMilestoneId(m.id);
                          populateFormFromObject(m);
                          setAddTopicError("");
                        }}
                        style={{
                          padding: "20px 22px",
                          minHeight: "96px",
                          borderRadius: "18px",
                          border: isCardActive ? "1.5px solid rgba(56, 189, 248, 0.5)" : "1px solid rgba(255,255,255,0.06)",
                          background: isCardActive ? "rgba(56, 189, 248, 0.1)" : "rgba(255,255,255,0.03)",
                          cursor: "pointer",
                          boxShadow: isCardActive ? "0 8px 28px rgba(0, 0, 0, 0.3)" : "0 2px 8px rgba(0,0,0,0.1)",
                          transition: "all 0.2s ease",
                          position: "relative",
                          overflow: "hidden",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "center"
                        }}
                        onMouseOver={e => { if(!isCardActive) e.currentTarget.style.background = "rgba(255,255,255,0.05)"; }}
                        onMouseOut={e => { if(!isCardActive) e.currentTarget.style.background = "rgba(255,255,255,0.03)"; }}
                      >
                        {isCardActive && <div style={{ position: "absolute", top: 0, left: 0, bottom: 0, width: "4px", background: "#38bdf8", boxShadow: "0 0 12px #38bdf8" }}></div>}
                        
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
                          <span style={{ fontSize: "11px", fontWeight: "800", color: isCardActive ? "#38bdf8" : "#94a3b8", background: isCardActive ? "rgba(56, 189, 248, 0.2)" : "rgba(255,255,255,0.06)", padding: "4px 10px", borderRadius: "6px", letterSpacing: "0.5px" }}>
                            Node #{idx + 1}
                          </span>
                          <span style={{ fontSize: "11px", fontWeight: "700", color: statusColor, display: "flex", alignItems: "center", gap: "4px", background: `${statusColor}15`, padding: "3px 8px", borderRadius: "6px" }}>
                            {statusIcon} {statusBadgeText}
                          </span>
                        </div>

                        <div style={{ fontSize: "15px", fontWeight: "800", color: isCardActive ? "#ffffff" : "#f1f5f9", lineHeight: "1.4", letterSpacing: "-0.2px" }}>
                          {typeof m === "string" 
                            ? m 
                            : (m.title || m.topic || m.topicTitle || m.topicName || m.label || m.name || m.concept || `Topic Node #${idx + 1}`)}
                        </div>

                        {(typeof m === "object" && m && (m.description || m.overview || m.summary)) && (
                          <div style={{
                            fontSize: "12px", color: "#94a3b8", marginTop: "8px", lineHeight: "1.5",
                            display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden"
                          }}>
                            {m.description || m.overview || m.summary}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </aside>

            {/* RIGHT COLUMN: Studio Form & Editor Workspace (Flex 1) */}
            <main style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              position: "relative"
            }}>
              {/* Subtle grid background for the editor */}
              <div style={{
                position: "absolute", top: 0, left: 0, right: 0, bottom: 0, pointerEvents: "none", zIndex: 0,
                backgroundImage: "linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)",
                backgroundSize: "40px 40px", opacity: 0.5
              }}></div>

              {/* Error Alert Banner */}
              {addTopicError && (
                <div style={{
                  margin: "32px 48px 0 48px",
                  padding: "16px 20px",
                  borderRadius: "12px",
                  background: "rgba(239, 68, 68, 0.1)",
                  border: "1px solid rgba(239, 68, 68, 0.2)",
                  color: "#fca5a5",
                  fontSize: "14px",
                  fontWeight: "600",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  zIndex: 1,
                  boxShadow: "0 10px 30px rgba(239, 68, 68, 0.1)"
                }}>
                  <span style={{ fontSize: "18px" }}>⚠️</span> {addTopicError}
                </div>
              )}

              {/* Main Editor Body */}
              <div style={{ flex: 1, padding: "48px", overflowY: "auto", zIndex: 1, scrollbarWidth: "thin", scrollbarColor: "rgba(255,255,255,0.1) transparent" }}>
                  /* Raw JSON Code Mode */
                  <div style={{ maxWidth: "860px", margin: "0 auto", height: "100%", display: "flex", flexDirection: "column", gap: "16px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "16px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                      <div>
                        <div style={{ fontSize: "13px", fontWeight: "600", color: "#8b5cf6", letterSpacing: "1px", textTransform: "uppercase", marginBottom: "8px" }}>
                          {isCreatingNewTopic ? "New Implementation" : "Parameter Editing"}
                        </div>
                        <h3 style={{ margin: 0, fontSize: "28px", fontWeight: "800", color: "#ffffff", letterSpacing: "-0.5px" }}>
                          {isCreatingNewTopic ? "Raw JSON Payload" : "Raw JSON Editor"}
                        </h3>
                        <div style={{ fontSize: "14px", color: "#64748b", marginTop: "8px" }}>
                          Directly manipulate the topic object. Validates automatically.
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playClockTick();
                          populateFormFromObject(JSON.parse(MINIMAL_TOPIC_EXAMPLE));
                        }}
                        style={{
                          padding: "10px 20px",
                          borderRadius: "10px",
                          border: "1px solid rgba(139, 92, 246, 0.3)",
                          background: "rgba(139, 92, 246, 0.1)",
                          color: "#c4b5fd",
                          fontSize: "14px",
                          fontWeight: "700",
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          transition: "all 0.2s"
                        }}
                        onMouseOver={e => { e.currentTarget.style.background = "rgba(139, 92, 246, 0.2)"; e.currentTarget.style.borderColor = "rgba(139, 92, 246, 0.5)"; }}
                        onMouseOut={e => { e.currentTarget.style.background = "rgba(139, 92, 246, 0.1)"; e.currentTarget.style.borderColor = "rgba(139, 92, 246, 0.3)"; }}
                      >
                        📋 Load Template
                      </button>
                    </div>

                    <textarea
                      value={customTopicJsonInput}
                      onChange={(e) => {
                        setCustomTopicJsonInput(e.target.value);
                        try {
                          const parsed = JSON.parse(e.target.value);
                          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
                            setFormTitle(parsed.title || "");
                            setFormDescription(parsed.description || "");
                            setFormMinutes(parsed.estimatedMinutes || 45);
                            setFormXp(parsed.xpReward || 50);
                            setFormSearchQuery(parsed.searchQuery || "");
                            setFormKeyPoints(Array.isArray(parsed.keyPoints) ? parsed.keyPoints.join("\n") : "");
                            setFormStatus(parsed.status || "locked");
                          }
                        } catch (_) {}
                        if (addTopicError) setAddTopicError("");
                      }}
                      placeholder="Paste or edit raw topic JSON payload..."
                      spellCheck="false"
                      style={{
                        flex: 1,
                        minHeight: "500px",
                        width: "100%",
                        padding: "24px",
                        borderRadius: "16px",
                        border: "1px solid rgba(255,255,255,0.08)",
                        background: "rgba(0, 0, 0, 0.4)",
                        color: "#38bdf8",
                        fontFamily: "'JetBrains Mono', 'Consolas', 'Courier New', monospace",
                        fontSize: "15px",
                        lineHeight: "1.7",
                        resize: "none",
                        outline: "none",
                        boxShadow: "inset 0 4px 20px rgba(0,0,0,0.2)",
                        transition: "border-color 0.2s"
                      }}
                      onFocus={e => { e.currentTarget.style.borderColor = "rgba(56, 189, 248, 0.4)"; }}
                      onBlur={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; }}
                    />
                  </div>
              </div>
            </main>

          </div>
        </div>
      )}
    </div>
  );
}

