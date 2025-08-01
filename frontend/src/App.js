import { useState, useEffect, useCallback, useMemo } from 'react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { formatDistanceToNow, parseISO } from 'date-fns';
import Header from './components/Header';
import AddressManagerPanel from './components/AddressManagerPanel';
import InboxViewerPanel from './components/InboxViewerPanel';
import MessageDisplayPanel from './components/MessageDisplayPanel';
import ErrorMessage from './components/ErrorMessage';
import Spinner from './components/Spinner';

// Base API URL - adjust based on your environment
const API_BASE_URL = process.env.REACT_APP_API_URL || '/api';

const App = () => {
    // Theme state
    const [theme, setTheme] = useState('light');
    
    // Email management state
    const [emails, setEmails] = useState([]);
    const [selectedEmail, setSelectedEmail] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isAdding, setIsAdding] = useState(false);
    const [showAddForm, setShowAddForm] = useState(false);
    
    // Message management state
    const [messages, setMessages] = useState([]);
    const [selectedMessage, setSelectedMessage] = useState(null);
    const [isRefreshing, setIsRefreshing] = useState(false);
    
    // UI state
    const [error, setError] = useState(null);
    const [lastRefresh, setLastRefresh] = useState(null);

    // Load theme from localStorage on mount
    useEffect(() => {
        const savedTheme = localStorage.getItem('theme') || 'light';
        setTheme(savedTheme);
        document.documentElement.classList.toggle('dark', savedTheme === 'dark');
    }, []);

    // Toggle theme handler
    const handleToggleTheme = useCallback(() => {
        const newTheme = theme === 'light' ? 'dark' : 'light';
        setTheme(newTheme);
        localStorage.setItem('theme', newTheme);
        document.documentElement.classList.toggle('dark', newTheme === 'dark');
    }, [theme]);

    // Fetch emails from the API
    const fetchEmails = useCallback(async () => {
        try {
            setIsLoading(true);
            const response = await fetch(`${API_BASE_URL}/emails`, {
                credentials: 'include' // For auth cookies
            });
            
            if (!response.ok) throw new Error('Failed to fetch emails');
            
            const data = await response.json();
            setEmails(data);
            
            // If no email is selected, select the first one
            if (data.length > 0 && !selectedEmail) {
                setSelectedEmail(data[0]);
            }
            
            return data;
        } catch (err) {
            console.error('Error fetching emails:', err);
            setError('Failed to load email addresses. Please try again.');
            toast.error('Failed to load email addresses');
            throw err;
        } finally {
            setIsLoading(false);
        }
    }, [selectedEmail]);

    // Initial load of emails
    useEffect(() => {
        fetchEmails();
    }, [fetchEmails]);

    // Fetch messages for the selected email
    const fetchMessages = useCallback(async (emailId) => {
        if (!emailId) return;
        
        try {
            setIsRefreshing(true);
            const response = await fetch(`${API_BASE_URL}/emails/${emailId}/messages`, {
                credentials: 'include'
            });
            
            if (!response.ok) throw new Error('Failed to fetch messages');
            
            const data = await response.json();
            setMessages(data);
            setLastRefresh(new Date());
            return data;
        } catch (err) {
            console.error('Error fetching messages:', err);
            setError('Failed to load messages. Please try again.');
            toast.error('Failed to load messages');
            throw err;
        } finally {
            setIsRefreshing(false);
        }
    }, []);

    // Refresh messages when selected email changes
    useEffect(() => {
        if (selectedEmail) {
            fetchMessages(selectedEmail.id);
        } else {
            setMessages([]);
            setSelectedMessage(null);
        }
    }, [selectedEmail, fetchMessages]);

    // Handle adding a new email
    const handleAddEmail = useCallback(async (email) => {
        try {
            setIsAdding(true);
            setError(null);
            
            // Basic email validation
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                throw new Error('Please enter a valid email address');
            }
            
            const response = await fetch(`${API_BASE_URL}/emails`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email }),
                credentials: 'include'
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to add email');
            }

            const newEmail = await response.json();
            
            // Update the emails list and select the new email
            setEmails(prev => [newEmail, ...prev]);
            setSelectedEmail(newEmail);
            setShowAddForm(false);
            
            // Show success message
            toast.success(`Now monitoring ${email}`, {
                position: 'bottom-right',
                autoClose: 3000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
            });
            
            return newEmail;
        } catch (err) {
            console.error('Error adding email:', err);
            const errorMsg = err.message || 'Failed to add email. Please try again.';
            setError(errorMsg);
            
            // Show error toast
            toast.error(errorMsg, {
                position: 'bottom-right',
                autoClose: 5000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
            });
            
            throw err;
        } finally {
            setIsAdding(false);
        }
    }, []);

    // Handle deleting an email
    const handleDeleteEmail = useCallback(async (emailId, e) => {
        if (e) e.stopPropagation();

        // Confirm before deleting
        const confirmed = window.confirm(
            'Are you sure you want to stop monitoring this email address?\n\n' +
            'This will remove it from your account but will not delete any emails.'
        );

        if (!confirmed) return;

        try {
            const response = await fetch(`${API_BASE_URL}/emails/${emailId}`, {
                method: 'DELETE',
                credentials: 'include'
            });

            if (!response.ok) {
                throw new Error('Failed to remove email');
            }

            // Get the email being deleted for the success message
            const deletedEmail = emails.find(email => email.id === emailId);n            
            // Update state
            setEmails(prev => {
                const updated = prev.filter(email => email.id !== emailId);
                
                // If the deleted email was selected, select another one
                if (selectedEmail?.id === emailId) {
                    setSelectedEmail(updated.length > 0 ? updated[0] : null);
                    setMessages([]);
                    setSelectedMessage(null);
                }
                
                return updated;
            });
            
            // Show success message
            if (deletedEmail) {
                toast.success(`Stopped monitoring ${deletedEmail.address}`, {
                    position: 'bottom-right',
                    autoClose: 3000,
                    hideProgressBar: false,
                    closeOnClick: true,
                    pauseOnHover: true,
                    draggable: true,
                });
            }
        } catch (err) {
            console.error('Error deleting email:', err);
            
            // Show error toast
            toast.error('Failed to remove email. Please try again.', {
                position: 'bottom-right',
                autoClose: 5000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
            });
        }
    }, [emails, selectedEmail]);

    // Handle copying to clipboard
    const handleCopyToClipboard = useCallback((text) => {
        navigator.clipboard.writeText(text).then(() => {
            // Show toast notification
            toast.success('Copied to clipboard', {
                position: 'bottom-right',
                autoClose: 2000,
                hideProgressBar: true,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
            });
            
            // Also update button text if applicable
            const activeEl = document.activeElement;
            if (activeEl.tagName === 'BUTTON') {
                const originalText = activeEl.textContent;
                activeEl.textContent = 'Copied!';
                setTimeout(() => {
                    activeEl.textContent = originalText;
                }, 2000);
            }
        }).catch(err => {
            console.error('Failed to copy:', err);
            
            // Show error toast
            toast.error('Failed to copy to clipboard', {
                position: 'bottom-right',
                autoClose: 3000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
            });
        });
    }, []);

    // Handle message actions
    const handleMarkAsRead = useCallback(async (messageId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/messages/${messageId}/read`, {
                method: 'PATCH',
                credentials: 'include'
            });
            
            if (!response.ok) throw new Error('Failed to mark as read');
            
            setMessages(prev => 
                prev.map(msg => 
                    msg.id === messageId ? { ...msg, isRead: true } : msg
                )
            );
            
            // Also update the selected message if it's the one being marked as read
            if (selectedMessage?.id === messageId) {
                setSelectedMessage(prev => ({ ...prev, isRead: true }));
            }
            
            return true;
        } catch (err) {
            console.error('Error marking message as read:', err);
            toast.error('Failed to mark as read');
            throw err;
        }
    }, [selectedMessage]);

    const handleMarkAsUnread = useCallback(async (messageId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/messages/${messageId}/unread`, {
                method: 'PATCH',
                credentials: 'include'
            });
            
            if (!response.ok) throw new Error('Failed to mark as unread');
            
            setMessages(prev => 
                prev.map(msg => 
                    msg.id === messageId ? { ...msg, isRead: false } : msg
                )
            );
            
            // Also update the selected message if it's the one being marked as unread
            if (selectedMessage?.id === messageId) {
                setSelectedMessage(prev => ({ ...prev, isRead: false }));
            }
            
            return true;
        } catch (err) {
            console.error('Error marking message as unread:', err);
            toast.error('Failed to mark as unread');
            throw err;
        }
    }, [selectedMessage]);

    const handleDeleteMessage = useCallback(async (messageId) => {
        try {
            const response = await fetch(`${API_BASE_URL}/messages/${messageId}`, {
                method: 'DELETE',
                credentials: 'include'
            });
            
            if (!response.ok) throw new Error('Failed to delete message');
            
            // Remove the message from the list
            setMessages(prev => prev.filter(msg => msg.id !== messageId));
            
            // If the deleted message was selected, clear the selection
            if (selectedMessage?.id === messageId) {
                setSelectedMessage(null);
            }
            
            toast.success('Message deleted', {
                position: 'bottom-right',
                autoClose: 3000,
                hideProgressBar: false,
                closeOnClick: true,
                pauseOnHover: true,
                draggable: true,
            });
            
            return true;
        } catch (err) {
            console.error('Error deleting message:', err);
            toast.error('Failed to delete message');
            throw err;
        }
    }, [selectedMessage]);

    const handleRefresh = useCallback(() => {
        if (selectedEmail) {
            fetchMessages(selectedEmail.id);
        } else if (emails.length > 0) {
            fetchEmails();
        }
    }, [selectedEmail, emails, fetchMessages, fetchEmails]);

    // Set up auto-refresh interval
    useEffect(() => {
        const interval = setInterval(() => {
            if (document.visibilityState === 'visible') {
                handleRefresh();
            }
        }, 30000); // Refresh every 30 seconds

        return () => clearInterval(interval);
    }, [handleRefresh]);

    // Main render
    return (
        <div className={`flex flex-col h-screen font-sans bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 transition-colors duration-300`}>
            <Header theme={theme} onToggleTheme={handleToggleTheme} />

            {error && (
                <ErrorMessage 
                    message={error} 
                    onDismiss={() => setError(null)} 
                />
            )}

            <div className="flex flex-1 overflow-hidden">
                {/* Left sidebar - Email list */}
                <div className="w-80 border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex flex-col">
                    <div className="p-3 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                        <h2 className="text-lg font-medium text-gray-900 dark:text-gray-100">Monitored Emails</h2>
                        <div className="flex items-center space-x-2">
                            <button
                                onClick={handleRefresh}
                                disabled={isLoading || isRefreshing}
                                className="p-1.5 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                                title="Refresh"
                            >
                                <ion-icon 
                                    name="refresh-outline" 
                                    class={`text-xl text-gray-500 dark:text-gray-400 ${isRefreshing ? 'animate-spin' : ''}`}
                                ></ion-icon>
                            </button>
                            {lastRefresh && (
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                    {new Date(lastRefresh).toLocaleTimeString()}
                                </span>
                            )}
                        </div>
                    </div>
                    
                    <div className="flex-1 overflow-auto">
                        <AddressManagerPanel
                            emails={emails}
                            selectedEmail={selectedEmail}
                            onSelectEmail={setSelectedEmail}
                            onAddEmail={handleAddEmail}
                            onDeleteEmail={handleDeleteEmail}
                            onCopyToClipboard={handleCopyToClipboard}
                            isAdding={isAdding}
                            isLoading={isLoading}
                            showAddForm={showAddForm}
                            onToggleAddForm={() => setShowAddForm(!showAddForm)}
                        />
                    </div>
                </div>

                {/* Middle panel - Inbox */}
                <div className="flex-1 flex flex-col border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
                    <InboxViewerPanel
                        messages={messages}
                        selectedMessage={selectedMessage}
                        onSelectMessage={setSelectedMessage}
                        isLoading={isLoading || isRefreshing}
                        selectedEmailAddress={selectedEmail?.address}
                        onCopyToClipboard={handleCopyToClipboard}
                        onDeleteMessage={handleDeleteMessage}
                        onMarkAsRead={handleMarkAsRead}
                        onMarkAsUnread={handleMarkAsUnread}
                        onRefresh={handleRefresh}
                    />
                </div>

                {/* Right panel - Message view */}
                <div className="w-1/2 max-w-2xl bg-white dark:bg-gray-800 overflow-auto">
                    <MessageDisplayPanel 
                        message={selectedMessage} 
                        onMarkAsRead={() => selectedMessage && !selectedMessage.isRead && handleMarkAsRead(selectedMessage.id)}
                        onMarkAsUnread={() => selectedMessage?.isRead && handleMarkAsUnread(selectedMessage.id)}
                        onDelete={() => selectedMessage && handleDeleteMessage(selectedMessage.id)}
                    />
                </div>
            </div>

            {/* Toast notifications */}
            <ToastContainer
                position="bottom-right"
                autoClose={5000}
                hideProgressBar={false}
                newestOnTop={false}
                closeOnClick
                rtl={false}
                pauseOnFocusLoss
                draggable
                pauseOnHover
                theme={theme}
            />
        </div>
    );
};
