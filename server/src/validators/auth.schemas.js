import { z } from 'zod';

const email = z
  .string('Email is required')
  .trim()
  .toLowerCase()
  .max(254, 'Email is too long')
  .pipe(z.email('Enter a valid email address'));

export const registerSchema = z.object({
  name: z
    .string('Name is required')
    .trim()
    .min(1, 'Name is required')
    .max(60, 'Name must be 60 characters or fewer'),
  email,
  // bcrypt only uses the first 72 bytes of a password, so longer ones are refused.
  password: z
    .string('Password is required')
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be 72 characters or fewer'),
});

export const loginSchema = z.object({
  email,
  password: z.string('Password is required').min(1, 'Password is required'),
});
