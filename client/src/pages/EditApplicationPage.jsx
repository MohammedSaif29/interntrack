import { useNavigate, useParams } from 'react-router';
import { applicationsApi } from '../api/applications.js';
import { ApplicationForm } from '../components/ApplicationForm.jsx';
import { LoadError, PageLoading } from '../components/Feedback.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useFetch } from '../hooks/useFetch.js';
import { toFormValues } from '../lib/applicationForm.js';
import { NotFoundPage } from './NotFoundPage.jsx';

export function EditApplicationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: application, error, reload } = useFetch(() => applicationsApi.get(id), [id]);
  useDocumentTitle(application ? `Edit ${application.company}` : 'Edit application');

  if (error?.status === 404 || error?.status === 400) {
    return <NotFoundPage message="This application doesn't exist, or it was deleted." />;
  }
  if (error) return <LoadError error={error} onRetry={reload} />;
  if (!application) return <PageLoading />;

  async function handleSubmit(values) {
    await applicationsApi.update(application.id, values);
    navigate(`/applications/${application.id}`);
  }

  const detailPath = `/applications/${application.id}`;

  return (
    <>
      <PageHeader
        back={{ to: detailPath, label: application.company }}
        title="Edit application"
        subtitle={`${application.company}, ${application.role}`}
      />
      <ApplicationForm
        key={application.id}
        initialValues={toFormValues(application)}
        submitLabel="Save changes"
        submittingLabel="Saving…"
        onSubmit={handleSubmit}
        cancelTo={detailPath}
      />
    </>
  );
}
