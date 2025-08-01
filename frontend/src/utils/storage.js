/**
 * Safely gets an item from localStorage
 * @param {string} key - The key to get
 * @param {*} defaultValue - Default value if item doesn't exist
 * @returns {*} The stored value or defaultValue
 */
export const getStorageItem = (key, defaultValue = null) => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.error(`Error getting ${key} from localStorage:`, error);
    return defaultValue;
  }
};

/**
 * Safely sets an item in localStorage
 * @param {string} key - The key to set
 * @param {*} value - The value to store
 * @returns {boolean} True if successful, false otherwise
 */
export const setStorageItem = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Error setting ${key} in localStorage:`, error);
    return false;
  }
};

/**
 * Safely removes an item from localStorage
 * @param {string} key - The key to remove
 * @returns {boolean} True if successful, false otherwise
 */
export const removeStorageItem = (key) => {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.error(`Error removing ${key} from localStorage:`, error);
    return false;
  }
};

/**
 * Clears all items from localStorage
 * @returns {boolean} True if successful, false otherwise
 */
export const clearStorage = () => {
  try {
    localStorage.clear();
    return true;
  } catch (error) {
    console.error('Error clearing localStorage:', error);
    return false;
  }
};

/**
 * Gets a value from sessionStorage
 * @param {string} key - The key to get
 * @param {*} defaultValue - Default value if item doesn't exist
 * @returns {*} The stored value or defaultValue
 */
export const getSessionItem = (key, defaultValue = null) => {
  try {
    const item = sessionStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.error(`Error getting ${key} from sessionStorage:`, error);
    return defaultValue;
  }
};

/**
 * Sets a value in sessionStorage
 * @param {string} key - The key to set
 * @param {*} value - The value to store
 * @returns {boolean} True if successful, false otherwise
 */
export const setSessionItem = (key, value) => {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error(`Error setting ${key} in sessionStorage:`, error);
    return false;
  }
};

/**
 * Removes an item from sessionStorage
 * @param {string} key - The key to remove
 * @returns {boolean} True if successful, false otherwise
 */
export const removeSessionItem = (key) => {
  try {
    sessionStorage.removeItem(key);
    return true;
  } catch (error) {
    console.error(`Error removing ${key} from sessionStorage:`, error);
    return false;
  }
};

/**
 * Clears all items from sessionStorage
 * @returns {boolean} True if successful, false otherwise
 */
export const clearSession = () => {
  try {
    sessionStorage.clear();
    return true;
  } catch (error) {
    console.error('Error clearing sessionStorage:', error);
    return false;
  }
};
