"use client";

import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { apiClient, getBackendUrl } from "../services/apiClient";
import { storageService, STORAGE_KEYS } from "../services/storageService";
import { DEFAULT_AVATAR } from "../utils/avatar";
import * as sound from "../utils/audio";

const AuthContext = createContext(null);

let silentRefreshPromise = null;

export const getRankTitle = (level) => {
  if (level <= 2) return "Binge Cadet";
  if (level <= 4) return "Observant Watcher";
  if (level <= 6) return "Video Inspector";
  if (level <= 9) return "Turing Scholar";
  return "Grandmaster Spectator";
};

export function AuthProvider({ children, onSocketRegister }) {
  const [token, setToken] = useState(() => storageService.getToken() || "");
  const [username, setUsername] = useState(() => storageService.getUsername() || "");
  const [avatar, setAvatar] = useState(() => storageService.getItem(STORAGE_KEYS.AVATAR, DEFAULT_AVATAR));
  const [selectedClass, setSelectedClass] = useState(() => storageService.getItem(STORAGE_KEYS.CLASS, "doomscroller"));
  const [isRegistered, setIsRegistered] = useState(false);
  const [xp, setXp] = useState(0);
  const [level, setLevel] = useState(1);
  const [wins, setWins] = useState(0);
  const [losses, setLosses] = useState(0);
  const [journeyDay, setJourneyDay] = useState(1);
  const [showDailyModal, setShowDailyModal] = useState(false);

  // Sync token to storageService
  useEffect(() => {
    if (token) {
      storageService.setToken(token);
    }
  }, [token]);

  // Auth Restore Callback
  const handleAuthRestore = (user, userToken) => {
    setToken(userToken);
    setUsername(user.username);
    setAvatar(user.avatar || DEFAULT_AVATAR);
    setSelectedClass(user.selectedClass || "doomscroller");
    setXp(user.xp || 0);
    setLevel(user.level || 1);
    setWins(user.wins || 0);
    setLosses(user.losses || 0);

    if (user.showDailyAnnouncement) {
      setJourneyDay(user.showDailyAnnouncement);
      setShowDailyModal(true);
    }

    setIsRegistered(true);

    if (onSocketRegister) {
      onSocketRegister(user.username, user.avatar, user.selectedClass);
    }
  };

  // Restore session on mount
  useEffect(() => {
    const savedToken = storageService.getToken();
    if (!savedToken) return;

    const restore = async () => {
      try {
        const verifyData = await apiClient.post("/api/auth/verify", { token: savedToken });
        handleAuthRestore(verifyData.user, savedToken);
      } catch (err) {
        console.warn("[AuthContext] Token verification failed, attempting silent refresh...", err.message);
        try {
          if (!silentRefreshPromise) {
            silentRefreshPromise = (async () => {
              const refreshRes = await fetch(`${getBackendUrl()}/api/auth/refresh`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
              });
              if (!refreshRes.ok) throw new Error("Session expired");
              const refreshData = await refreshRes.json();
              storageService.setToken(refreshData.token);
              return refreshData.token;
            })();
          }

          const newToken = await silentRefreshPromise;
          const verifyData = await apiClient.post("/api/auth/verify", { token: newToken });
          handleAuthRestore(verifyData.user, newToken);
        } catch (refreshErr) {
          console.warn("[AuthContext] Session restore failed:", refreshErr.message);
          storageService.clearToken();
          setToken("");
          setIsRegistered(false);
        } finally {
          setTimeout(() => {
            silentRefreshPromise = null;
          }, 1000);
        }
      }
    };

    restore();
  }, []);

  // Background token refresh interval (every 10 minutes)
  useEffect(() => {
    if (!token || !isRegistered) return;

    const interval = setInterval(async () => {
      try {
        const refreshRes = await fetch(`${getBackendUrl()}/api/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
        });
        if (refreshRes.ok) {
          const data = await refreshRes.json();
          storageService.setToken(data.token);
          setToken(data.token);
        }
      } catch (e) {
        console.warn("[AuthContext] Silent refresh interval error:", e.message);
      }
    }, 10 * 60 * 1000);

    return () => clearInterval(interval);
  }, [token, isRegistered]);

  const handleLogout = () => {
    sound.playClockTick();
    fetch(`${getBackendUrl()}/api/auth/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
    }).catch((err) => console.warn("Logout request failed:", err));

    storageService.clearToken();
    storageService.removeItem(STORAGE_KEYS.USERNAME);
    setToken("");
    setIsRegistered(false);
    setUsername("");
    setAvatar(DEFAULT_AVATAR);
  };

  const handleAuthSuccess = (user, userToken) => {
    storageService.setToken(userToken);
    storageService.setUsername(user.username);
    handleAuthRestore(user, userToken);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        setToken,
        username,
        setUsername,
        avatar,
        setAvatar,
        selectedClass,
        setSelectedClass,
        isRegistered,
        setIsRegistered,
        xp,
        setXp,
        level,
        setLevel,
        wins,
        setWins,
        losses,
        setLosses,
        journeyDay,
        setJourneyDay,
        showDailyModal,
        setShowDailyModal,
        getRankTitle,
        handleLogout,
        handleAuthSuccess,
        handleAuthRestore,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export default AuthContext;
