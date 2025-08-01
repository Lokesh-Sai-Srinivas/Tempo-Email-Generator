import { useState, useCallback, useRef } from 'react';
import { notifyError, notifySuccess } from '../utils/ui';

/**
 * Custom hook for handling API requests with loading, error, and success states
 * @param {Function} apiCall - The API function to call
 * @param {Object} options - Configuration options
 * @param {boolean} options.initialLoading - Initial loading state
 * @param {boolean} options.showSuccess - Show success notification
 * @param {boolean} options.showError - Show error notification
 * @param {string|Function} options.successMessage - Success message or function that receives response
 * @param {string|Function} options.errorMessage - Error message or function that receives error
 * @returns {Array} [request, { data, loading, error, reset }]
 */
const useApiRequest = (apiCall, options = {}) => {
  const {
    initialLoading = false,
    showSuccess = false,
    showError = true,
    successMessage = null,
    errorMessage = null,
  } = options;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(initialLoading);
  const [error, setError] = useState(null);
  const isMounted = useRef(true);
  const requestId = useRef(0);

  // Set up cleanup on unmount
  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Reset state
  const reset = useCallback(() => {
    if (!isMounted.current) return;
    setData(null);
    setError(null);
    setLoading(false);
  }, []);

  // The main request function
  const request = useCallback(async (...args) => {
    if (!isMounted.current) return null;
    
    const currentRequestId = ++requestId.current;
    setLoading(true);
    setError(null);
    
    try {
      const response = await apiCall(...args);
      
      if (!isMounted.current || currentRequestId !== requestId.current) {
        return null; // Ignore if component unmounted or a new request was made
      }
      
      setData(response);
      
      // Show success notification if enabled
      if (showSuccess) {
        const message = typeof successMessage === 'function' 
          ? successMessage(response)
          : successMessage || 'Operation completed successfully';
        notifySuccess(message);
      }
      
      return response;
    } catch (err) {
      if (!isMounted.current || currentRequestId !== requestId.current) {
        return null; // Ignore if component unmounted or a new request was made
      }
      
      const errorObj = err?.response?.data || err;
      setError(errorObj);
      
      // Show error notification if enabled
      if (showError) {
        const message = typeof errorMessage === 'function'
          ? errorMessage(errorObj)
          : errorMessage || 'An error occurred. Please try again.';
        notifyError(message);
      }
      
      throw errorObj;
    } finally {
      if (isMounted.current && currentRequestId === requestId.current) {
        setLoading(false);
      }
    }
  }, [apiCall, showSuccess, showError, successMessage, errorMessage]);

  return [
    request,
    {
      data,
      loading,
      error,
      reset,
      setData,
      setError,
      setLoading: (isLoading) => {
        if (isMounted.current) setLoading(isLoading);
      },
    },
  ];
};

export default useApiRequest;
