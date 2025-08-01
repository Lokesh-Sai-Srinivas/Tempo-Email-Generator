import { useState, useCallback } from 'react';
import { validateForm } from '../utils/validators';

/**
 * Custom hook for handling form submission with validation
 * @param {Object} options - Configuration options
 * @param {Function} options.onSubmit - The submission handler function
 * @param {Object} options.initialValues - Initial form values
 * @param {Object} options.validationSchema - Validation schema for the form
 * @param {Function} options.onSuccess - Callback for successful submission
 * @param {Function} options.onError - Callback for submission error
 * @param {boolean} options.resetOnSuccess - Whether to reset form on successful submission
 * @returns {Object} Form submission utilities and state
 */
const useFormSubmit = ({
  onSubmit,
  initialValues = {},
  validationSchema = {},
  onSuccess,
  onError,
  resetOnSuccess = false,
} = {}) => {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitCount, setSubmitCount] = useState(0);
  const [touched, setTouched] = useState({});
  const [isValid, setIsValid] = useState(false);

  // Validate form when values or validation schema changes
  const validateFormValues = useCallback(
    (valuesToValidate = values) => {
      const { errors: validationErrors, isValid: formIsValid } = validateForm(
        valuesToValidate,
        validationSchema
      );
      
      setErrors(validationErrors);
      setIsValid(formIsValid);
      return { errors: validationErrors, isValid: formIsValid };
    },
    [values, validationSchema]
  );

  // Handle input change
  const handleChange = useCallback(
    (e) => {
      const { name, value, type, checked } = e.target;
      
      // Handle different input types
      const newValue = type === 'checkbox' ? checked : value;
      
      // Update the value
      const newValues = {
        ...values,
        [name]: newValue,
      };
      
      setValues(newValues);
      
      // If the field has been touched, validate on change
      if (touched[name]) {
        validateFormValues(newValues);
      }
    },
    [values, touched, validateFormValues]
  );

  // Handle blur event
  const handleBlur = useCallback(
    (e) => {
      const { name } = e.target;
      
      // Mark the field as touched
      if (!touched[name]) {
        setTouched((prevTouched) => ({
          ...prevTouched,
          [name]: true,
        }));
      }
      
      // Validate the field
      validateFormValues();
    },
    [touched, validateFormValues]
  );

  // Set a field value programmatically
  const setFieldValue = useCallback((name, value) => {
    setValues((prevValues) => ({
      ...prevValues,
      [name]: value,
    }));
  }, []);

  // Set a field error
  const setFieldError = useCallback((name, error) => {
    setErrors((prevErrors) => ({
      ...prevErrors,
      [name]: error,
    }));
  }, []);

  // Set multiple field values
  const setValuesDirectly = useCallback((newValues) => {
    setValues((prevValues) => ({
      ...prevValues,
      ...newValues,
    }));
  }, []);

  // Reset the form
  const resetForm = useCallback(() => {
    setValues(initialValues);
    setErrors({});
    setTouched({});
    setSubmitCount(0);
    setIsSubmitting(false);
    setIsValid(false);
  }, [initialValues]);

  // Handle form submission
  const handleSubmit = useCallback(
    async (e) => {
      if (e && typeof e.preventDefault === 'function') {
        e.preventDefault();
      }

      setSubmitCount((prev) => prev + 1);
      
      // Mark all fields as touched for validation
      const allTouched = Object.keys(values).reduce((acc, key) => {
        acc[key] = true;
        return acc;
      }, {});
      
      setTouched(allTouched);
      
      // Validate the form
      const { errors: validationErrors, isValid: formIsValid } = validateFormValues();
      
      if (!formIsValid) {
        // If form is invalid, focus the first invalid field
        const firstErrorField = Object.keys(validationErrors)[0];
        if (firstErrorField) {
          const element = document.querySelector(`[name="${firstErrorField}"]`);
          if (element) {
            element.focus();
          }
        }
        return false;
      }
      
      // If we have an onSubmit function, call it
      if (typeof onSubmit === 'function') {
        setIsSubmitting(true);
        
        try {
          const result = await onSubmit(values, {
            setSubmitting: setIsSubmitting,
            setFieldError,
            setFieldValue,
            setValues: setValuesDirectly,
            resetForm,
          });
          
          if (resetOnSuccess) {
            resetForm();
          }
          
          if (typeof onSuccess === 'function') {
            onSuccess(result, values);
          }
          
          return result;
        } catch (error) {
          console.error('Form submission error:', error);
          
          // Handle API validation errors (e.g., 422 responses)
          if (error.errors) {
            setErrors(error.errors);
          } else if (error.message) {
            // Set a general form error
            setErrors({
              ...errors,
              _form: error.message,
            });
          }
          
          if (typeof onError === 'function') {
            onError(error, values);
          }
          
          return false;
        } finally {
          setIsSubmitting(false);
        }
      }
      
      return true;
    },
    [
      values,
      onSubmit,
      onSuccess,
      onError,
      resetOnSuccess,
      validateFormValues,
      setFieldError,
      setFieldValue,
      setValuesDirectly,
      resetForm,
      errors,
    ]
  );

  // Check if a field has an error and has been touched
  const getFieldError = useCallback(
    (name) => {
      // If the field has been touched or the form has been submitted, return the error
      if (touched[name] || submitCount > 0) {
        return errors[name];
      }
      return '';
    },
    [errors, touched, submitCount]
  );

  // Check if a field has an error
  const hasError = useCallback(
    (name) => {
      return !!(touched[name] || submitCount > 0) && !!errors[name];
    },
    [errors, touched, submitCount]
  );

  // Get props for a form field
  const getFieldProps = useCallback(
    (name, type = 'text') => ({
      name,
      value: values[name] ?? '',
      onChange: handleChange,
      onBlur: handleBlur,
      error: hasError(name),
      helperText: getFieldError(name),
      type,
    }),
    [values, handleChange, handleBlur, hasError, getFieldError]
  );

  // Get props for a checkbox field
  const getCheckboxProps = useCallback(
    (name) => ({
      name,
      checked: !!values[name],
      onChange: handleChange,
      onBlur: handleBlur,
    }),
    [values, handleChange, handleBlur]
  );

  // Get props for a radio field
  const getRadioProps = useCallback(
    (name, value) => ({
      name,
      value,
      checked: values[name] === value,
      onChange: handleChange,
      onBlur: handleBlur,
    }),
    [values, handleChange, handleBlur]
  );

  // Get props for a select field
  const getSelectProps = useCallback(
    (name) => ({
      name,
      value: values[name] ?? '',
      onChange: handleChange,
      onBlur: handleBlur,
      error: hasError(name),
      helperText: getFieldError(name),
    }),
    [values, handleChange, handleBlur, hasError, getFieldError]
  );

  return {
    // Form state
    values,
    errors,
    touched,
    isSubmitting,
    submitCount,
    isValid,
    
    // Form actions
    handleChange,
    handleBlur,
    handleSubmit,
    setFieldValue,
    setFieldError,
    setValues: setValuesDirectly,
    setTouched,
    resetForm,
    validateForm: validateFormValues,
    
    // Field helpers
    getFieldError,
    hasError,
    getFieldProps,
    getCheckboxProps,
    getRadioProps,
    getSelectProps,
  };
};

export default useFormSubmit;
