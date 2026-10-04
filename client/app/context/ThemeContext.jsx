"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { storageService, STORAGE_KEYS } from "../services/storageService";

const ThemeContext = createContext({
  isDarkMode: false,
  setIsDarkMode: () => {},
  toggleTheme: () => {},
});

export function ThemeProvider({ children }) {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    return storageService.getItem(STORAGE_KEYS.THEME, "light") === "dark";
  });

  useEffect(() => {
    if (isDarkMode) {
      storageService.setItem(STORAGE_KEYS.THEME, "dark");
      document.body.classList.add("dark-theme");
    } else {
      storageService.setItem(STORAGE_KEYS.THEME, "light");
      document.body.classList.remove("dark-theme");
    }
  }, [isDarkMode]);

  const toggleTheme = () => setIsDarkMode((prev) => !prev);

  return (
    <ThemeContext.Provider value={{ isDarkMode, setIsDarkMode, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);

export default ThemeContext;
