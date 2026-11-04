const errorHandler = (err, req, res, next) => {
  console.error('Error handler:', err.message);
  if (process.env.NODE_ENV === 'development') console.error(err.stack);
  
  const status = err.statusCode || 500;
  let message = err.message || "Internal server error";

  // Handle Prisma errors and convert to user-friendly messages
  if (err.code) {
    switch (err.code) {
      case 'P2002':
        // Unique constraint violation
        const field = err.meta?.target?.[0] || 'field';
        message = `This ${field} already exists. Please use a different value.`;
        break;
      case 'P2003':
        // Foreign key constraint violation
        message = 'Invalid reference. Please check your input and try again.';
        break;
      case 'P2025':
        // Record not found
        message = 'Record not found. It may have been deleted or moved.';
        break;
      case 'P2014':
        // Required relation violation
        message = 'Required relationship is missing. Please complete all required fields.';
        break;
      case 'P2000':
        // Value too long
        message = 'One of the fields is too long. Please shorten your input.';
        break;
      case 'P2006':
        // Invalid value
        message = 'Invalid value provided. Please check your input.';
        break;
      default:
        // For other Prisma errors, provide a generic message in production
        if (process.env.NODE_ENV !== 'development') {
          message = 'An error occurred while processing your request. Please try again.';
        }
    }
  }

  // Handle validation errors
  if (err.name === 'ValidationError') {
    message = err.message || 'Validation failed. Please check your input.';
  }

  res.status(status).json({
    message,
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

module.exports = { errorHandler };
