/**
 * A higher-order function that wraps async/await route handlers to catch errors
 * and pass them to Express's error handling middleware
 * @param {Function} fn - The async route handler function
 * @returns {Function} A new function that handles errors
 */
module.exports = (fn) => {
  return (req, res, next) => {
    fn(req, res, next).catch((err) => {
      // Log the error for debugging
      console.error('Async error caught by catchAsync:', err);
      
      // If the error is already an AppError, just pass it along
      if (err.isOperational) {
        return next(err);
      }
      
      // For other errors, create a generic 500 error
      const error = new Error('Something went wrong!');
      error.statusCode = 500;
      error.status = 'error';
      
      next(error);
    });
  };
};
