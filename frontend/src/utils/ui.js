import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

// Toast notification configuration
const toastConfig = {
  position: 'top-right',
  autoClose: 5000,
  hideProgressBar: false,
  closeOnClick: true,
  pauseOnHover: true,
  draggable: true,
  progress: undefined,
};

/**
 * Show a success notification
 * @param {string} message - The message to display
 * @param {object} options - Additional toast options
 */
export const notifySuccess = (message, options = {}) => {
  toast.success(message, {
    ...toastConfig,
    ...options,
  });
};

/**
 * Show an error notification
 * @param {string|Error} error - The error message or Error object
 * @param {object} options - Additional toast options
 */
export const notifyError = (error, options = {}) => {
  const message = error instanceof Error ? error.message : error;
  toast.error(message, {
    ...toastConfig,
    ...options,
  });
};

/**
 * Show an info notification
 * @param {string} message - The message to display
 * @param {object} options - Additional toast options
 */
export const notifyInfo = (message, options = {}) => {
  toast.info(message, {
    ...toastConfig,
    ...options,
  });
};

/**
 * Show a warning notification
 * @param {string} message - The message to display
 * @param {object} options - Additional toast options
 */
export const notifyWarning = (message, options = {}) => {
  toast.warn(message, {
    ...toastConfig,
    ...options,
  });
};

/**
 * Format bytes to human-readable format
 * @param {number} bytes - The size in bytes
 * @param {number} decimals - Number of decimal places
 * @returns {string} Formatted file size
 */
export const formatFileSize = (bytes, decimals = 2) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

/**
 * Format a date to a readable string
 * @param {Date|string|number} date - The date to format
 * @param {object} options - Intl.DateTimeFormat options
 * @returns {string} Formatted date string
 */
export const formatDate = (date, options = {}) => {
  const defaultOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    ...options,
  };
  
  return new Date(date).toLocaleDateString(undefined, defaultOptions);
};

/**
 * Truncate text with an ellipsis
 * @param {string} text - The text to truncate
 * @param {number} maxLength - Maximum length before truncation
 * @returns {string} Truncated text
 */
export const truncateText = (text, maxLength = 100) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return `${text.substring(0, maxLength)}...`;
};

/**
 * Copy text to clipboard
 * @param {string} text - The text to copy
 * @param {string} successMessage - Message to show on success
 * @returns {Promise<boolean>} Whether the copy was successful
 */
export const copyToClipboard = async (text, successMessage = 'Copied to clipboard!') => {
  try {
    await navigator.clipboard.writeText(text);
    if (successMessage) {
      notifySuccess(successMessage);
    }
    return true;
  } catch (error) {
    console.error('Failed to copy text:', error);
    notifyError('Failed to copy to clipboard');
    return false;
  }
};

/**
 * Download a file from a URL or Blob
 * @param {string|Blob} data - The URL or Blob to download
 * @param {string} filename - The name of the downloaded file
 */
export const downloadFile = (data, filename) => {
  const a = document.createElement('a');
  const url = data instanceof Blob ? URL.createObjectURL(data) : data;
  
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  
  // Cleanup
  setTimeout(() => {
    document.body.removeChild(a);
    if (data instanceof Blob) {
      URL.revokeObjectURL(url);
    }
  }, 0);
};

/**
 * Convert a data URL to a Blob
 * @param {string} dataURL - The data URL to convert
 * @returns {Blob} The Blob object
 */
export const dataURLtoBlob = (dataURL) => {
  const arr = dataURL.split(',');
  const mime = arr[0].match(/:(.*?);/)[1];
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  
  return new Blob([u8arr], { type: mime });
};

/**
 * Debounce a function
 * @param {Function} func - The function to debounce
 * @param {number} wait - The number of milliseconds to delay
 * @returns {Function} The debounced function
 */
export const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

/**
 * Throttle a function
 * @param {Function} func - The function to throttle
 * @param {number} limit - The time limit in milliseconds
 * @returns {Function} The throttled function
 */
export const throttle = (func, limit) => {
  let inThrottle;
  return function() {
    const args = arguments;
    const context = this;
    if (!inThrottle) {
      func.apply(context, args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
};

/**
 * Generate a unique ID
 * @param {number} length - The length of the ID
 * @returns {string} A unique ID
 */
export const generateId = (length = 8) => {
  return Math.random().toString(36).substring(2, 2 + length);
};

/**
 * Check if the current device is a mobile device
 * @returns {boolean} True if the device is mobile
 */
export const isMobileDevice = () => {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
};

/**
 * Toggle fullscreen mode
 * @param {HTMLElement} element - The element to make fullscreen
 */
export const toggleFullscreen = (element = document.documentElement) => {
  if (!document.fullscreenElement) {
    element.requestFullscreen().catch(err => {
      notifyError(`Error attempting to enable fullscreen: ${err.message}`);
    });
  } else {
    if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  }
};
