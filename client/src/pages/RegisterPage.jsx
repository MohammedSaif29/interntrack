import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { ErrorNotice } from '../components/Feedback.jsx';
import { FormField } from '../components/FormField.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export function RegisterPage() {
  useDocumentTitle('Create an account');
  const { register } = useAuth();
  const location = useLocation();
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await register(values); // the server validates every field and logs the new user in
    } catch (registerError) {
      setError(registerError);
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Create an account"
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" state={location.state}>
            Log in
          </Link>
        </>
      }
    >
      <form className="auth__form" noValidate onSubmit={handleSubmit}>
        {error && <ErrorNotice>{error.message}</ErrorNotice>}
        <FormField label="Name" name="name" error={error?.fields?.name}>
          <input
            className="input"
            autoComplete="name"
            maxLength={60}
            value={values.name}
            onChange={handleChange}
          />
        </FormField>
        <FormField label="Email" name="email" error={error?.fields?.email}>
          <input
            className="input"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={handleChange}
          />
        </FormField>
        <FormField
          label="Password"
          name="password"
          hint="At least 8 characters"
          error={error?.fields?.password}
        >
          <input
            className="input"
            type="password"
            autoComplete="new-password"
            value={values.password}
            onChange={handleChange}
          />
        </FormField>
        <button
          type="submit"
          className="button button--primary button--block"
          disabled={submitting}
        >
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  );
}
