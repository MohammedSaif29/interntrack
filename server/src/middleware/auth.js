import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { readUserIdFromToken, SESSION_COOKIE } from '../utils/session.js';

/**
 * Lets the request through only for a logged-in user, and puts that user on `req.user`.
 * The user is re-read from the database, so a deleted account loses access straight away.
 */
export async function requireAuth(req, _res, next) {
  const userId = readUserIdFromToken(req.cookies?.[SESSION_COOKIE]);
  if (!userId) throw new AppError(401, 'Please log in to continue.');

  const user = await User.findById(userId);
  if (!user) throw new AppError(401, 'Please log in to continue.');

  req.user = user;
  next();
}
