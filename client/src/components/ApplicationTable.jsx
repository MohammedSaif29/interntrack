import { Link } from 'react-router';
import { daysUntil, describeDueDate, timeAgo } from '../lib/format.js';
import { StatusSelect } from './StatusBadge.jsx';

/** The applications list. The stage can be changed in place; everything else opens the detail page. */
export function ApplicationTable({ applications, savingId, onStatusChange }) {
  return (
    <div className="table-wrap">
      <table className="apps">
        <thead>
          <tr>
            <th scope="col">Company and role</th>
            <th scope="col">Stage</th>
            <th scope="col">Next step</th>
            <th scope="col">Updated</th>
          </tr>
        </thead>
        <tbody>
          {applications.map((application) => (
            <tr key={application.id}>
              <td className="apps__main">
                <Link className="apps__company" to={`/applications/${application.id}`}>
                  {application.company}
                </Link>
                <span className="apps__role">{application.role}</span>
              </td>
              <td className="apps__stage">
                <StatusSelect
                  value={application.status}
                  onChange={(status) => onStatusChange(application, status)}
                  disabled={savingId === application.id}
                  label={`Stage for ${application.company}, ${application.role}`}
                />
              </td>
              <td className="apps__next">
                <NextStep application={application} />
              </td>
              <td className="apps__updated">{timeAgo(application.updatedAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function NextStep({ application }) {
  const { deadline, nextStep } = application;
  if (!deadline && !nextStep) return <span className="muted">Nothing scheduled</span>;

  const days = deadline ? daysUntil(deadline) : null;
  return (
    <>
      {deadline && (
        <span className="due" data-soon={days >= 0 && days <= 2 ? true : undefined}>
          {describeDueDate(deadline)}
        </span>
      )}
      {nextStep && <span className="apps__step">{nextStep}</span>}
    </>
  );
}
