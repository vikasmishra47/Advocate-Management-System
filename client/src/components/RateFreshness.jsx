import { Link } from 'react-router-dom';
import { formatDate } from '../utils/formatDate';

export default function RateFreshness({ lastUpdated, sourceNote, usingDefaults }) {
  const when = lastUpdated ? formatDate(lastUpdated) : null;
  return (
    <p className="caveat rate-freshness">
      {when
        ? `Rates last updated ${when}`
        : 'Using built-in placeholder rates — confirm against the current gazette / Finance Act.'}
      {sourceNote ? ` · ${sourceNote}` : null}
      {usingDefaults && !sourceNote ? ' No gazette source has been recorded yet.' : null}{' '}
      <Link to="/rate-tables">Update rates</Link>
    </p>
  );
}
