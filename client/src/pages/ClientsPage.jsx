import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import VerificationBadge from '../components/VerificationBadge';
import ClientFormModal from '../components/ClientFormModal';
import CaseDetailModal from '../components/CaseDetailModal';
import ConfirmDialog from '../components/ConfirmDialog';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import { useClients } from '../hooks/useClients';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useAuth } from '../hooks/useAuth';
import { useApp } from '../context/AppContext';
import { updateClient, deleteClient, getClient } from '../services/clientService';
import { createPortalAccess } from '../services/portalService';
import { formatDate } from '../utils/formatDate';
import Panel from '../components/Panel';
import ListItem from '../components/ListItem';
import { IconAddressBook } from '@tabler/icons-react';

export default function ClientsPage() {
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query, 250);
  const { data: clients, isLoading, error } = useClients(debounced);
  const { user } = useAuth();
  const { addToast, bumpData, setClientOpen } = useApp();
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [caseDetail, setCaseDetail] = useState(null);
  const [busyDelete, setBusyDelete] = useState(false);
  const [portal, setPortal] = useState(null);

  return (
    <>
      <div className="section-header">
        <h2 className="section-title">Client directory</h2>
        <div className="toolbar">
          <label className="sr-only" htmlFor="client-search">
            Search clients
          </label>
          <input
            id="client-search"
            className="text-input compact"
            type="search"
            placeholder="Search by name"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" className="btn btn-primary" onClick={() => setClientOpen(true)}>
            Add client
          </button>
        </div>
      </div>
      {isLoading ? (
        <Spinner />
      ) : error ? (
        <p className="error-text">{error.message}</p>
      ) : clients?.length ? (
        <Panel icon={<IconAddressBook size={16} />} title="Client directory">
          {clients.map((client) => {
            const open = expanded === client._id;
            return (
              <div key={client._id}>
                <ListItem
                  title={
                    <span className="client-title-row">
                      {client.name}
                      {client.gstin ? <VerificationBadge state="unverified" label="GSTIN" /> : null}
                      {client.cin ? <VerificationBadge state="unverified" label="CIN" /> : null}
                      {client.udyamNumber ? <VerificationBadge state="unverified" label="Udyam" /> : null}
                    </span>
                  }
                  meta={[client.phone, client.email, `${client.caseCount ?? 0} cases`]}
                  fields={[
                    { label: 'Phone', value: client.phone },
                    { label: 'Email', value: client.email },
                    { label: 'Cases', value: `${client.caseCount ?? 0} cases` },
                  ]}
                  actions={
                    <span className="row-actions">
                      <button type="button" className="btn btn-ghost" onClick={() => setExpanded(open ? '' : client._id)}>
                        {open ? 'Hide' : 'Cases'}
                      </button>
                      <button type="button" className="btn btn-ghost" onClick={() => setEditing(client)}>
                        Edit
                      </button>
                      <button type="button" className="btn btn-ghost" onClick={() => setPortal(client)}>
                        Portal
                      </button>
                      {user?.role === 'admin' ? (
                        <button type="button" className="btn btn-ghost" onClick={() => setDeleting(client)}>
                          Delete
                        </button>
                      ) : null}
                    </span>
                  }
                />
                {open ? (
                  <ClientCases
                    clientId={client._id}
                    onOpenCase={setCaseDetail}
                    onViewCases={() => navigate(`/cases?client=${client._id}`)}
                  />
                ) : null}
              </div>
            );
          })}
        </Panel>
      ) : (
        <EmptyState>No clients match this search</EmptyState>
      )}
      {editing ? (
        <ClientFormModal
          title="Edit client"
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={async (payload) => {
            await updateClient(editing._id, payload);
            addToast('Client updated', 'success');
            bumpData();
          }}
        />
      ) : null}
      {deleting ? (
        <ConfirmDialog
          title="Delete client"
          message={`Delete ${deleting.name}? This cannot be undone.`}
          onClose={() => setDeleting(null)}
          busy={busyDelete}
          onConfirm={async () => {
            setBusyDelete(true);
            try {
              await deleteClient(deleting._id);
              addToast('Client deleted', 'success');
              bumpData();
              setDeleting(null);
            } catch (err) {
              addToast(err.message, 'error');
            } finally {
              setBusyDelete(false);
            }
          }}
        />
      ) : null}
      {caseDetail ? <CaseDetailModal item={caseDetail} onClose={() => setCaseDetail(null)} /> : null}
      {portal ? (
        <PortalInvite
          client={portal}
          onClose={() => setPortal(null)}
          onCreated={() => {
            addToast(`Portal login created for ${portal.name}`, 'success');
            setPortal(null);
          }}
        />
      ) : null}
    </>
  );
}

function PortalInvite({ client, onClose, onCreated }) {
  const [form, setForm] = useState({
    name: client.name,
    email: client.email || '',
    password: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await createPortalAccess(client._id, form);
      onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={`Portal access — ${client.name}`} onClose={onClose}>
      <p className="caveat">Creates a separate client login. They will only see their own cases and documents marked shared.</p>
      <form onSubmit={submit}>
        <FormField label="Name">
          <input className="text-input" value={form.name} onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))} />
        </FormField>
        <FormField label="Email">
          <input className="text-input" type="email" required value={form.email} onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))} />
        </FormField>
        <FormField label="Password">
          <input className="text-input" type="password" minLength={8} required value={form.password} onChange={(e) => setForm((s) => ({ ...s, password: e.target.value }))} />
        </FormField>
        {error ? <p className="error-text">{error}</p> : null}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Creating…' : 'Create portal login'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function ClientCases({ clientId, onOpenCase, onViewCases }) {
  const [cases, setCases] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    getClient(clientId)
      .then((data) => {
        if (!cancelled) setCases(data.cases || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [clientId]);

  if (error) return <div className="expand-block"><p className="error-text">{error}</p></div>;
  if (!cases) return <div className="expand-block"><Spinner /></div>;

  return (
    <div className="expand-block">
      {cases.length ? (
        <>
          <div className="client-cases">
            {cases.map((item) => (
              <ListItem
                key={item._id}
                title={item.title}
                meta={`${item.caseNumber} · Next ${formatDate(item.nextHearingDate)}`}
                trailing={<StatusBadge status={item.status} />}
                onClick={() => onOpenCase(item)}
              />
            ))}
          </div>
          <button type="button" className="btn btn-ghost" onClick={onViewCases}>
            View in Cases
          </button>
        </>
      ) : (
        <p className="muted">No linked cases yet.</p>
      )}
    </div>
  );
}

