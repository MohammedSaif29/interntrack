import { PipelineMark } from './PipelineMark.jsx';

/** The frame for the login and sign-up pages. */
export function AuthLayout({ title, children, footer }) {
  return (
    <main className="auth">
      <div className="auth__column">
        <p className="wordmark wordmark--large">
          <PipelineMark size={26} />
          InternTrack
        </p>
        <p className="auth__tagline">
          Track every internship application from wishlist to offer, and never miss the next step.
        </p>
        <h1 className="auth__title">{title}</h1>
        {children}
        <p className="auth__footer">{footer}</p>
      </div>
    </main>
  );
}
