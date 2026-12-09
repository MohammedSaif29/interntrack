import { useNavigate } from 'react-router';
import { applicationsApi } from '../api/applications.js';
import { ApplicationForm } from '../components/ApplicationForm.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { EMPTY_APPLICATION } from '../lib/applicationForm.js';

export function NewApplicationPage() {
  useDocumentTitle('Add application');
  const navigate = useNavigate();

  async function handleSubmit(values) {
    const created = await applicationsApi.create(values);
    navigate(`/applications/${created.id}`, { replace: true });
  }

  return (
    <>
      <PageHeader
        back={{ to: '/applications', label: 'All applications' }}
        title="Add an application"
      />
      <ApplicationForm
        initialValues={EMPTY_APPLICATION}
        submitLabel="Add application"
        submittingLabel="Adding…"
        onSubmit={handleSubmit}
        cancelTo="/applications"
      />
    </>
  );
}
