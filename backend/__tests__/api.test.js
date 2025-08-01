const request = require('supertest');
const app = require('../index');
const { v4: uuidv4 } = require('uuid');

// Mock the 1secMAIL API responses
jest.mock('axios', () => ({
  get: jest.fn((url) => {
    if (url.includes('genRandomMailbox')) {
      return Promise.resolve({ data: ['test123@1secmail.com'] });
    }
    if (url.includes('getMessages')) {
      return Promise.resolve({ data: [
        { id: 1, from: 'sender@example.com', subject: 'Test Subject', date: new Date().toISOString() }
      ]});
    }
    if (url.includes('readMessage')) {
      return Promise.resolve({
        data: {
          id: 1,
          from: 'sender@example.com',
          subject: 'Test Subject',
          date: new Date().toISOString(),
          textBody: 'This is a test message',
          htmlBody: '<p>This is a test message</p>'
        }
      });
    }
    return Promise.reject(new Error('Not found'));
  })
}));

describe('API Endpoints', () => {
  describe('GET /api/1secmail/generate', () => {
    it('should generate a new email address', async () => {
      const res = await request(app)
        .get('/api/1secmail/generate');
      
      expect(res.statusCode).toEqual(200);
      expect(res.body).toHaveProperty('address');
      expect(res.body.address).toMatch(/^[^@]+@1secmail\.com$/);
    });
  });

  describe('GET /api/1secmail/messages', () => {
    it('should return messages for a valid email', async () => {
      const testEmail = 'test123@1secmail.com';
      const res = await request(app)
        .get(`/api/1secmail/messages?email=${testEmail}`);
      
      expect(res.statusCode).toEqual(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body[0]).toHaveProperty('id');
      expect(res.body[0]).toHaveProperty('subject');
    });

    it('should return 400 if email parameter is missing', async () => {
      const res = await request(app)
        .get('/api/1secmail/messages');
      
      expect(res.statusCode).toEqual(400);
      expect(res.body).toHaveProperty('error');
    });
  });

  describe('GET /api/1secmail/messages/:id', () => {
    it('should return message details for a valid message ID', async () => {
      const testEmail = 'test123@1secmail.com';
      const messageId = '1';
      const res = await request(app)
        .get(`/api/1secmail/messages/${messageId}?email=${testEmail}`);
      
      expect(res.statusCode).toEqual(200);
      expect(res.body).toHaveProperty('id', 1);
      expect(res.body).toHaveProperty('subject', 'Test Subject');
      expect(res.body).toHaveProperty('textBody');
    });

    it('should return 400 if email parameter is missing', async () => {
      const messageId = '1';
      const res = await request(app)
        .get(`/api/1secmail/messages/${messageId}`);
      
      expect(res.statusCode).toEqual(400);
      expect(res.body).toHaveProperty('error');
    });
  });
});
