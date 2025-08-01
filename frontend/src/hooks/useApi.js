import { useState, useCallback, useRef } from 'react';
import { handleApiError } from '../utils/apiErrorHandler';

/**
 * Custom hook for handling API requests with loading and error states
 * @param {Function} apiCall - The API function to call
 * @param {Object} options - Configuration options
 * @param {boolean} options.initialLoading - Initial loading state (default: false)
 * @param {Function} options.onSuccess - Callback for successful requests
 * @param {Function} options.onError - Callback for failed requests
 * @returns {Array} [request, { data, loading, error, reset }]
 */
const useApi = (apiCall, options = {}) => {
  const {
    initialLoading = false,
    onSuccess,
    onError,
  } = options;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(initialLoading);
  const [error, setError] = useState(null);
  const isMounted = useRef(true);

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
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await apiCall(...args);
      
      if (!isMounted.current) return null;
      
      setData(response);
      
      if (typeof onSuccess === 'function') {
        onSuccess(response);
      }
      
      return response;
    } catch (err) {
      if (!isMounted.current) return null;
      
      const errorMessage = handleApiError(err);
      setError(errorMessage);
      
      if (typeof onError === 'function') {
        onError(err, errorMessage);
      }
      
      throw errorMessage;
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, [apiCall, onSuccess, onError]);

  return [
    request,
    {
      data,
      loading,
      error,
      reset,
      setData: useCallback((newData) => {
        if (isMounted.current) {
          setData(newData);
        }
      }, []),
      setError: useCallback((newError) => {
        if (isMounted.current) {
          setError(newError);
        }
      }, []),
      setLoading: useCallback((isLoading) => {
        if (isMounted.current) {
          setLoading(isLoading);
        }
      }, []),
    },
  ];
};

// Export as a named export to match the import statement
export { useApi };

// Also keep the default export for backward compatibility
export default useApi;
