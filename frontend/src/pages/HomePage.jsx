import React, { useEffect } from 'react';
import { 
  Box, Typography, Button, Container, 
  TextField, InputAdornment, Paper, useTheme as useMuiTheme 
} from '@mui/material';
import useMediaQuery from '@mui/material/useMediaQuery';
import { useTheme } from '../context/ThemeContext';
import { useNavigate } from 'react-router-dom';
import { 
  Email as EmailIcon,
  Send as SendIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';

const HomePage = () => {
  const { isDark } = useTheme();
  const [email, setEmail] = React.useState('');
  const [isGenerating, setIsGenerating] = React.useState(false);
  const muiTheme = useMuiTheme();
  const isMobile = useMediaQuery(muiTheme.breakpoints.down('sm'));
  const navigate = useNavigate();
  
  // Auto-generate an email on component mount
  useEffect(() => {
    generateRandomEmail();
  }, []);

  const generateRandomEmail = () => {
    setIsGenerating(true);
    setTimeout(() => {
      const randomString = Math.random().toString(36).substring(2, 10);
      const newEmail = `${randomString}@tempmail.example.com`;
      setEmail(newEmail);
      // Automatically navigate to inbox with the new email
      navigate(`/inbox?email=${encodeURIComponent(newEmail)}`);
      setIsGenerating(false);
    }, 1000);
  };

  const copyToClipboard = () => {
    if (email) {
      navigator.clipboard.writeText(email);
      // Show some feedback that email was copied
      alert('Email address copied to clipboard!');
    }
  };
  
  const handleOpenInbox = () => {
    if (email) {
      navigate(`/inbox?email=${encodeURIComponent(email)}`);
    }
  };

  return (
    <Box sx={{ 
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      p: 3,
      background: isDark ? '#0f172a' : '#f8fafc',
    }}>
      <Container maxWidth="sm" sx={{ textAlign: 'center' }}>
        <Typography variant="h4" gutterBottom sx={{ 
          fontWeight: 700, 
          mb: 3,
          color: isDark ? '#ffffff' : '#1e293b',
        }}>
          Temporary Email Inbox
        </Typography>
        
        <Paper elevation={3} sx={{ p: 3, mb: 3, borderRadius: 2 }}>
          <Typography variant="body1" sx={{ mb: 2, color: isDark ? '#e2e8f0' : '#475569' }}>
            Your secure temporary email address:
          </Typography>
          
          <Box sx={{ display: 'flex', gap: 1, mb: 2, width: '100%' }}>
            <TextField
              fullWidth
              value={email}
              variant="outlined"
              size="medium"
              InputProps={{
                readOnly: true,
                startAdornment: (
                  <InputAdornment position="start">
                    <EmailIcon color="action" />
                  </InputAdornment>
                ),
                sx: {
                  backgroundColor: isDark ? '#1e293b' : '#ffffff',
                  borderRadius: 1,
                },
              }}
              sx={{ flex: 1 }}
            />
            <Button
              variant="contained"
              color="primary"
              onClick={copyToClipboard}
              disabled={!email || isGenerating}
              sx={{ minWidth: 120 }}
            >
              {isGenerating ? '...' : 'Copy'}
            </Button>
          </Box>
          
          <Button
            variant="outlined"
            onClick={generateRandomEmail}
            startIcon={<RefreshIcon />}
            disabled={isGenerating}
            fullWidth
            sx={{ mt: 1 }}
          >
            {isGenerating ? 'Generating...' : 'Generate New Email'}
          </Button>
        </Paper>
        
        <Button
          variant="contained"
          color="primary"
          size="large"
          fullWidth
          onClick={handleOpenInbox}
          disabled={!email || isGenerating}
          sx={{ 
            py: 1.5,
            fontSize: '1.1rem',
            fontWeight: 600,
            mb: 2
          }}
        >
          Open Inbox
        </Button>
        
        <Button
          variant="outlined"
          color="secondary"
          size="large"
          fullWidth
          onClick={async () => {
            try {
              const response = await fetch('http://localhost:5001/api/test', {
                method: 'GET',
                headers: {
                  'Content-Type': 'application/json',
                },
                credentials: 'include' // Important for CORS with credentials
              });
              
              if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
              }
              
              const data = await response.json();
              alert(`Test successful! ${data.message} (${data.timestamp})`);
            } catch (error) {
              console.error('Connection Test Error:', error);
              alert(`Connection Test Failed: ${error.message}`);
            }
          }}
          sx={{ 
            py: 1.5,
            fontSize: '1rem',
            mb: 2
          }}
        >
          Test Minimal Server Connection
        </Button>
      </Container>
    </Box>
  );
};

export default HomePage;
