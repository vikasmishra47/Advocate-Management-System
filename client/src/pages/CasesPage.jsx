import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Spinner from '../components/Spinner';
import CaseTable from '../components/CaseTable';
import CaseDetailModal from '../components/CaseDetailModal';
import CaseFormModal from '../components/CaseFormModal';
import ConfirmDialog from '../components/ConfirmDialog';
import PrimaryButton from '../components/PrimaryButton';
import { useCases } from '../hooks/useCases';
import { useClients } from '../hooks/useClients';
import { useViewMode } from '../hooks/useViewMode';
import { useApp } from '../context/AppContext';
import { deleteCase, updateCaseStatus } from '../services/caseService';
import { COURTS } from '../utils/constants';
import Tabs from '../components/Tabs';
import CourtFeeCalculator from '../components/CourtFeeCalculator';

export default function CasesPage() {
  const [params] = useSearchParams();
  const [view, setView] = useViewMode('legalhelp-view-cases');
  const [filters, setFilters] = useState({
    court: 'all',
    client: params.get('client') || 'all',
    status: params.get('status') || 'all',
  });
  const [highlight, setHighlight] = useState(false);

  useEffect(() => {
    const client = params.get('client');
    const status = params.get('status');
    setFilters((f) => ({
      ...f,
      client: client || 'all',
      status: status || 'all',
    }));
    if (status || client) {
      setHighlight(true);
      const t = setTimeout(() => setHighlight(false), 720);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [params]);

  const { data: cases, isLoading, error } = useCases(filters);
  const { data: clients } = useClients();
  const { addToast, bumpData, setNewCaseOpen } = useApp();
  const [detail, setDetail] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState('list');

  async function confirmDelete() {
    setBusy(true);
    try {
      await deleteCase(deleting._id);
      addToast('Case deleted', 'success');
      bumpData();
      setDeleting(null);
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function onMove(item, status) {
    try {
      await updateCaseStatus(item._id, status);
      addToast(`Moved to ${status}`, 'success');
      bumpData();
    } catch (err) {
      addToast(err.message, 'error');
      throw err;
    }
  }

  return (
    <>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'list', label: 'Matters' },
          { id: 'court-fee', label: 'Court fee calculator' },
        ]}
      />
      {tab === 'court-fee' ? <CourtFeeCalculator /> : null}
      {tab === 'list' && isLoading ? <Spinner /> : null}
      {tab === 'list' && error ? <p className="error-text">{error.message}</p> : null}
      {tab === 'list' && !isLoading && !error ? (
        <CaseTable
          cases={cases}
          filters={{ ...filters, courtOptions: COURTS }}
          onFilterChange={setFilters}
          clients={clients}
          onOpen={setDetail}
          view={view}
          onViewChange={setView}
          onMove={onMove}
          highlight={highlight}
          selectedId={detail?._id}
          extra={<PrimaryButton onClick={() => setNewCaseOpen(true)}>New case</PrimaryButton>}
        />
      ) : null}
      {detail ? (
        <CaseDetailModal
          item={detail}
          onClose={() => setDetail(null)}
          onEdit={(item) => {
            setDetail(null);
            setEditing(item);
          }}
          onDelete={(item) => {
            setDetail(null);
            setDeleting(item);
          }}
        />
      ) : null}
      {editing ? <CaseFormModal caseItem={editing} onClose={() => setEditing(null)} /> : null}
      {deleting ? (
        <ConfirmDialog
          title="Delete case"
          message={`Delete ${deleting.caseNumber}? Hearings linked to this matter will also be removed.`}
          onClose={() => setDeleting(null)}
          onConfirm={confirmDelete}
          busy={busy}
        />
      ) : null}
    </>
  );
}
