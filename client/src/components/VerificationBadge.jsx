import StatusBadge from './StatusBadge';

const MAP = {
  loading: { status: 'Checking…', variant: 'dim' },
  valid: { status: 'Verified', variant: 'completed' },
  invalid: { status: 'Invalid', variant: 'urgent' },
  inactive: { status: 'Cancelled', variant: 'urgent' },
  'not-configured': { status: 'Lookup not configured', variant: 'dim' },
  unverified: { status: 'Unverified', variant: 'dim' },
};

export default function VerificationBadge({ state, label }) {
  if (!state || state === 'idle') return null;
  const row = MAP[state];
  if (!row) return null;
  return <StatusBadge status={label || row.status} variant={row.variant} />;
}
