import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { IconButton, Tooltip } from '@mui/material';
import { Brightness4 as DarkIcon, Brightness7 as LightIcon } from '@mui/icons-material';

/**
 * Theme toggle button that switches between light and dark themes
 */
const ThemeToggle = () => {
  const { isDark, toggleTheme } = useTheme();
  
  return (
    <Tooltip title={`Switch to ${isDark ? 'light' : 'dark'} theme`} arrow>
      <IconButton 
        onClick={toggleTheme}
        color="inherit"
        aria-label="toggle theme"
        sx={{
          ml: 1,
          '&:hover': {
            backgroundColor: 'rgba(0, 0, 0, 0.04)',
          },
        }}
      >
        {isDark ? <LightIcon /> : <DarkIcon />}
      </IconButton>
    </Tooltip>
  );
};

export default ThemeToggle;
