import axios from 'axios';

const BASE_URL = 'https://www.1secmail.com/api/v1/';

// Generate a random email address with 1secmail.com domain
export const generateRandomEmail = () => {
  const randomString = Math.random().toString(36).substring(2, 10);
  const domain = '1secmail.com';
  return `${randomString}@${domain}`;
};

// Check for new emails for a given email address
export const checkEmails = async (email) => {
  try {
    const [login, domain] = email.split('@');
    const response = await axios.get(
      `${BASE_URL}?action=getMessages&login=${login}&domain=${domain}`
    );
    return response.data || [];
  } catch (error) {
    console.error('Error checking emails:', error);
    return [];
  }
};

// Get full message details by message ID
export const getMessage = async (email, messageId) => {
  try {
    const [login, domain] = email.split('@');
    const response = await axios.get(
      `${BASE_URL}?action=readMessage&login=${login}&domain=${domain}&id=${messageId}`
    );
    return response.data;
  } catch (error) {
    console.error('Error fetching message:', error);
    return null;
  }
};

// Format message data for our application
export const formatMessage = (message) => ({
  id: message.id,
  from: message.from,
  subject: message.subject || '(No subject)',
  body: message.textBody || message.htmlBody || '',
  isRead: false, // 1secMAIL doesn't track read status
  date: new Date(message.date).toISOString(),
  attachments: message.attachments || []
});
