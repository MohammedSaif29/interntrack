// These lists mirror server/src/models/Application.js. Keep the two in step.

/** The pipeline, in order. `value` is what the API stores; `label` is what people see. */
export const STATUSES = [
  { value: 'wishlist', label: 'Wishlist' },
  { value: 'applied', label: 'Applied' },
  { value: 'oa', label: 'Assessment' },
  { value: 'interview', label: 'Interview' },
  { value: 'offer', label: 'Offer' },
  { value: 'rejected', label: 'Rejected' },
];

export const STATUS_LABELS = Object.fromEntries(STATUSES.map(({ value, label }) => [value, label]));

/** Applications still waiting on a result. */
export const IN_PROGRESS_STATUSES = ['applied', 'oa', 'interview'];

export const WORK_MODES = [
  { value: 'onsite', label: 'On-site' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'remote', label: 'Remote' },
];

export const WORK_MODE_LABELS = Object.fromEntries(
  WORK_MODES.map(({ value, label }) => [value, label]),
);

export const SORT_OPTIONS = [
  { value: 'updated', label: 'Last updated' },
  { value: 'deadline', label: 'Deadline' },
  { value: 'company', label: 'Company A–Z' },
];
