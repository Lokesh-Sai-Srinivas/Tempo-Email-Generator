import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

// Theme constants
export const THEMES = {
  LIGHT: 'light',
  DARK: 'dark',
  SYSTEM: 'system',
};

// Default theme
const DEFAULT_THEME = THEMES.LIGHT;

// Local storage key
const THEME_STORAGE_KEY = 'tempo-email-theme';

// Create context
const ThemeContext = createContext();

// Custom hook to use theme context
export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

// Theme provider component
export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(DEFAULT_THEME);
  const [mounted, setMounted] = useState(false);
  const [systemTheme, setSystemTheme] = useState(THEMES.LIGHT);

  // Resolved theme (considers system preference when theme is set to 'system')
  const resolvedTheme = theme === THEMES.SYSTEM ? systemTheme : theme;
  
  // Check if current theme is dark
  const isDark = resolvedTheme === THEMES.DARK;
  const isLight = resolvedTheme === THEMES.LIGHT;
  const isSystem = theme === THEMES.SYSTEM;

  // Initialize theme from localStorage and system preference
  useEffect(() => {
    // Get saved theme from localStorage or use system preference
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    
    // Set initial theme
    const initialTheme = savedTheme || THEMES.SYSTEM;
    setTheme(initialTheme);
    
    // Set up system theme preference listener
    const darkModeMediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    
    // Set initial system theme
    setSystemTheme(darkModeMediaQuery.matches ? THEMES.DARK : THEMES.LIGHT);
    
    // Listen for system theme changes
    const handleSystemThemeChange = (e) => {
      setSystemTheme(e.matches ? THEMES.DARK : THEMES.LIGHT);
    };
    
    darkModeMediaQuery.addEventListener('change', handleSystemThemeChange);
    setMounted(true);
    
    // Cleanup
    return () => {
      darkModeMediaQuery.removeEventListener('change', handleSystemThemeChange);
    };
  }, []);

  // Apply theme to document element
  useEffect(() => {
    if (!mounted) return;
    
    // Save theme preference to localStorage
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    
    // Apply theme class to document element
    const root = window.document.documentElement;
    
    // Remove all theme classes
    root.classList.remove(THEMES.LIGHT, THEMES.DARK);
    
    // Add current theme class
    root.classList.add(resolvedTheme);
    
    // Set data-theme attribute for CSS variables
    root.setAttribute('data-theme', resolvedTheme);
    
  }, [theme, resolvedTheme, mounted]);

  // Toggle between light and dark themes
  const toggleTheme = () => {
    setTheme(prevTheme => {
      if (prevTheme === THEMES.SYSTEM) {
        return systemTheme === THEMES.LIGHT ? THEMES.DARK : THEMES.LIGHT;
      }
      return prevTheme === THEMES.LIGHT ? THEMES.DARK : THEMES.LIGHT;
    });
  };

  // Set specific theme
  const setThemeMode = (newTheme) => {
    if (Object.values(THEMES).includes(newTheme)) {
      setTheme(newTheme);
    } else {
      console.warn(`Invalid theme: ${newTheme}. Using default theme.`);
      setTheme(DEFAULT_THEME);
    }
  };

  // Context value
  const value = useMemo(() => ({
    theme,
    resolvedTheme,
    isDark,
    isLight,
    isSystem,
    systemTheme,
    toggleTheme,
    setTheme: setThemeMode,
    setLightTheme: () => setThemeMode(THEMES.LIGHT),
    setDarkTheme: () => setThemeMode(THEMES.DARK),
    setSystemTheme: () => setThemeMode(THEMES.SYSTEM),
  }), [theme, resolvedTheme, isDark, isLight, isSystem, systemTheme]);

  // Don't render until we've determined the theme to prevent flash of incorrect theme
  if (!mounted) {
    return null;
  }

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export default ThemeContext;
