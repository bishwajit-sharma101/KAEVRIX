"use client";

import React, { useState, useEffect, useRef } from "react";
import { fetchWithJobPolling } from "../../../utils/asyncJob";
import * as sound from "../../../utils/audio";
import { parseMarkdownToHTML } from "../../../utils/markdown";
import { trackTelemetry } from "../../../utils/telemetry.js";
import { StudyNotesContent } from "./StudyNotesContent";
import { getStatusConfig } from "./MilestoneNodes";
import CanvasRuneLoader from "../../Shared/CanvasRuneLoader";
import { getBackendUrl } from "../../../services/apiClient";

const BACKEND_URL = getBackendUrl();

export function MilestoneDetailPanel({ roadmapTopic, milestone, levelColor, onClose, onSearchDuel, onMarkComplete, onUpdateMilestoneData, onOpenNotes, onSelectVideo, isDarkMode, username, onChallengeBoss, roadmap, setStatus, setPracticeContext }) {
  const cfg = getStatusConfig(isDarkMode)[milestone.status] || getStatusConfig(isDarkMode).locked;
  const hasNotes = !!milestone.studyNotes;

  const [panelTheme, setPanelTheme] = useState(() => localStorage.getItem("milestone_panel_theme") || "medieval");
  const [videos, setVideos] = useState([]);
  const [loadingVideos, setLoadingVideos] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [revisedSubtopicIdx, setRevisedSubtopicIdx] = useState(null);

  const handleRevise = (subtopicName) => {
    try {
      const historyKey = `kaevrix_study_history_${username}`;
      const savedHistory = localStorage.getItem(historyKey);
      if (savedHistory) {
        const parsed = JSON.parse(savedHistory);
        if (Array.isArray(parsed)) {
          const match = parsed.find(item => 
            item.subTopic?.toLowerCase() === subtopicName.toLowerCase() || 
            item.video?.title?.toLowerCase() === subtopicName.toLowerCase() ||
            item.topic?.toLowerCase() === subtopicName.toLowerCase()
          );
          
          if (match && match.video) {
            sound.playMatchFound();
            if (onSelectVideo) {
              onSelectVideo({
                id: match.video.id || match.video.videoId,
                videoId: match.video.videoId || match.video.id,
                title: match.video.title,
                channel: match.video.channel,
                url: match.video.url
              });
            }
            onClose();
            return;
          }
        }
      }
      alert("No study history found for this subtopic. Play lesson to study.");
    } catch (e) {
      console.error("Failed to revise subtopic:", e);
    }
  };

  const keyPoints = milestone.keyPoints || [];
  const activeSubtopicIndex = milestone.subtopicIndex || 0;
  const isAllSubtopicsFinished = activeSubtopicIndex >= keyPoints.length;
  const isLight = !isDarkMode;

  const cleanMilestoneTitle = (title) => {
    if (!title) return "";
    const savedAnswers = localStorage.getItem(`kaevrix_roadmap_answers_${username}`);
    const answers = savedAnswers ? JSON.parse(savedAnswers) : null;
    const rawAns = answers && answers[0] ? answers[0].answer : "";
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

  useEffect(() => {
    setVideos([]);
    setHasSearched(false);
  }, [activeSubtopicIndex, milestone.id]);

  const handleSearchVideos = async () => {
    if (keyPoints.length === 0) return;
    const currentSubtopic = keyPoints[activeSubtopicIndex];
    const dynamicQuery = `${roadmapTopic} ${currentSubtopic} tutorial`;
    
    setLoadingVideos(true);
    setHasSearched(true);
    sound.playClockTick();
    
    try {
      const res = await fetch(BACKEND_URL + "/api/search?q=" + encodeURIComponent(dynamicQuery), {
        headers: { "Authorization": `Bearer ${localStorage.getItem("kaevrix_token")}` }
      });
      const data = await res.json();
      if (Array.isArray(data)) {
        setVideos(data.slice(0, 1));
      }
    } catch (err) {
      console.error("Error searching videos:", err);
    } finally {
      setLoadingVideos(false);
    }
  };

  const handleFinishSubtopic = () => {
    sound.playCorrect();
    onUpdateMilestoneData(milestone.id, { subtopicIndex: activeSubtopicIndex + 1 });
  };

  return (
    <div className={`er-quest-overlay ${panelTheme === "medieval" ? "er-rpg" : "er-modern"} ${isLight ? "er-light" : ""}`} onClick={onClose}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700;900&family=Cinzel+Decorative:wght@700&family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400;1,600&family=Outfit:wght@400;600;800&family=Inter:wght@400;500;600;700&display=swap');

        .er-quest-overlay {
          position: fixed;
          inset: 0;
          z-index: 1000;
          background: rgba(3, 3, 5, 0.95);
          backdrop-filter: blur(12px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          animation: erFadeIn 0.3s ease-out forwards;
        }

        @keyframes erFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .er-quest-panel {
          width: 95%;
          max-width: 1000px;
          max-height: 85vh;
          background: radial-gradient(circle at 50% 30%, #121216 0%, #060608 100%);
          border: 1px solid rgba(212, 175, 55, 0.3);
          box-shadow: 0 30px 80px rgba(0, 0, 0, 0.95), inset 0 0 40px rgba(0, 0, 0, 0.9), 0 0 25px rgba(212, 175, 55, 0.05);
          border-radius: 8px;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          position: relative;
          animation: erPanelSlideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        @keyframes erPanelSlideUp {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }

        .er-hud-body {
          display: flex;
          flex: 1;
          overflow: hidden;
        }

        @media (max-width: 768px) {
          .er-hud-body {
            flex-direction: column;
            overflow-y: auto;
          }
        }

        .er-hud-left {
          width: 42%;
          border-right: 1px solid rgba(212, 175, 55, 0.15);
          padding: 28px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          overflow-y: auto;
          background: rgba(0, 0, 0, 0.15);
        }

        @media (max-width: 768px) {
          .er-hud-left {
            width: 100%;
            border-right: none;
            border-bottom: 1px solid rgba(212, 175, 55, 0.15);
            overflow-y: visible;
          }
        }

        .er-hud-right {
          width: 58%;
          padding: 28px;
          display: flex;
          flex-direction: column;
          overflow-y: auto;
        }

        @media (max-width: 768px) {
          .er-hud-right {
            width: 100%;
            overflow-y: visible;
          }
        }

        .er-quest-title {
          font-family: 'Cinzel', serif;
          font-size: 24px;
          font-weight: 700;
          color: #dfd5be;
          text-transform: uppercase;
          letter-spacing: 2px;
          line-height: 1.3;
          margin-bottom: 12px;
          text-shadow: 0 2px 10px rgba(212, 175, 55, 0.25);
        }

        .er-lore-text {
          font-family: 'Cormorant Garamond', serif;
          font-size: 17px;
          font-style: italic;
          color: #a59b84;
          line-height: 1.6;
          margin-bottom: 24px;
        }

        .er-section-header {
          font-family: 'Cinzel', serif;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 3px;
          color: #dfd5be;
          text-transform: uppercase;
          margin-bottom: 20px;
          text-align: center;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
        }

        .er-section-header::before, .er-section-header::after {
          content: "";
          flex: 1;
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(212, 175, 55, 0.25), transparent);
        }

        .er-stats-row {
          display: flex;
          gap: 12px;
          margin-bottom: 24px;
        }

        .er-stat-card {
          flex: 1;
          background: rgba(10, 10, 12, 0.65);
          border: 1px solid rgba(212, 175, 55, 0.12);
          padding: 10px 14px;
          border-radius: 4px;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .er-stat-val {
          font-family: 'Cinzel', serif;
          font-size: 16px;
          font-weight: bold;
          color: #dfd5be;
        }

        .er-stat-label {
          font-family: 'Cormorant Garamond', serif;
          font-size: 12px;
          color: #a59b84;
          text-transform: uppercase;
          letter-spacing: 1px;
        }

        .er-steps-container {
          display: flex;
          flex-direction: column;
          gap: 16px;
          position: relative;
          padding-left: 20px;
        }

        .er-steps-connector {
          position: absolute;
          left: 8px;
          top: 15px;
          bottom: 15px;
          width: 1px;
          background: rgba(212, 175, 55, 0.15);
          z-index: 1;
        }

        .er-step-item {
          position: relative;
          z-index: 2;
        }

        .er-step-bullet {
          position: absolute;
          left: -20px;
          top: 13px;
          transform: translate(-50%, -50%);
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: #0d0d10;
          border: 1px solid rgba(212, 175, 55, 0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.3s ease;
        }

        .er-step-bullet.completed {
          border-color: #10b981;
          background: rgba(16, 185, 129, 0.15);
          box-shadow: 0 0 8px rgba(16, 185, 129, 0.4);
        }

        .er-step-bullet.active {
          border-color: #d4af37;
          background: #d4af37;
          box-shadow: 0 0 10px rgba(212, 175, 55, 0.5);
        }

        .er-step-card {
          background: rgba(14, 14, 18, 0.45);
          border: 1px solid rgba(255, 255, 255, 0.03);
          border-radius: 4px;
          padding: 12px 14px;
          transition: all 0.3s ease;
        }

        .er-step-card.active {
          background: rgba(20, 18, 16, 0.6);
          border: 1px solid rgba(212, 175, 55, 0.35);
          box-shadow: 0 4px 15px rgba(0,0,0,0.5), inset 0 0 12px rgba(212,175,55,0.02);
        }

        .er-step-title {
          font-family: 'Cormorant Garamond', serif;
          font-size: 16px;
          font-weight: 600;
          color: #dfd5be;
          line-height: 1.4;
        }

        .er-step-title.completed {
          color: #7e796c;
          text-decoration: line-through;
        }

        .er-step-title.active {
          font-weight: 700;
          color: #ffffff;
        }

        .er-stream-card {
          display: flex;
          gap: 12px;
          background: rgba(8, 8, 10, 0.85);
          border: 1px solid rgba(212, 175, 55, 0.18);
          border-radius: 4px;
          padding: 10px;
          align-items: center;
          margin-top: 12px;
        }

        .er-stream-thumb {
          width: 80px;
          height: 46px;
          border-radius: 3px;
          overflow: hidden;
          position: relative;
          border: 1px solid rgba(255,255,255,0.05);
          background: #000;
          flex-shrink: 0;
        }

        .er-btn {
          font-family: 'Cinzel', serif;
          font-size: 12px;
          font-weight: 600;
          letter-spacing: 2px;
          color: #dfd5be;
          background: rgba(18, 18, 22, 0.85);
          border: 1px solid rgba(212, 175, 55, 0.35);
          padding: 10px 18px;
          cursor: pointer;
          outline: none;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          border-radius: 3px;
          text-transform: uppercase;
        }

        .er-btn:hover:not(:disabled) {
          color: #ffffff;
          border-color: #d4af37;
          background: rgba(212, 175, 55, 0.08);
          box-shadow: 0 0 12px rgba(212, 175, 55, 0.15);
          transform: translateY(-1px);
        }

        .er-btn:disabled {
          opacity: 0.35;
          cursor: not-allowed;
        }

        .er-btn.primary {
          background: linear-gradient(135deg, #700000 0%, #3a0000 100%);
          border-color: rgba(212, 175, 55, 0.4);
          color: #ffffff;
          box-shadow: 0 4px 12px rgba(112, 0, 0, 0.25);
        }

        .er-btn.primary:hover:not(:disabled) {
          background: linear-gradient(135deg, #950000 0%, #4a0000 100%);
          border-color: #d4af37;
          box-shadow: 0 6px 18px rgba(112, 0, 0, 0.4), 0 0 8px rgba(212,175,55,0.15);
        }

        .er-btn.success {
          background: linear-gradient(135deg, #0d3d2a 0%, #062318 100%);
          border-color: rgba(16, 185, 129, 0.35);
          color: #ffffff;
          box-shadow: 0 4px 12px rgba(16, 185, 129, 0.15);
        }

        .er-btn.success:hover:not(:disabled) {
          border-color: #10b981;
          background: linear-gradient(135deg, #15573c 0%, #093424 100%);
          box-shadow: 0 0 12px rgba(16, 185, 129, 0.25);
        }

        .er-conjure-loader {
          display: flex;
          flex-direction: column;
          gap: 6px;
          align-items: center;
          justify-content: center;
          padding: 12px;
          border: 1px dashed rgba(212, 175, 55, 0.2);
          background: rgba(12, 12, 15, 0.4);
          border-radius: 4px;
          margin-top: 10px;
        }

        .er-conjure-text {
          font-family: 'Cormorant Garamond', serif;
          font-size: 14px;
          font-style: italic;
          color: #dfd5be;
          animation: erPulseText 2s infinite alternate;
        }

        @keyframes erPulseText {
          from { opacity: 0.5; }
          to { opacity: 1; text-shadow: 0 0 6px rgba(212,175,55,0.3); }
        }

        .er-aura-pulse {
          width: 30px;
          height: 1px;
          background: linear-gradient(90deg, transparent, #d4af37, transparent);
          animation: erAuraWidth 1.5s infinite alternate ease-in-out;
        }

        @keyframes erAuraWidth {
          from { width: 10px; opacity: 0.2; }
          to { width: 120px; opacity: 0.8; }
        }

        .er-close-corner {
          position: absolute;
          top: 16px;
          right: 16px;
          background: none;
          border: none;
          color: #a59b84;
          font-family: 'Cinzel', serif;
          font-size: 16px;
          cursor: pointer;
          transition: all 0.2s;
          padding: 4px;
          z-index: 10;
        }

        .er-close-corner:hover {
          color: #c8102e;
          text-shadow: 0 0 6px rgba(200, 16, 46, 0.5);
        }

        /* =========================================
           MODERN THEME OVERRIDES (Vercel/Stripe/Google)
           ========================================= */

        .er-quest-overlay.er-modern {
          background: rgba(6, 8, 12, 0.95);
          font-family: 'Inter', sans-serif;
        }

        .er-quest-overlay.er-modern .er-quest-panel {
          background: radial-gradient(circle at 50% 30%, #0d111c 0%, #05070a 100%);
          border: 1px solid rgba(255, 255, 255, 0.08);
          box-shadow: 0 30px 80px rgba(0, 0, 0, 0.95), inset 0 0 40px rgba(0, 0, 0, 0.8), 0 0 25px rgba(255, 106, 0, 0.03);
        }

        .er-quest-overlay.er-modern .er-hud-left {
          background: rgba(255, 255, 255, 0.01);
          border-right: 1px solid rgba(255, 255, 255, 0.06);
          font-family: 'Inter', sans-serif;
        }

        .er-quest-overlay.er-modern .er-hud-right {
          font-family: 'Inter', sans-serif;
        }

        .er-quest-overlay.er-modern .er-quest-title {
          font-family: 'Outfit', sans-serif;
          color: #ffffff;
          text-transform: none;
          letter-spacing: -0.5px;
          text-shadow: none;
          font-size: 26px;
          font-weight: 800;
        }

        .er-quest-overlay.er-modern .er-lore-text {
          font-family: 'Inter', sans-serif;
          font-size: 15px;
          font-style: normal;
          color: #94a3b8;
          line-height: 1.6;
        }

        .er-quest-overlay.er-modern .er-section-header {
          font-family: 'Outfit', sans-serif;
          color: #ffffff;
          text-transform: none;
          font-size: 14px;
          font-weight: 700;
          letter-spacing: 0px;
        }

        .er-quest-overlay.er-modern .er-section-header::before, 
        .er-quest-overlay.er-modern .er-section-header::after {
          background: rgba(255, 255, 255, 0.1);
        }

        .er-quest-overlay.er-modern .er-stat-card {
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid rgba(255, 255, 255, 0.06);
        }

        .er-quest-overlay.er-modern .er-stat-val {
          font-family: 'Outfit', sans-serif;
          color: #ff6a00;
          font-size: 18px;
        }

        .er-quest-overlay.er-modern .er-stat-label {
          font-family: 'Inter', sans-serif;
          color: #64748b;
          text-transform: none;
          letter-spacing: 0px;
        }

        .er-quest-overlay.er-modern .er-steps-connector {
          background: rgba(255, 255, 255, 0.08);
        }

        .er-quest-overlay.er-modern .er-step-bullet {
          border-color: rgba(255, 255, 255, 0.15);
          background: #080a10;
        }

        .er-quest-overlay.er-modern .er-step-bullet.completed {
          border-color: #10b981;
          background: #10b981;
          box-shadow: 0 0 10px rgba(16, 185, 129, 0.3);
        }

        .er-quest-overlay.er-modern .er-step-bullet.active {
          border-color: #ff6a00;
          background: #ff6a00;
          box-shadow: 0 0 12px rgba(255, 106, 0, 0.4);
        }

        .er-quest-overlay.er-modern .er-step-card {
          background: rgba(255, 255, 255, 0.015);
          border: 1px solid rgba(255, 255, 255, 0.04);
        }

        .er-quest-overlay.er-modern .er-step-card.active {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 106, 0, 0.35);
          box-shadow: 0 4px 20px rgba(0,0,0,0.4);
        }

        .er-quest-overlay.er-modern .er-step-title {
          font-family: 'Inter', sans-serif;
          font-size: 15px;
          color: #cbd5e1;
          text-decoration: none;
        }

        .er-quest-overlay.er-modern .er-step-title.completed {
          color: #64748b;
          text-decoration: line-through;
        }

        .er-quest-overlay.er-modern .er-step-title.active {
          color: #ffffff;
        }

        .er-quest-overlay.er-modern .er-stream-card {
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid rgba(255, 255, 255, 0.08);
        }

        .er-quest-overlay.er-modern .er-btn {
          font-family: 'Outfit', sans-serif;
          font-size: 13px;
          letter-spacing: 0px;
          color: #cbd5e1;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.12);
          text-transform: none;
          font-weight: 600;
          border-radius: 6px;
        }

        .er-quest-overlay.er-modern .er-btn:hover:not(:disabled) {
          color: #ffffff;
          border-color: rgba(255, 255, 255, 0.25);
          background: rgba(255, 255, 255, 0.08);
          box-shadow: 0 0 10px rgba(255, 255, 255, 0.05);
        }

        .er-quest-overlay.er-modern .er-btn.primary {
          background: linear-gradient(135deg, #ff6a00 0%, #ff8f00 100%);
          border-color: rgba(255, 255, 255, 0.06);
          color: #ffffff;
          box-shadow: 0 4px 12px rgba(255, 106, 0, 0.25);
        }

        .er-quest-overlay.er-modern .er-btn.primary:hover:not(:disabled) {
          background: linear-gradient(135deg, #ff8f00 0%, #ffa500 100%);
          box-shadow: 0 6px 18px rgba(255, 106, 0, 0.4);
        }

        .er-quest-overlay.er-modern .er-btn.success {
          background: linear-gradient(135deg, #059669 0%, #047857 100%);
          border-color: rgba(255, 255, 255, 0.06);
          color: #ffffff;
          box-shadow: 0 4px 12px rgba(5, 150, 105, 0.25);
        }

        .er-quest-overlay.er-modern .er-btn.success:hover:not(:disabled) {
          background: linear-gradient(135deg, #10b981 0%, #059669 100%);
          box-shadow: 0 0 12px rgba(16, 185, 129, 0.35);
        }

        .er-quest-overlay.er-modern .er-conjure-loader {
          border: 1px dashed rgba(255, 255, 255, 0.12);
          background: rgba(255, 255, 255, 0.01);
        }

        .er-quest-overlay.er-modern .er-conjure-text {
          font-family: 'Inter', sans-serif;
          font-style: normal;
          color: #94a3b8;
          animation: erPulseTextModern 2s infinite alternate;
        }

        @keyframes erPulseTextModern {
          from { opacity: 0.6; }
          to { opacity: 1; }
        }

        .er-quest-overlay.er-modern .er-aura-pulse {
          background: linear-gradient(90deg, transparent, #ff6a00, transparent);
        }

        .er-quest-overlay.er-modern .er-close-corner {
          font-family: sans-serif;
          color: #64748b;
        }

        .er-quest-overlay.er-modern .er-close-corner:hover {
          color: #ffffff;
          text-shadow: none;
        }

        /* =========================================
           LIGHT MODE OVERRIDES
           ========================================= */

        /* 1. Light RPG Theme Overrides */
        .er-quest-overlay.er-light.er-rpg {
          background: rgba(246, 243, 234, 0.65);
        }

        .er-quest-overlay.er-light.er-rpg .er-quest-panel {
          background: radial-gradient(circle at 50% 30%, #fdfbf7 0%, #f6f3ea 100%);
          border: 1px solid rgba(138, 115, 67, 0.4);
          box-shadow: 0 25px 60px rgba(0,0,0,0.15), inset 0 0 30px rgba(242, 237, 224, 0.6);
        }

        .er-quest-overlay.er-light.er-rpg .er-hud-left {
          background: rgba(138, 115, 67, 0.03);
          border-right: 1px solid rgba(138, 115, 67, 0.15);
        }

        .er-quest-overlay.er-light.er-rpg .er-quest-title {
          color: #5c4d37;
          text-shadow: 0 1px 4px rgba(138, 115, 67, 0.15);
        }

        .er-quest-overlay.er-light.er-rpg .er-lore-text {
          color: #7c6a4e;
        }

        .er-quest-overlay.er-light.er-rpg .er-section-header {
          color: #5c4d37;
        }

        .er-quest-overlay.er-light.er-rpg .er-section-header::before,
        .er-quest-overlay.er-light.er-rpg .er-section-header::after {
          background: linear-gradient(90deg, transparent, rgba(138, 115, 67, 0.25), transparent);
        }

        .er-quest-overlay.er-light.er-rpg .er-stat-card {
          background: rgba(253, 252, 249, 0.8);
          border: 1px solid rgba(138, 115, 67, 0.18);
        }

        .er-quest-overlay.er-light.er-rpg .er-stat-val {
          color: #8a7343;
        }

        .er-quest-overlay.er-light.er-rpg .er-stat-label {
          color: #7c6a4e;
        }

        .er-quest-overlay.er-light.er-rpg .er-steps-connector {
          background: rgba(138, 115, 67, 0.15);
        }

        .er-quest-overlay.er-light.er-rpg .er-step-bullet {
          border-color: rgba(138, 115, 67, 0.35);
          background: #fdfcf9;
        }

        .er-quest-overlay.er-light.er-rpg .er-step-bullet.completed {
          border-color: #10b981;
          background: rgba(16, 185, 129, 0.1);
        }

        .er-quest-overlay.er-light.er-rpg .er-step-bullet.active {
          border-color: #8a7343;
          background: #8a7343;
        }

        .er-quest-overlay.er-light.er-rpg .er-step-card {
          background: rgba(138, 115, 67, 0.02);
          border: 1px solid rgba(0, 0, 0, 0.03);
        }

        .er-quest-overlay.er-light.er-rpg .er-step-card.active {
          background: rgba(253, 252, 249, 0.95);
          border: 1.5px solid rgba(138, 115, 67, 0.5);
          box-shadow: 0 4px 12px rgba(138,115,67,0.08);
        }

        .er-quest-overlay.er-light.er-rpg .er-step-title {
          color: #5c4d37;
        }

        .er-quest-overlay.er-light.er-rpg .er-step-title.completed {
          color: #8b7c62;
        }

        .er-quest-overlay.er-light.er-rpg .er-step-title.active {
          color: #2c2518;
        }

        .er-quest-overlay.er-light.er-rpg .er-stream-card {
          background: rgba(253, 252, 249, 0.9);
          border: 1px solid rgba(138, 115, 67, 0.2);
        }

        .er-quest-overlay.er-light.er-rpg .er-stream-card div {
          color: #2c2518 !important;
        }

        .er-quest-overlay.er-light.er-rpg .er-btn {
          background: #fdfcf9;
          border-color: rgba(138, 115, 67, 0.4);
          color: #5c4d37;
        }

        .er-quest-overlay.er-light.er-rpg .er-btn:hover:not(:disabled) {
          background: rgba(138, 115, 67, 0.08);
          border-color: #8a7343;
          color: #2c2518;
        }

        .er-quest-overlay.er-light.er-rpg .er-btn.primary {
          background: linear-gradient(135deg, #a81111 0%, #700000 100%);
          border-color: rgba(138, 115, 67, 0.45);
          color: #ffffff;
        }

        .er-quest-overlay.er-light.er-rpg .er-btn.primary:hover:not(:disabled) {
          background: linear-gradient(135deg, #c51a1a 0%, #900000 100%);
        }

        .er-quest-overlay.er-light.er-rpg .er-btn.success {
          background: linear-gradient(135deg, #10b981 0%, #0d9488 100%);
          border-color: rgba(138, 115, 67, 0.35);
          color: #ffffff;
        }

        .er-quest-overlay.er-light.er-rpg .er-btn.success:hover:not(:disabled) {
          background: linear-gradient(135deg, #059669 0%, #0d9488 100%);
        }

        .er-quest-overlay.er-light.er-rpg .er-conjure-loader {
          border-color: rgba(138, 115, 67, 0.3);
          background: rgba(138, 115, 67, 0.04);
        }

        .er-quest-overlay.er-light.er-rpg .er-conjure-text {
          color: #5c4d37;
        }

        .er-quest-overlay.er-light.er-rpg .er-aura-pulse {
          background: linear-gradient(90deg, transparent, #8a7343, transparent);
        }

        .er-quest-overlay.er-light.er-rpg .er-close-corner {
          color: #7c6a4e;
        }

        .er-quest-overlay.er-light.er-rpg .er-close-corner:hover {
          color: #a81111;
        }

        .er-quest-overlay.er-light.er-rpg .er-style-toggle-btn {
          background: #fdfcf9;
          border-color: rgba(138, 115, 67, 0.3);
          color: #5c4d37;
        }

        /* 2. Light Modern Theme Overrides */
        .er-quest-overlay.er-light.er-modern {
          background: rgba(255, 255, 255, 0.65);
        }

        .er-quest-overlay.er-light.er-modern .er-quest-panel {
          background: radial-gradient(circle at 50% 30%, #ffffff 0%, #f8fafc 100%);
          border: 1px solid rgba(0, 0, 0, 0.08);
          box-shadow: 0 30px 80px rgba(0, 0, 0, 0.12), inset 0 0 40px rgba(255, 255, 255, 0.9);
        }

        .er-quest-overlay.er-light.er-modern .er-hud-left {
          background: rgba(0, 0, 0, 0.015);
          border-right: 1px solid rgba(0, 0, 0, 0.05);
        }

        .er-quest-overlay.er-light.er-modern .er-quest-title {
          color: #0f172a;
        }

        .er-quest-overlay.er-light.er-modern .er-lore-text {
          color: #475569;
        }

        .er-quest-overlay.er-light.er-modern .er-section-header {
          color: #0f172a;
        }

        .er-quest-overlay.er-light.er-modern .er-section-header::before, 
        .er-quest-overlay.er-light.er-modern .er-section-header::after {
          background: rgba(0, 0, 0, 0.06);
        }

        .er-quest-overlay.er-light.er-modern .er-stat-card {
          background: #ffffff;
          border: 1px solid rgba(0, 0, 0, 0.05);
        }

        .er-quest-overlay.er-light.er-modern .er-stat-val {
          color: #ff6a00;
        }

        .er-quest-overlay.er-light.er-modern .er-stat-label {
          color: #64748b;
        }

        .er-quest-overlay.er-light.er-modern .er-steps-connector {
          background: rgba(0, 0, 0, 0.05);
        }

        .er-quest-overlay.er-light.er-modern .er-step-bullet {
          border-color: rgba(0, 0, 0, 0.1);
          background: #ffffff;
        }

        .er-quest-overlay.er-light.er-modern .er-step-bullet.completed {
          border-color: #10b981;
          background: #10b981;
        }

        .er-quest-overlay.er-light.er-modern .er-step-bullet.active {
          border-color: #ff6a00;
          background: #ff6a00;
          box-shadow: 0 0 10px rgba(255, 106, 0, 0.35);
        }

        .er-quest-overlay.er-light.er-modern .er-step-card {
          background: rgba(0, 0, 0, 0.005);
          border: 1px solid rgba(0, 0, 0, 0.02);
        }

        .er-quest-overlay.er-light.er-modern .er-step-card.active {
          background: #ffffff;
          border: 1px solid rgba(255, 106, 0, 0.3);
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.04);
        }

        .er-quest-overlay.er-light.er-modern .er-step-title {
          color: #475569;
        }

        .er-quest-overlay.er-light.er-modern .er-step-title.completed {
          color: #94a3b8;
        }

        .er-quest-overlay.er-light.er-modern .er-step-title.active {
          color: #0f172a;
        }

        .er-quest-overlay.er-light.er-modern .er-stream-card {
          background: #ffffff;
          border: 1px solid rgba(0, 0, 0, 0.06);
        }

        .er-quest-overlay.er-light.er-modern .er-stream-card div {
          color: #0f172a !important;
        }

        .er-quest-overlay.er-light.er-modern .er-btn {
          background: #ffffff;
          border: 1px solid rgba(0, 0, 0, 0.08);
          color: #475569;
        }

        .er-quest-overlay.er-light.er-modern .er-btn:hover:not(:disabled) {
          background: #f8fafc;
          color: #0f172a;
          border-color: rgba(0, 0, 0, 0.15);
        }

        .er-quest-overlay.er-light.er-modern .er-btn.primary {
          background: linear-gradient(135deg, #ff6a00 0%, #ff8f00 100%);
          border-color: rgba(0, 0, 0, 0.05);
          color: #ffffff;
        }

        .er-quest-overlay.er-light.er-modern .er-btn.primary:hover:not(:disabled) {
          background: linear-gradient(135deg, #ff8f00 0%, #ffa500 100%);
        }

        .er-quest-overlay.er-light.er-modern .er-btn.success {
          background: linear-gradient(135deg, #10b981 0%, #059669 100%);
          border-color: rgba(0, 0, 0, 0.05);
          color: #ffffff;
        }

        .er-quest-overlay.er-light.er-modern .er-btn.success:hover:not(:disabled) {
          background: linear-gradient(135deg, #34d399 0%, #10b981 100%);
        }

        .er-quest-overlay.er-light.er-modern .er-conjure-loader {
          border-color: rgba(0, 0, 0, 0.06);
          background: rgba(0, 0, 0, 0.01);
        }

        .er-quest-overlay.er-light.er-modern .er-conjure-text {
          color: #64748b;
        }

        .er-quest-overlay.er-light.er-modern .er-close-corner {
          color: #64748b;
        }

        .er-quest-overlay.er-light.er-modern .er-close-corner:hover {
          color: #0f172a;
        }
      `}</style>

      <div
        onClick={e => e.stopPropagation()}
        className="er-quest-panel"
      >
        {/* Style Toggle Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            sound.playClockTick();
            const nextTheme = panelTheme === "medieval" ? "modern" : "medieval";
            setPanelTheme(nextTheme);
            localStorage.setItem("milestone_panel_theme", nextTheme);
          }}
          className="er-btn"
          style={{
            position: "absolute",
            top: "14px",
            right: "48px",
            background: panelTheme === "medieval"
              ? (isLight ? "#fdfcf9" : "rgba(18, 18, 22, 0.85)")
              : (isLight ? "#ffffff" : "rgba(255, 255, 255, 0.02)"),
            borderColor: panelTheme === "medieval"
              ? (isLight ? "rgba(138, 115, 67, 0.3)" : "rgba(212, 175, 55, 0.4)")
              : (isLight ? "rgba(0, 0, 0, 0.08)" : "rgba(255, 255, 255, 0.15)"),
            color: panelTheme === "medieval"
              ? (isLight ? "#5c4d37" : "#dfd5be")
              : (isLight ? "#475569" : "#94a3b8"),
            fontFamily: panelTheme === "medieval" ? "'Cinzel', serif" : "'Outfit', sans-serif",
            fontSize: "10px",
            fontWeight: "700",
            padding: "5px 12px",
            borderRadius: panelTheme === "medieval" ? "3px" : "6px",
            cursor: "pointer",
            textTransform: "uppercase",
            letterSpacing: "1px",
            transition: "all 0.2s",
            zIndex: 10
          }}
        >
          {panelTheme === "medieval" ? "✨ RPG Realm" : "✨ Modern Style"}
        </button>

        {/* Close Button */}
        <button onClick={onClose} className="er-close-corner">✕</button>

        {/* HUD Split Body */}
        <div className="er-hud-body">
          
          {/* Left Panel: Quest Logs */}
          <div className="er-hud-left">
            <div>
              {/* Status Badge */}
              <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "16px" }}>
                <span style={{
                  fontFamily: panelTheme === "medieval" ? "'Cinzel', serif" : "'Outfit', sans-serif",
                  fontSize: "10px",
                  fontWeight: "bold",
                  color: milestone.status === "locked" ? (isLight ? "#64748b" : "#7c7267") : levelColor,
                  border: panelTheme === "medieval" 
                    ? `1px solid ${milestone.status === "locked" ? (isLight ? "rgba(138, 115, 67, 0.2)" : "rgba(138, 115, 67, 0.15)") : `${levelColor}44`}`
                    : `1px solid ${milestone.status === "locked" ? (isLight ? "rgba(0, 0, 0, 0.08)" : "rgba(255,255,255,0.08)") : `${levelColor}22`}`,
                  background: panelTheme === "medieval"
                    ? `${milestone.status === "locked" ? "transparent" : `${levelColor}08`}`
                    : `${milestone.status === "locked" ? "rgba(0, 0, 0, 0.02)" : `${levelColor}15`}`,
                  padding: "3px 10px",
                  borderRadius: panelTheme === "medieval" ? "3px" : "6px",
                  letterSpacing: "1px",
                  textTransform: "uppercase"
                }}>
                  {cfg.label}
                </span>
                {milestone.status !== "locked" && (
                  <span style={{
                    fontFamily: panelTheme === "medieval" ? "'Cinzel', serif" : "'Outfit', sans-serif",
                    fontSize: "10px",
                    fontWeight: "bold",
                    color: panelTheme === "medieval" ? (isLight ? "#8a7343" : "#d4af37") : (isLight ? "#ff6a00" : "#6366f1"),
                    border: panelTheme === "medieval" ? (isLight ? "1px solid rgba(138, 115, 67, 0.25)" : "1px solid rgba(212, 175, 55, 0.25)") : (isLight ? "1px solid rgba(255, 106, 0, 0.25)" : "1px solid rgba(99, 102, 241, 0.2)"),
                    background: panelTheme === "medieval" ? "rgba(138, 115, 67, 0.04)" : (isLight ? "rgba(255, 106, 0, 0.06)" : "rgba(99, 102, 241, 0.04)"),
                    padding: "3px 10px",
                    borderRadius: panelTheme === "medieval" ? "3px" : "6px",
                    letterSpacing: "1px",
                    textTransform: "uppercase"
                  }}>
                    {panelTheme === "medieval" ? "ACTIVE LOG" : "Active Module"}
                  </span>
                )}
              </div>

              {/* Title & Lore Description */}
              <h2 className="er-quest-title">
                {cleanMilestoneTitle(milestone.title)}
              </h2>
              
              <p className="er-lore-text">
                {cleanMilestoneTitle(milestone.description).replace("Get started with Module,", "Get started,")}
              </p>

              {/* Core Stats Row */}
              <div className="er-stats-row">
                <div className="er-stat-card">
                  <span className="er-stat-val" style={{ color: panelTheme === "medieval" ? (isLight ? "#8a7343" : "#d4af37") : "#ff6a00" }}>+{milestone.xpReward} XP</span>
                  <span className="er-stat-label">{panelTheme === "medieval" ? "Trial Reward" : "XP Reward"}</span>
                </div>
                {milestone.estimatedMinutes && (
                  <div className="er-stat-card">
                    <span className="er-stat-val">⏱ {milestone.estimatedMinutes}m</span>
                    <span className="er-stat-label">{panelTheme === "medieval" ? "Estimated" : "Duration"}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Panel: Mission Progression Steps */}
          <div className="er-hud-right">
            <h3 className="er-section-header">
              {panelTheme === "medieval" ? "✦ STEPS OF THE TRIAL ✦" : "Module Lessons"}
            </h3>

            {keyPoints.length > 0 ? (
              <div className="er-steps-container">
                <div className="er-steps-connector" />

                {keyPoints.map((pt, i) => {
                  const isFinished = milestone.status === "completed" || i < activeSubtopicIndex;
                  const isUnlocked = milestone.status !== "locked" && i === activeSubtopicIndex;
                  const isLocked = milestone.status === "locked" || i > activeSubtopicIndex;

                  return (
                    <div key={i} className="er-step-item" style={{ opacity: isLocked ? (isLight ? 0.65 : 0.4) : 1 }}>
                      {/* Step Indicator Connector Node */}
                      <div className={`er-step-bullet ${isFinished ? "completed" : isUnlocked ? "active" : ""}`}>
                        {isFinished && <span style={{ color: "#10b981", fontSize: "9px", fontWeight: "900" }}>✓</span>}
                        {isUnlocked && <span style={{ color: panelTheme === "medieval" ? (isLight ? "#fff" : "#000") : "#fff", fontSize: "8px", fontWeight: "900" }}>▶</span>}
                      </div>

                      {/* Subtopic Card */}
                      <div 
                        className={`er-step-card ${isUnlocked ? "active" : ""}`}
                        onClick={() => {
                          if (isFinished) {
                            sound.playClockTick();
                            handleRevise(pt);
                          }
                        }}
                        style={{
                          cursor: isFinished ? "pointer" : "default"
                        }}
                      >
                        <div className={`er-step-title ${isFinished ? "completed" : isUnlocked ? "active" : ""}`}>
                          {pt}
                        </div>

                        {/* Active Trial Control Center */}
                        {isUnlocked && (
                          <div style={{ paddingLeft: "4px" }}>
                            <button
                              onClick={handleFinishSubtopic}
                              style={{ marginTop: "12px", width: "100%" }}
                              className={`er-btn ${panelTheme === "medieval" ? "er-btn-themed-medieval" : "er-btn-themed-neon"}`}
                            >
                              {panelTheme === "medieval" ? "✓ SEAL STEP" : "✓ Mark Step Complete"}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: "40px 0", fontFamily: panelTheme === "medieval" ? "'Cormorant Garamond', serif" : "'Inter', sans-serif", fontStyle: "italic", color: "#a59b84" }}>
                No objectives defined for this milestone trial.
              </div>
            )}
          </div>
        </div>

        {/* Footer command panel */}
        <div style={{
          padding: "16px 28px",
          borderTop: panelTheme === "medieval" ? (isLight ? "1px solid rgba(138, 115, 67, 0.15)" : "1px solid rgba(212, 175, 55, 0.15)") : (isLight ? "1px solid rgba(0, 0, 0, 0.06)" : "1px solid rgba(255, 255, 255, 0.08)"),
          display: "flex", gap: "12px",
          background: panelTheme === "medieval"
            ? (isLight ? "#f3eee0" : "rgba(5, 5, 6, 0.4)")
            : (isLight ? "#f1f5f9" : "rgba(5, 5, 6, 0.4)"),
          flexDirection: "row",
          justifyContent: "flex-end"
        }}>


          {milestone.status === "unlocked" && onChallengeBoss && (
            <button
              disabled={!isAllSubtopicsFinished}
              onClick={() => {
                if (!isAllSubtopicsFinished) return;
                sound.playClockTick();
                onChallengeBoss(milestone);
                onClose();
              }}
              className="er-btn primary"
              style={{
                flex: 1,
                opacity: isAllSubtopicsFinished ? 1 : 0.5,
                cursor: isAllSubtopicsFinished ? "pointer" : "not-allowed"
              }}
            >
              {isAllSubtopicsFinished
                ? (panelTheme === "medieval" ? "⚔️ CHALLENGE BOSS" : "Challenge Boss")
                : (panelTheme === "medieval" ? "🔒 BOSS LOCKED (FINISH ALL STEPS)" : "🔒 Boss Locked (Finish All Steps)")
              }
            </button>
          )}

          {isAllSubtopicsFinished && (
            <button
              onClick={() => {
                sound.playClockTick();
                const levelNum = roadmap.level1?.milestones?.find(m => m.id === milestone.id) ? 1 :
                                 roadmap.level2?.milestones?.find(m => m.id === milestone.id) ? 2 : 3;
                const levelMilestones = levelNum === 1 ? roadmap.level1.milestones :
                                        levelNum === 2 ? roadmap.level2.milestones :
                                        roadmap.level3?.milestones || [];
                setPracticeContext({
                  topic: roadmapTopic,
                  level: levelNum,
                  milestoneId: milestone.id,
                  milestones: levelMilestones
                });
                setStatus("practice_sheet");
                onClose();
              }}
              className="er-btn"
              style={{
                flex: 1,
                background: panelTheme === "medieval" 
                  ? "linear-gradient(135deg, #b45309 0%, #d97706 100%)" 
                  : "linear-gradient(135deg, #0d9488 0%, #14b8a6 100%)",
                borderColor: panelTheme === "medieval" ? "#d97706" : "#14b8a6",
                color: "#ffffff"
              }}
            >
              {panelTheme === "medieval" ? "📜 CLAIM PRACTICE SHEET" : "🧪 Get Practice Sheet"}
            </button>
          )}

          {milestone.status === "unlocked" && isAllSubtopicsFinished && (
            <button
              onClick={() => { sound.playClockTick(); onMarkComplete(milestone); onClose(); }}
              className="er-btn success"
              style={{ flex: 1 }}
            >
              {panelTheme === "medieval" ? "✓ CLAIM MILESTONE COMPLETE" : "✓ Complete Milestone"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
export default MilestoneDetailPanel;
