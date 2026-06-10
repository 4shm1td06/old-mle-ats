// src/contexts/ThemeContext.js
import React, { createContext, useContext, useEffect, useState } from 'react';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState('system'); // 'light' | 'dark' | 'system'
  const [primaryColor, setPrimaryColor] = useState('blue');

  // Load theme and color from localStorage on mount
  useEffect(() => {
    const storedTheme = localStorage.getItem('theme') || 'system';
    const storedColor = localStorage.getItem('color') || 'blue';

    setTheme(storedTheme);
    setPrimaryColor(storedColor);

    applyTheme(storedTheme);
    applyColor(storedColor);
  }, []);

  // Listen for system theme changes if "system" is selected
  useEffect(() => {
    if (theme !== 'system') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => applyTheme('system');

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [theme]);

  const updateTheme = (newTheme) => {
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
    applyTheme(newTheme);
  };

  const updatePrimaryColor = (colorName) => {
    setPrimaryColor(colorName);
    localStorage.setItem('color', colorName);
    applyColor(colorName);
  };

  const applyTheme = (mode) => {
    const root = document.documentElement;
    if (mode === 'dark') {
      root.classList.add('dark');
    } else if (mode === 'light') {
      root.classList.remove('dark');
    } else {
      // system
      if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    }
  };

  const applyColor = (color) => {
    const root = document.documentElement;
    const colors = ['blue', 'green', 'indigo', 'pink', 'violet', 'orange'];
    colors.forEach((c) => root.classList.remove(`theme-${c}`));
    root.classList.add(`theme-${color}`);
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        primaryColor,
        updateTheme,
        updatePrimaryColor,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
