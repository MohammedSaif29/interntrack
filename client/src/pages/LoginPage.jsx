import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { ErrorNotice } from '../components/Feedback.jsx';
import { FormField } from '../components/FormField.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export function LoginPage() {
  useDocumentTitle('Log in');
  const { login } = useAuth();
  const location = useLocation();
  const [values, setValues] = useState({ email: '', password: '' });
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
      await login(values); // once the user is set, GuestOnly redirects into the app
    } catch (loginError) {
      setError(loginError);
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Log in"
      footer={
        <>
          New here?{' '}
          <Link to="/register" state={location.state}>
            Create an account
          </Link>
        </>
      }
    >
      <form className="auth__form" noValidate onSubmit={handleSubmit}>
        {error && <ErrorNotice>{error.message}</ErrorNotice>}
        <FormField label="Email" name="email" error={error?.fields?.email}>
          <input
            className="input"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={handleChange}
          />
        </FormField>
        <FormField label="Password" name="password" error={error?.fields?.password}>
          <input
            className="input"
            type="password"
            autoComplete="current-password"
            value={values.password}
            onChange={handleChange}
          />
        </FormField>
        <button
          type="submit"
          className="button button--primary button--block"
          disabled={submitting}
        >
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </AuthLayout>
  );
}
