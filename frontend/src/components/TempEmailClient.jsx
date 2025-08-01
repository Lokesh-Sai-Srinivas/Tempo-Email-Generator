import React, { useState, useEffect, useCallback, useMemo } from 'react';

// In a real project, you would install Tailwind CSS and configure it.
// For this example, ensure your project's index.html includes the following CDN links:
// <script src="https://cdn.tailwindcss.com"></script>
// <script type="module" src="https://unpkg.com/ionicons@7.1.0/dist/ionicons/ionicons.esm.js"></script>
// <script nomodule src="https://unpkg.com/ionicons@7.1.0/dist/ionicons/ionicons.js"></script>
// Also, make sure your index.html has a root div: <div id="root"></div>
import mailtm from '../services/mailtm';

// --- API Helper Functions ---
const api = {
  // Generate a new random email
  generateNewEmail: async () => {
    try {
      const randomString = Math.random().toString(36).substring(2, 10);
      const password = Math.random().toString(36).substring(2, 15);
      
      // Create a new account with Mail.tm
      const account = await mailtm.createAccount(randomString, password);
      
      // Save the email to localStorage to persist across page refreshes
      const emails = JSON.parse(localStorage.getItem('tempEmails') || '[]');
      const emailData = { 
        id: account.id, 
        address: account.address,
        password: password,
        createdAt: new Date().toISOString() 
      };
      
      emails.push(emailData);
      localStorage.setItem('tempEmails', JSON.stringify(emails));
      
      return emailData;
    } catch (error) {
      console.error('Error generating email:', error);
      throw error;
    }
  },
  
  // Get list of saved emails
  getSavedEmails: () => {
    const emails = JSON.parse(localStorage.getItem('tempEmails') || '[]');
    return Promise.resolve(emails);
  },
  
  // Delete an email
  deleteEmail: async (id) => {
    try {
      // Note: Mail.tm doesn't support account deletion via API
      // We'll just remove it from our local storage
      let emails = JSON.parse(localStorage.getItem('tempEmails') || '[]');
      emails = emails.filter(email => email.id !== id);
      localStorage.setItem('tempEmails', JSON.stringify(emails));
      
      // Logout from the current session
      mailtm.logout();
      
      return { success: true };
    } catch (error) {
      console.error('Error deleting email:', error);
      throw error;
    }
  },
  
  // Get messages for an email
  getMessages: async (email) => {
    try {
      // Make sure we're authenticated
      if (!mailtm.isAuthenticated()) {
        const savedAccount = JSON.parse(localStorage.getItem('mailtmAccount') || '{}');
        if (savedAccount && savedAccount.email === email) {
          await mailtm.getToken(savedAccount.email, savedAccount.password);
        } else {
          throw new Error('Not authenticated for this email');
        }
      }
      
      const messages = await mailtm.getMessages();
      
      // Format messages to match our expected format
      return messages.map(msg => ({
        id: msg.id,
        from: msg.from?.address || 'unknown@example.com',
        to: email,
        subject: msg.subject || '(No Subject)',
        preview: msg.intro || '(No Preview)',
        date: new Date(msg.createdAt).toISOString(),
        read: msg.seen || false
      }));
    } catch (error) {
      console.error('Error fetching messages:', error);
      return [];
    }
  },
  
  // Get message details
  getMessageDetails: async (messageId, email) => {
    try {
      // Make sure we're authenticated
      if (!mailtm.isAuthenticated()) {
        const savedAccount = JSON.parse(localStorage.getItem('mailtmAccount') || '{}');
        if (savedAccount && savedAccount.email === email) {
          await mailtm.getToken(savedAccount.email, savedAccount.password);
        } else {
          throw new Error('Not authenticated for this email');
        }
      }
      
      const message = await mailtm.getMessageDetails(messageId);
      
      return {
        id: messageId,
        from: message.from?.address || 'unknown@example.com',
        to: email,
        subject: message.subject || '(No Subject)',
        body: message.html || message.text || 'No content',
        date: new Date(message.createdAt).toISOString(),
        read: true
      };
    } catch (error) {
      console.error('Error fetching message details:', error);
      return {
        id: messageId,
        from: 'error@example.com',
        to: email,
        subject: 'Error loading message',
        body: 'Could not load this message. Please try again later.',
        date: new Date().toISOString(),
        read: true
      };
    }
  }
};


// --- UI Components ---

const Header = ({ theme, onToggleTheme }) => {
    return (
        <header className="flex items-center justify-between px-4 py-3 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
            <div className="flex items-center gap-2">
                <ion-icon name="mail-outline" class="text-2xl text-teal-600 dark:text-teal-400"></ion-icon>
                <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Temp Mail</h1>
            </div>
            <button onClick={onToggleTheme} className="p-2 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                {theme === 'dark' ? (
                    <ion-icon name="sunny-outline" class="text-2xl text-gray-500 dark:text-gray-400"></ion-icon>
                ) : (
                    <ion-icon name="moon-outline" class="text-2xl text-gray-500 dark:text-gray-400"></ion-icon>
                )}
            </button>
        </header>
    );
};

const ErrorMessage = ({ message, onDismiss }) => {
    if (!message) return null;
    return (
        <div className="bg-red-500 text-white p-3 flex justify-between items-center">
            <span>{message}</span>
            <button onClick={onDismiss} className="font-bold text-xl">&times;</button>
        </div>
    );
};

const Spinner = () => {
    return (
        <svg className="animate-spin h-5 w-5 text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
    );
};

const AddressManagerPanel = ({ emails, selectedEmail, onSelectEmail, onGenerateEmail, onDeleteEmail, isGenerating, isLoading, onCopyToClipboard }) => {
    return (
        <aside className="w-full md:w-1/4 flex flex-col bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 p-3 space-y-4">
            <button
                onClick={onGenerateEmail}
                disabled={isGenerating}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 font-semibold text-white bg-teal-600 dark:bg-teal-500 rounded-md hover:bg-teal-700 dark:hover:bg-teal-600 transition-colors disabled:opacity-50"
            >
                {isGenerating ? (
                    <>
                        <Spinner /> Generating...
                    </>
                ) : (
                    <>
                        <ion-icon name="add-circle-outline" class="text-xl"></ion-icon> Generate New Email
                    </>
                )}
            </button>

            <div className="flex-grow overflow-y-auto pr-1">
                <h2 className="text-sm font-semibold uppercase text-gray-500 dark:text-gray-400 mb-2 px-2">Saved Addresses</h2>
                {isLoading ? (
                    <div className="text-center p-4"><Spinner /></div>
                ) : emails.length > 0 ? (
                    <ul className="space-y-1">
                        {emails.map(email => (
                            <li
                                key={email.id}
                                onClick={() => onSelectEmail(email)}
                                className={`group flex items-center justify-between p-2 rounded-md cursor-pointer transition-colors ${selectedEmail?.id === email.id ? 'bg-teal-100 dark:bg-teal-900' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                            >
                                <span className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">{email.address}</span>
                                <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={(e) => { e.stopPropagation(); onCopyToClipboard(email.address); }} className="p-1 rounded-full hover:bg-gray-300 dark:hover:bg-gray-600"><ion-icon name="copy-outline" class="text-base text-gray-600 dark:text-gray-300"></ion-icon></button>
                                    <button onClick={(e) => onDeleteEmail(email.id, e)} className="p-1 rounded-full hover:bg-gray-300 dark:hover:bg-gray-600"><ion-icon name="trash-outline" class="text-base text-red-500"></ion-icon></button>
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <div className="text-center text-sm text-gray-500 dark:text-gray-400 p-4">
                        No saved emails. Generate one to start!
                    </div>
                )}
            </div>
        </aside>
    );
};

const InboxViewerPanel = ({ messages, selectedMessage, onSelectMessage, isLoading, selectedEmailAddress }) => {
    const sortedMessages = useMemo(() => {
        return [...messages].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }, [messages]);

    return (
        <section className="w-full md:w-1/3 flex flex-col bg-gray-50 dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700">
            <div className="p-3 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
                <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 truncate">Inbox</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{selectedEmailAddress || 'No email selected'}</p>
            </div>
            <div className="flex-grow overflow-y-auto">
                {isLoading ? (
                    <div className="text-center p-8"><Spinner /></div>
                ) : sortedMessages.length > 0 ? (
                    <ul className="p-2 space-y-2">
                        {sortedMessages.map(msg => (
                            <li
                                key={msg.id}
                                onClick={() => onSelectMessage(msg)}
                                className={`p-3 rounded-lg cursor-pointer transition-colors border ${selectedMessage?.id === msg.id ? 'bg-white dark:bg-gray-800 border-teal-500 dark:border-teal-400' : 'bg-white dark:bg-gray-800 border-transparent hover:border-gray-300 dark:hover:border-gray-600'}`}
                            >
                                <div className="flex justify-between text-sm">
                                    <p className="font-bold truncate text-gray-900 dark:text-gray-100">{msg.from.name}</p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 flex-shrink-0 ml-2">{new Date(msg.createdAt).toLocaleString()}</p>
                                </div>
                                <p className="text-sm truncate text-gray-800 dark:text-gray-200">{msg.subject}</p>
                                <p className="text-xs truncate text-gray-500 dark:text-gray-400">{msg.intro}</p>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <div className="text-center text-sm text-gray-500 dark:text-gray-400 p-8">
                        No messages in this inbox.
                    </div>
                )}
            </div>
        </section>
    );
};

const MessageDisplayPanel = ({ message, selectedEmailId }) => {
    const [details, setDetails] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        if (!message || !selectedEmailId) {
            setDetails(null);
            return;
        }
        setIsLoading(true);
        api.getMessageDetails(message.id, selectedEmailId)
            .then(setDetails)
            .catch(err => console.error("Failed to fetch message details"))
            .finally(() => setIsLoading(false));
    }, [message, selectedEmailId]);

    const createMarkup = (html) => {
        // In a real app, you MUST sanitize this HTML before rendering to prevent XSS attacks.
        // Use a library like DOMPurify.
        return { __html: html || '' };
    };

    return (
        <main className="w-full md:w-5/12 flex flex-col bg-white dark:bg-gray-800">
            {message ? (
                <>
                    <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
                        <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">{message.subject}</h3>
                        <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                            <p>From: <span className="font-medium text-gray-800 dark:text-gray-200">{message.from.name}</span> &lt;{message.from.address}&gt;</p>
                            <p>Date: {new Date(message.createdAt).toLocaleString()}</p>
                        </div>
                    </div>
                    <div className="flex-grow overflow-y-auto p-4">
                        {isLoading ? (
                            <div className="text-center p-8"><Spinner /></div>
                        ) : details ? (
                            <div
                                className="prose prose-sm dark:prose-invert max-w-none"
                                dangerouslySetInnerHTML={createMarkup(details.html || details.textAsHtml)}
                            ></div>
                        ) : (
                            <p className="text-gray-500 dark:text-gray-400">Could not load message content.</p>
                        )}
                    </div>
                </>
            ) : (
                <div className="flex items-center justify-center h-full text-gray-500 dark:text-gray-400">
                    <div className="text-center">
                        <ion-icon name="mail-open-outline" class="text-6xl mx-auto"></ion-icon>
                        <p className="mt-2">Select a message to read</p>
                    </div>
                </div>
            )}
        </main>
    );
};

// --- Main App Component ---
function App() {
    // Global UI State
    const [theme, setTheme] = useState('dark');
    const [error, setError] = useState(null);

    // Data State
    const [savedEmails, setSavedEmails] = useState([]);
    const [messages, setMessages] = useState([]);
    const [isGenerating, setIsGenerating] = useState(false);

    // Selection State
    const [selectedEmail, setSelectedEmail] = useState(null);
    const [selectedMessage, setSelectedMessage] = useState(null);

    // Loading State
    const [isLoadingEmails, setIsLoadingEmails] = useState(true);
    const [isLoadingMessages, setIsLoadingMessages] = useState(false);

    // --- Effects ---

    // Theme management
    useEffect(() => {
        const savedTheme = localStorage.getItem('theme') || 'dark';
        setTheme(savedTheme);
        if (savedTheme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, []);

    // Fetch initial saved emails
    useEffect(() => {
        api.getSavedEmails()
            .then(data => {
                setSavedEmails(data);
                if (data.length > 0 && !selectedEmail) {
                    setSelectedEmail(data[0]);
                }
            })
            .catch(err => setError("Could not connect to the backend. Please ensure it's running."))
            .finally(() => setIsLoadingEmails(false));
    }, []);

    // Fetch messages when selected email changes
    useEffect(() => {
        if (!selectedEmail) {
            setMessages([]);
            setSelectedMessage(null);
            return;
        };

        setIsLoadingMessages(true);
        setSelectedMessage(null);

        api.getMessages(selectedEmail.id)
            .then(setMessages)
            .catch(err => setError(`Failed to fetch messages for ${selectedEmail.address}`))
            .finally(() => setIsLoadingMessages(false));
    }, [selectedEmail]);

    // Polling for new messages
    useEffect(() => {
        if (!selectedEmail) return;

        const pollInterval = setInterval(() => {
            api.getMessages(selectedEmail.id)
                .then(newMessages => {
                    if (newMessages.length !== messages.length) {
                        setMessages(newMessages);
                    }
                })
                .catch(err => console.error("Polling failed:", err));
        }, 15000); // Poll every 15 seconds

        return () => clearInterval(pollInterval);
    }, [selectedEmail, messages.length]);


    // --- Handlers ---

    const toggleTheme = () => {
        const newTheme = theme === 'light' ? 'dark' : 'light';
        setTheme(newTheme);
        localStorage.setItem('theme', newTheme);
        if (newTheme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    };

    const handleGenerateEmail = useCallback(() => {
        setIsGenerating(true);
        api.generateNewEmail()
            .then(newEmail => {
                setSavedEmails(prev => [newEmail, ...prev]);
                setSelectedEmail(newEmail);
            })
            .catch(err => setError("Failed to generate new email."))
            .finally(() => setIsGenerating(false));
    }, []);

    const handleDeleteEmail = useCallback((emailToDeleteId, e) => {
        e.stopPropagation();
        
        if (!window.confirm('Are you sure you want to remove this email?')) {
            return;
        }

        const previousEmails = [...savedEmails];
        setSavedEmails(prev => prev.filter(email => email.id !== emailToDeleteId));
        
        if (selectedEmail && selectedEmail.id === emailToDeleteId) {
            const remainingEmails = previousEmails.filter(e => e.id !== emailToDeleteId);
            setSelectedEmail(remainingEmails.length > 0 ? remainingEmails[0] : null);
        }

        api.deleteEmail(emailToDeleteId)
            .catch(err => {
                setError("Failed to delete email.");
                setSavedEmails(previousEmails);
            });
    }, [savedEmails, selectedEmail]);

    const handleCopyToClipboard = (text) => {
        navigator.clipboard.writeText(text).catch(err => {
            console.error('Failed to copy text: ', err);
            setError('Failed to copy text to clipboard.');
        });
    };

    return (
        <div className="flex flex-col h-screen font-sans bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 transition-colors duration-300">
            <Header theme={theme} onToggleTheme={toggleTheme} />

            <ErrorMessage message={error} onDismiss={() => setError(null)} />

            <main className="flex flex-grow overflow-hidden bg-white dark:bg-slate-800">
                <AddressManagerPanel
                    emails={savedEmails}
                    selectedEmail={selectedEmail}
                    onSelectEmail={setSelectedEmail}
                    onGenerateEmail={handleGenerateEmail}
                    onDeleteEmail={handleDeleteEmail}
                    isGenerating={isGenerating}
                    isLoading={isLoadingEmails}
                    onCopyToClipboard={handleCopyToClipboard}
                />
                <InboxViewerPanel
                    messages={messages}
                    selectedMessage={selectedMessage}
                    onSelectMessage={setSelectedMessage}
                    isLoading={isLoadingMessages}
                    selectedEmailAddress={selectedEmail?.address}
                />
                <MessageDisplayPanel message={selectedMessage} selectedEmailId={selectedEmail?.id} />
            </main>
        </div>
    );
}

export default App;
