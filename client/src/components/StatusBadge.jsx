import { STATUS_LABELS, STATUSES } from '../lib/status.js';

/** A read-only stage label in the stage's colour. */
export function StatusBadge({ status }) {
  return (
    <span className="status" data-status={status}>
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

/** The same badge as a dropdown, for changing the stage in place. */
export function StatusSelect({ value, onChange, disabled = false, label }) {
  return (
    <span className="status status--select" data-status={value}>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        aria-label={label}
      >
        {STATUSES.map((status) => (
          <option key={status.value} value={status.value}>
            {status.label}
          </option>
        ))}
      </select>
    </span>
  );
}
