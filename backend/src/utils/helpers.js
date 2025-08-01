/**
 * Generates a random string of the specified length
 * @param {number} length - The length of the random string to generate
 * @returns {string} A random string
 */
const generateRandomString = (length = 10) => {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  
  return result;
};

/**
 * Sanitizes input to prevent XSS attacks
 * @param {string} input - The input string to sanitize
 * @returns {string} Sanitized string
 */
const sanitizeInput = (input) => {
  if (typeof input !== 'string') return input;
  
  // Basic XSS prevention
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
};

/**
 * Validates an email address
 * @param {string} email - The email address to validate
 * @returns {boolean} Whether the email is valid
 */
const isValidEmail = (email) => {
  if (!email) return false;
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(String(email).toLowerCase());
};

/**
 * Formats a date to a human-readable string
 * @param {Date} date - The date to format
 * @returns {string} Formatted date string
 */
const formatDate = (date) => {
  if (!(date instanceof Date)) {
    date = new Date(date);
  }
  
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).format(date);
};

/**
 * Truncates a string to the specified length and adds an ellipsis if needed
 * @param {string} str - The string to truncate
 * @param {number} maxLength - The maximum length of the string
 * @returns {string} The truncated string
 */
const truncateString = (str, maxLength = 100) => {
  if (!str || typeof str !== 'string') return '';
  if (str.length <= maxLength) return str;
  
  return `${str.substring(0, maxLength)}...`;
};

/**
 * Parses pagination parameters from request query
 * @param {Object} query - The request query object
 * @returns {Object} An object with page, limit, and skip values
 */
const getPaginationParams = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  const skip = (page - 1) * limit;
  
  return { page, limit, skip };
};

/**
 * Creates a filter object for MongoDB queries based on query parameters
 * @param {Object} query - The request query object
 * @param {Array} allowedFilters - Array of allowed filter fields
 * @returns {Object} The filter object for MongoDB
 */
const createFilter = (query, allowedFilters = []) => {
  const filter = {};
  
  Object.keys(query).forEach(key => {
    if (allowedFilters.includes(key)) {
      filter[key] = query[key];
    }
  });
  
  return filter;
};

module.exports = {
  generateRandomString,
  sanitizeInput,
  isValidEmail,
  formatDate,
  truncateString,
  getPaginationParams,
  createFilter
};
