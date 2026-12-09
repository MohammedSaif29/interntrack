/** Small, shared pieces for loading, errors, confirmations and empty screens. */

export function PageLoading() {
  return (
    <p className="page-loading" role="status">
      Loading…
    </p>
  );
}

export function LoadError({ error, onRetry }) {
  return (
    <div className="notice notice--error" role="alert">
      <p>{error.message}</p>
      {onRetry && (
        <button type="button" className="button" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function ErrorNotice({ children }) {
  return (
    <div className="notice notice--error" role="alert">
      <p>{children}</p>
    </div>
  );
}

export function Notice({ children, onDismiss }) {
  return (
    <div className="notice" role="status">
      <p>{children}</p>
      {onDismiss && (
        <button type="button" className="button button--quiet" onClick={onDismiss}>
          Dismiss
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="empty-state">
      <h2 className="empty-state__title">{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}
