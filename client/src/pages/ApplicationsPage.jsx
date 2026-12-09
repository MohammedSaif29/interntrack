import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { applicationsApi } from '../api/applications.js';
import { ApplicationTable } from '../components/ApplicationTable.jsx';
import {
  EmptyState,
  ErrorNotice,
  LoadError,
  Notice,
  PageLoading,
} from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useFetch } from '../hooks/useFetch.js';
import { SORT_OPTIONS, STATUS_LABELS, STATUSES } from '../lib/status.js';

const DEFAULT_SORT = 'updated';

export function ApplicationsPage() {
  useDocumentTitle('Applications');
  const location = useLocation();
  const navigate = useNavigate();

  // The filter and sort live in the URL (?status=oa&sort=deadline), so they survive a refresh
  // and the dashboard can link straight to one stage.
  const [searchParams, setSearchParams] = useSearchParams();
  const status = searchParams.get('status') ?? '';
  const sort = searchParams.get('sort') ?? DEFAULT_SORT;

  const list = useFetch(() => applicationsApi.list({ status, sort }), [status, sort]);
  const stats = useFetch(() => applicationsApi.stats(), []);
  const [savingId, setSavingId] = useState(null);
  const [actionError, setActionError] = useState('');

  // A message passed along by the page we came from, e.g. after deleting an application.
  const flash = location.state?.flash;

  function searchWith(key, value, defaultValue = '') {
    const next = new URLSearchParams(searchParams);
    if (value && value !== defaultValue) next.set(key, value);
    else next.delete(key);
    const query = next.toString();
    return query ? `?${query}` : '';
  }

  async function changeStatus(application, nextStatus) {
    setSavingId(application.id);
    setActionError('');
    try {
      await applicationsApi.update(application.id, { status: nextStatus });
      list.reload();
      stats.reload();
    } catch (error) {
      setActionError(
        `Couldn't move ${application.company} to ${STATUS_LABELS[nextStatus]}: ${error.message}`,
      );
    } finally {
      setSavingId(null);
    }
  }

  const counts = stats.data?.byStatus;

  return (
    <>
      <PageHeader
        title="Applications"
        actions={
          <Link className="button button--primary" to="/applications/new">
            Add application
          </Link>
        }
      />

      {flash && (
        <Notice onDismiss={() => navigate(location.pathname + location.search, { replace: true })}>
          {flash}
        </Notice>
      )}
      {actionError && <ErrorNotice>{actionError}</ErrorNotice>}

      <div className="toolbar">
        <nav className="tabs" aria-label="Filter by stage">
          <FilterTab
            to={searchWith('status', '')}
            active={!status}
            label="All"
            count={stats.data?.total}
          />
          {STATUSES.map(({ value, label }) => (
            <FilterTab
              key={value}
              to={searchWith('status', value)}
              active={status === value}
              label={label}
              count={counts?.[value]}
            />
          ))}
        </nav>
        <label className="sort">
          <span>Sort by</span>
          <select
            className="input input--compact"
            value={sort}
            onChange={(event) =>
              setSearchParams(
                new URLSearchParams(searchWith('sort', event.target.value, DEFAULT_SORT)),
              )
            }
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {list.error ? (
        <LoadError error={list.error} onRetry={list.reload} />
      ) : !list.data ? (
        <PageLoading />
      ) : list.data.length === 0 ? (
        <EmptyState
          title={status ? `Nothing in ${STATUS_LABELS[status]}` : 'No applications yet'}
          action={
            <Link className="button" to="/applications/new">
              Add application
            </Link>
          }
        >
          {status
            ? 'Applications you move to this stage will show up here.'
            : 'Add the first internship you have applied to, or want to apply to.'}
        </EmptyState>
      ) : (
        <ApplicationTable
          applications={list.data}
          savingId={savingId}
          onStatusChange={changeStatus}
        />
      )}
    </>
  );
}

function FilterTab({ to, active, label, count }) {
  return (
    <Link className="tab" to={{ search: to }} aria-current={active ? 'page' : undefined}>
      {label}
      {count !== undefined && <span className="tab__count">{count}</span>}
    </Link>
  );
}
