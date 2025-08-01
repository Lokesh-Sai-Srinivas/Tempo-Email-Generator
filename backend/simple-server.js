const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const xss = require('xss-clean');
const hpp = require('hpp');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 5000;

// Set security HTTP headers
app.use(helmet());

// Limit requests from same API
const limiter = rateLimit({
  max: 100,
  windowMs: 15 * 60 * 1000,
  message: 'Too many requests from this IP, please try again in 15 minutes!'
});
app.use('/api', limiter);

// Enable CORS
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  methods: ['GET', 'POST', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  optionsSuccessStatus: 200
}));

// Body parser
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Data sanitization
app.use(mongoSanitize());
app.use(xss());
app.use(hpp());

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Test data
let savedEmails = [
    { id: '1', address: 'welcome_user@maildrop.cc' },
    { id: '2', address: 'test_account@temp.com' },
];

let inboxes = {
    'welcome_user@maildrop.cc': [
        {
            id: 'msg1',
            from: { name: 'Welcome Team', address: 'noreply@example.com' },
            subject: 'Your new account is ready!',
            intro: 'Thank you for creating an account with us.',
            text: 'Hello,\n\nThank you for creating an account with us.',
            html: '<p>Hello,</p><p>Thank you for creating an account with us.</p>',
            textAsHtml: '<p>Hello,</p><p>Thank you for creating an account with us.</p>',
            createdAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
        },
    ],
    'test_account@temp.com': [],
};

// API Routes
app.get('/api/emails', (req, res) => {
    console.log('GET /api/emails');
    try {
        const publicEmails = savedEmails.map(({ id, address }) => ({ id, address }));
        res.json(publicEmails);
    } catch (error) {
        console.error('Error in /api/emails:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/emails', (req, res) => {
    console.log('POST /api/emails');
    const randomUsername = Math.random().toString(36).substring(2, 10);
    const domains = ['maildrop.cc', 'temp.com', 'disposable.co', 'inbox.fun'];
    const randomDomain = domains[Math.floor(Math.random() * domains.length)];
    
    const newEmail = {
        id: uuidv4(),
        address: `${randomUsername}@${randomDomain}`,
    };

    savedEmails.push(newEmail);
    inboxes[newEmail.address] = [];

    console.log('Generated new email:', newEmail.address);
    res.status(201).json({ id: newEmail.id, address: newEmail.address });
});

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

// 1secmail API endpoints
app.get('/api/1secmail/generate', (req, res) => {
    try {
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
        res.status(500).json({ error: 'Failed to generate email' });
    }
});

app.get('/api/1secmail/messages', async (req, res) => {
    const { email, page = 1, limit = 20 } = req.query;
    const pageNum = parseInt(page, 10);
    const limitNum = Math.min(parseInt(limit, 10), 50);
    
    if (!email) {
        return res.status(400).json({ error: 'Email parameter is required' });
    }

    try {
        // Simulate messages for now
        const messages = [
            {
                id: '1',
                from: 'test@example.com',
                subject: 'Test email',
                date: new Date().toISOString(),
                isRead: false
            }
        ];
        
        const result = {
            messages: messages,
            pagination: {
                currentPage: pageNum,
                itemsPerPage: limitNum,
                totalItems: messages.length,
                totalPages: 1,
                hasNextPage: false,
                hasPreviousPage: false
            }
        };
        
        res.json(result);
    } catch (error) {
        console.error('Error fetching messages:', error);
        res.status(500).json({ error: 'Failed to fetch messages' });
    }
});

app.get('/api/1secmail/messages/:id', async (req, res) => {
    const { id } = req.params;
    const { email } = req.query;
    
    if (!email) {
        return res.status(400).json({ error: 'Email parameter is required' });
    }

    try {
        const message = {
            id: id,
            from: 'test@example.com',
            subject: 'Test email',
            textBody: 'This is a test email body.',
            htmlBody: '<p>This is a test email body.</p>',
            date: new Date().toISOString()
        };
        
        res.json(message);
    } catch (error) {
        console.error('Error fetching message:', error);
        res.status(500).json({ error: 'Failed to fetch message' });
    }
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).json({ error: 'Something went wrong' });
});

app.listen(PORT, () => {
    console.log(`Simple server running on http://localhost:${PORT}`);
});
