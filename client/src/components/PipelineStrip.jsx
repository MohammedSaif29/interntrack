import { Link } from 'react-router';
import { STATUSES } from '../lib/status.js';

/**
 * The dashboard's headline: how many applications sit in each stage, then one bar
 * split in proportion. Each stage links to the list filtered to that stage.
 */
export function PipelineStrip({ byStatus, total }) {
  return (
    <section className="pipeline" aria-labelledby="pipeline-title">
      <h2 id="pipeline-title" className="visually-hidden">
        Applications by stage
      </h2>
      <ol className="pipeline__stages">
        {STATUSES.map(({ value, label }) => (
          <li key={value} data-status={value}>
            <Link className="pipeline__stage" to={`/applications?status=${value}`}>
              <span className="pipeline__count">{byStatus[value]}</span>
              <span className="pipeline__label">{label}</span>
            </Link>
          </li>
        ))}
      </ol>
      {total > 0 && (
        <div className="pipeline__bar" aria-hidden="true">
          {STATUSES.filter(({ value }) => byStatus[value] > 0).map(({ value }) => (
            <span key={value} data-status={value} style={{ flexGrow: byStatus[value] }} />
          ))}
        </div>
      )}
    </section>
  );
}
