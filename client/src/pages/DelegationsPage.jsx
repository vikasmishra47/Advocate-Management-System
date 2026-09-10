import { useState } from 'react';
import { IconPlus, IconUsers } from '@tabler/icons-react';
import Panel from '../components/Panel';
import ListItem from '../components/ListItem';
import StatusBadge from '../components/StatusBadge';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import ConfirmDialog from '../components/ConfirmDialog';
import { useDelegations } from '../hooks/useDelegations';
import { useUsers } from '../hooks/useUsers';
import { useCases } from '../hooks/useCases';
import { useAuth } from '../hooks/useAuth';
import { useApp } from '../context/AppContext';
import { createDelegation, updateDelegation, deleteDelegation } from '../services/delegationService';
import { DELEGATION_STATUSES } from '../utils/constants';

export default function DelegationsPage() {
  const { data: delegations, isLoading, error } = useDelegations();
  const { data: users } = useUsers();
  const { data: cases } = useCases();
  const { user } = useAuth();
  const { addToast, bumpData } = useApp();
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const colleagues = (users || []).filter((u) => u._id !== user?.id && u._id !== user?._id);

  async function markCompleted(item) {
    try {
      await updateDelegation(item._id, { status: 'Completed' });
      addToast('Delegation marked completed', 'success');
      bumpData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  return (
    <>
      <Panel
        icon={<IconUsers size={16} />}
        title="Delegations"
        actions={
          <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
            <IconPlus size={16} /> New delegation
          </button>
        }
      >
        {isLoading ? (
          <Spinner />
        ) : error ? (
          <p className="error-text">{error.message}</p>
        ) : delegations?.length ? (
          delegations.map((item) => (
            <ListItem
              key={item._id}
              title={item.toUser?.name || 'Advocate'}
              meta={[
                item.description,
                [item.case?.caseNumber, item.fromUser?.name ? `from ${item.fromUser.name}` : null]
                  .filter(Boolean)
                  .join(' · '),
              ]}
              trailing={
                <div className="list-item-trailing-stack">
                  <StatusBadge status={item.status} />
                  <span className="row-actions">
                    {item.status !== 'Completed' ? (
                      <button type="button" className="btn btn-ghost" onClick={() => markCompleted(item)}>
                        Complete
                      </button>
                    ) : null}
                    <button type="button" className="btn btn-ghost" onClick={() => setDeleting(item)}>
                      Delete
                    </button>
                  </span>
                </div>
              }
            />
          ))
        ) : (
          <EmptyState>No delegations yet. Assign a task to a junior.</EmptyState>
        )}
      </Panel>
      {creating ? (
        <DelegationForm
          users={colleagues}
          cases={cases}
          onClose={() => setCreating(false)}
          onSave={async (payload) => {
            await createDelegation(payload);
            addToast('Delegation assigned', 'success');
            bumpData();
          }}
        />
      ) : null}
      {deleting ? (
        <ConfirmDialog
          title="Delete delegation"
          message="Remove this delegated task?"
          onClose={() => setDeleting(null)}
          busy={busy}
          onConfirm={async () => {
            setBusy(true);
            try {
              await deleteDelegation(deleting._id);
              addToast('Delegation deleted', 'success');
              bumpData();
              setDeleting(null);
            } catch (err) {
              addToast(err.message, 'error');
            } finally {
              setBusy(false);
            }
          }}
        />
      ) : null}
    </>
  );
}

function DelegationForm({ users, cases, onClose, onSave }) {
  const [form, setForm] = useState({
    toUser: users?.[0]?._id || '',
    case: '',
    description: '',
    status: 'Intimated',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSave({
        toUser: form.toUser,
        case: form.case || undefined,
        description: form.description,
        status: form.status,
      });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="New delegation" onClose={onClose}>
      <form onSubmit={submit}>
        <FormField label="Assign to">
          <select className="select" required value={form.toUser} onChange={(e) => setForm((s) => ({ ...s, toUser: e.target.value }))}>
            <option value="">Select junior / colleague</option>
            {(users || []).map((u) => (
              <option key={u._id} value={u._id}>
                {u.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Linked case">
          <select className="select" value={form.case} onChange={(e) => setForm((s) => ({ ...s, case: e.target.value }))}>
            <option value="">Optional</option>
            {(cases || []).map((c) => (
              <option key={c._id} value={c._id}>
                {c.caseNumber} — {c.title}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Task">
          <textarea
            className="textarea"
            required
            placeholder="Describe the work to be done"
            value={form.description}
            onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))}
          />
        </FormField>
        <FormField label="Status">
          <select className="select" value={form.status} onChange={(e) => setForm((s) => ({ ...s, status: e.target.value }))}>
            {DELEGATION_STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </FormField>
        {error ? <p className="error-text">{error}</p> : null}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Assign'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
