import { useContext, useCallback } from 'react';
import { ThemeContext, THEMES } from '../context/ThemeContext';

/**
 * Custom hook for theme management
 * @returns {Object} Theme utilities and state
 */
const useTheme = () => {
  const context = useContext(ThemeContext);
  
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }

  const {
    theme,
    resolvedTheme,
    isDark,
    isLight,
    isSystem,
    toggleTheme,
    setTheme,
  } = context;

  // Set theme to light mode
  const setLightTheme = useCallback(() => {
    setTheme(THEMES.LIGHT);
  }, [setTheme]);

  // Set theme to dark mode
  const setDarkTheme = useCallback(() => {
    setTheme(THEMES.DARK);
  }, [setTheme]);

  // Set theme to system preference
  const setSystemTheme = useCallback(() => {
    setTheme(THEMES.SYSTEM);
  }, [setTheme]);

  // Get theme class for styling
  const getThemeClass = useCallback((lightClass, darkClass) => {
    return isDark ? darkClass : lightClass;
  }, [isDark]);

  // Get theme value for CSS variables
  const getThemeValue = useCallback((lightValue, darkValue) => {
    return isDark ? darkValue : lightValue;
  }, [isDark]);

  // Get theme color for inline styles
  const getThemeColor = useCallback((lightColor, darkColor) => {
    return { color: isDark ? darkColor : lightColor };
  }, [isDark]);

  // Get theme background for inline styles
  const getThemeBackground = useCallback((lightBg, darkBg) => {
    return { backgroundColor: isDark ? darkBg : lightBg };
  }, [isDark]);

  return {
    // Theme state
    theme,
    resolvedTheme,
    isDark,
    isLight,
    isSystem,
    
    // Theme actions
    toggleTheme,
    setTheme,
    setLightTheme,
    setDarkTheme,
    setSystemTheme,
    
    // Theme utilities
    getThemeClass,
    getThemeValue,
    getThemeColor,
    getThemeBackground,
    
    // Constants
    THEMES,
  };
};

export default useTheme;
