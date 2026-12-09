import path from 'node:path';
import { z } from 'zod';

const SERVER_ROOT = path.resolve(import.meta.dirname, '../..');

// Load server/.env when it exists. Variables already set in the shell take precedence.
// Tests skip it so a developer's local settings can't leak into the test run.
if (process.env.NODE_ENV !== 'test') {
  try {
    process.loadEnvFile(path.join(SERVER_ROOT, '.env'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

// Used only outside production when JWT_SECRET is not set. Production refuses to start without one.
const DEV_ONLY_JWT_SECRET = 'development-only-secret-never-used-in-production';

const blankToUndefined = (value) => (value === '' ? undefined : value);

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    MONGODB_URI: z.preprocess(blankToUndefined, z.string().optional()),
    JWT_SECRET: z.preprocess(
      blankToUndefined,
      z.string().min(32, 'must be at least 32 characters').optional(),
    ),
    SESSION_DAYS: z.coerce.number().int().min(1).max(30).default(7),
    CLIENT_ORIGIN: z.preprocess(blankToUndefined, z.url().optional()),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== 'production') return;
    for (const key of ['MONGODB_URI', 'JWT_SECRET']) {
      if (!env[key])
        ctx.addIssue({ code: 'custom', path: [key], message: 'is required in production' });
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:');
  for (const issue of parsed.error.issues) {
    console.error(`  ${issue.path.join('.')} ${issue.message}`);
  }
  process.exit(1);
}

export const env = {
  ...parsed.data,
  JWT_SECRET: parsed.data.JWT_SECRET ?? DEV_ONLY_JWT_SECRET,
  isProduction: parsed.data.NODE_ENV === 'production',
  isTest: parsed.data.NODE_ENV === 'test',
};
