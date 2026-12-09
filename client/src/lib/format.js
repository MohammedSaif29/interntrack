const DAY_MS = 24 * 60 * 60 * 1000;

// Calendar dates (applied on, deadline) are stored as midnight UTC, so they are
// formatted in UTC: otherwise a user west of UTC would see the day before.
const calendarDate = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});
const calendarDateShort = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});
// Timestamps (createdAt, a status change) are real moments, shown in the user's own time zone.
const localDate = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});
const relativeTime = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/** "12 Dec 2026" for a stored calendar date. */
export function formatDate(iso) {
  return iso ? calendarDate.format(new Date(iso)) : '';
}

/** "12 Dec 2026" for a timestamp, in the user's time zone. */
export function formatTimestamp(iso) {
  return iso ? localDate.format(new Date(iso)) : '';
}

/** Whole days from today (in the user's calendar) to a stored calendar date; negative once it has passed. */
export function daysUntil(iso, now = new Date()) {
  const [year, month, day] = iso.slice(0, 10).split('-').map(Number);
  const target = Date.UTC(year, month - 1, day);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / DAY_MS);
}

/** "Today", "Tomorrow", "In 3 days", "2 days ago", or a short date when it's a week or more away. */
export function describeDueDate(iso, now = new Date()) {
  const days = daysUntil(iso, now);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  if (days > 1 && days < 7) return `In ${days} days`;
  if (days < -1 && days > -7) return `${-days} days ago`;
  return calendarDateShort.format(new Date(iso));
}

const TIME_UNITS = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
];

/** "just now", "5 minutes ago", "yesterday", "3 weeks ago"... */
export function timeAgo(iso, now = new Date()) {
  const seconds = Math.round((new Date(iso).getTime() - now.getTime()) / 1000);
  for (const [unit, size] of TIME_UNITS) {
    if (Math.abs(seconds) >= size) return relativeTime.format(Math.round(seconds / size), unit);
  }
  return 'just now';
}

/** "₹25,000/month" */
export function formatStipend(amount) {
  return `${rupees.format(amount)}/month`;
}

/** plural(1, 'application') → "1 application"; plural(3, 'application') → "3 applications" */
export function plural(count, word) {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}
