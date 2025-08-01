import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useLocalStorage } from './useLocalStorage';
import { notifyError, notifySuccess } from '../utils/ui';
import api from '../services/api';

/**
 * Custom hook for handling authentication state and user sessions
 * @param {Object} options - Configuration options
 * @param {string} options.tokenKey - Key for storing the auth token in localStorage
 * @param {string} options.userKey - Key for storing the user object in localStorage
 * @param {string} options.loginPath - Path to redirect to for login
 * @param {string} options.redirectAfterLogin - Path to redirect to after successful login
 * @param {boolean} options.autoCheckAuth - Whether to automatically check auth status on mount
 * @returns {Object} Auth state and methods
 */
const useAuth = ({
  tokenKey = 'auth_token',
  userKey = 'user',
  loginPath = '/login',
  redirectAfterLogin = '/dashboard',
  autoCheckAuth = true,
} = {}) => {
  const navigate = useNavigate();
  const location = useLocation();
  
  // State
  const [token, setToken, { remove: removeToken }] = useLocalStorage(tokenKey, null);
  const [user, setUser, { remove: removeUser }] = useLocalStorage(userKey, null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Check if user is authenticated
  const isAuthenticated = useCallback(() => {
    return !!token && !!user;
  }, [token, user]);
  
  // Set auth headers for API requests
  useEffect(() => {
    if (token) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete api.defaults.headers.common['Authorization'];
    }
  }, [token]);
  
  // Check authentication status
  const checkAuth = useCallback(async () => {
    if (!token) {
      setIsLoading(false);
      return false;
    }
    
    try {
      setIsLoading(true);
      const response = await api.get('/auth/me');
      
      if (response.data) {
        setUser(response.data);
        return true;
      }
      
      // If we get here, the token is invalid
      logout();
      return false;
    } catch (err) {
      console.error('Auth check failed:', err);
      logout();
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [token, setUser]);
  
  // Auto-check auth status on mount
  useEffect(() => {
    if (autoCheckAuth) {
      checkAuth();
    } else {
      setIsLoading(false);
    }
  }, [autoCheckAuth, checkAuth]);
  
  // Login function
  const login = useCallback(async (credentials, { onSuccess, onError } = {}) => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await api.post('/auth/login', credentials);
      const { token, user } = response.data;
      
      // Store token and user
      setToken(token);
      setUser(user);
      
      // Notify success
      notifySuccess(`Welcome back, ${user.name || user.email}!`);
      
      // Call success callback if provided
      if (onSuccess) onSuccess(response.data);
      
      // Redirect to intended URL or default
      const from = location.state?.from?.pathname || redirectAfterLogin;
      navigate(from, { replace: true });
      
      return response.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Login failed. Please try again.';
      setError(errorMessage);
      notifyError(errorMessage);
      
      // Call error callback if provided
      if (onError) onError(err);
      
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [navigate, location, redirectAfterLogin, setToken, setUser]);
  
  // Register function
  const register = useCallback(async (userData, { onSuccess, onError } = {}) => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await api.post('/auth/register', userData);
      const { token, user } = response.data;
      
      // Store token and user
      setToken(token);
      setUser(user);
      
      // Notify success
      notifySuccess('Registration successful! Welcome to our platform.');
      
      // Call success callback if provided
      if (onSuccess) onSuccess(response.data);
      
      // Redirect to dashboard
      navigate(redirectAfterLogin, { replace: true });
      
      return response.data;
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Registration failed. Please try again.';
      setError(errorMessage);
      notifyError(errorMessage);
      
      // Call error callback if provided
      if (onError) onError(err);
      
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [navigate, redirectAfterLogin, setToken, setUser]);
  
  // Logout function
  const logout = useCallback(({ redirectTo = loginPath, notify = true } = {}) => {
    // Clear auth state
    removeToken();
    removeUser();
    
    // Clear any stored data
    localStorage.removeItem(tokenKey);
    localStorage.removeItem(userKey);
    
    // Notify user
    if (notify) {
      notifySuccess('You have been logged out successfully.');
    }
    
    // Redirect to login page
    navigate(redirectTo, { replace: true });
  }, [navigate, loginPath, removeToken, removeUser, tokenKey, userKey]);
  
  // Update user data
  const updateUser = useCallback(async (userData) => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await api.put('/auth/me', userData);
      const updatedUser = response.data;
      
      // Update user in state and storage
      setUser(updatedUser);
      
      // Notify success
      notifySuccess('Profile updated successfully');
      
      return updatedUser;
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to update profile';
      setError(errorMessage);
      notifyError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [setUser]);
  
  // Change password
  const changePassword = useCallback(async ({ currentPassword, newPassword }) => {
    try {
      setIsLoading(true);
      setError(null);
      
      await api.put('/auth/change-password', { currentPassword, newPassword });
      
      // Notify success
      notifySuccess('Password changed successfully');
      
      return true;
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to change password';
      setError(errorMessage);
      notifyError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);
  
  // Request password reset
  const requestPasswordReset = useCallback(async (email) => {
    try {
      setIsLoading(true);
      setError(null);
      
      await api.post('/auth/forgot-password', { email });
      
      // Notify success
      notifySuccess('Password reset instructions have been sent to your email');
      
      return true;
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to send reset instructions';
      setError(errorMessage);
      notifyError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);
  
  // Reset password with token
  const resetPassword = useCallback(async ({ token, password, passwordConfirmation }) => {
    try {
      setIsLoading(true);
      setError(null);
      
      await api.post('/auth/reset-password', { 
        token, 
        password, 
        password_confirmation: passwordConfirmation 
      });
      
      // Notify success
      notifySuccess('Your password has been reset successfully. You can now log in with your new password.');
      
      // Redirect to login
      navigate(loginPath);
      
      return true;
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to reset password';
      setError(errorMessage);
      notifyError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [navigate, loginPath]);
  
  // Require authentication
  const requireAuth = useCallback((required = true) => {
    const isAuth = isAuthenticated();
    
    if (required && !isAuth) {
      // Store the current location to redirect back after login
      navigate(loginPath, { 
        state: { from: location },
        replace: true 
      });
      return false;
    } else if (!required && isAuth) {
      // If user is authenticated but trying to access auth pages
      navigate(redirectAfterLogin, { replace: true });
      return false;
    }
    
    return isAuth;
  }, [isAuthenticated, navigate, location, loginPath, redirectAfterLogin]);
  
  // Check user role
  const hasRole = useCallback((...roles) => {
    if (!user || !user.roles) return false;
    return roles.some(role => user.roles.includes(role));
  }, [user]);
  
  // Check permission
  const hasPermission = useCallback((...permissions) => {
    if (!user || !user.permissions) return false;
    return permissions.every(permission => user.permissions.includes(permission));
  }, [user]);
  
  return {
    // State
    isAuthenticated: isAuthenticated(),
    isLoading,
    error,
    user,
    token,
    
    // Methods
    login,
    register,
    logout,
    checkAuth,
    updateUser,
    changePassword,
    requestPasswordReset,
    resetPassword,
    requireAuth,
    hasRole,
    hasPermission,
    
    // For convenience
    isAdmin: hasRole('admin'),
    isUser: hasRole('user'),
  };
};

export default useAuth;

// Example usage:
/*
// In App.js or a protected route
const RequireAuth = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  
  if (isLoading) {
    return <LoadingSpinner />;
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  return children;
};

// In a login component
const LoginPage = () => {
  const { login, isLoading, error } = useAuth();
  
  const handleSubmit = async (values) => {
    try {
      await login(values);
    } catch (error) {
      console.error('Login failed:', error);
    }
  };
  
  return (
    <form onSubmit={handleSubmit}>
      <input name="email" type="email" required />
      <input name="password" type="password" required />
      <button type="submit" disabled={isLoading}>
        {isLoading ? 'Logging in...' : 'Log In'}
      </button>
      {error && <div className="error">{error}</div>}
    </form>
  );
};

// In a protected component
const Dashboard = () => {
  const { user, logout, hasRole } = useAuth();
  
  return (
    <div>
      <h1>Welcome, {user?.name}!</h1>
      <button onClick={logout}>Logout</button>
      
      {hasRole('admin') && (
        <Link to="/admin">Admin Panel</Link>
      )}
    </div>
  );
};
*/
