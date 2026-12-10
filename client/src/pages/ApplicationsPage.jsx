import { useEffect, useState } from 'react';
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
  const query = searchParams.get('q') ?? '';

  // The search box edits a local draft; ~300 ms after typing stops the trimmed
  // text is written to ?q=, which is what the fetch below reacts to.
  const [draft, setDraft] = useState(query);
  const [syncedQuery, setSyncedQuery] = useState(query);

  // The URL changed from outside the box (nav link, dashboard link, back/forward):
  // adopt it into the draft during render. Guarded by trim so a trailing space
  // typed mid-search isn't stripped, and so our own ?q= writes don't churn the box.
  if (query !== syncedQuery) {
    setSyncedQuery(query);
    if (draft.trim() !== query) setDraft(query);
  }

  useEffect(() => {
    if (draft.trim() === query) return;
    const timer = setTimeout(() => {
      // Functional form: applies to the latest params, so a status-tab or sort
      // change made within the 300 ms window isn't overwritten.
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          const q = draft.trim();
          if (q) next.set('q', q);
          else next.delete('q');
          return next;
        },
        { replace: true },
      );
    }, 300);
    return () => clearTimeout(timer);
  }, [draft, query, setSearchParams]);

  const list = useFetch(
    () => applicationsApi.list({ status, sort, search: query }),
    [status, sort, query],
  );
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
          <span>Search</span>
          <input
            className="input input--compact"
            type="search"
            placeholder="Company or role…"
            maxLength={100} // the API rejects longer searches
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
        </label>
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
          title={
            query
              ? `Nothing matching "${query}"`
              : status
                ? `Nothing in ${STATUS_LABELS[status]}`
                : 'No applications yet'
          }
          action={
            <Link className="button" to="/applications/new">
              Add application
            </Link>
          }
        >
          {query
            ? 'Try a different company or role, or clear the search to see everything.'
            : status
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
