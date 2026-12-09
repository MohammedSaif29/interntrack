import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { applicationsApi } from '../api/applications.js';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { ErrorNotice, LoadError, PageLoading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { StatusSelect } from '../components/StatusBadge.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useFetch } from '../hooks/useFetch.js';
import { describeDueDate, formatDate, formatStipend, formatTimestamp } from '../lib/format.js';
import { STATUS_LABELS, WORK_MODE_LABELS } from '../lib/status.js';
import { NotFoundPage } from './NotFoundPage.jsx';

export function ApplicationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: application, error, reload } = useFetch(() => applicationsApi.get(id), [id]);
  const [savingStatus, setSavingStatus] = useState(false);
  const [actionError, setActionError] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  useDocumentTitle(application?.company ?? 'Application');

  if (error?.status === 404 || error?.status === 400) {
    return <NotFoundPage message="This application doesn't exist, or it was deleted." />;
  }
  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!application) return <PageLoading />;

  async function changeStatus(status) {
    setSavingStatus(true);
    setActionError('');
    try {
      await applicationsApi.update(application.id, { status });
      reload(); // fetch again to get the new history entry
    } catch (updateError) {
      setActionError(updateError.message);
    } finally {
      setSavingStatus(false);
    }
  }

  async function deleteApplication() {
    setDeleting(true);
    try {
      await applicationsApi.remove(application.id);
      navigate('/applications', {
        state: { flash: `Deleted ${application.company} (${application.role}).` },
      });
    } catch (deleteError) {
      setDeleting(false);
      setConfirmingDelete(false);
      setActionError(deleteError.message);
    }
  }

  const facts = [
    ['Location', application.location],
    ['Work mode', WORK_MODE_LABELS[application.workMode]],
    ['Stipend', application.stipend !== undefined ? formatStipend(application.stipend) : null],
    ['Applied on', formatDate(application.appliedOn)],
    ['Next step', application.nextStep],
    [
      'Due on',
      application.deadline
        ? `${formatDate(application.deadline)} (${describeDueDate(application.deadline).toLowerCase()})`
        : null,
    ],
  ];

  return (
    <>
      <PageHeader
        back={{ to: '/applications', label: 'All applications' }}
        title={application.company}
        subtitle={application.role}
        actions={
          <>
            <Link className="button" to={`/applications/${application.id}/edit`}>
              Edit
            </Link>
            <button
              type="button"
              className="button button--danger"
              onClick={() => setConfirmingDelete(true)}
            >
              Delete
            </button>
          </>
        }
      />

      {actionError && <ErrorNotice>{actionError}</ErrorNotice>}

      <div className="detail">
        <div className="detail__main">
          <div className="detail__stage">
            <span className="detail__stage-label" id="stage-label">
              Stage
            </span>
            <StatusSelect
              value={application.status}
              onChange={changeStatus}
              disabled={savingStatus}
              label="Stage"
            />
          </div>

          <dl className="facts">
            {facts.map(([label, value]) => (
              <div key={label} className="facts__item">
                <dt>{label}</dt>
                <dd className={value ? undefined : 'muted'}>{value || 'Not set'}</dd>
              </div>
            ))}
            <div className="facts__item facts__item--wide">
              <dt>Job posting</dt>
              <dd className={application.jobUrl ? undefined : 'muted'}>
                {application.jobUrl ? (
                  <a href={application.jobUrl} target="_blank" rel="noreferrer">
                    {new URL(application.jobUrl).hostname}
                  </a>
                ) : (
                  'Not set'
                )}
              </dd>
            </div>
          </dl>

          <section aria-labelledby="notes-title" className="detail__notes">
            <h2 id="notes-title" className="section-title">
              Notes
            </h2>
            {application.notes ? (
              <p className="notes">{application.notes}</p>
            ) : (
              <p className="muted">
                No notes yet. <Link to={`/applications/${application.id}/edit`}>Add some</Link> to
                remember interview questions or who referred you.
              </p>
            )}
          </section>
        </div>

        <aside className="detail__side" aria-labelledby="history-title">
          <h2 id="history-title" className="section-title">
            History
          </h2>
          <ol className="timeline">
            {application.statusHistory.map((entry, index) => (
              <li key={`${entry.status}-${index}`} data-status={entry.status}>
                <span className="timeline__stage">{STATUS_LABELS[entry.status]}</span>
                <time dateTime={entry.changedAt}>{formatTimestamp(entry.changedAt)}</time>
              </li>
            ))}
          </ol>
          <p className="muted small">Added on {formatTimestamp(application.createdAt)}</p>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmingDelete}
        title="Delete this application?"
        confirmLabel="Delete application"
        busyLabel="Deleting…"
        busy={deleting}
        onConfirm={deleteApplication}
        onCancel={() => setConfirmingDelete(false)}
      >
        <p>
          {application.company} ({application.role}) and its notes and history will be removed. This
          can't be undone.
        </p>
      </ConfirmDialog>
    </>
  );
}
