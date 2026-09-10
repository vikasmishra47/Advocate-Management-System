import { Navigate, useSearchParams } from 'react-router-dom';

export default function JudgmentSearchPage() {
  const [params] = useSearchParams();
  const qs = params.toString();
  return <Navigate to={`/research${qs ? `?${qs}` : ''}`} replace />;
}
