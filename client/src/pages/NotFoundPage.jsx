import { Link } from 'react-router';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';

export function NotFoundPage({ message = "This page doesn't exist." }) {
  useDocumentTitle('Not found');
  return (
    <div className="empty-state">
      <h1 className="empty-state__title">Nothing here</h1>
      <p>{message}</p>
      <Link className="button" to="/">
        Go to the dashboard
      </Link>
    </div>
  );
}
