/**
 * Validation patterns
 */
export const patterns = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, // Basic email validation
  password: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/, // At least 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char
  username: /^[a-zA-Z0-9_-]{3,20}$/, // 3-20 chars, letters, numbers, underscore, hyphen
  name: /^[a-zA-Z\s'-]{2,50}$/, // 2-50 chars, letters, spaces, hyphen, apostrophe
  phone: /^[+]?[(]?[0-9]{1,4}[)]?[-\s.]?[0-9]{1,3}[-\s.]?[0-9]{2,4}[-\s.]?[0-9]{2,4}$/, // International phone number
  url: /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([\/\w .-]*)*\/?$/, // URL validation
  hexColor: /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, // Hex color code
  date: /^\d{4}-\d{2}-\d{2}$/, // YYYY-MM-DD
  time: /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/, // 24-hour time format
  creditCard: /^(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14}|3[47][0-9]{13}|3(?:0[0-5]|[68][0-9])[0-9]{11}|6(?:011|5[0-9]{2})[0-9]{12}|(?:2131|1800|35\d{3})\d{11})$/, // Common credit card formats
  ipAddress: /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/, // IPv4 address
};

/**
 * Common validation rules
 */
export const validators = {
  /**
   * Required field validation
   * @param {string} value - The value to validate
   * @param {string} fieldName - The name of the field for error message
   * @returns {string} Error message if invalid, empty string if valid
   */
  required: (value, fieldName = 'This field') => {
    if (value === undefined || value === null || value === '') {
      return `${fieldName} is required`;
    }
    return '';
  },

  /**
   * Email validation
   * @param {string} value - The email to validate
   * @returns {string} Error message if invalid, empty string if valid
   */
  email: (value) => {
    if (!value) return ''; // Skip if empty (use required() for mandatory fields)
    return patterns.email.test(value) ? '' : 'Please enter a valid email address';
  },

  /**
   * Password strength validation
   * @param {string} value - The password to validate
   * @param {object} options - Validation options
   * @param {number} options.minLength - Minimum password length (default: 8)
   * @param {boolean} options.requireUppercase - Require uppercase letters (default: true)
   * @param {boolean} options.requireLowercase - Require lowercase letters (default: true)
   * @param {boolean} options.requireNumbers - Require numbers (default: true)
   * @param {boolean} options.requireSpecialChars - Require special characters (default: true)
   * @returns {string} Error message if invalid, empty string if valid
   */
  password: (
    value,
    {
      minLength = 8,
      requireUppercase = true,
      requireLowercase = true,
      requireNumbers = true,
      requireSpecialChars = true,
    } = {}
  ) => {
    if (!value) return ''; // Skip if empty (use required() for mandatory fields)

    const errors = [];

    if (value.length < minLength) {
      errors.push(`at least ${minLength} characters`);
    }

    if (requireUppercase && !/[A-Z]/.test(value)) {
      errors.push('one uppercase letter');
    }

    if (requireLowercase && !/[a-z]/.test(value)) {
      errors.push('one lowercase letter');
    }

    if (requireNumbers && !/\d/.test(value)) {
      errors.push('one number');
    }

    if (requireSpecialChars && !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]/.test(value)) {
      errors.push('one special character');
    }

    return errors.length > 0
      ? `Password must contain ${errors.join(', ')}`
      : '';
  },

  /**
   * Minimum length validation
   * @param {string} value - The value to validate
   * @param {number} min - Minimum length
   * @param {string} fieldName - The name of the field for error message
   * @returns {string} Error message if invalid, empty string if valid
   */
  minLength: (value, min, fieldName = 'This field') => {
    if (!value) return ''; // Skip if empty (use required() for mandatory fields)
    return value.length >= min
      ? ''
      : `${fieldName} must be at least ${min} characters`;
  },

  /**
   * Maximum length validation
   * @param {string} value - The value to validate
   * @param {number} max - Maximum length
   * @param {string} fieldName - The name of the field for error message
   * @returns {string} Error message if invalid, empty string if valid
   */
  maxLength: (value, max, fieldName = 'This field') => {
    if (!value) return ''; // Skip if empty (use required() for mandatory fields)
    return value.length <= max
      ? ''
      : `${fieldName} must not exceed ${max} characters`;
  },

  /**
   * Exact length validation
   * @param {string} value - The value to validate
   * @param {number} length - Required length
   * @param {string} fieldName - The name of the field for error message
   * @returns {string} Error message if invalid, empty string if valid
   */
  exactLength: (value, length, fieldName = 'This field') => {
    if (!value) return ''; // Skip if empty (use required() for mandatory fields)
    return value.length === length
      ? ''
      : `${fieldName} must be exactly ${length} characters`;
  },

  /**
   * Numeric validation
   * @param {string} value - The value to validate
   * @returns {string} Error message if invalid, empty string if valid
   */
  numeric: (value) => {
    if (!value) return ''; // Skip if empty (use required() for mandatory fields)
    return /^\d+$/.test(value) ? '' : 'Must be a number';
  },

  /**
   * URL validation
   * @param {string} value - The URL to validate
   * @returns {string} Error message if invalid, empty string if valid
   */
  url: (value) => {
    if (!value) return ''; // Skip if empty (use required() for mandatory fields)
    try {
      new URL(value);
      return '';
    } catch (e) {
      return 'Please enter a valid URL';
    }
  },

  /**
   * Date validation
   * @param {string} value - The date string to validate (YYYY-MM-DD)
   * @returns {string} Error message if invalid, empty string if valid
   */
  date: (value) => {
    if (!value) return ''; // Skip if empty (use required() for mandatory fields)
    if (!patterns.date.test(value)) return 'Please enter a valid date (YYYY-MM-DD)';
    
    const date = new Date(value);
    return !isNaN(date.getTime()) ? '' : 'Please enter a valid date';
  },

  /**
   * Minimum value validation
   * @param {number} value - The value to validate
   * @param {number} min - Minimum value
   * @param {string} fieldName - The name of the field for error message
   * @returns {string} Error message if invalid, empty string if valid
   */
  minValue: (value, min, fieldName = 'This field') => {
    if (value === undefined || value === null || value === '') return '';
    const num = Number(value);
    return !isNaN(num) && num >= min
      ? ''
      : `${fieldName} must be at least ${min}`;
  },

  /**
   * Maximum value validation
   * @param {number} value - The value to validate
   * @param {number} max - Maximum value
   * @param {string} fieldName - The name of the field for error message
   * @returns {string} Error message if invalid, empty string if valid
   */
  maxValue: (value, max, fieldName = 'This field') => {
    if (value === undefined || value === null || value === '') return '';
    const num = Number(value);
    return !isNaN(num) && num <= max
      ? ''
      : `${fieldName} must not exceed ${max}`;
  },

  /**
   * Value must match another field
   * @param {string} value - The value to validate
   * @param {string} otherValue - The value to compare with
   * @param {string} fieldName - The name of the field for error message
   * @param {string} otherFieldName - The name of the other field for error message
   * @returns {string} Error message if invalid, empty string if valid
   */
  matchField: (value, otherValue, fieldName, otherFieldName) => {
    if (!value || !otherValue) return ''; // Skip if either is empty
    return value === otherValue
      ? ''
      : `${fieldName} must match ${otherFieldName || 'the other field'}`;
  },

  /**
   * Custom validation using a function
   * @param {string} value - The value to validate
   * @param {Function} validator - Custom validation function that returns an error message or null/undefined
   * @returns {string} Error message if invalid, empty string if valid
   */
  custom: (value, validator) => {
    if (!value) return ''; // Skip if empty (use required() for mandatory fields)
    const error = validator(value);
    return error || '';
  },
};

/**
 * Validate a form field against multiple validators
 * @param {string} value - The value to validate
 * @param {Array} validators - Array of validator configurations
 * @returns {string} First error message found, or empty string if valid
 */
export const validateField = (value, validators = []) => {
  for (const validatorConfig of validators) {
    let error = '';
    
    if (typeof validatorConfig === 'function') {
      // Direct validator function
      error = validatorConfig(value);
    } else if (Array.isArray(validatorConfig)) {
      // [validatorFn, ...args]
      const [validator, ...args] = validatorConfig;
      error = validator(value, ...args);
    } else if (typeof validatorConfig === 'object' && validatorConfig.validator) {
      // { validator: fn, message: string, ...args }
      const { validator, message, ...args } = validatorConfig;
      const result = validator(value, ...Object.values(args));
      error = result === true ? '' : (message || result || 'Invalid value');
    }
    
    if (error) {
      return error;
    }
  }
  
  return '';
};

/**
 * Validate an entire form
 * @param {object} values - Object containing form field values
 * @param {object} validationSchema - Object mapping field names to validator configs
 * @returns {object} Object with field names as keys and error messages as values
 */
export const validateForm = (values, validationSchema) => {
  const errors = {};
  
  for (const [field, validators] of Object.entries(validationSchema)) {
    const value = values[field];
    const error = validateField(value, validators);
    
    if (error) {
      errors[field] = error;
    }
  }
  
  return {
    errors,
    isValid: Object.keys(errors).length === 0,
  };
};

export default {
  patterns,
  validators,
  validateField,
  validateForm,
};
