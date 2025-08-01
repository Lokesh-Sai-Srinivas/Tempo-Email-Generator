const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const axios = require('axios');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 5000;

// Simple in-memory cache
const cache = {
    messages: new Map(),
    messageDetails: new Map(),
    lastUpdated: new Map(),
    
    // Cache TTL in milliseconds (5 minutes)
    ttl: 5 * 60 * 1000,
    
    // Check if cache entry is still valid
    isValid: function(key, type = 'messages') {
        const lastUpdated = this.lastUpdated.get(`${type}_${key}`);
        if (!lastUpdated) return false;
        return (Date.now() - lastUpdated) < this.ttl;
    },
    
    // Get cached data
    get: function(key, type = 'messages') {
        if (!this.isValid(key, type)) {
            this.messages.delete(key);
            this.messageDetails.delete(key);
            return null;
        }
        return type === 'messages' 
            ? this.messages.get(key) 
            : this.messageDetails.get(key);
    },
    
    // Set cache data
    set: function(key, data, type = 'messages') {
        const cacheKey = `${type}_${key}`;
        if (type === 'messages') {
            this.messages.set(key, data);
        } else {
            this.messageDetails.set(key, data);
        }
        this.lastUpdated.set(cacheKey, Date.now());
    }
};

// Set security HTTP headers
app.use(helmet());

// Limit requests from same API
const limiter = rateLimit({
  max: 100, // 100 requests per windowMs
  windowMs: 15 * 60 * 1000, // 15 minutes
  message: 'Too many requests from this IP, please try again in 15 minutes!'
});
app.use('/api', limiter);

// Enable CORS with specific options
const corsOptions = {
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  methods: ['GET', 'POST', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  optionsSuccessStatus: 200 // For legacy browser support
};
app.use(cors(corsOptions));

// Body parser, reading data from body into req.body
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Data sanitization against NoSQL query injection
app.use(mongoSanitize());

// Data sanitization against XSS
app.use(xss());

// Prevent parameter pollution
app.use(hpp({
  whitelist: [
    // Add any query parameters that should be allowed to have duplicate values
  ]
}));

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const ONESECMAIL_API = 'https://www.1secmail.com/api/v1';

// --- 1secMAIL Proxy Endpoints ---
app.get('/api/1secmail/generate', (req, res) => {
    try {
        // Generate a random string for the email username
        const randomString = Math.random().toString(36).substring(2, 10);
        const domains = ['1secmail.com', '1secmail.org', '1secmail.net'];
        const randomDomain = domains[Math.floor(Math.random() * domains.length)];
        
        const email = `${randomString}@${randomDomain}`;
        const [login, domain] = email.split('@');
        
        res.json({
            id: email,
            address: email,
            login,
            domain,
            createdAt: new Date().toISOString()
        });
    } catch (error) {
        console.error('Error generating email:', error);
        res.status(500).json({ 
            error: 'Failed to generate email',
            details: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

app.get('/api/1secmail/messages', async (req, res) => {
    const { email, page = 1, limit = 20 } = req.query;
    const pageNum = parseInt(page, 10);
    const limitNum = Math.min(parseInt(limit, 10), 50); // Max 50 items per page
    
    if (!email) {
        return res.status(400).json({ error: 'Email parameter is required' });
    }

    try {
        // Check cache first
        const cacheKey = `${email}_p${pageNum}_l${limitNum}`;
        const cachedData = cache.get(cacheKey);
        if (cachedData) {
            console.log(`Serving paginated messages for ${email} from cache`);
            return res.json(cachedData);
        }

        // If not in cache, fetch all messages from API
        const [login, domain] = email.split('@');
        const response = await axios.get(`${ONESECMAIL_API}/?action=getMessages&login=${login}&domain=${domain}`);
        
        // Transform messages
        let messages = response.data.map(msg => ({
            ...msg,
            from: { name: msg.from, address: msg.from },
            subject: msg.subject || '(No subject)',
            preview: msg.subject?.substring(0, 100) || '',
            isRead: false,
            date: msg.date
        }));

        // Sort by date descending (newest first)
        messages.sort((a, b) => new Date(b.date) - new Date(a.date));
        
        // Apply pagination
        const startIndex = (pageNum - 1) * limitNum;
        const endIndex = pageNum * limitNum;
        const paginatedMessages = messages.slice(startIndex, endIndex);
        
        const result = {
            messages: paginatedMessages,
            pagination: {
                currentPage: pageNum,
                itemsPerPage: limitNum,
                totalItems: messages.length,
                totalPages: Math.ceil(messages.length / limitNum),
                hasNextPage: endIndex < messages.length,
                hasPreviousPage: startIndex > 0
            }
        };
        
        cache.set(cacheKey, result);
        res.json(result);
    } catch (error) {
        console.error('Error fetching messages:', error);
        res.status(500).json({ 
            error: 'Failed to fetch messages',
            details: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

app.get('/api/1secmail/messages/:id', async (req, res) => {
    const { id } = req.params;
    const { email } = req.query;
    
    if (!email) {
        return res.status(400).json({ error: 'Email parameter is required' });
    }

    try {
        const cacheKey = `${email}_${id}`;
        
        // Check cache first
        const cachedMessage = cache.get(cacheKey, 'messageDetails');
        if (cachedMessage) {
            console.log(`Serving message ${id} for ${email} from cache`);
            return res.json(cachedMessage);
        }

        // If not in cache, fetch from API
        const [login, domain] = email.split('@');
        const response = await axios.get(
            `${ONESECMAIL_API}/?action=readMessage&login=${login}&domain=${domain}&id=${id}`
        );
        
        // Transform and cache the response
        const message = {
            ...response.data,
            from: { name: response.data.from, address: response.data.from },
            subject: response.data.subject || '(No subject)',
            textAsHtml: response.data.textBody || '',
            html: response.data.htmlBody || '',
            date: response.data.date
        };
        
        cache.set(cacheKey, message, 'messageDetails');
        res.json(message);
    } catch (error) {
        console.error('Error fetching message:', error);
        res.status(500).json({ error: 'Failed to fetch message' });
    }
});

// --- In-Memory Data Store (Simulates a Database) ---
let savedEmails = [
    { id: '1', address: 'welcome_user@maildrop.cc', password: 'password123' },
    { id: '2', address: 'test_account@temp.com', password: 'password456' },
];

let inboxes = {
    'welcome_user@maildrop.cc': [
        {
            id: 'msg1',
            from: { name: 'Welcome Team', address: 'noreply@example.com' },
            subject: 'Your new account is ready!',
            intro: 'Thank you for creating an account with us. We are excited to have you on board.',
            text: 'Hello,\n\nThank you for creating an account with us. We are excited to have you on board.\n\nYou can now access all our features.\n\nBest regards,\nThe Team',
            html: '<p>Hello,</p><p>Thank you for creating an account with us. We are excited to have you on board.</p><p>You can now access all our features.</p><br><p>Best regards,</p><p>The Team</p>',
            textAsHtml: '<p>Hello,</p><p>Thank you for creating an account with us. We are excited to have you on board.</p><p>You can now access all our features.</p><br><p>Best regards,</p><p>The Team</p>',
            createdAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(), // 5 minutes ago
        },
    ],
    'test_account@temp.com': [],
};

// --- Data Simulation ---

const availableDomains = ['maildrop.cc', 'temp.com', 'disposable.co', 'inbox.fun'];
const possibleSenders = [
    { name: 'Spam Blocker Pro', address: 'promo@spamblocker.com' },
    { name: 'SocialNet', address: 'notification@socialnet.io' },
    { name: 'Cloud Services', address: 'billing@cloud-svc.com' },
    { name: 'Online Store', address: 'shipping@shop-online.net' },
];
const possibleSubjects = [
    'Confirm your subscription',
    'Your password has been reset',
    'Your invoice is ready',
    'Your package has shipped!',
    'A new device has logged in',
];

// Simulate a new email arriving every 15 seconds to a random inbox
setInterval(() => {
    if (savedEmails.length === 0) return;

    const randomEmail = savedEmails[Math.floor(Math.random() * savedEmails.length)];
    const sender = possibleSenders[Math.floor(Math.random() * possibleSenders.length)];
    const subject = possibleSubjects[Math.floor(Math.random() * possibleSubjects.length)];

    const newMessage = {
        id: uuidv4(),
        from: sender,
        subject: subject,
        intro: 'This is an automatically generated message for demonstration purposes.',
        text: `This is a simulated email about: ${subject}.`,
        html: `<p>This is a <b>simulated</b> email about: ${subject}.</p>`,
        textAsHtml: `<p>This is a <b>simulated</b> email about: ${subject}.</p>`,
        createdAt: new Date().toISOString(),
    };

    if (inboxes[randomEmail.address]) {
        inboxes[randomEmail.address].push(newMessage);
        console.log(`New email for ${randomEmail.address}: "${subject}"`);
    }

}, 15000);


// --- API Routes ---

// GET /api/emails - Get all saved email addresses
app.get('/api/emails', (req, res) => {
    console.log('GET /api/emails');
    // Return only id and address for security
    const publicEmails = savedEmails.map(({ id, address }) => ({ id, address }));
    res.json(publicEmails);
});

// POST /api/emails - Generate a new email address
app.post('/api/emails', (req, res) => {
    console.log('POST /api/emails');
    const randomUsername = Math.random().toString(36).substring(2, 10);
    const randomDomain = availableDomains[Math.floor(Math.random() * availableDomains.length)];
    
    const newEmail = {
        id: uuidv4(),
        address: `${randomUsername}@${randomDomain}`,
        password: Math.random().toString(36).substring(2),
    };

    savedEmails.push(newEmail);
    inboxes[newEmail.address] = []; // Create an empty inbox for the new address

    console.log('Generated new email:', newEmail.address);
    res.status(201).json({ id: newEmail.id, address: newEmail.address });
});

// DELETE /api/emails/:id - Delete a saved email address
app.delete('/api/emails/:id', (req, res) => {
    const { id } = req.params;
    console.log(`DELETE /api/emails/${id}`);
    
    const emailToDelete = savedEmails.find(e => e.id === id);
    if (emailToDelete) {
        delete inboxes[emailToDelete.address];
        savedEmails = savedEmails.filter(e => e.id !== id);
        console.log('Deleted email:', emailToDelete.address);
        res.status(204).send();
    } else {
        res.status(404).json({ error: 'Email not found' });
    }
});

// GET /api/emails/:id/messages - Get all messages for a specific inbox
app.get('/api/emails/:id/messages', (req, res) => {
    const { id } = req.params;
    console.log(`GET /api/emails/${id}/messages`);
    
    const email = savedEmails.find(e => e.id === id);
    if (email && inboxes[email.address]) {
        res.json(inboxes[email.address]);
    } else {
        res.status(404).json({ error: 'Inbox not found' });
    }
});

// GET /api/messages/:messageId - Get the full details of a single message
app.get('/api/messages/:messageId', (req, res) => {
    const { messageId } = req.params;
    console.log(`GET /api/messages/${messageId}`);

    let foundMessage = null;
    for (const address in inboxes) {
        const message = inboxes[address].find(m => m.id === messageId);
        if (message) {
            foundMessage = message;
            break;
        }
    }

    if (foundMessage) {
        res.json(foundMessage);
    } else {
        res.status(404).json({ error: 'Message not found' });
    }
});

// --- Server Start ---
app.listen(PORT, () => {
    console.log(`Backend server running on http://localhost:${PORT}`);
    console.log('---');
    console.log('This is a simulated backend for the Temp Mail application.');
    console.log('It uses in-memory data and will reset when the server restarts.');
    console.log('To run this server:');
    console.log('1. Install dependencies: npm install express cors uuid');
    console.log('2. Run the server: node your_file_name.js');
    console.log('---');
});

// Error handling middleware - must be placed after all routes
app.use((err, req, res, next) => {
    // Log the error with timestamp and request details
    const timestamp = new Date().toISOString();
    console.error(`[${timestamp}] Error: ${err.message}`);
    console.error(`Path: ${req.originalUrl}`);
    console.error(`Method: ${req.method}`);
    console.error('Headers:', req.headers);
    console.error('Query:', req.query);
    console.error('Body:', req.body);
    console.error('Stack:', err.stack);
    
    // Send appropriate response based on error type
    if (err.name === 'ValidationError') {
        return res.status(400).json({
            success: false,
            error: 'Validation Error',
            message: err.message,
            timestamp
        });
    }
    
    if (err.name === 'UnauthorizedError') {
        return res.status(401).json({
            success: false,
            error: 'Unauthorized',
            message: 'Authentication failed',
            timestamp
        });
    }
    
    // Default error response
    res.status(err.status || 500).json({
        success: false,
        error: 'Internal Server Error',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
        timestamp
    });
});
