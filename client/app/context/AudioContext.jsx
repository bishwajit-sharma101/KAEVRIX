"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import * as sound from "../utils/audio";
import { storageService, STORAGE_KEYS } from "../services/storageService";

const AudioContext = createContext({
  isMusicMuted: false,
  setIsMusicMuted: () => {},
  toggleMusicMute: () => {},
  musicProfile: 0,
  setMusicProfile: () => {},
  keepMusicInGame: false,
  setKeepMusicInGame: () => {},
  showMusicSettings: false,
  setShowMusicSettings: () => {},
  playSound: () => {},
});

export function AudioProvider({ children, activeStatus = "idle", isRegistered = false, showSurpassLimits = false }) {
  const [isMusicMuted, setIsMusicMuted] = useState(() => {
    return storageService.getItem(STORAGE_KEYS.MUSIC_MUTED, "false") === "true";
  });

  const [musicProfile, setMusicProfile] = useState(() => {
    return Number(storageService.getItem(STORAGE_KEYS.MUSIC_PROFILE, 0)) || 0;
  });

  const [keepMusicInGame, setKeepMusicInGame] = useState(() => {
    return storageService.getItem(STORAGE_KEYS.MUSIC_IN_GAME, "false") === "true";
  });

  const [showMusicSettings, setShowMusicSettings] = useState(false);

  // Sync to storage
  useEffect(() => {
    storageService.setItem(STORAGE_KEYS.MUSIC_MUTED, String(isMusicMuted));
  }, [isMusicMuted]);

  useEffect(() => {
    storageService.setItem(STORAGE_KEYS.MUSIC_PROFILE, String(musicProfile));
  }, [musicProfile]);

  useEffect(() => {
    storageService.setItem(STORAGE_KEYS.MUSIC_IN_GAME, String(keepMusicInGame));
  }, [keepMusicInGame]);

  // Background Music Lifecycle
  useEffect(() => {
    const shouldPlay =
      !isMusicMuted &&
      (!isRegistered || keepMusicInGame || activeStatus === "idle") &&
      !showSurpassLimits;

    if (shouldPlay) {
      const startMusicOnInteraction = () => {
        sound.startBackgroundMusic(musicProfile);
        document.removeEventListener("click", startMusicOnInteraction);
        document.removeEventListener("keydown", startMusicOnInteraction);
      };

      document.addEventListener("click", startMusicOnInteraction);
      document.addEventListener("keydown", startMusicOnInteraction);
      sound.startBackgroundMusic(musicProfile);

      return () => {
        document.removeEventListener("click", startMusicOnInteraction);
        document.removeEventListener("keydown", startMusicOnInteraction);
        sound.stopBackgroundMusic();
      };
    } else {
      sound.stopBackgroundMusic();
    }
  }, [isMusicMuted, musicProfile, keepMusicInGame, isRegistered, activeStatus, showSurpassLimits]);

  const toggleMusicMute = () => {
    sound.playClockTick();
    setIsMusicMuted((prev) => !prev);
  };

  return (
    <AudioContext.Provider
      value={{
        isMusicMuted,
        setIsMusicMuted,
        toggleMusicMute,
        musicProfile,
        setMusicProfile,
        keepMusicInGame,
        setKeepMusicInGame,
        showMusicSettings,
        setShowMusicSettings,
        sound,
      }}
    >
      {children}
    </AudioContext.Provider>
  );
}

export const useAudio = () => useContext(AudioContext);

export default AudioContext;
