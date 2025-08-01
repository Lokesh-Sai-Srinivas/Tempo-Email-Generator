import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { CssBaseline, GlobalStyles } from '@mui/material';
import { ThemeProvider as MuiThemeProvider, createTheme } from '@mui/material/styles';

/**
 * Theme wrapper component that applies the current theme to Material-UI
 * and provides global styles
 */
const ThemeWrapper = ({ children }) => {
  const { isDark } = useTheme();

  // Create theme based on current theme mode
  const theme = React.useMemo(
    () =>
      createTheme({
        palette: {
          mode: isDark ? 'dark' : 'light',
          primary: {
            main: isDark ? '#90caf9' : '#1976d2',
          },
          secondary: {
            main: isDark ? '#f48fb1' : '#d81b60',
          },
          background: {
            default: isDark ? '#121212' : '#f5f5f5',
            paper: isDark ? '#1e1e1e' : '#ffffff',
          },
          text: {
            primary: isDark ? '#ffffff' : 'rgba(0, 0, 0, 0.87)',
            secondary: isDark ? 'rgba(255, 255, 255, 0.7)' : 'rgba(0, 0, 0, 0.6)',
          },
        },
        typography: {
          fontFamily: [
            '-apple-system',
            'BlinkMacSystemFont',
            '"Segoe UI"',
            'Roboto',
            '"Helvetica Neue"',
            'Arial',
            'sans-serif',
          ].join(','),
          h1: {
            fontSize: '2.5rem',
            fontWeight: 500,
          },
          h2: {
            fontSize: '2rem',
            fontWeight: 500,
          },
          h3: {
            fontSize: '1.75rem',
            fontWeight: 500,
          },
          h4: {
            fontSize: '1.5rem',
            fontWeight: 500,
          },
          h5: {
            fontSize: '1.25rem',
            fontWeight: 500,
          },
          h6: {
            fontSize: '1rem',
            fontWeight: 500,
          },
        },
        components: {
          MuiButton: {
            styleOverrides: {
              root: {
                textTransform: 'none',
                borderRadius: 8,
              },
            },
          },
          MuiCard: {
            styleOverrides: {
              root: {
                borderRadius: 12,
                boxShadow: isDark 
                  ? '0 8px 16px rgba(0, 0, 0, 0.3)' 
                  : '0 4px 12px rgba(0, 0, 0, 0.1)',
                transition: 'box-shadow 0.3s ease-in-out',
                '&:hover': {
                  boxShadow: isDark 
                    ? '0 12px 20px rgba(0, 0, 0, 0.4)' 
                    : '0 8px 16px rgba(0, 0, 0, 0.15)',
                },
              },
            },
          },
          MuiAppBar: {
            styleOverrides: {
              root: {
                background: isDark ? '#1e1e1e' : '#1976d2',
                color: isDark ? '#ffffff' : '#ffffff',
                boxShadow: 'none',
                borderBottom: isDark ? '1px solid #333' : '1px solid #e0e0e0',
              },
            },
          },
        },
      }),
    [isDark]
  );

  // Global styles
  const globalStyles = React.useMemo(
    () => ({
      '*': {
        boxSizing: 'border-box',
        margin: 0,
        padding: 0,
      },
      html: {
        height: '100%',
        WebkitFontSmoothing: 'antialiased',
        MozOsxFontSmoothing: 'grayscale',
      },
      body: {
        height: '100%',
        backgroundColor: theme.palette.background.default,
        color: theme.palette.text.primary,
        transition: 'background-color 0.3s ease, color 0.3s ease',
      },
      '#root': {
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      },
      a: {
        color: theme.palette.primary.main,
        textDecoration: 'none',
        '&:hover': {
          textDecoration: 'underline',
        },
      },
      '::-webkit-scrollbar': {
        width: '8px',
        height: '8px',
      },
      '::-webkit-scrollbar-track': {
        background: isDark ? '#2d2d2d' : '#f1f1f1',
      },
      '::-webkit-scrollbar-thumb': {
        background: isDark ? '#555' : '#888',
        borderRadius: '4px',
        '&:hover': {
          background: isDark ? '#777' : '#666',
        },
      },
    }),
    [theme, isDark]
  );

  return (
    <MuiThemeProvider theme={theme}>
      <CssBaseline />
      <GlobalStyles styles={globalStyles} />
      {children}
    </MuiThemeProvider>
  );
};

export default ThemeWrapper;
