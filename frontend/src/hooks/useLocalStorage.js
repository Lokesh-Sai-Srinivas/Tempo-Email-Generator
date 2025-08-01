import { useState, useEffect, useCallback } from 'react';

/**
 * Custom hook for handling localStorage with React state synchronization
 * @param {string} key - The key under which to store the value in localStorage
 * @param {*} initialValue - The initial value to use if no value exists in localStorage
 * @param {Object} options - Configuration options
 * @param {boolean} options.sync - Whether to sync changes across tabs (default: true)
 * @param {Function} options.serializer - Custom serializer function (default: JSON.stringify)
 * @param {Function} options.deserializer - Custom deserializer function (default: JSON.parse)
 * @returns {Array} [storedValue, setValue, removeValue]
 */
const useLocalStorage = (
  key,
  initialValue,
  {
    sync = true,
    serializer = JSON.stringify,
    deserializer = JSON.parse,
  } = {}
) => {
  // Get from local storage then parse stored json or return initialValue
  const getStoredValue = useCallback(() => {
    if (typeof window === 'undefined') {
      return initialValue;
    }

    try {
      const item = window.localStorage.getItem(key);
      return item ? deserializer(item) : initialValue;
    } catch (error) {
      console.error(`Error reading localStorage key "${key}":`, error);
      return initialValue;
    }
  }, [key, initialValue, deserializer]);

  // State to store our value
  const [storedValue, setStoredValue] = useState(getStoredValue);

  // Update the stored value in localStorage and state
  const setValue = useCallback((value) => {
    try {
      // Allow value to be a function so we have the same API as useState
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      
      // Update state
      setStoredValue(valueToStore);
      
      // Save to localStorage
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, serializer(valueToStore));
      }
    } catch (error) {
      console.error(`Error setting localStorage key "${key}":`, error);
    }
  }, [key, serializer, storedValue]);

  // Remove the value from localStorage and state
  const removeValue = useCallback(() => {
    try {
      // Remove from state
      setStoredValue(initialValue);
      
      // Remove from localStorage
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(key);
      }
    } catch (error) {
      console.error(`Error removing localStorage key "${key}":`, error);
    }
  }, [key, initialValue]);

  // Initialize state from localStorage on mount
  useEffect(() => {
    setStoredValue(getStoredValue());
  }, [getStoredValue]);

  // Listen for storage events to sync across tabs
  useEffect(() => {
    if (!sync || typeof window === 'undefined') return;

    const handleStorageChange = (event) => {
      if (event.key === key && event.newValue !== event.oldValue) {
        try {
          const newValue = event.newValue ? deserializer(event.newValue) : initialValue;
          setStoredValue(newValue);
        } catch (error) {
          console.error(`Error parsing localStorage value for key "${key}":`, error);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [key, initialValue, sync, deserializer]);

  // Clear all localStorage data (use with caution)
  const clearAll = useCallback(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
      setStoredValue(initialValue);
    }
  }, [initialValue]);

  return [storedValue, setValue, { remove: removeValue, clearAll }];
};

export default useLocalStorage;

// Example usage:
/*
// Basic usage
const [name, setName] = useLocalStorage('username', 'Guest');

// With options
const [settings, setSettings] useLocalStorage('app-settings', 
  { theme: 'light', notifications: true },
  { sync: true }
);

// Using the remove function
const [token, setToken, { remove: removeToken }] = useLocalStorage('auth-token', null);
// Later...
removeToken();

// Clear all localStorage
const clearAllStorage = useLocalStorage('any-key', null)[2].clearAll;
*/

// Helper hooks for common use cases
export const useLocalStorageString = (key, initialValue = '') => 
  useLocalStorage(key, initialValue, { serializer: String, deserializer: String });

export const useLocalStorageNumber = (key, initialValue = 0) => 
  useLocalStorage(key, initialValue, { 
    serializer: String, 
    deserializer: (val) => {
      const num = parseFloat(val);
      return isNaN(num) ? initialValue : num;
    } 
  });

export const useLocalStorageBoolean = (key, initialValue = false) => 
  useLocalStorage(key, initialValue, { 
    serializer: String, 
    deserializer: (val) => val === 'true' 
  });

// Higher-order function to create namespaced storage
const createNamespacedStorage = (namespace) => {
  const prefix = `${namespace}:`;
  
  return {
    useStorage: (key, initialValue, options) => 
      useLocalStorage(`${prefix}${key}`, initialValue, options),
    
    getItem: (key) => {
      if (typeof window === 'undefined') return null;
      return window.localStorage.getItem(`${prefix}${key}`);
    },
    
    setItem: (key, value) => {
      if (typeof window === 'undefined') return;
      window.localStorage.setItem(`${prefix}${key}`, JSON.stringify(value));
    },
    
    removeItem: (key) => {
      if (typeof window === 'undefined') return;
      window.localStorage.removeItem(`${prefix}${key}`);
    },
    
    clear: () => {
      if (typeof window === 'undefined') return;
      
      // Remove all keys with the namespace prefix
      Object.keys(window.localStorage).forEach((key) => {
        if (key.startsWith(prefix)) {
          window.localStorage.removeItem(key);
        }
      });
    },
  };
};

// Example of creating a namespaced storage
// const userStorage = createNamespacedStorage('user');
// const [preferences, setPreferences] = userStorage.useStorage('preferences', {});
// userStorage.setItem('lastLogin', new Date().toISOString());
// userStorage.clear();
