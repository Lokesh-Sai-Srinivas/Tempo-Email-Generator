const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');
const bodyParser = require('body-parser');

const app = express();
const PORT = process.env.PORT || 5000;

// --- Middleware ---
app.use(cors()); // Allow requests from the React frontend
app.use(express.json());

// --- In-Memory Data Store ---
let savedEmails = []; // Will store user's email addresses
let inboxes = {}; // Will store received emails for each address

// Email validation regex
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
        to: randomEmail.address,
        subject: subject || '(No subject)',
        text: `This is a simulated email about: ${subject}.`,
        html: `<p>This is a <b>simulated</b> email about: ${subject}.</p>`,
        textAsHtml: `<p>This is a <b>simulated</b> email about: ${subject}.</p>`,
        createdAt: new Date().toISOString(),
    };

    // Initialize inbox if it doesn't exist
    if (!inboxes[randomEmail.address]) {
        inboxes[randomEmail.address] = [];
    }
    
    // Add to inbox
    inboxes[randomEmail.address].unshift(newMessage); // Newest first
    console.log(`New email for ${randomEmail.address}: "${subject}"`);

}, 15000);

// --- API Routes ---

// GET /api/emails - Get all monitored email addresses
app.get('/api/emails', (req, res) => {
    console.log('GET /api/emails');
    // Return all email info except any sensitive data
    const publicEmails = savedEmails.map(({ id, address, createdAt }) => ({
        id,
        address,
        emailCount: (inboxes[address] || []).length,
        lastEmail: (inboxes[address] || [])[0]?.createdAt || null
    }));
    res.json(publicEmails);
});

// POST /api/emails - Add a new email address to monitor
app.post('/api/emails', (req, res) => {
    console.log('POST /api/emails', req.body);
    const { email } = req.body;
    
    // Validate email
    if (!email || !emailRegex.test(email)) {
        return res.status(400).json({ error: 'Please enter a valid email address' });
    }
    
    // Check if email already exists
    if (savedEmails.some(e => e.address.toLowerCase() === email.toLowerCase())) {
        return res.status(400).json({ error: 'This email is already being monitored' });
    }
    
    const newEmail = {
        id: uuidv4(),
        address: email.trim().toLowerCase(),
        createdAt: new Date().toISOString()
    };

    savedEmails.push(newEmail);
    if (!inboxes[newEmail.address]) {
        inboxes[newEmail.address] = [];
    }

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
    
    if (!email) {
        return res.status(404).json({ error: 'Email not found' });
    }
    if (email && inboxes[email.address]) {
        const messages = (inboxes[email.address] || []).map(msg => ({
            id: msg.id,
            from: msg.from,
            subject: msg.subject,
            intro: msg.intro || (msg.text ? msg.text.substring(0, 100) + (msg.text.length > 100 ? '...' : '') : ''),
            createdAt: msg.createdAt,
            hasAttachment: msg.attachments && msg.attachments.length > 0
        }));
        
        res.json(messages);
    } else {
        res.status(404).json({ error: 'Inbox not found' });
    }
});

// GET /api/messages/:id - Get details of a specific message
app.get('/api/messages/:id', (req, res) => {
    const { id } = req.params;
    console.log(`GET /api/messages/${id}`);
    
    // Find the message in any inbox
    let foundMessage = null;
    for (const address in inboxes) {
        const message = inboxes[address].find(m => m.id === id);
        if (message) {
            foundMessage = message;
            break;
        }
    }
    
    if (!foundMessage) {
        return res.status(404).json({ error: 'Message not found' });
    }
    
    // Return the full message
    res.json(foundMessage);
});

// --- Server Start ---
// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).json({ error: 'Something went wrong. Please try again later.' });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log('---');
    console.log('This is a simulated backend for the Temp Mail application.');
    console.log('It uses in-memory data and will reset when the server restarts.');
    console.log('---');
});
