import { useState, useEffect, useCallback, useRef } from 'react';
import { debounce, isEqual } from 'lodash';

/**
 * Custom hook for form field validation with debouncing
 * @param {Object} options - Configuration options
 * @param {Object} options.initialValues - Initial form values
 * @param {Function} options.validate - Validation function
 * @param {Function} options.onSubmit - Form submission handler
 * @param {boolean} options.validateOnChange - Whether to validate on change (default: true)
 * @param {boolean} options.validateOnBlur - Whether to validate on blur (default: true)
 * @param {number} options.debounceTime - Time in ms to debounce validation (default: 300)
 * @returns {Object} Form validation state and handlers
 */
const useFormValidation = ({
  initialValues = {},
  validate,
  onSubmit,
  validateOnChange = true,
  validateOnBlur = true,
  debounceTime = 300,
} = {}) => {
  // State
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitCount, setSubmitCount] = useState(0);
  
  // Refs
  const isMounted = useRef(true);
  const validationQueue = useRef({});
  
  // Cleanup on unmount
  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);
  
  // Validate a single field
  const validateField = useCallback((name, value) => {
    if (typeof validate !== 'function') return {};
    
    const fieldErrors = validate({
      ...values,
      [name]: value,
    });
    
    return fieldErrors[name] || '';
  }, [validate, values]);
  
  // Debounced validation function
  const debouncedValidate = useCallback(
    debounce((name, value) => {
      if (!isMounted.current) return;
      
      const fieldErrors = validateField(name, value);
      
      setErrors(prevErrors => ({
        ...prevErrors,
        [name]: fieldErrors,
      }));
      
      // Remove from queue
      delete validationQueue.current[name];
    }, debounceTime),
    [validateField, debounceTime]
  );
  
  // Validate all fields
  const validateForm = useCallback(() => {
    if (typeof validate !== 'function') return {};
    
    const formErrors = validate(values);
    setErrors(formErrors);
    return formErrors;
  }, [validate, values]);
  
  // Handle field change
  const handleChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;
    const fieldValue = type === 'checkbox' ? checked : value;
    
    // Update field value
    setValues(prevValues => ({
      ...prevValues,
      [name]: fieldValue,
    }));
    
    // Mark as touched
    if (!touched[name]) {
      setTouched(prevTouched => ({
        ...prevTouched,
        [name]: true,
      }));
    }
    
    // Validate on change
    if (validateOnChange) {
      // Cancel any pending validation for this field
      if (validationQueue.current[name]) {
        clearTimeout(validationQueue.current[name]);
      }
      
      // Queue validation
      validationQueue.current[name] = setTimeout(() => {
        debouncedValidate(name, fieldValue);
      }, debounceTime);
    }
  }, [debouncedValidate, debounceTime, validateOnChange, touched]);
  
  // Handle field blur
  const handleBlur = useCallback((e) => {
    const { name, value } = e.target;
    
    // Mark as touched
    if (!touched[name]) {
      setTouched(prevTouched => ({
        ...prevTouched,
        [name]: true,
      }));
    }
    
    // Validate on blur
    if (validateOnBlur) {
      const fieldErrors = validateField(name, value);
      
      setErrors(prevErrors => ({
        ...prevErrors,
        [name]: fieldErrors,
      }));
    }
  }, [touched, validateField, validateOnBlur]);
  
  // Handle form submission
  const handleSubmit = useCallback(async (e) => {
    if (e) {
      e.preventDefault();
      e.persist();
    }
    
    // Run all pending validations
    Object.entries(validationQueue.current).forEach(([name, timer]) => {
      clearTimeout(timer);
      const value = values[name];
      const fieldErrors = validateField(name, value);
      
      setErrors(prevErrors => ({
        ...prevErrors,
        [name]: fieldErrors,
      }));
      
      delete validationQueue.current[name];
    });
    
    // Validate all fields
    const formErrors = validateForm();
    const isValid = Object.keys(formErrors).length === 0;
    
    // Mark all fields as touched
    const allTouched = Object.keys(values).reduce((acc, key) => {
      acc[key] = true;
      return acc;
    }, {});
    
    setTouched(allTouched);
    setSubmitCount(prev => prev + 1);
    
    // Submit if valid
    if (isValid && typeof onSubmit === 'function') {
      setIsSubmitting(true);
      
      try {
        await onSubmit(values, { setErrors, setSubmitting: setIsSubmitting });
      } finally {
        if (isMounted.current) {
          setIsSubmitting(false);
        }
      }
    }
    
    return isValid;
  }, [onSubmit, validateForm, values]);
  
  // Reset form
  const resetForm = useCallback((newValues = {}) => {
    setValues({
      ...initialValues,
      ...newValues,
    });
    setErrors({});
    setTouched({});
    setSubmitCount(0);
    setIsSubmitting(false);
  }, [initialValues]);
  
  // Set field value
  const setFieldValue = useCallback((name, value) => {
    setValues(prevValues => ({
      ...prevValues,
      [name]: value,
    }));
    
    // Validate if field is touched
    if (touched[name] && validateOnChange) {
      debouncedValidate(name, value);
    }
  }, [debouncedValidate, touched, validateOnChange]);
  
  // Set field touched
  const setFieldTouched = useCallback((name, isTouched = true) => {
    setTouched(prevTouched => ({
      ...prevTouched,
      [name]: isTouched,
    }));
    
    // Validate if not already validated
    if (isTouched && validateOnBlur && !errors[name]) {
      const fieldErrors = validateField(name, values[name]);
      
      setErrors(prevErrors => ({
        ...prevErrors,
        [name]: fieldErrors,
      }));
    }
  }, [errors, validateField, validateOnBlur, values]);
  
  // Set field error
  const setFieldError = useCallback((name, error) => {
    setErrors(prevErrors => ({
      ...prevErrors,
      [name]: error,
    }));
  }, []);
  
  // Get field props
  const getFieldProps = useCallback((name) => ({
    name,
    value: values[name] ?? '',
    onChange: handleChange,
    onBlur: handleBlur,
    error: touched[name] && !!errors[name],
    helperText: touched[name] ? errors[name] : '',
  }), [values, handleChange, handleBlur, touched, errors]);
  
  // Check if form is valid
  const isValid = useCallback(() => {
    if (Object.keys(validationQueue.current).length > 0) {
      return false; // Still has pending validations
    }
    
    return Object.keys(errors).length === 0 || 
           Object.values(errors).every(error => !error);
  }, [errors]);
  
  // Check if field has error
  const hasError = useCallback((name) => {
    return touched[name] && !!errors[name];
  }, [touched, errors]);
  
  // Get field error
  const getFieldError = useCallback((name) => {
    return touched[name] ? errors[name] : '';
  }, [touched, errors]);
  
  // Update form values (useful for async loaded data)
  const setValuesWithValidation = useCallback((newValues) => {
    setValues(prevValues => {
      const updatedValues = {
        ...prevValues,
        ...newValues,
      };
      
      // Validate all fields if form has been submitted
      if (submitCount > 0) {
        const formErrors = validate ? validate(updatedValues) : {};
        setErrors(formErrors);
      }
      
      return updatedValues;
    });
  }, [submitCount, validate]);
  
  // Effect to handle initialValues changes
  useEffect(() => {
    if (!isEqual(initialValues, values)) {
      setValues(initialValues);
      
      // Reset errors and touched if initialValues change
      if (submitCount > 0) {
        setErrors({});
        setTouched({});
      }
    }
  }, [initialValues, submitCount]);
  
  return {
    // Form state
    values,
    errors,
    touched,
    isSubmitting,
    submitCount,
    isValid: isValid(),
    
    // Form handlers
    handleChange,
    handleBlur,
    handleSubmit,
    resetForm,
    
    // Field manipulation
    setFieldValue,
    setFieldTouched,
    setFieldError,
    setValues: setValuesWithValidation,
    
    // Validation
    validate: validateForm,
    validateField,
    
    // Helpers
    getFieldProps,
    hasError,
    getFieldError,
    
    // For controlled components
    formState: {
      values,
      errors,
      touched,
      isSubmitting,
      isValid: isValid(),
    },
    
    // For formik-like API compatibility
    dirty: !isEqual(values, initialValues),
    setSubmitting: setIsSubmitting,
    setStatus: () => {},
    setError: setFieldError,
    setErrors: (newErrors) => setErrors(prev => ({ ...prev, ...newErrors })),
    setTouched: (newTouched) => setTouched(prev => ({ ...prev, ...newTouched })),
    setValues: setValuesWithValidation,
    submitForm: handleSubmit,
  };
};

export default useFormValidation;

// Example usage:
/*
const validationSchema = (values) => {
  const errors = {};
  
  if (!values.email) {
    errors.email = 'Email is required';
  } else if (!/\S+@\S+\.\S+/.test(values.email)) {
    errors.email = 'Email is invalid';
  }
  
  if (!values.password) {
    errors.password = 'Password is required';
  } else if (values.password.length < 6) {
    errors.password = 'Password must be at least 6 characters';
  }
  
  return errors;
};

const MyForm = () => {
  const {
    values,
    errors,
    touched,
    isSubmitting,
    handleChange,
    handleBlur,
    handleSubmit,
    getFieldProps,
  } = useFormValidation({
    initialValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
    validate: validationSchema,
    onSubmit: async (values, { setSubmitting }) => {
      try {
        // Handle form submission
        console.log('Submitting form:', values);
        await api.login(values);
        // Redirect or show success message
      } catch (error) {
        console.error('Form submission error:', error);
        // Handle error
      } finally {
        setSubmitting(false);
      }
    },
  });
  
  return (
    <form onSubmit={handleSubmit}>
      <div>
        <label htmlFor="email">Email</label>
        <input
          type="email"
          id="email"
          name="email"
          value={values.email}
          onChange={handleChange}
          onBlur={handleBlur}
          className={touched.email && errors.email ? 'error' : ''}
        />
        {touched.email && errors.email && (
          <div className="error-message">{errors.email}</div>
        )}
      </div>
      
      <div>
        <label htmlFor="password">Password</label>
        <input
          type="password"
          id="password"
          name="password"
          value={values.password}
          onChange={handleChange}
          onBlur={handleBlur}
          className={touched.password && errors.password ? 'error' : ''}
        />
        {touched.password && errors.password && (
          <div className="error-message">{errors.password}</div>
        )}
      </div>
      
      <div>
        <label>
          <input
            type="checkbox"
            name="rememberMe"
            checked={values.rememberMe}
            onChange={handleChange}
          />
          Remember me
        </label>
      </div>
      
      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Submitting...' : 'Submit'}
      </button>
    </form>
  );
};
*/

// Example with Material-UI:
/*
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';

const MaterialForm = () => {
  const {
    values,
    errors,
    touched,
    isSubmitting,
    handleSubmit,
    getFieldProps,
  } = useFormValidation({
    initialValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
    validate: validationSchema,
    onSubmit: async (values) => {
      // Handle form submission
      console.log('Submitting form:', values);
    },
  });
  
  const emailField = getFieldProps('email');
  const passwordField = getFieldProps('password');
  
  return (
    <form onSubmit={handleSubmit}>
      <TextField
        label="Email"
        type="email"
        name="email"
        value={values.email}
        onChange={handleChange}
        onBlur={handleBlur}
        error={touched.email && !!errors.email}
        helperText={touched.email ? errors.email : ''}
        fullWidth
        margin="normal"
      />
      
      <TextField
        label="Password"
        type="password"
        name="password"
        value={values.password}
        onChange={handleChange}
        onBlur={handleBlur}
        error={touched.password && !!errors.password}
        helperText={touched.password ? errors.password : ''}
        fullWidth
        margin="normal"
      />
      
      <FormControlLabel
        control={
          <Checkbox
            name="rememberMe"
            checked={values.rememberMe}
            onChange={handleChange}
            color="primary"
          />
        }
        label="Remember me"
      />
      
      <Button
        type="submit"
        variant="contained"
        color="primary"
        disabled={isSubmitting}
        fullWidth
        style={{ marginTop: '16px' }}
      >
        {isSubmitting ? 'Submitting...' : 'Submit'}
      </Button>
    </form>
  );
};
*/
