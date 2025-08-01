import { useState, useCallback } from 'react';
import { validatePassword, isValidEmail } from '../utils/apiErrorHandler';

/**
 * Custom hook for form handling with validation
 * @param {Object} initialValues - Initial form values
 * @param {Function} validate - Validation function (optional)
 * @returns {Object} Form state and handlers
 */
const useForm = (initialValues = {}, validate) => {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset form to initial values
  const resetForm = useCallback(() => {
    setValues(initialValues);
    setErrors({});
  }, [initialValues]);

  // Handle input change
  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    
    // Handle different input types
    const inputValue = type === 'checkbox' ? checked : value;
    
    setValues(prev => ({
      ...prev,
      [name]: inputValue
    }));

    // Clear error for the field being edited
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  }, [errors]);

  // Set a field value programmatically
  const setFieldValue = useCallback((name, value) => {
    setValues(prev => ({
      ...prev,
      [name]: value
    }));
  }, []);

  // Set an error for a specific field
  const setFieldError = useCallback((name, error) => {
    setErrors(prev => ({
      ...prev,
      [name]: error
    }));
  }, []);

  // Validate form
  const validateForm = useCallback(() => {
    if (typeof validate === 'function') {
      const validationErrors = validate(values);
      setErrors(validationErrors);
      return Object.keys(validationErrors).length === 0;
    }
    return true;
  }, [validate, values]);

  // Handle form submission
  const handleSubmit = useCallback((onSubmit) => async (e) => {
    if (e) e.preventDefault();
    
    const isValid = validateForm();
    
    if (isValid) {
      setIsSubmitting(true);
      try {
        await onSubmit(values, { setFieldError, resetForm });
      } finally {
        setIsSubmitting(false);
      }
    }
  }, [validateForm, values, resetForm]);

  // Common validators
  const validators = {
    required: (value, fieldName) => {
      if (!value || (typeof value === 'string' && !value.trim())) {
        return `${fieldName} is required`;
      }
      return '';
    },
    email: (value, fieldName) => {
      if (value && !isValidEmail(value)) {
        return 'Please enter a valid email address';
      }
      return '';
    },
    password: (value, fieldName) => {
      if (value) {
        const { isValid, message } = validatePassword(value);
        return isValid ? '' : message;
      }
      return '';
    },
    minLength: (value, fieldName, min) => {
      if (value && value.length < min) {
        return `${fieldName} must be at least ${min} characters`;
      }
      return '';
    },
    maxLength: (value, fieldName, max) => {
      if (value && value.length > max) {
        return `${fieldName} must be no more than ${max} characters`;
      }
      return '';
    },
    match: (value, fieldName, fieldToMatch, fieldToMatchLabel) => {
      if (value !== values[fieldToMatch]) {
        return `${fieldName} must match ${fieldToMatchLabel || fieldToMatch}`;
      }
      return '';
    }
  };

  // Create form field props for easier binding to form elements
  const getFieldProps = (name) => ({
    name,
    value: values[name] ?? '',
    onChange: handleChange,
    error: errors[name],
    onBlur: () => {
      if (validate) {
        const validationErrors = validate(values);
        setErrors(prev => ({
          ...prev,
          [name]: validationErrors[name] || ''
        }));
      }
    },
  });

  return {
    values,
    errors,
    isSubmitting,
    handleChange,
    handleSubmit,
    setFieldValue,
    setFieldError,
    setErrors,
    resetForm,
    validateForm,
    getFieldProps,
    validators,
  };
};

export default useForm;
