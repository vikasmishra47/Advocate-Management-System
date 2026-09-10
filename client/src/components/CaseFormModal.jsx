import { useState } from 'react';
import FormField from './FormField';
import Modal from './Modal';
import { COURTS, CASE_STATUSES, CASE_TYPES, CASE_OUTCOMES } from '../utils/constants';
import { caseRules, validateFields } from '../utils/validators';
import { toDateInput } from '../utils/formatDate';
import { createCase, updateCase } from '../services/caseService';
import { conflictCheck } from '../services/conflictService';
import { useClients } from '../hooks/useClients';
import { useTaskTemplates } from '../hooks/useTasks';
import { useApp } from '../context/AppContext';

const empty = {
  title: '',
  caseNumber: '',
  client: '',
  court: 'Delhi HC',
  status: 'Pending',
  filingDate: '',
  nextHearingDate: '',
  notes: '',
  cnrNumber: '',
  opposingParty: '',
  caseType: 'Civil',
  caseOutcome: 'Ongoing',
  limitationDate: '',
  limitationDescription: '',
  taskTemplate: '',
};

export default function CaseFormModal({ caseItem, onClose, onSaved }) {
  const { data: clients } = useClients();
  const { data: templates } = useTaskTemplates();
  const { addToast, bumpData } = useApp();
  const [form, setForm] = useState(() =>
    caseItem
      ? {
          title: caseItem.title || '',
          caseNumber: caseItem.caseNumber || '',
          client: caseItem.client?._id || caseItem.client || '',
          court: caseItem.court || 'Delhi HC',
          status: caseItem.status || 'Pending',
          filingDate: toDateInput(caseItem.filingDate),
          nextHearingDate: toDateInput(caseItem.nextHearingDate),
          notes: caseItem.notes || '',
          cnrNumber: caseItem.cnrNumber || '',
          opposingParty: caseItem.opposingParty || '',
          caseType: caseItem.caseType || 'Civil',
          caseOutcome: caseItem.caseOutcome || 'Ongoing',
          limitationDate: toDateInput(caseItem.limitationDate),
          limitationDescription: caseItem.limitationDescription || '',
          taskTemplate: '',
        }
      : empty
  );
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const [conflicts, setConflicts] = useState(null);

  function set(name, value) {
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function submit(e) {
    e.preventDefault();
    const next = validateFields(form, caseRules);
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setServerError('');
    try {
      if (!caseItem && !conflicts) {
        const result = await conflictCheck({
          name: (clients || []).find((c) => c._id === form.client)?.name,
          opposingParty: form.opposingParty,
        });
        if (result.warning) {
          setConflicts(result.matches);
          setBusy(false);
          return;
        }
      }
      const payload = {
        ...form,
        nextHearingDate: form.nextHearingDate || undefined,
        limitationDate: form.limitationDate || undefined,
        taskTemplate: form.taskTemplate || undefined,
      };
      const saved = caseItem ? await updateCase(caseItem._id, payload) : await createCase(payload);
      addToast(caseItem ? 'Case updated' : 'Case created', 'success');
      bumpData();
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setServerError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={caseItem ? 'Edit case' : 'New case'} onClose={onClose} wide>
      <form onSubmit={submit}>
        <FormField label="Title" error={errors.title}>
          <input className="text-input" value={form.title} onChange={(e) => set('title', e.target.value)} />
        </FormField>
        <FormField label="Case number" error={errors.caseNumber}>
          <input className="text-input" value={form.caseNumber} onChange={(e) => set('caseNumber', e.target.value)} />
        </FormField>
        <FormField label="CNR number">
          <input className="text-input" value={form.cnrNumber} onChange={(e) => set('cnrNumber', e.target.value)} placeholder="e.g. DLCT010012342024" />
        </FormField>
        <FormField label="Client" error={errors.client}>
          <select className="select" value={form.client} onChange={(e) => set('client', e.target.value)}>
            <option value="">Select client</option>
            {(clients || []).map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Opposing party">
          <input className="text-input" value={form.opposingParty} onChange={(e) => set('opposingParty', e.target.value)} />
        </FormField>
        <FormField label="Court" error={errors.court}>
          <select className="select" value={form.court} onChange={(e) => set('court', e.target.value)}>
            {COURTS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Case type">
          <select className="select" value={form.caseType} onChange={(e) => set('caseType', e.target.value)}>
            {CASE_TYPES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Status">
          <select className="select" value={form.status} onChange={(e) => set('status', e.target.value)}>
            {CASE_STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Outcome">
          <select className="select" value={form.caseOutcome} onChange={(e) => set('caseOutcome', e.target.value)}>
            {CASE_OUTCOMES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Filing date" error={errors.filingDate}>
          <input className="text-input" type="date" value={form.filingDate} onChange={(e) => set('filingDate', e.target.value)} />
        </FormField>
        <FormField label="Next hearing">
          <input className="text-input" type="date" value={form.nextHearingDate} onChange={(e) => set('nextHearingDate', e.target.value)} />
        </FormField>
        <FormField label="Limitation date">
          <input className="text-input" type="date" value={form.limitationDate} onChange={(e) => set('limitationDate', e.target.value)} />
        </FormField>
        <FormField label="Limitation description">
          <input className="text-input" value={form.limitationDescription} onChange={(e) => set('limitationDescription', e.target.value)} placeholder="e.g. 30-day appeal window" />
        </FormField>
        {!caseItem ? (
          <FormField label="Task checklist template">
            <select className="select" value={form.taskTemplate} onChange={(e) => set('taskTemplate', e.target.value)}>
              <option value="">None</option>
              {(templates || []).map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name}
                </option>
              ))}
            </select>
          </FormField>
        ) : null}
        <FormField label="Notes">
          <textarea className="textarea" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
        </FormField>
        {conflicts?.length ? (
          <div className="conflict-warning" role="alert">
            <strong>Possible conflict of interest</strong>
            <p>Matching records were found. This does not block filing — confirm before you proceed.</p>
            <ul>
              {conflicts.map((row) => (
                <li key={`${row.kind}-${row.id}`}>
                  {row.kind}: {row.name}
                  {row.detail ? ` — ${row.detail}` : ''}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {serverError ? <p className="error-text">{serverError}</p> : null}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : conflicts ? 'Proceed anyway' : 'Save case'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
