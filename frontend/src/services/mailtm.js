const API_BASE = 'https://api.mail.tm';

class MailTMService {
  constructor() {
    this.token = null;
    this.account = null;
  }

  // Get available domains
  async getDomains() {
    try {
      const response = await fetch(`${API_BASE}/domains`);
      const data = await response.json();
      return data['hydra:member'];
    } catch (error) {
      console.error('Error fetching domains:', error);
      throw error;
    }
  }

  // Create a new account
  async createAccount(address, password) {
    try {
      const domains = await this.getDomains();
      if (!domains || domains.length === 0) {
        throw new Error('No domains available');
      }
      
      const domain = domains[0].domain;
      const email = `${address}@${domain}`;
      
      const response = await fetch(`${API_BASE}/accounts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          address: email,
          password: password
        })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || 'Failed to create account');
      }
      
      this.account = await response.json();
      await this.getToken(email, password);
      
      // Save account info to localStorage
      localStorage.setItem('mailtmAccount', JSON.stringify({
        email,
        password,
        id: this.account.id
      }));
      
      return this.account;
    } catch (error) {
      console.error('Error creating account:', error);
      throw error;
    }
  }

  // Get authentication token
  async getToken(email, password) {
    try {
      const response = await fetch(`${API_BASE}/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          address: email,
          password: password
        })
      });
      
      if (!response.ok) {
        throw new Error('Authentication failed');
      }
      
      const data = await response.json();
      this.token = data.token;
      return this.token;
    } catch (error) {
      console.error('Error getting token:', error);
      throw error;
    }
  }

  // Get messages
  async getMessages(page = 1) {
    if (!this.token) {
      await this.restoreSession();
    }
    
    try {
      const response = await fetch(`${API_BASE}/messages?page=${page}`, {
        headers: {
          'Authorization': `Bearer ${this.token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch messages');
      }
      
      const data = await response.json();
      return data['hydra:member'] || [];
    } catch (error) {
      console.error('Error fetching messages:', error);
      throw error;
    }
  }

  // Get message details
  async getMessageDetails(messageId) {
    if (!this.token) {
      await this.restoreSession();
    }
    
    try {
      const response = await fetch(`${API_BASE}/messages/${messageId}`, {
        headers: {
          'Authorization': `Bearer ${this.token}`
        }
      });
      
      if (!response.ok) {
        throw new Error('Failed to fetch message details');
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error fetching message details:', error);
      throw error;
    }
  }

  // Restore session from localStorage
  async restoreSession() {
    const savedAccount = localStorage.getItem('mailtmAccount');
    if (!savedAccount) {
      throw new Error('No saved session found');
    }
    
    const { email, password } = JSON.parse(savedAccount);
    await this.getToken(email, password);
  }

  // Check if user is authenticated
  isAuthenticated() {
    return !!this.token;
  }

  // Logout
  logout() {
    this.token = null;
    this.account = null;
    localStorage.removeItem('mailtmAccount');
  }
}

export default new MailTMService();
