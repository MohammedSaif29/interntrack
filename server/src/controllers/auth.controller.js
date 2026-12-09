import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { clearSessionCookie, setSessionCookie } from '../utils/session.js';

// bcrypt cost factor. Tests use the minimum so the suite stays fast.
const SALT_ROUNDS = env.isTest ? 4 : 12;

// Compared against when no account has the email, so a failed login takes about as long
// whether or not the email is registered (otherwise timing would reveal which emails exist).
const DUMMY_HASH = bcrypt.hashSync('no-account-has-this-password', SALT_ROUNDS);

const EMAIL_TAKEN = 'An account with this email already exists.';

/** POST /api/auth/register */
export async function register(req, res) {
  const { name, email, password } = req.valid.body;

  if (await User.exists({ email })) {
    throw new AppError(409, EMAIL_TAKEN, { email: EMAIL_TAKEN });
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ name, email, passwordHash });

  setSessionCookie(res, user.id);
  res.status(201).json({ user });
}

/** POST /api/auth/login */
export async function login(req, res) {
  const { email, password } = req.valid.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  // Same message for "no such email" and "wrong password", so emails can't be probed.
  if (!user || !passwordMatches) {
    throw new AppError(401, 'Email or password is incorrect.');
  }

  setSessionCookie(res, user.id);
  res.json({ user });
}

/** POST /api/auth/logout */
export function logout(_req, res) {
  clearSessionCookie(res);
  res.status(204).end();
}

/** GET /api/auth/me: the logged-in user (requireAuth has already loaded it). */
export function getCurrentUser(req, res) {
  res.json({ user: req.user });
}
