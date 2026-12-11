export const notFoundHandler = (req, res) => {
  res.status(404).json({ message: 'Route not found.' });
};

export const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  if (error.code === 11000) {
    res.status(409).json({ message: 'Email is already registered.' });
    return;
  }

  if (error.type === 'entity.parse.failed') {
    res.status(400).json({ message: 'Invalid JSON payload.' });
    return;
  }

  const statusCode = error.statusCode || 500;

  if (statusCode >= 500) {
    console.error(error);
    res.status(500).json({ message: 'Internal server error.' });
    return;
  }

  res.status(statusCode).json({ message: error.message });
};
