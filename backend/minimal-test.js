// Minimal HTTP server test
const http = require('http');

const server = http.createServer((req, res) => {
    console.log(`Request received for: ${req.url}`);
    
    // Simple response
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Hello from minimal test server!');});

const PORT = 5002;
server.listen(PORT, '127.0.0.1', () => {
    console.log(`Minimal test server running at http://127.0.0.1:${PORT}/`);
    console.log('Try accessing it with: curl http://127.0.0.1:5002/');
});
