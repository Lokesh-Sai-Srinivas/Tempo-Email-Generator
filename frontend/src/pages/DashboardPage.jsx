import React, { useState, useEffect } from 'react';
import { 
  Box, 
  Typography, 
  Button, 
  Paper, 
  List, 
  ListItem, 
  ListItemText, 
  ListItemAvatar,
  Avatar,
  Divider,
  IconButton,
  TextField,
  InputAdornment,
  Chip,
  Badge,
  useMediaQuery,
} from '@mui/material';
import { 
  Email as EmailIcon,
  Delete as DeleteIcon,
  ContentCopy as CopyIcon,
  Refresh as RefreshIcon,
  Search as SearchIcon,
  Star as StarIcon,
  StarBorder as StarBorderIcon,
  Mail as MailIcon,
  Add as AddIcon,
} from '@mui/icons-material';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import useApi from '../hooks/useApi';

const DashboardPage = () => {
  const { isDark } = useTheme();
  const { user, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('inbox');
  const [selectedEmail, setSelectedEmail] = useState(null);
  const isMobile = useMediaQuery((theme) => theme.breakpoints.down('md'));

  // Mock data - replace with real API calls
  const [emails, setEmails] = useState([
    {
      id: '1',
      from: 'notifications@github.com',
      subject: 'Your repository has been updated',
      preview: 'The repository you are watching has been updated with new commits...',
      date: '10:30 AM',
      read: false,
      starred: false,
    },
    {
      id: '2',
      from: 'no-reply@medium.com',
      subject: 'Top stories for you this week',
      preview: 'Check out the most popular stories in your network this week...',
      date: 'Yesterday',
      read: true,
      starred: true,
    },
  ]);

  // Generate a new temporary email
  const generateNewEmail = () => {
    const randomString = Math.random().toString(36).substring(2, 10);
    return `${randomString}@tempmail.example.com`;
  };

  const [temporaryEmails, setTemporaryEmails] = useState([
    { id: '1', email: generateNewEmail(), created: new Date(), active: true },
  ]);

  // Handle email actions
  const markAsRead = (emailId) => {
    setEmails(emails.map(email => 
      email.id === emailId ? { ...email, read: true } : email
    ));
  };

  const toggleStar = (emailId) => {
    setEmails(emails.map(email => 
      email.id === emailId ? { ...email, starred: !email.starred } : email
    ));
  };

  const deleteEmail = (emailId) => {
    setEmails(emails.filter(email => email.id !== emailId));
    if (selectedEmail?.id === emailId) {
      setSelectedEmail(null);
    }
  };

  const createNewEmail = () => {
    const newEmail = {
      id: Date.now().toString(),
      email: generateNewEmail(),
      created: new Date(),
      active: true
    };
    setTemporaryEmails([...temporaryEmails, newEmail]);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    // Show success message
  };

  const filteredEmails = emails.filter(email => 
    email.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
    email.from.toLowerCase().includes(searchQuery.toLowerCase()) ||
    email.preview.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Box sx={{ display: 'flex', height: 'calc(100vh - 64px)' }}>
      {/* Sidebar */}
      <Paper 
        elevation={0} 
        sx={{
          width: isMobile ? '100%' : 300,
          borderRight: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.12)'}`,
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          bgcolor: isDark ? 'background.default' : 'background.paper',
        }}
      >
        <Box sx={{ p: 2, borderBottom: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.12)'}` }}>
          <Button
            fullWidth
            variant="contained"
            color="primary"
            startIcon={<AddIcon />}
            onClick={createNewEmail}
            sx={{ mb: 2 }}
          >
            New Email Address
          </Button>
          
          <TextField
            fullWidth
            size="small"
            placeholder="Search emails..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
        </Box>

        <Box sx={{ overflowY: 'auto', flex: 1 }}>
          <List>
            <ListItem 
              button 
              selected={activeTab === 'inbox'}
              onClick={() => setActiveTab('inbox')}
            >
              <ListItemAvatar>
                <Avatar>
                  <MailIcon />
                </Avatar>
              </ListItemAvatar>
              <ListItemText 
                primary="Inbox" 
                secondary={`${emails.length} messages`}
              />
              <Chip 
                label={emails.filter(e => !e.read).length} 
                size="small" 
                color="primary"
                sx={{ ml: 1 }}
              />
            </ListItem>
            
            <ListItem 
              button 
              selected={activeTab === 'starred'}
              onClick={() => setActiveTab('starred')}
            >
              <ListItemAvatar>
                <Avatar>
                  <StarBorderIcon />
                </Avatar>
              </ListItemAvatar>
              <ListItemText primary="Starred" />
            </ListItem>
          </List>

          <Divider sx={{ my: 1 }} />
          
          <Box sx={{ p: 2 }}>
            <Typography variant="subtitle2" gutterBottom>
              Your Temporary Emails
            </Typography>
            <List dense>
              {temporaryEmails.map((tempEmail) => (
                <ListItem 
                  key={tempEmail.id}
                  secondaryAction={
                    <IconButton 
                      edge="end" 
                      onClick={() => copyToClipboard(tempEmail.email)}
                      size="small"
                    >
                      <CopyIcon fontSize="small" />
                    </IconButton>
                  }
                  sx={{
                    borderRadius: 1,
                    mb: 0.5,
                    bgcolor: tempEmail.active 
                      ? (isDark ? 'rgba(66, 165, 245, 0.16)' : 'rgba(25, 118, 210, 0.08)')
                      : 'transparent',
                  }}
                >
                  <ListItemText 
                    primary={
                      <Typography noWrap sx={{ fontWeight: tempEmail.active ? 600 : 400 }}>
                        {tempEmail.email.split('@')[0]}
                      </Typography>
                    }
                    secondary={
                      <Typography variant="caption" noWrap>
                        @{tempEmail.email.split('@')[1]}
                      </Typography>
                    }
                    primaryTypographyProps={{ noWrap: true }}
                    sx={{ pr: 2 }}
                  />
                </ListItem>
              ))}
            </List>
          </Box>
        </Box>
      </Paper>

      {/* Email List */}
      <Box sx={{ 
        flex: 1, 
        display: 'flex', 
        flexDirection: 'column',
        borderRight: isMobile ? 'none' : `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.12)'}`,
        maxWidth: isMobile ? '100%' : 400,
        minWidth: isMobile ? '100%' : 300,
      }}>
        <Box sx={{ 
          p: 2, 
          borderBottom: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.12)'}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <Typography variant="h6">
            {activeTab === 'inbox' ? 'Inbox' : 'Starred'}
          </Typography>
          <IconButton>
            <RefreshIcon />
          </IconButton>
        </Box>

        <Box sx={{ overflowY: 'auto', flex: 1 }}>
          {filteredEmails.length === 0 ? (
            <Box sx={{ 
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center', 
              justifyContent: 'center',
              height: '100%',
              p: 3,
              textAlign: 'center',
              color: 'text.secondary',
            }}>
              <EmailIcon sx={{ fontSize: 64, mb: 2, opacity: 0.5 }} />
              <Typography variant="h6">No messages</Typography>
              <Typography variant="body2" sx={{ mt: 1 }}>
                {searchQuery 
                  ? 'No messages match your search.'
                  : 'Your inbox is empty. Start by creating a temporary email address.'}
              </Typography>
            </Box>
          ) : (
            <List>
              {filteredEmails.map((email) => (
                <React.Fragment key={email.id}>
                  <ListItem 
                    button 
                    selected={selectedEmail?.id === email.id}
                    onClick={() => {
                      setSelectedEmail(email);
                      markAsRead(email.id);
                    }}
                    sx={{
                      bgcolor: !email.read 
                        ? (isDark ? 'rgba(66, 165, 245, 0.08)' : 'rgba(25, 118, 210, 0.04)')
                        : 'transparent',
                      '&:hover': {
                        bgcolor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
                      },
                    }}
                  >
                    <ListItemAvatar>
                      <Avatar>
                        {email.from.charAt(0).toUpperCase()}
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={
                        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                          <Typography 
                            variant="subtitle2" 
                            sx={{ 
                              fontWeight: email.read ? 400 : 600,
                              mr: 1,
                            }}
                          >
                            {email.from.split('@')[0]}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {email.date}
                          </Typography>
                        </Box>
                      }
                      secondary={
                        <>
                          <Typography
                            component="span"
                            variant="body2"
                            sx={{
                              display: 'block',
                              fontWeight: email.read ? 400 : 600,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {email.subject}
                          </Typography>
                          <Typography
                            component="span"
                            variant="body2"
                            color="text.secondary"
                            sx={{
                              display: 'block',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {email.preview}
                          </Typography>
                        </>
                      }
                      primaryTypographyProps={{ noWrap: true }}
                      secondaryTypographyProps={{ component: 'div' }}
                    />
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', ml: 1 }}>
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleStar(email.id);
                        }}
                        sx={{
                          color: email.starred ? 'warning.main' : 'text.secondary',
                          '&:hover': {
                            color: 'warning.main',
                          },
                        }}
                      >
                        {email.starred ? <StarIcon fontSize="small" /> : <StarBorderIcon fontSize="small" />}
                      </IconButton>
                    </Box>
                  </ListItem>
                  <Divider component="li" />
                </React.Fragment>
              ))}
            </List>
          )}
        </Box>
      </Box>

      {/* Email Detail View */}
      {selectedEmail && !isMobile && (
        <Box sx={{ 
          flex: 2, 
          display: 'flex', 
          flexDirection: 'column',
          bgcolor: isDark ? 'background.default' : 'background.paper',
        }}>
          <Box sx={{ 
            p: 2, 
            borderBottom: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.12)'}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}>
            <Box>
              <Typography variant="h6">{selectedEmail.subject}</Typography>
              <Typography variant="body2" color="text.secondary">
                From: {selectedEmail.from}
              </Typography>
            </Box>
            <Box>
              <IconButton onClick={() => toggleStar(selectedEmail.id)}>
                {selectedEmail.starred ? <StarIcon color="warning" /> : <StarBorderIcon />}
              </IconButton>
              <IconButton onClick={() => deleteEmail(selectedEmail.id)}>
                <DeleteIcon />
              </IconButton>
            </Box>
          </Box>
          <Box sx={{ p: 3, overflowY: 'auto', flex: 1 }}>
            <Typography variant="body1" sx={{ whiteSpace: 'pre-line', lineHeight: 1.6 }}>
              {selectedEmail.preview}\n\n
              This is a preview of what the email content would look like. In a real implementation, this would be the full HTML or plain text content of the email.\n\n
              You can include formatted text, links, and other rich content here.\n\n
              --\n              The Temp Mail Team
            </Typography>
          </Box>
          <Box sx={{ 
            p: 2, 
            borderTop: `1px solid ${isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.12)'}`,
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 1,
          }}>
            <Button 
              variant="outlined" 
              color="primary"
              onClick={() => setSelectedEmail(null)}
            >
              Close
            </Button>
          </Box>
        </Box>
      )}
    </Box>
  );
};

export default DashboardPage;
