import { useState } from 'react';
import { Link } from 'react-router';
import { validateApplication } from '../lib/applicationForm.js';
import { STATUSES, WORK_MODES } from '../lib/status.js';
import { ErrorNotice } from './Feedback.jsx';
import { FormField } from './FormField.jsx';

const NOTES_LIMIT = 2000;

/**
 * The add/edit form. It checks the values itself first, then calls `onSubmit(values)`.
 * If the server rejects them, its per-field messages are shown next to the inputs.
 */
export function ApplicationForm({
  initialValues,
  submitLabel,
  submittingLabel,
  onSubmit,
  cancelTo,
}) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    // Clear a field's error as soon as the user starts fixing it.
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
  }

  function showErrors(form, fieldErrors, message) {
    setErrors(fieldErrors);
    setFormError(message);
    const firstInvalid = Object.keys(fieldErrors).find((name) => form.elements.namedItem(name));
    if (firstInvalid) form.elements.namedItem(firstInvalid).focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget; // read now: React clears currentTarget after an await

    const clientErrors = validateApplication(values);
    if (Object.keys(clientErrors).length > 0) {
      showErrors(form, clientErrors, 'Please fix the highlighted fields.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      await onSubmit(values); // on success the page navigates away
    } catch (error) {
      setSubmitting(false);
      showErrors(form, error.fields ?? {}, error.message);
    }
  }

  const input = (name, props = {}) => (
    <input className="input" value={values[name]} onChange={handleChange} {...props} />
  );

  return (
    <form className="form" noValidate onSubmit={handleSubmit}>
      {formError && <ErrorNotice>{formError}</ErrorNotice>}

      <fieldset className="form-section">
        <legend className="form-section__title">The role</legend>
        <div className="form-grid">
          <FormField label="Company" name="company" required error={errors.company}>
            {input('company', { maxLength: 100, autoComplete: 'organization' })}
          </FormField>
          <FormField label="Role" name="role" required error={errors.role}>
            {input('role', { maxLength: 100 })}
          </FormField>
          <FormField
            label="Location"
            name="location"
            hint="A city, or Remote"
            error={errors.location}
          >
            {input('location', { maxLength: 100 })}
          </FormField>
          <FormField label="Work mode" name="workMode" error={errors.workMode}>
            <select className="input" value={values.workMode} onChange={handleChange}>
              <option value="">Not set</option>
              {WORK_MODES.map((mode) => (
                <option key={mode.value} value={mode.value}>
                  {mode.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Stipend" name="stipend" hint="Rupees per month" error={errors.stipend}>
            {input('stipend', { type: 'number', inputMode: 'numeric', min: 0, step: 1 })}
          </FormField>
          <FormField label="Job posting link" name="jobUrl" error={errors.jobUrl}>
            {input('jobUrl', { type: 'url', placeholder: 'https://', maxLength: 500 })}
          </FormField>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section__title">Progress</legend>
        <div className="form-grid">
          <FormField label="Stage" name="status" error={errors.status}>
            <select className="input" value={values.status} onChange={handleChange}>
              {STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </FormField>
          <FormField label="Applied on" name="appliedOn" error={errors.appliedOn}>
            {input('appliedOn', { type: 'date' })}
          </FormField>
          <FormField
            label="Next step"
            name="nextStep"
            hint="For example: Online assessment closes"
            error={errors.nextStep}
          >
            {input('nextStep', { maxLength: 100 })}
          </FormField>
          <FormField
            label="Due on"
            name="deadline"
            hint="When the next step happens"
            error={errors.deadline}
          >
            {input('deadline', { type: 'date' })}
          </FormField>
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="form-section__title">Notes</legend>
        <FormField
          label="Notes"
          name="notes"
          wide
          hint={`${values.notes.length} of ${NOTES_LIMIT} characters`}
          error={errors.notes}
        >
          <textarea
            className="input"
            rows={5}
            value={values.notes}
            onChange={handleChange}
            maxLength={NOTES_LIMIT}
          />
        </FormField>
      </fieldset>

      <div className="form-actions">
        <button type="submit" className="button button--primary" disabled={submitting}>
          {submitting ? submittingLabel : submitLabel}
        </button>
        <Link className="button" to={cancelTo}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
