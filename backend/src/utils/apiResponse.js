/**
 * Success Response Handler
 * @param {Object} res - Express response object
 * @param {number} statusCode - HTTP status code
 * @param {string} message - Success message
 * @param {Object} data - Response data
 * @param {Object} pagination - Pagination info (if applicable)
 */
const successResponse = (
  res,
  statusCode = 200,
  message = 'Success',
  data = {},
  pagination = null
) => {
  const response = {
    success: true,
    status: 'success',
    message,
    data,
  };

  if (pagination) {
    response.pagination = pagination;
  }

  res.status(statusCode).json(response);
};

/**
 * Error Response Handler
 * @param {Object} res - Express response object
 * @param {number} statusCode - HTTP status code
 * @param {string} message - Error message
 * @param {Object} errors - Additional error details
 */
const errorResponse = (
  res,
  statusCode = 500,
  message = 'Internal Server Error',
  errors = {}
) => {
  res.status(statusCode).json({
    success: false,
    status: 'error',
    message,
    errors: Object.keys(errors).length ? errors : undefined,
  });
};

module.exports = {
  successResponse,
  errorResponse,
};
