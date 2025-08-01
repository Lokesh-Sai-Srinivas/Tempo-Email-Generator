import React, { Suspense, lazy, useEffect, useMemo } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider as MuiThemeProvider, createTheme, responsiveFontSizes } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider, useTheme } from './context/ThemeContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import LoadingSpinner from './components/common/LoadingSpinner';
import ErrorBoundary from './components/common/ErrorBoundary';

// Lazy load main components
const TempEmailClient = lazy(() => import('./components/TempEmailClient'));
const HomePage = lazy(() => import('./pages/HomePage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));

// Lazy load layout components
const MainLayout = lazy(() => import('./components/layout/MainLayout'));

// MUI theme configuration
const getMuiTheme = (isDark) => {
  let theme = createTheme({
    palette: {
      mode: isDark ? 'dark' : 'light',
      primary: {
        main: isDark ? '#60a5fa' : '#3b82f6',
        light: isDark ? '#93c5fd' : '#60a5fa',
        dark: isDark ? '#3b82f6' : '#2563eb',
        contrastText: '#ffffff',
      },
      background: {
        default: isDark ? '#0f172a' : '#f8fafc',
        paper: isDark ? '#1e293b' : '#ffffff',
      },
      text: {
        primary: isDark ? '#f8fafc' : '#1e293b',
        secondary: isDark ? '#cbd5e1' : '#475569',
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
    },
  });

  return responsiveFontSizes(theme);
};

// Main App component
function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ThemeProvider>
          <ThemedApp />
        </ThemeProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

// Wrapper component to access theme context
function ThemedApp() {
  const { isDark } = useTheme();
  const muiTheme = useMemo(() => getMuiTheme(isDark), [isDark]);

  return (
    <MuiThemeProvider theme={muiTheme}>
      <CssBaseline />
      <Router>
        <Suspense 
          fallback={
            <div className="flex items-center justify-center h-screen">
              <LoadingSpinner size="lg" />
            </div>
          }
        >
          <MainLayout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/inbox" element={<TempEmailClient />} />
              {/* Redirect any unknown paths to home */}
              <Route path="*" element={<HomePage />} />
            </Routes>
          </MainLayout>
        </Suspense>
      </Router>
    </MuiThemeProvider>
  );
}

export default App;
