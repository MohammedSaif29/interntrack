import { Link } from 'react-router';

/** Page title, optional subtitle and actions, and an optional link back to the parent page. */
export function PageHeader({ title, subtitle, actions, back }) {
  return (
    <header className="page-header">
      <div className="page-header__text">
        {back && (
          <Link className="back-link" to={back.to}>
            {back.label}
          </Link>
        )}
        <h1 className="page-header__title">{title}</h1>
        {subtitle && <p className="page-header__subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </header>
  );
}
