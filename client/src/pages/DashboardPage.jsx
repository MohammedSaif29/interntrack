import { Link } from 'react-router';
import { applicationsApi } from '../api/applications.js';
import { EmptyState, LoadError, PageLoading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { PipelineStrip } from '../components/PipelineStrip.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useFetch } from '../hooks/useFetch.js';
import { daysUntil, describeDueDate, plural, timeAgo } from '../lib/format.js';
import { IN_PROGRESS_STATUSES } from '../lib/status.js';

export function DashboardPage() {
  useDocumentTitle('Dashboard');
  const { user } = useAuth();
  const { data: stats, error, reload } = useFetch(() => applicationsApi.stats(), []);

  const addButton = (
    <Link className="button button--primary" to="/applications/new">
      Add application
    </Link>
  );
  const firstName = user.name.split(' ')[0];

  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!stats) return <PageLoading />;

  if (stats.total === 0) {
    return (
      <>
        <PageHeader title={`Hi, ${firstName}`} />
        <EmptyState title="Your pipeline is empty" action={addButton}>
          Add the internships you've applied to, or want to, and their deadlines will show up here.
        </EmptyState>
      </>
    );
  }

  const inProgress = IN_PROGRESS_STATUSES.reduce((sum, status) => sum + stats.byStatus[status], 0);

  return (
    <>
      <PageHeader
        title={`Hi, ${firstName}`}
        subtitle={`${plural(stats.total, 'application')} tracked, ${inProgress} waiting on a result.`}
        actions={addButton}
      />

      <PipelineStrip byStatus={stats.byStatus} total={stats.total} />

      <div className="dashboard-columns">
        <section aria-labelledby="upcoming-title">
          <h2 id="upcoming-title" className="section-title">
            Due in the next two weeks
          </h2>
          {stats.upcoming.length === 0 ? (
            <p className="muted">Nothing due. Add a next step to an application to see it here.</p>
          ) : (
            <ul className="row-list">
              {stats.upcoming.map((application) => {
                const days = daysUntil(application.deadline);
                return (
                  <li key={application.id}>
                    <Link className="row-link" to={`/applications/${application.id}`}>
                      <span className="due" data-soon={days <= 2 ? true : undefined}>
                        {describeDueDate(application.deadline)}
                      </span>
                      <span className="row-link__text">
                        <span className="row-link__title">{application.company}</span>
                        <span className="row-link__sub">
                          {application.nextStep ?? application.role}
                        </span>
                      </span>
                      <StatusBadge status={application.status} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section aria-labelledby="recent-title">
          <h2 id="recent-title" className="section-title">
            Recently updated
          </h2>
          <ul className="row-list">
            {stats.recent.map((application) => (
              <li key={application.id}>
                <Link className="row-link" to={`/applications/${application.id}`}>
                  <span className="row-link__when">{timeAgo(application.updatedAt)}</span>
                  <span className="row-link__text">
                    <span className="row-link__title">{application.company}</span>
                    <span className="row-link__sub">{application.role}</span>
                  </span>
                  <StatusBadge status={application.status} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
