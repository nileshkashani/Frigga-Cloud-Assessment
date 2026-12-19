export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function errorHandler(error, _req, res, _next) {
  const status = error.status || (error.name === 'ZodError' ? 400 : 500);
  const message = status >= 500 ? 'An unexpected server error occurred.' : error.message;
  res.status(status).json({ error: message, ...(error.details ? { details: error.details } : {}) });
}
