import { useState, useEffect, useMemo, useRef } from "react";
import * as sound from "../../utils/audio";
import CommunityTab from "../Community/CommunityTab";
import { avatarService } from "../../utils/avatar";
import { UserAvatar } from "../../components/common/UserAvatar";
import { storageService } from "../../services/storageService";
import { getBackendUrl } from "../../services/apiClient";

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
  setAvatar,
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
  setShowSystemSettings,
  stopCinematic = false,
  setStopCinematic,
  cinematicIntro = false
}) {
  const profileAccentColor = "#a855f7"; // premium neon purple/violet
  const profileAccentBg = "rgba(168, 85, 247, 0.15)";
  const profileAccentBorder = "1.5px solid #a855f7";

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cosmeticIndex, setCosmeticIndex] = useState(0);
  const [videoPfpUrl, setVideoPfpUrl] = useState("");
  const [videoPfpError, setVideoPfpError] = useState("");
  const [isSavingVideoPfp, setIsSavingVideoPfp] = useState(false);
  const videoInputRef = useRef(null);
  const [isBannerHovered, setIsBannerHovered] = useState(false);
  const [isAvatarHovered, setIsAvatarHovered] = useState(false);
  const [mediaModalTarget, setMediaModalTarget] = useState(null); // null | "avatar" | "banner"
  const [mediaUrlInput, setMediaUrlInput] = useState("");
  const [mediaError, setMediaError] = useState("");
  const [isSavingMedia, setIsSavingMedia] = useState(false);
  const mediaFileInputRef = useRef(null);
  const [pendingMediaSrc, setPendingMediaSrc] = useState("");
  const [pendingMediaFile, setPendingMediaFile] = useState(null);
  const [pendingMediaIsVideo, setPendingMediaIsVideo] = useState(false);
  const [cropPos, setCropPos] = useState({ x: 50, y: 50, zoom: 1 });
  const dragRef = useRef(null);
  const bannerRef = useRef(null);
  const bannerVideoRef = useRef(null);
  const [bannerAspect, setBannerAspect] = useState(3.8);
  const [bannerVideoEnded, setBannerVideoEnded] = useState(false);
  const [bannerEditSlot, setBannerEditSlot] = useState("pic"); // "pic" | "video"
  const [draftBannerPic, setDraftBannerPic] = useState({ src: "", file: null, pos: { x: 50, y: 50, zoom: 1 } });
  const [draftBannerVideo, setDraftBannerVideo] = useState({ src: "", file: null, pos: { x: 50, y: 50, zoom: 1 } });
  const [introPhase, setIntroPhase] = useState(cinematicIntro ? "banner" : "done");
  const [bannerVideoReadyToPlay, setBannerVideoReadyToPlay] = useState(!cinematicIntro);
  const [isBannerMuted, setIsBannerMuted] = useState(false);
  const [shrinkRect, setShrinkRect] = useState(null);

  useEffect(() => {
    if (!cinematicIntro) {
      setIntroPhase("done");
      setBannerVideoReadyToPlay(true);
      setShrinkRect(null);
      return;
    }
    setIntroPhase("banner");
    setBannerVideoReadyToPlay(false);
    setBannerVideoEnded(false);
    setShrinkRect(null);
    setIsBannerMuted(false);
  }, [username, cinematicIntro]);

  const startBoxShrink = () => {
    if (bannerRef.current) {
      const r = bannerRef.current.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setShrinkRect({ top: r.top, left: r.left, width: r.width, height: r.height });
      }
    }
    setIntroPhase("shrinking");
  };

  useEffect(() => {
    if (!cinematicIntro || loading) return;
    const tPlay = setTimeout(() => {
      setBannerVideoReadyToPlay(true);
      bannerVideoRef.current?.play().catch(() => {});
    }, 1400);
    const tShrink = setTimeout(startBoxShrink, 11400);
    const tAvatar = setTimeout(() => setIntroPhase("avatar"), 12700);
    const tDone = setTimeout(() => setIntroPhase("done"), 13250);
    return () => {
      clearTimeout(tPlay);
      clearTimeout(tShrink);
      clearTimeout(tAvatar);
      clearTimeout(tDone);
    };
  }, [cinematicIntro, loading, username]);

  const skipCinematicIntro = () => {
    if (introPhase !== "banner") return;
    setBannerVideoReadyToPlay(true);
    bannerVideoRef.current?.play().catch(() => {});
    startBoxShrink();
    setTimeout(() => setIntroPhase("avatar"), 1300);
    setTimeout(() => setIntroPhase("done"), 1850);
  };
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
      const BACKEND_URL = getBackendUrl();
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

    const makeRandomArray = (count, generator) => {
      const arr = [];
      for (let i = 0; i < count; i++) {
        arr.push(generator(i));
      }
      return arr;
    };

    configs["inferno"] = makeRandomArray(40, () => ({
      left: Math.random() * 100,
      size: 4 + Math.random() * 8,
      color: Math.random() > 0.5 ? "#ffaa00" : "#ff3300",
      delay: Math.random() * 2,
      duration: 1 + Math.random() * 2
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

    return configs;
  }, [profileEffect]);

  const backgroundEffectsElement = useMemo(() => (
    <>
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

      {/* Lo-Fi Study Effect */}
      {profileEffect === "lofi-study" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1, overflow: "hidden" }}>
          <div style={{
            position: "absolute", top: "-10%", left: "-10%", width: "60%", height: "120%",
            background: "linear-gradient(105deg, rgba(245, 230, 211, 0.08) 0%, transparent 60%)",
            transformOrigin: "top left",
            animation: "warmLightRay 8s ease-in-out infinite",
            zIndex: -1
          }} />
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

      {/* Boba Cafe Effect */}
      {profileEffect === "boba-cafe" && (
        <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 1, overflow: "hidden" }}>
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
      document.body.style.removeProperty("--header-search-bg");
      document.body.style.removeProperty("--header-search-border");
      return;
    }

    if (profileEffect === "inferno") {
      document.body.style.setProperty("--text-light", "#ffffff");
      document.body.style.setProperty("--text-muted", "rgba(255, 255, 255, 0.6)");
      document.body.style.setProperty("--bg-dark-base", "rgba(0, 0, 0, 0.5)");
      document.body.style.setProperty("--bg-dark-surface", "rgba(0, 0, 0, 0.5)");
      document.body.style.background = "linear-gradient(135deg, #1a0f08 0%, #0d0704 100%)";
      document.body.style.setProperty("--header-search-bg", "rgba(10, 6, 4, 0.65)");
      document.body.style.setProperty("--header-search-border", "1.5px solid rgba(255, 106, 0, 0.25)");
    } else if (profileEffect === "lofi-study") {
      document.body.style.setProperty("--text-light", "#f5e6d3");
      document.body.style.setProperty("--text-muted", "#c2b5a3");
      document.body.style.setProperty("--bg-dark-base", "rgba(0, 0, 0, 0.4)");
      document.body.style.setProperty("--bg-dark-surface", "rgba(0, 0, 0, 0.4)");
      document.body.style.background = "linear-gradient(135deg, #131110 0%, #0b0a09 100%)";
      document.body.style.setProperty("--header-search-bg", "rgba(19, 17, 16, 0.72)");
      document.body.style.setProperty("--header-search-border", "1.5px solid rgba(217, 119, 6, 0.3)");
    } else if (profileEffect === "boba-cafe") {
      document.body.style.setProperty("--text-light", "#3e2723");
      document.body.style.setProperty("--text-muted", "#795548");
      document.body.style.setProperty("--bg-dark-base", "#fbf3e6");
      document.body.style.setProperty("--bg-dark-surface", "#fffdfa");
      document.body.style.background = "linear-gradient(135deg, #fdf5e6 0%, #f5deb3 100%)";
      document.body.style.setProperty("--header-search-bg", "rgba(255, 253, 250, 0.92)");
      document.body.style.setProperty("--header-search-border", "1.5px solid rgba(92, 58, 33, 0.2)");
    }

    return () => {
      document.body.style.removeProperty("background");
      document.body.style.removeProperty("--text-light");
      document.body.style.removeProperty("--text-muted");
      document.body.style.removeProperty("--bg-dark-base");
      document.body.style.removeProperty("--bg-dark-surface");
      document.body.style.removeProperty("--header-search-bg");
      document.body.style.removeProperty("--header-search-border");
      document.body.style.removeProperty("transition");
    };
  }, [profileEffect]);
  if (loading) {
    return (
      <>
        {cinematicIntro && (
          <div style={{ position: "fixed", inset: 0, zIndex: 100000, background: "#050507" }} />
        )}
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", height: "100%" }}>
          <div style={{ width: "2px", height: "40px", background: profileAccentColor, animation: "pulse 1s infinite" }} />
        </div>
      </>
    );
  }
  const handleCycleCosmetics = async () => {
    const nextIndex = (cosmeticIndex + 1) % PRESET_COSMETICS.length;
    const nextCosmetics = PRESET_COSMETICS[nextIndex];
    setCosmeticIndex(nextIndex);

    try {
      const BACKEND_URL = getBackendUrl();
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
    localStorage.setItem("kaevrix_avatar_pos", "50% 50% 1");
    setAvatar?.(newAvatar);
    setProfile(prev => prev ? {
      ...prev,
      avatar: newAvatar,
      cosmetics: { ...(prev.cosmetics || {}), avatarSeed: newSeed, avatarPosition: "50% 50% 1" }
    } : prev);

    try {
      const BACKEND_URL = getBackendUrl();
      const res = await fetch(`${BACKEND_URL}/api/profile/cosmetics`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("kaevrix_token")}`
        },
        body: JSON.stringify({
          username,
          avatar: newAvatar,
          avatarSeed: newSeed,
          avatarPosition: "50% 50% 1"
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

  const handleSaveVideoAvatar = async (videoSrc) => {
    const trimmed = (videoSrc || "").trim();
    if (!trimmed) {
      setVideoPfpError("Enter a video URL or choose a file.");
      return;
    }
    if (!avatarService.isVideoAvatar(trimmed) && !avatarService.isGifAvatar(trimmed)) {
      setVideoPfpError("Use a direct .mp4/.webm/.mov/.gif link or file.");
      return;
    }
    setVideoPfpError("");
    setIsSavingVideoPfp(true);
    try {
      const BACKEND_URL = getBackendUrl();
      const res = await fetch(`${BACKEND_URL}/api/profile/cosmetics`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("kaevrix_token")}`
        },
        body: JSON.stringify({ username, avatar: trimmed })
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setVideoPfpError(errData.error || "Failed to save video PFP.");
        return;
      }
      storageService.setItem(storageService.STORAGE_KEYS?.AVATAR || "kaevrix_avatar", trimmed);
      setAvatar?.(trimmed);
      setProfile(prev => prev ? { ...prev, avatar: trimmed } : prev);
      setVideoPfpUrl("");
      sound.playCorrect();
      fetchProfile();
    } catch (err) {
      console.error(err);
      setVideoPfpError("Network error while saving video PFP.");
    } finally {
      setIsSavingVideoPfp(false);
    }
  };

  const handleVideoFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("video/") && file.type !== "image/gif") {
      setVideoPfpError("Please select a valid video or GIF file (.mp4, .webm, .mov, .gif).");
      return;
    }
    setVideoPfpError("");
    setIsSavingVideoPfp(true);
    try {
      const BACKEND_URL = getBackendUrl();
      const upRes = await fetch(`${BACKEND_URL}/api/profile/upload-media`, {
        method: "POST",
        headers: {
          "Content-Type": file.type,
          "Authorization": `Bearer ${localStorage.getItem("kaevrix_token")}`
        },
        body: file
      });
      const upData = await upRes.json().catch(() => ({}));
      if (!upRes.ok || !upData.url) {
        setVideoPfpError(upData.error || "Failed to upload video.");
        return;
      }
      await handleSaveVideoAvatar(upData.url);
    } catch (err) {
      console.error(err);
      setVideoPfpError("Network error while uploading video.");
    } finally {
      setIsSavingVideoPfp(false);
      e.target.value = "";
    }
  };

  const parsePosString = (str) => {
    const [xStr = "50%", yStr = "50%", zStr = "1"] = String(str || "50% 50% 1").split(" ");
    return {
      x: Math.min(100, Math.max(0, parseFloat(xStr) || 50)),
      y: Math.min(100, Math.max(0, parseFloat(yStr) || 50)),
      zoom: Math.min(2.5, Math.max(1, parseFloat(zStr) || 1)),
    };
  };

  const openMediaModal = (target) => {
    sound.playClockTick();
    setMediaModalTarget(target);
    setMediaUrlInput("");
    setMediaError("");
    setPendingMediaFile(null);
    if (target === "banner") {
      if (bannerRef.current && bannerRef.current.clientHeight > 0) {
        setBannerAspect(Number((bannerRef.current.clientWidth / bannerRef.current.clientHeight).toFixed(3)));
      }
      const rawPic = profile?.cosmetics?.banner || "";
      const rawVid = profile?.cosmetics?.bannerVideo || "";
      const isLegacyVid = avatarService.isVideoAvatar(rawPic);
      const picSrc = rawPic && rawPic !== "none" && !isLegacyVid ? avatarService.resolveMediaUrl(rawPic) : "";
      const vidSrc = rawVid ? avatarService.resolveMediaUrl(rawVid) : (isLegacyVid ? avatarService.resolveMediaUrl(rawPic) : "");
      const picPos = parsePosString(profile?.cosmetics?.bannerPosition);
      const vidPos = parsePosString(rawVid ? profile?.cosmetics?.bannerVideoPosition : profile?.cosmetics?.bannerPosition);

      setDraftBannerPic({ src: picSrc, file: null, pos: picPos });
      setDraftBannerVideo({ src: vidSrc, file: null, pos: vidPos });
      const initialSlot = vidSrc && !picSrc ? "video" : "pic";
      setBannerEditSlot(initialSlot);
      setPendingMediaSrc(initialSlot === "video" ? vidSrc : picSrc);
      setPendingMediaIsVideo(initialSlot === "video");
      setCropPos(initialSlot === "video" ? vidPos : picPos);
    } else {
      const existing = profile?.avatar || "";
      const hasCustom = avatarService.isVideoAvatar(existing) || avatarService.isCustomPhotoAvatar(existing);
      setPendingMediaSrc(hasCustom ? avatarService.resolveMediaUrl(existing) : "");
      setPendingMediaIsVideo(avatarService.isVideoAvatar(existing));
      setCropPos(parsePosString(profile?.cosmetics?.avatarPosition));
    }
  };

  const switchBannerSlot = (slot) => {
    // Save current slot's cropPos before switching
    if (bannerEditSlot === "pic") {
      setDraftBannerPic(prev => ({ ...prev, pos: cropPos }));
    } else {
      setDraftBannerVideo(prev => ({ ...prev, pos: cropPos }));
    }
    setBannerEditSlot(slot);
    setMediaUrlInput("");
    setMediaError("");
    if (slot === "pic") {
      setPendingMediaSrc(draftBannerPic.src);
      setPendingMediaFile(draftBannerPic.file);
      setPendingMediaIsVideo(false);
      setCropPos(draftBannerPic.pos);
    } else {
      setPendingMediaSrc(draftBannerVideo.src);
      setPendingMediaFile(draftBannerVideo.file);
      setPendingMediaIsVideo(true);
      setCropPos(draftBannerVideo.pos);
    }
  };

  const handleLoadUrlPreview = () => {
    const trimmed = mediaUrlInput.trim();
    if (!trimmed) {
      setMediaError("Enter a URL first.");
      return;
    }
    if (!avatarService.isValidMediaInput(trimmed)) {
      setMediaError("Use a valid image, GIF, or video URL.");
      return;
    }
    const isVid = avatarService.isVideoAvatar(trimmed);
    if (mediaModalTarget === "banner" && bannerEditSlot === "pic" && isVid) {
      setMediaError("Switch to the Video tab for video URLs.");
      return;
    }
    if (mediaModalTarget === "banner" && bannerEditSlot === "video" && !isVid) {
      setMediaError("Switch to the Pic tab for image URLs.");
      return;
    }
    setMediaError("");
    setPendingMediaFile(null);
    setPendingMediaSrc(trimmed);
    setPendingMediaIsVideo(isVid);
    const resetPos = { x: 50, y: 50, zoom: 1 };
    setCropPos(resetPos);
    if (mediaModalTarget === "banner") {
      if (bannerEditSlot === "pic") setDraftBannerPic({ src: trimmed, file: null, pos: resetPos });
      else setDraftBannerVideo({ src: trimmed, file: null, pos: resetPos });
    }
  };

  const uploadBinaryMedia = async (file) => {
    const BACKEND_URL = getBackendUrl();
    const upRes = await fetch(`${BACKEND_URL}/api/profile/upload-media`, {
      method: "POST",
      headers: {
        "Content-Type": file.type,
        "Authorization": `Bearer ${localStorage.getItem("kaevrix_token")}`
      },
      body: file
    });
    const upData = await upRes.json().catch(() => ({}));
    if (!upRes.ok || !upData.url) {
      throw new Error(upData.error || "Failed to upload media file.");
    }
    return upData.url;
  };

  const formatPosString = (p) => `${Math.round(p.x)}% ${Math.round(p.y)}% ${Number(p.zoom).toFixed(2)}`;

  const toStorageMediaVal = (src) => {
    if (!src) return "";
    const base = getBackendUrl();
    if (base && src.startsWith(`${base}/api/uploads/`)) {
      return src.slice(base.length);
    }
    return src;
  };

  const handleSaveMedia = async (target, mediaSrc, posOverride = cropPos) => {
    const BACKEND_URL = getBackendUrl();
    setMediaError("");
    setIsSavingMedia(true);
    try {
      let payload;

      if (target === "banner") {
        const finalPicPos = bannerEditSlot === "pic" ? posOverride : draftBannerPic.pos;
        const finalVidPos = bannerEditSlot === "video" ? posOverride : draftBannerVideo.pos;

        let picUrl = toStorageMediaVal(draftBannerPic.src);
        let vidUrl = toStorageMediaVal(draftBannerVideo.src);

        if (draftBannerPic.file) {
          picUrl = await uploadBinaryMedia(draftBannerPic.file);
        }
        if (draftBannerVideo.file) {
          vidUrl = await uploadBinaryMedia(draftBannerVideo.file);
        }

        if (!picUrl && !vidUrl) {
          setMediaError("Add a Banner Pic/GIF, an Intro Video, or both.");
          return;
        }

        payload = {
          username,
          banner: picUrl,
          bannerPosition: formatPosString(finalPicPos),
          bannerVideo: vidUrl,
          bannerVideoPosition: formatPosString(finalVidPos),
        };
      } else {
        const posString = formatPosString(posOverride);
        let finalMediaUrl = toStorageMediaVal((mediaSrc || "").trim());
        if (pendingMediaFile) {
          finalMediaUrl = await uploadBinaryMedia(pendingMediaFile);
        } else {
          if (!finalMediaUrl) {
            setMediaError("Choose a file or enter a URL first.");
            return;
          }
          if (!avatarService.isValidMediaInput(finalMediaUrl)) {
            setMediaError("Use a valid image, GIF, or video URL/file.");
            return;
          }
        }
        payload = { username, avatar: finalMediaUrl, avatarPosition: posString };
      }

      const res = await fetch(`${BACKEND_URL}/api/profile/cosmetics`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("kaevrix_token")}`
        },
        body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setMediaError(errData.error || "Failed to save media.");
        return;
      }

      if (target === "avatar") {
        storageService.setItem(storageService.STORAGE_KEYS?.AVATAR || "kaevrix_avatar", payload.avatar);
        localStorage.setItem("kaevrix_avatar_pos", payload.avatarPosition);
        setAvatar?.(payload.avatar);
        setProfile(prev => prev ? { ...prev, avatar: payload.avatar, cosmetics: { ...(prev.cosmetics || {}), avatarPosition: payload.avatarPosition } } : prev);
      } else {
        setBannerVideoEnded(false);
        setProfile(prev => prev ? {
          ...prev,
          cosmetics: {
            ...(prev.cosmetics || {}),
            banner: payload.banner,
            bannerPosition: payload.bannerPosition,
            bannerVideo: payload.bannerVideo,
            bannerVideoPosition: payload.bannerVideoPosition,
          }
        } : prev);
      }
      setMediaUrlInput("");
      setPendingMediaSrc("");
      setPendingMediaFile(null);
      setMediaModalTarget(null);
      sound.playCorrect();
    } catch (err) {
      console.error(err);
      setMediaError(err.message || "Network error while saving.");
    } finally {
      setIsSavingMedia(false);
    }
  };

  const handleResetBanner = async () => {
    sound.playClockTick();
    setIsSavingMedia(true);
    try {
      const BACKEND_URL = getBackendUrl();
      const res = await fetch(`${BACKEND_URL}/api/profile/cosmetics`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${localStorage.getItem("kaevrix_token")}`
        },
        body: JSON.stringify({ username, banner: "", bannerPosition: "50% 50% 1", bannerVideo: "", bannerVideoPosition: "50% 50% 1" })
      });
      if (res.ok) {
        setProfile(prev => prev ? { ...prev, cosmetics: { ...(prev.cosmetics || {}), banner: "", bannerPosition: "50% 50% 1", bannerVideo: "", bannerVideoPosition: "50% 50% 1" } } : prev);
        setDraftBannerPic({ src: "", file: null, pos: { x: 50, y: 50, zoom: 1 } });
        setDraftBannerVideo({ src: "", file: null, pos: { x: 50, y: 50, zoom: 1 } });
        setPendingMediaSrc("");
        setPendingMediaFile(null);
        setMediaModalTarget(null);
        fetchProfile();
      }
    } catch (err) {
      console.error(err);
      setMediaError("Failed to reset banner.");
    } finally {
      setIsSavingMedia(false);
    }
  };

  const handleMediaFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file || !mediaModalTarget) return;
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      setMediaError("Please select an image, GIF, or video file.");
      return;
    }
    if (mediaModalTarget === "banner" && bannerEditSlot === "pic" && !file.type.startsWith("image/")) {
      setMediaError("Please select an image or GIF for the Banner Pic slot.");
      return;
    }
    if (mediaModalTarget === "banner" && bannerEditSlot === "video" && !file.type.startsWith("video/")) {
      setMediaError("Please select a video file (.mp4, .webm, .mov) for the Intro Video slot.");
      return;
    }
    setMediaError("");
    const previewUrl = URL.createObjectURL(file);
    const isVid = file.type.startsWith("video/");
    const resetPos = { x: 50, y: 50, zoom: 1 };
    setPendingMediaFile(file);
    setPendingMediaSrc(previewUrl);
    setPendingMediaIsVideo(isVid);
    setCropPos(resetPos);
    if (mediaModalTarget === "banner") {
      if (bannerEditSlot === "pic") setDraftBannerPic({ src: previewUrl, file, pos: resetPos });
      else setDraftBannerVideo({ src: previewUrl, file, pos: resetPos });
    }
    e.target.value = "";
  };
  const handleCropPointerDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { startX: e.clientX, startY: e.clientY, origX: cropPos.x, origY: cropPos.y };
  };

  const handleCropPointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const sensitivity = 0.35;
    const x = Math.min(100, Math.max(0, drag.origX - dx * sensitivity));
    const y = Math.min(100, Math.max(0, drag.origY - dy * sensitivity));
    setCropPos(prev => ({ ...prev, x, y }));
    if (mediaModalTarget === "banner") {
      if (bannerEditSlot === "pic") {
        setDraftBannerPic(prev => ({ ...prev, pos: { ...prev.pos, x, y } }));
      } else {
        setDraftBannerVideo(prev => ({ ...prev, pos: { ...prev.pos, x, y } }));
      }
    }
  };

  const handleCropPointerUp = () => {
    dragRef.current = null;
  };
  const isOwnProfile = username?.toLowerCase() === localStorage.getItem("kaevrix_username")?.toLowerCase();

  // Helper for dynamic frame styling (fallback if no complex overlay)
  const getAvatarFrameStyle = (frame) => {
    if (frame === "neon-pulse") return { border: "3px solid var(--neon-blue)", boxShadow: "0 0 15px var(--neon-blue)", animation: "pulse 2s infinite" };
    return { border: `2px solid ${profileAccentColor}` }; // Default
  };

  const bannerUrl = profile?.cosmetics?.banner;
  const bannerVideoUrl = profile?.cosmetics?.bannerVideo;
  const isLegacyBannerVideo = avatarService.isVideoAvatar(bannerUrl);
  const hasBannerPic = Boolean(bannerUrl && bannerUrl !== "none" && !isLegacyBannerVideo);
  const resolvedBannerPicUrl = hasBannerPic ? avatarService.resolveMediaUrl(bannerUrl) : "";
  const resolvedBannerUrl = bannerVideoUrl
    ? avatarService.resolveMediaUrl(bannerVideoUrl)
    : (isLegacyBannerVideo ? avatarService.resolveMediaUrl(bannerUrl) : "");
  const isBannerVideo = Boolean(resolvedBannerUrl) && !(stopCinematic && !cinematicIntro && hasBannerPic);
  const hasBothBannerMedia = isBannerVideo && hasBannerPic;
  const bannerPosParsed = parsePosString(profile?.cosmetics?.bannerPosition);
  const bannerVideoPosParsed = parsePosString(bannerVideoUrl ? profile?.cosmetics?.bannerVideoPosition : profile?.cosmetics?.bannerPosition);
  const bannerBackground = bannerUrl === "none"
    ? "transparent"
    : (isBannerVideo && !bannerVideoEnded)
      ? "#050507"
      : hasBannerPic
        ? `url(${resolvedBannerPicUrl}) ${bannerPosParsed.x}% ${bannerPosParsed.y}%/cover no-repeat`
        : "linear-gradient(135deg, rgba(255,106,0,0.8) 0%, rgba(255,59,48,0.4) 100%)";
  const getRootStyle = () => {
    return { 
      flex: 1, overflowY: "auto", height: "100%", display: "flex", 
      flexDirection: "column", paddingBottom: "60px", position: "relative",
      scrollbarWidth: "none", msOverflowStyle: "none"
    };
  };

  

  return (
    
    <div className="no-scrollbar" style={getRootStyle()}>
      


      <ProfileStyles />

      {/* Solid dark backdrop hiding the modal until resize begins */}
      {cinematicIntro && (introPhase === "banner" || introPhase === "shrinking") && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 99999,
            background: "#050507",
            opacity: introPhase === "banner" ? 1 : 0,
            pointerEvents: introPhase === "banner" ? "auto" : "none",
            transition: "opacity 1.1s ease",
          }}
        />
      )}

      {/* --- BANNER WITH SINGLE CONTINUOUS MEDIA & PROFILE EFFECTS --- */}
      <div
        ref={bannerRef}
        onMouseEnter={() => setIsBannerHovered(true)}
        onMouseLeave={() => setIsBannerHovered(false)}
        style={{
          width: "100%",
          height: cinematicIntro ? "clamp(420px, 60vh, 600px)" : "auto",
          aspectRatio: cinematicIntro ? undefined : "3.15 / 1",
          maxHeight: cinematicIntro ? undefined : "560px",
          background: "transparent",
          position: "relative",
          borderBottom: "1px solid rgba(255,255,255,0.1)",
          overflow: "visible",
        }}
      >
        {/* Single continuous banner media container: animates from 100vw x 100vh -> shrinkRect -> absolute inset 0 without unmounting <video> */}
        <div
          onClick={cinematicIntro && introPhase === "banner" ? skipCinematicIntro : undefined}
          style={
            cinematicIntro && (introPhase === "banner" || introPhase === "shrinking")
              ? {
                  position: "fixed",
                  top: introPhase === "shrinking" && shrinkRect ? `${shrinkRect.top}px` : "0px",
                  left: introPhase === "shrinking" && shrinkRect ? `${shrinkRect.left}px` : "0px",
                  width: introPhase === "shrinking" && shrinkRect ? `${shrinkRect.width}px` : "100vw",
                  height: introPhase === "shrinking" && shrinkRect ? `${shrinkRect.height}px` : "100vh",
                  zIndex: 100000,
                  background: bannerUrl === "none" ? "#050507" : bannerBackground,
                  overflow: "hidden",
                  transition: "top 1.25s cubic-bezier(0.22, 1, 0.36, 1), left 1.25s cubic-bezier(0.22, 1, 0.36, 1), width 1.25s cubic-bezier(0.22, 1, 0.36, 1), height 1.25s cubic-bezier(0.22, 1, 0.36, 1)",
                  cursor: introPhase === "banner" ? "pointer" : "default",
                  boxShadow: introPhase === "shrinking" ? "0 20px 60px rgba(0,0,0,0.65)" : "none",
                }
              : {
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  zIndex: 0,
                  background: bannerBackground,
                  overflow: "hidden",
                }
          }
        >
          {hasBannerPic && (
            <img
              key={`${resolvedBannerPicUrl}-${profile?.cosmetics?.bannerPosition || "default"}`}
              src={resolvedBannerPicUrl}
              alt="Profile banner"
              draggable={false}
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: `${bannerPosParsed.x}% ${bannerPosParsed.y}%`,
                transform: bannerPosParsed.zoom !== 1 ? `scale(${bannerPosParsed.zoom})` : undefined,
                transformOrigin: `${bannerPosParsed.x}% ${bannerPosParsed.y}%`,
                opacity: !isBannerVideo || bannerVideoEnded ? 1 : 0,
                transition: "opacity 0.6s ease",
                zIndex: 0,
              }}
            />
          )}
          {isBannerVideo && (
            <video
              ref={bannerVideoRef}
              key={`${resolvedBannerUrl}-${hasBothBannerMedia}-${profile?.cosmetics?.bannerVideoPosition || "default"}`}
              src={resolvedBannerUrl}
              autoPlay={!cinematicIntro}
              loop={!hasBothBannerMedia}
              muted={!cinematicIntro || isBannerMuted || (hasBothBannerMedia && bannerVideoEnded)}
              playsInline
              onEnded={() => {
                if (hasBothBannerMedia) {
                  setBannerVideoEnded(true);
                }
              }}
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: `${bannerVideoPosParsed.x}% ${bannerVideoPosParsed.y}%`,
                transform: undefined,
                transformOrigin: "center",
                opacity: (cinematicIntro && !bannerVideoReadyToPlay) || (hasBothBannerMedia && bannerVideoEnded) ? 0 : 1,
                transition: "opacity 0.65s ease",
                pointerEvents: hasBothBannerMedia && bannerVideoEnded ? "none" : "auto",
                zIndex: 1
              }}
            />
          )}
          {/* Subtle bottom gradient blend into profile body in fullscreen mode */}
          {cinematicIntro && introPhase !== "banner" && (
            <div style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: "45%",
              background: "linear-gradient(to top, var(--bg-dark-base) 0%, transparent 100%)",
              pointerEvents: "none",
              zIndex: 2,
            }} />
          )}
          {cinematicIntro && isBannerVideo && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setIsBannerMuted(m => !m); }}
              title={isBannerMuted ? "Unmute Banner Sound" : "Mute Banner Sound"}
              style={{
                position: "absolute",
                top: introPhase === "banner" ? "20px" : "14px",
                right: introPhase === "banner" ? "24px" : "18px",
                zIndex: 25,
                width: introPhase === "banner" ? "40px" : "36px",
                height: introPhase === "banner" ? "40px" : "36px",
                borderRadius: "50%",
                background: "rgba(15, 15, 20, 0.72)",
                backdropFilter: "blur(8px)",
                border: "1.5px solid rgba(255,255,255,0.3)",
                color: "#ffffff",
                fontSize: introPhase === "banner" ? "18px" : "16px",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 4px 12px rgba(0,0,0,0.35)"
              }}
            >
              {isBannerMuted ? "🔇" : "🔊"}
            </button>
          )}
          {cinematicIntro && introPhase === "banner" && (
            <div style={{
              position: "absolute",
              bottom: "24px",
              right: "28px",
              zIndex: 10,
              padding: "8px 16px",
              borderRadius: "20px",
              background: "rgba(0,0,0,0.55)",
              backdropFilter: "blur(8px)",
              border: "1px solid rgba(255,255,255,0.2)",
              color: "#ffffff",
              fontSize: "11px",
              fontWeight: "800",
              fontFamily: "var(--font-gamer)",
              letterSpacing: "1.5px"
            }}>
              {username?.toUpperCase()} · CLICK TO SKIP
            </div>
          )}
        </div>

        {backgroundEffectsElement}
        {isOwnProfile && (
          <button
            type="button"
            onClick={() => openMediaModal("banner")}
            title="Edit Banner (Pic, GIF, or Video)"
            aria-label="Edit Banner"
            style={{
              position: "absolute",
              bottom: "14px",
              right: "18px",
              zIndex: 20,
              width: "36px",
              height: "36px",
              borderRadius: "50%",
              border: "1.5px solid rgba(255,255,255,0.35)",
              background: "rgba(15, 15, 20, 0.78)",
              backdropFilter: "blur(8px)",
              color: "#ffffff",
              fontSize: "20px",
              fontWeight: "700",
              lineHeight: 1,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: isBannerHovered ? 1 : 0,
              transform: isBannerHovered ? "scale(1)" : "scale(0.88)",
              pointerEvents: isBannerHovered ? "auto" : "none",
              transition: "all 0.2s ease",
              boxShadow: "0 4px 14px rgba(0,0,0,0.35)"
            }}
          >
            +
          </button>
        )}
      </div>
      {/* 2. PROFILE BODY (No Boxes, Pure Layout) */}
      <div style={{ padding: "0 clamp(24px, 4vw, 60px)", position: "relative" }}>
        
        {/* Identity Row: Overlapping Avatar & Name */}
        <div style={{ display: "flex", flexFlow: "row wrap", alignItems: "flex-end", gap: "20px", marginTop: "-70px", marginBottom: "40px", opacity: introPhase === "avatar" || introPhase === "done" ? 1 : 0, transform: introPhase === "avatar" || introPhase === "done" ? "translateY(0) scale(1)" : "translateY(24px) scale(0.96)", transition: "opacity 0.55s ease, transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)" }}>
          
          {/* Avatar Container with Intense Decorations */}
          <div
            onMouseEnter={() => setIsAvatarHovered(true)}
            onMouseLeave={() => setIsAvatarHovered(false)}
            style={{
              width: "min(160px, 35vw)", height: "min(160px, 35vw)", borderRadius: "50%",
              background: "var(--bg-dark-base)",
              padding: "8px", position: "relative", zIndex: 10,
              marginLeft: "clamp(10px, 2vw, 25px)"
            }}
          >            {/* --- AVATAR EFFECTS --- */}
            {avatarFrame === "inferno-aura" && (
              <>
                <div style={{ position: "absolute", top: "-30px", left: "-30px", right: "-30px", bottom: "-30px", background: "linear-gradient(45deg, #ff0000, #ff7300, #fffb00)", mixBlendMode: "screen", filter: "blur(15px)", animation: "plasmaMorph 3s linear infinite", zIndex: -1 }} />
                <div style={{ position: "absolute", top: "-15px", left: "-15px", right: "-15px", bottom: "-15px", background: "linear-gradient(45deg, #ff7300, #ff0000)", mixBlendMode: "screen", filter: "blur(8px)", animation: "plasmaMorph 2s linear reverse infinite", zIndex: -1 }} />
              </>
            )}

            {avatarFrame === "vinyl-glow" && (
              <>
                <div style={{
                  position: "absolute", inset: "-22px",
                  background: "repeating-radial-gradient(circle, #1c1917, #1c1917 4px, #0c0a09 5px, #0c0a09 8px)",
                  border: "2px solid #d97706", borderRadius: "50%",
                  animation: "vinylSpin 12s linear infinite",
                  boxShadow: "0 0 20px rgba(217,119,6,0.45)", zIndex: -1
                }}>
                  <div style={{ position: "absolute", inset: "25px", border: "2px solid rgba(217,119,6,0.3)", borderRadius: "50%" }} />
                </div>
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

            {avatarFrame === "boba-ears" && (
              <>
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

            <div style={{
              width: "100%", height: "100%", borderRadius: "50%", overflow: "hidden",
              background: "var(--bg-dark-surface)", display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "60px", position: "relative", zIndex: 5,
              ...(!["inferno-aura", "vinyl-glow", "boba-ears"].includes(avatarFrame) ? getAvatarFrameStyle(avatarFrame) : { border: "2px solid transparent" })
            }}>              <UserAvatar
                user={profile}
                seed={blobatarSeed}
                username={username}
                size="100%"
                interactiveGaze={true}
                mediaPosition={profile?.cosmetics?.avatarPosition}
              />
            </div>
            {isOwnProfile && (
              <button
                type="button"
                onClick={() => openMediaModal("avatar")}
                title="Edit Profile Picture (Pic, GIF, or Video)"
                aria-label="Edit Profile Picture"
                style={{
                  position: "absolute",
                  bottom: "4px",
                  right: "4px",
                  zIndex: 25,
                  width: "34px",
                  height: "34px",
                  borderRadius: "50%",
                  border: "1.5px solid rgba(255,255,255,0.4)",
                  background: "rgba(15, 15, 20, 0.82)",
                  backdropFilter: "blur(8px)",
                  color: "#ffffff",
                  fontSize: "20px",
                  fontWeight: "700",
                  lineHeight: 1,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: isAvatarHovered ? 1 : 0,
                  transform: isAvatarHovered ? "scale(1)" : "scale(0.88)",
                  pointerEvents: isAvatarHovered ? "auto" : "none",
                  transition: "all 0.2s ease",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.4)"
                }}
              >
                +
              </button>
            )}
          </div>
          {/* Name & Title */}
          <div style={{ flex: "1 1 280px", paddingBottom: "10px", minWidth: "250px" }}>
            <h1 style={{ 
              margin: "0 0 8px 0", 
              fontSize: "calc(24px + 1.8vw)", 
              fontWeight: "950", 
              color: "var(--text-light)",
              WebkitTextFillColor: "var(--text-light)",
              fontFamily: "var(--font-outfit)", 
              letterSpacing: "2px",
              textShadow: profileEffect === "boba-cafe" || (!profileEffect && !isDarkMode) ? "none" : "0 2px 10px rgba(255, 255, 255, 0.15)"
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
            <div style={{ paddingBottom: "20px", display: "flex", alignItems: "center", gap: "12px" }}>
              <button 
                onClick={() => {
                  sound.playMatchFound();
                  onSurpassLimits?.();
                }}
                style={{ 
                  background: "linear-gradient(135deg, rgba(255, 106, 0, 0.18) 0%, rgba(168, 85, 247, 0.22) 100%)", 
                  color: "var(--text-light)", 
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
              <button
                type="button"
                onClick={() => {
                  sound.playClockTick();
                  setShowSystemSettings?.(prev => !prev);
                }}
                title="Settings"
                aria-label="Settings"
                style={{
                  width: "40px",
                  height: "40px",
                  borderRadius: "50%",
                  border: "1.5px solid rgba(255, 106, 0, 0.45)",
                  background: "rgba(255, 106, 0, 0.1)",
                  color: "var(--neon-orange)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  transition: "transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease",
                  boxShadow: "0 0 12px rgba(255, 106, 0, 0.18)",
                }}
                onMouseOver={e => {
                  e.currentTarget.style.transform = "rotate(30deg) scale(1.06)";
                  e.currentTarget.style.borderColor = "var(--neon-orange)";
                  e.currentTarget.style.boxShadow = "0 0 20px rgba(255, 106, 0, 0.4)";
                }}
                onMouseOut={e => {
                  e.currentTarget.style.transform = "none";
                  e.currentTarget.style.borderColor = "rgba(255, 106, 0, 0.45)";
                  e.currentTarget.style.boxShadow = "0 0 12px rgba(255, 106, 0, 0.18)";
                }}
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3"></circle>
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                </svg>
              </button>
            </div>
          )}
        </div>

        {/* Staggered Metrics Reveal */}
        <div style={{
          opacity: introPhase === "done" ? 1 : 0,
          transform: introPhase === "done" ? "translateY(0)" : "translateY(24px)",
          transition: "opacity 0.6s ease, transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)"
        }}>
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

              {/* Stop Cinematic Intro */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  <span style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-light)" }}>Stop Cinematic</span>
                  <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Skip intro & show banner pic</span>
                </div>
                <button 
                  type="button"
                  onClick={() => { sound.playClockTick(); setStopCinematic?.(prev => !prev); }}
                  style={{ 
                    padding: "8px 16px", borderRadius: "20px",
                    border: `1.5px solid ${stopCinematic ? profileAccentColor : "var(--glass-border)"}`,
                    background: stopCinematic ? profileAccentBg : "rgba(255,255,255,0.03)",
                    color: "var(--text-light)", fontSize: "12px", 
                    fontWeight: "800", cursor: "pointer", display: "flex", gap: "8px", alignItems: "center",
                    fontFamily: "var(--font-gamer)", transition: "all 0.2s"
                  }}
                  onMouseOver={e => e.currentTarget.style.borderColor = profileAccentColor}
                  onMouseOut={e => e.currentTarget.style.borderColor = stopCinematic ? profileAccentColor : "var(--glass-border)"}
                >
                  <span>{stopCinematic ? "⏹️" : "🎬"}</span>
                  <span>{stopCinematic ? "ON" : "OFF"}</span>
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

              {/* Video PFP */}
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", padding: "12px", borderRadius: "12px", border: "1px solid var(--glass-border)", background: "rgba(255,255,255,0.02)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <span style={{ fontSize: "13px", fontWeight: "700", color: "var(--text-light)" }}>Video / GIF PFP</span>
                    <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>MP4, WebM, or GIF file or URL</span>
                  </div>
                  <input
                    ref={videoInputRef}
                    type="file"
                    accept="video/mp4,video/webm,video/quicktime,image/gif"
                    onChange={handleVideoFileChange}
                    style={{ display: "none" }}
                  />
                  <button
                    type="button"
                    disabled={isSavingVideoPfp}
                    onClick={() => { sound.playClockTick(); videoInputRef.current?.click(); }}
                    style={{
                      padding: "8px 14px", borderRadius: "20px", border: `1.5px solid ${profileAccentColor}`,
                      background: profileAccentBg, color: "var(--text-light)", fontSize: "11px",
                      fontWeight: "800", cursor: isSavingVideoPfp ? "not-allowed" : "pointer",
                      display: "flex", gap: "6px", alignItems: "center", fontFamily: "var(--font-gamer)",
                      opacity: isSavingVideoPfp ? 0.6 : 1
                    }}
                  >
                    <span>🎬</span>
                    <span>{isSavingVideoPfp ? "SAVING..." : "UPLOAD"}</span>
                  </button>
                </div>

                <div style={{ display: "flex", gap: "6px" }}>
                  <input
                    type="url"
                    value={videoPfpUrl}
                    onChange={(e) => { setVideoPfpUrl(e.target.value); if (videoPfpError) setVideoPfpError(""); }}
                    placeholder="https://.../avatar.mp4 or .gif"
                    style={{
                      flex: 1, minWidth: 0, padding: "8px 10px", borderRadius: "8px",
                      border: "1px solid var(--glass-border)", background: "var(--bg-dark-base)",
                      color: "var(--text-light)", fontSize: "12px", outline: "none"
                    }}
                  />
                  <button
                    type="button"
                    disabled={isSavingVideoPfp || !videoPfpUrl.trim()}
                    onClick={() => { sound.playClockTick(); handleSaveVideoAvatar(videoPfpUrl); }}
                    style={{
                      padding: "8px 12px", borderRadius: "8px", border: "1px solid var(--glass-border)",
                      background: "rgba(255,255,255,0.06)", color: "var(--text-light)", fontSize: "11px",
                      fontWeight: "800", cursor: isSavingVideoPfp || !videoPfpUrl.trim() ? "not-allowed" : "pointer",
                      fontFamily: "var(--font-gamer)", opacity: !videoPfpUrl.trim() ? 0.5 : 1
                    }}
                  >
                    SET
                  </button>
                </div>

                {videoPfpError && (
                  <div style={{ fontSize: "11px", color: "#ef4444", fontWeight: "600" }}>
                    {videoPfpError}
                  </div>
                )}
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

      {/* --- EDIT MEDIA MODAL (FACEBOOK-STYLE REPOSITION & ZOOM: PIC, GIF, VIDEO) --- */}
      {mediaModalTarget && (
        <div
          onClick={() => setMediaModalTarget(null)}
          style={{
            position: "fixed", inset: 0, zIndex: 3500,
            background: "rgba(0,0,0,0.72)", backdropFilter: "blur(6px)",
            display: "flex", alignItems: "center", justifyContent: "center", padding: "20px"
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%", maxWidth: "460px",
              background: "var(--bg-dark-surface)",
              border: "1px solid var(--glass-border)",
              borderRadius: "16px",
              padding: "24px",
              boxShadow: "0 20px 50px rgba(0,0,0,0.55)",
              display: "flex", flexDirection: "column", gap: "14px"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "900", fontFamily: "var(--font-gamer)", color: "var(--text-light)", letterSpacing: "1px" }}>
                  {mediaModalTarget === "banner" ? "EDIT BANNER" : "EDIT PROFILE PICTURE"}
                </h3>
                <p style={{ margin: "4px 0 0 0", fontSize: "12px", color: "var(--text-muted)" }}>
                  {mediaModalTarget === "banner"
                    ? "Set a Pic, a Video, or both (video plays first, then pic stays)"
                    : "Upload or paste a Pic, GIF, or Video, then drag to position"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMediaModalTarget(null)}
                style={{ background: "transparent", border: "none", color: "var(--text-muted)", fontSize: "18px", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>

            {/* Dual Banner Slots: Pic/GIF + Intro Video */}
            {mediaModalTarget === "banner" && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                <button
                  type="button"
                  onClick={() => switchBannerSlot("pic")}
                  style={{
                    padding: "9px 12px",
                    borderRadius: "10px",
                    border: `1.5px solid ${bannerEditSlot === "pic" ? profileAccentColor : "var(--glass-border)"}`,
                    background: bannerEditSlot === "pic" ? profileAccentBg : "rgba(255,255,255,0.02)",
                    color: "var(--text-light)",
                    fontSize: "11px",
                    fontWeight: "800",
                    fontFamily: "var(--font-gamer)",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <span>🖼 PIC</span>
                  <span style={{ fontSize: "10px", color: draftBannerPic.src ? "#10b981" : "var(--text-muted)" }}>
                    {draftBannerPic.src ? "SET ✓" : "EMPTY"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => switchBannerSlot("video")}
                  style={{
                    padding: "9px 12px",
                    borderRadius: "10px",
                    border: `1.5px solid ${bannerEditSlot === "video" ? profileAccentColor : "var(--glass-border)"}`,
                    background: bannerEditSlot === "video" ? profileAccentBg : "rgba(255,255,255,0.02)",
                    color: "var(--text-light)",
                    fontSize: "11px",
                    fontWeight: "800",
                    fontFamily: "var(--font-gamer)",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <span>🎬 VIDEO</span>
                  <span style={{ fontSize: "10px", color: draftBannerVideo.src ? "#10b981" : "var(--text-muted)" }}>
                    {draftBannerVideo.src ? "SET ✓" : "EMPTY"}
                  </span>
                </button>
              </div>
            )}

            {/* Facebook-style Interactive Crop / Reposition Box */}
            {pendingMediaSrc && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "10px", padding: "12px", borderRadius: "12px", background: "rgba(0,0,0,0.28)", border: "1px solid var(--glass-border)" }}>
                <div
                  onPointerDown={handleCropPointerDown}
                  onPointerMove={handleCropPointerMove}
                  onPointerUp={handleCropPointerUp}
                  onPointerCancel={handleCropPointerUp}
                  style={{
                    position: "relative",
                    width: mediaModalTarget === "banner" ? "100%" : "210px",
                    height: mediaModalTarget === "banner" ? "auto" : "210px",
                    aspectRatio: mediaModalTarget === "banner" ? String(bannerAspect) : "1 / 1",
                    borderRadius: mediaModalTarget === "banner" ? "10px" : "50%",
                    overflow: "hidden",
                    border: `2px solid ${profileAccentColor}`,
                    boxShadow: "0 0 0 4px rgba(0,0,0,0.35)",
                    cursor: "grab",
                    touchAction: "none",
                    userSelect: "none",
                    background: "#0b0a09"
                  }}
                >
                  {(pendingMediaIsVideo || avatarService.isVideoAvatar(pendingMediaSrc)) ? (
                    <video
                      src={pendingMediaSrc}
                      autoPlay
                      loop
                      muted
                      playsInline
                      draggable={false}
                      style={{
                        width: "100%", height: "100%", objectFit: "cover",
                        objectPosition: `${cropPos.x}% ${cropPos.y}%`,
                        transform: `scale(${cropPos.zoom})`,
                        transformOrigin: `${cropPos.x}% ${cropPos.y}%`,
                        pointerEvents: "none"
                      }}
                    />
                  ) : (
                    <img
                      src={pendingMediaSrc}
                      alt="Crop preview"
                      draggable={false}
                      style={{
                        width: "100%", height: "100%", objectFit: "cover",
                        objectPosition: `${cropPos.x}% ${cropPos.y}%`,
                        transform: `scale(${cropPos.zoom})`,
                        transformOrigin: `${cropPos.x}% ${cropPos.y}%`,
                        pointerEvents: "none"
                      }}
                    />
                  )}
                </div>

                {/* Zoom + Center Controls */}
                <div style={{ width: "100%", display: "flex", alignItems: "center", gap: "10px" }}>
                  <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: "700" }}>ZOOM</span>
                  <input
                    type="range"
                    min="1"
                    max="2.5"
                    step="0.05"
                    value={cropPos.zoom}
                    onChange={(e) => setCropPos(prev => ({ ...prev, zoom: Number(e.target.value) }))}
                    style={{ flex: 1, accentColor: profileAccentColor, cursor: "pointer" }}
                  />
                  <span style={{ fontSize: "11px", color: "var(--text-light)", fontWeight: "700", minWidth: "34px", textAlign: "right" }}>
                    {cropPos.zoom.toFixed(1)}x
                  </span>
                  <button
                    type="button"
                    onClick={() => setCropPos({ x: 50, y: 50, zoom: 1 })}
                    style={{
                      padding: "4px 8px", borderRadius: "6px", border: "1px solid var(--glass-border)",
                      background: "transparent", color: "var(--text-muted)", fontSize: "11px", cursor: "pointer"
                    }}
                  >
                    Center
                  </button>
                </div>
              </div>
            )}

            <input
              ref={mediaFileInputRef}
              type="file"
              accept={mediaModalTarget === "banner" ? (bannerEditSlot === "pic" ? "image/*" : "video/mp4,video/webm,video/quicktime") : "image/*,video/mp4,video/webm,video/quicktime"}
              onChange={handleMediaFileChange}
              style={{ display: "none" }}
            />

            <button
              type="button"
              disabled={isSavingMedia}
              onClick={() => { sound.playClockTick(); mediaFileInputRef.current?.click(); }}
              style={{
                width: "100%", padding: "11px 16px", borderRadius: "12px",
                border: `1.5px dashed ${profileAccentColor}`,
                background: profileAccentBg, color: "var(--text-light)",
                fontSize: "12px", fontWeight: "800", fontFamily: "var(--font-gamer)",
                letterSpacing: "1px", cursor: isSavingMedia ? "not-allowed" : "pointer",
                opacity: isSavingMedia ? 0.6 : 1
              }}
            >
              {mediaModalTarget === "banner" ? (bannerEditSlot === "pic" ? "UPLOAD BANNER PIC" : "UPLOAD INTRO VIDEO") : "UPLOAD PIC / GIF / VIDEO"}
            </button>

            <div style={{ display: "flex", gap: "8px" }}>
              <input
                type="url"
                value={mediaUrlInput}
                onChange={(e) => { setMediaUrlInput(e.target.value); if (mediaError) setMediaError(""); }}
                placeholder={mediaModalTarget === "banner" ? (bannerEditSlot === "pic" ? "https://.../banner.png or .jpg or .gif" : "https://.../banner.mp4 or .webm") : "https://.../avatar.mp4 or .gif or .png"}
                style={{
                  flex: 1, minWidth: 0, padding: "10px 12px", borderRadius: "10px",
                  border: "1px solid var(--glass-border)", background: "var(--bg-dark-base)",
                  color: "var(--text-light)", fontSize: "13px", outline: "none"
                }}
              />
              <button
                type="button"
                disabled={!mediaUrlInput.trim()}
                onClick={handleLoadUrlPreview}
                style={{
                  padding: "10px 14px", borderRadius: "10px",
                  border: "1px solid var(--glass-border)",
                  background: "rgba(255,255,255,0.06)", color: "var(--text-light)",
                  fontSize: "11px", fontWeight: "800", fontFamily: "var(--font-gamer)",
                  cursor: !mediaUrlInput.trim() ? "not-allowed" : "pointer",
                  opacity: !mediaUrlInput.trim() ? 0.5 : 1
                }}
              >
                PREVIEW
              </button>
            </div>

            {mediaError && (
              <div style={{ fontSize: "12px", color: "#ef4444", fontWeight: "600" }}>
                {mediaError}
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", borderTop: "1px solid var(--glass-border)", paddingTop: "12px" }}>
              {mediaModalTarget === "banner" ? (
                <div style={{ display: "flex", gap: "6px" }}>
                  {pendingMediaSrc && (
                    <button
                      type="button"
                      disabled={isSavingMedia}
                      onClick={() => {
                        setPendingMediaSrc("");
                        setPendingMediaFile(null);
                        if (bannerEditSlot === "pic") setDraftBannerPic({ src: "", file: null, pos: { x: 50, y: 50, zoom: 1 } });
                        else setDraftBannerVideo({ src: "", file: null, pos: { x: 50, y: 50, zoom: 1 } });
                      }}
                      style={{
                        padding: "8px 10px", borderRadius: "8px", border: "1px solid var(--glass-border)",
                        background: "transparent", color: "#f87171", fontSize: "11px", fontWeight: "700", cursor: "pointer"
                      }}
                    >
                      Clear {bannerEditSlot === "pic" ? "Pic" : "Video"}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isSavingMedia}
                    onClick={handleResetBanner}
                  style={{
                    padding: "8px 14px", borderRadius: "8px", border: "1px solid var(--glass-border)",
                    background: "transparent", color: "var(--text-muted)", fontSize: "12px", fontWeight: "700", cursor: "pointer"
                  }}
                >
                  Reset All
                </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isSavingMedia}
                  onClick={() => { handleRerollBlobatar(); setMediaModalTarget(null); }}
                  style={{
                    padding: "8px 14px", borderRadius: "8px", border: "1px solid var(--glass-border)",
                    background: "transparent", color: "var(--text-muted)", fontSize: "12px", fontWeight: "700", cursor: "pointer"
                  }}
                >
                  🎲 Reset to Blobatar
                </button>
              )}

              <button
                type="button"
                disabled={isSavingMedia || (mediaModalTarget === "banner" ? (!draftBannerPic.src && !draftBannerVideo.src) : !pendingMediaSrc)}
                onClick={() => handleSaveMedia(mediaModalTarget, pendingMediaSrc, cropPos)}
                style={{
                  padding: "10px 20px", borderRadius: "10px",
                  border: `1px solid ${profileAccentColor}`,
                  background: profileAccentColor, color: "#ffffff",
                  fontSize: "12px", fontWeight: "800", fontFamily: "var(--font-gamer)",
                  cursor: isSavingMedia || !pendingMediaSrc ? "not-allowed" : "pointer",
                  opacity: isSavingMedia || (mediaModalTarget === "banner" ? (!draftBannerPic.src && !draftBannerVideo.src) : !pendingMediaSrc) ? 0.5 : 1
                }}
              >
                {isSavingMedia ? "SAVING..." : "SAVE & APPLY"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

