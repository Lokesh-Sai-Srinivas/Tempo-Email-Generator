const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 5001;

// Middleware
app.use(cors());
app.use(express.json());

// Test data
let savedEmails = [
    { id: '1', address: 'test@example.com' },
    { id: '2', address: 'test2@example.com' },
];

// Test route
app.get('/api/emails', (req, res) => {
    console.log('GET /api/emails called');
    try {
        const publicEmails = savedEmails.map(({ id, address }) => ({ id, address }));
        console.log('Sending response:', publicEmails);
        res.json(publicEmails);
    } catch (error) {
        console.error('Error in /api/emails:', error);
        res.status(500).json({ error: error.message });
    }
});

// Error handling
app.use((err, req, res, next) => {
    console.error('Error:', err);
    res.status(500).json({ error: 'Something went wrong' });
});

app.listen(PORT, () => {
    console.log(`Test server running on http://localhost:${PORT}`);
}); 