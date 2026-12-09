import { z } from 'zod';
import { STATUSES, WORK_MODES } from '../models/Application.js';

export const SORT_OPTIONS = ['updated', 'deadline', 'company'];

/**
 * Trims strings and turns an empty one into null. Forms send "" for an empty input;
 * null means "no value", and on an update it clears the field.
 */
const blankToNull = (value) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
};

/** Wraps a schema so the field may be left out, sent empty, or sent as null. */
const optional = (schema) => z.preprocess(blankToNull, schema.nullable()).optional();

const requiredText = (label, max) =>
  z
    .string(`${label} is required`)
    .trim()
    .min(1, `${label} is required`)
    .max(max, `${label} must be ${max} characters or fewer`);

const text = (label, max) => z.string().max(max, `${label} must be ${max} characters or fewer`);

const date = (label) => z.coerce.date(`${label} must be a valid date`);

const applicationFields = {
  company: requiredText('Company', 100),
  role: requiredText('Role', 100),
  status: z.enum(STATUSES, 'Choose a status from the list').optional(),
  location: optional(text('Location', 100)),
  workMode: optional(z.enum(WORK_MODES, 'Choose onsite, hybrid or remote')),
  stipend: optional(
    z.coerce
      .number('Stipend must be a number')
      .int('Stipend must be a whole number')
      .min(0, 'Stipend cannot be negative')
      .max(10_000_000, 'Stipend looks too large'),
  ),
  jobUrl: optional(
    z
      .url({ protocol: /^https?$/, error: 'Enter a full link starting with http:// or https://' })
      .max(500, 'Link must be 500 characters or fewer'),
  ),
  appliedOn: optional(date('Applied on')),
  nextStep: optional(text('Next step', 100)),
  deadline: optional(date('Deadline')),
  notes: optional(text('Notes', 2000)),
};

/** POST /api/applications: company and role are required, everything else is optional. */
export const createApplicationSchema = z.object(applicationFields);

/** PATCH /api/applications/:id: any subset of the fields, but at least one. */
export const updateApplicationSchema = z
  .object(applicationFields)
  .partial()
  .refine((changes) => Object.values(changes).some((value) => value !== undefined), {
    message: 'Send at least one field to update.',
  });

/** GET /api/applications?status=&sort=&search= */
export const listApplicationsQuerySchema = z.object({
  status: z.enum(STATUSES, 'Unknown status filter').optional(),
  sort: z.enum(SORT_OPTIONS, 'Unknown sort option').default('updated'),
  search: z.string().trim().max(100, 'Search must be 100 characters or fewer').optional(),
});

export const applicationIdSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid application ID'),
});
