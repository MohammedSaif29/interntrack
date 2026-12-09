/** Form state is all strings, because that's what inputs hold. Empty means "not set". */
export const EMPTY_APPLICATION = {
  company: '',
  role: '',
  status: 'applied',
  location: '',
  workMode: '',
  stipend: '',
  jobUrl: '',
  appliedOn: '',
  nextStep: '',
  deadline: '',
  notes: '',
};

/** Turns an application from the API into form values (a date input wants YYYY-MM-DD). */
export function toFormValues(application) {
  return {
    company: application.company ?? '',
    role: application.role ?? '',
    status: application.status ?? 'applied',
    location: application.location ?? '',
    workMode: application.workMode ?? '',
    stipend: application.stipend === undefined ? '' : String(application.stipend),
    jobUrl: application.jobUrl ?? '',
    appliedOn: application.appliedOn ? application.appliedOn.slice(0, 10) : '',
    nextStep: application.nextStep ?? '',
    deadline: application.deadline ? application.deadline.slice(0, 10) : '',
    notes: application.notes ?? '',
  };
}

function isHttpUrl(text) {
  try {
    const { protocol } = new URL(text);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Checks the form before sending it, so common mistakes are caught instantly.
 * The server validates everything again: this is for speed, not security.
 * Returns { fieldName: message } for each problem (empty when the form is fine).
 */
export function validateApplication(values) {
  const errors = {};
  const company = values.company.trim();
  const role = values.role.trim();
  const stipend = values.stipend.trim();
  const jobUrl = values.jobUrl.trim();

  if (!company) errors.company = 'Company is required';
  else if (company.length > 100) errors.company = 'Company must be 100 characters or fewer';

  if (!role) errors.role = 'Role is required';
  else if (role.length > 100) errors.role = 'Role must be 100 characters or fewer';

  if (stipend && !(Number.isInteger(Number(stipend)) && Number(stipend) >= 0)) {
    errors.stipend = 'Stipend must be a whole number of rupees, 0 or more';
  }

  if (jobUrl && !isHttpUrl(jobUrl)) {
    errors.jobUrl = 'Enter a full link starting with http:// or https://';
  }

  if (values.notes.length > 2000) errors.notes = 'Notes must be 2000 characters or fewer';

  return errors;
}
