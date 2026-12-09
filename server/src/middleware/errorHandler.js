import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

/** Any /api URL that no route matched. */
export function notFound(req, _res, next) {
  next(new AppError(404, `No API route for ${req.method} ${req.originalUrl}`));
}

/**
 * The one place errors become HTTP responses. Every error body has the same shape:
 *   { "error": { "message": "...", "fields": { "company": "Company is required" } } }
 * Unexpected errors are logged and answered with a generic 500, so internals never leak.
 * Express recognises error handlers by their four parameters, so `_next` has to stay.
 */
export function errorHandler(err, _req, res, _next) {
  const { statusCode, message, fields } = toHttpError(err);
  if (statusCode >= 500 && !env.isTest) console.error(err);

  const error = { message };
  if (fields) error.fields = fields;
  res.status(statusCode).json({ error });
}

function toHttpError(err) {
  if (err instanceof AppError) return err;

  // A schema rule in a Mongoose model failed (a second line of defence behind Zod).
  if (err instanceof mongoose.Error.ValidationError) {
    const fields = Object.fromEntries(
      Object.entries(err.errors).map(([field, error]) => [field, error.message]),
    );
    return { statusCode: 400, message: 'Please fix the highlighted fields.', fields };
  }

  if (err instanceof mongoose.Error.CastError) {
    return { statusCode: 400, message: `Invalid value for ${err.path}.` };
  }

  // A unique index was violated, e.g. two sign-ups with the same email at the same moment.
  if (err?.code === 11000) {
    const field = Object.keys(err.keyValue ?? {})[0] ?? 'value';
    const message = `That ${field} is already in use.`;
    return { statusCode: 409, message, fields: { [field]: message } };
  }

  // Thrown by express.json() for a broken or oversized body.
  if (err?.type === 'entity.parse.failed') {
    return { statusCode: 400, message: 'The request body is not valid JSON.' };
  }
  if (err?.type === 'entity.too.large') {
    return { statusCode: 413, message: 'The request body is too large.' };
  }

  return { statusCode: 500, message: 'Something went wrong on our side. Please try again.' };
}
