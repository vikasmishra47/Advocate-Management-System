import { useState } from 'react';
import Modal from './Modal';
import FormField from './FormField';
import { useCases } from '../hooks/useCases';
import { useApp } from '../context/AppContext';
import { createHearing } from '../services/hearingService';
import { COURTS, HEARING_STATUSES } from '../utils/constants';

export default function HearingFormModal({ onClose }) {
  const { data: cases } = useCases();
  const { addToast, bumpData } = useApp();
  const [form, setForm] = useState({
    case: cases?.[0]?._id || '',
    date: '',
    time: '10:30',
    court: cases?.[0]?.court || 'District Court',
    bench: '',
    status: 'Ready',
    notes: '',
    itemNumber: '',
    outcome: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!cases?.length) {
    return (
      <Modal title="Add hearing" onClose={onClose}>
        <p>Add a case first, then schedule a hearing against it.</p>
        <div className="modal-actions">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Close
          </button>
        </div>
      </Modal>
    );
  }

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await createHearing({
        ...form,
        case: form.case || cases[0]._id,
        itemNumber: form.itemNumber ? Number(form.itemNumber) : undefined,
      });
      addToast('Hearing scheduled', 'success');
      bumpData();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Add hearing" onClose={onClose}>
      <form onSubmit={submit}>
        <FormField label="Case">
          <select
            className="select"
            required
            value={form.case || cases[0]._id}
            onChange={(e) => {
              const id = e.target.value;
              const linked = cases.find((c) => c._id === id);
              setForm((s) => ({ ...s, case: id, court: linked?.court || s.court }));
            }}
          >
            {cases.map((c) => (
              <option key={c._id} value={c._id}>
                {c.client?.name || 'Client'} — {c.caseNumber}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Date">
          <input className="text-input" type="date" required value={form.date} onChange={(e) => setForm((s) => ({ ...s, date: e.target.value }))} />
        </FormField>
        <FormField label="Time">
          <input className="text-input" type="time" required value={form.time} onChange={(e) => setForm((s) => ({ ...s, time: e.target.value }))} />
        </FormField>
        <FormField label="Court">
          <select className="select" value={form.court} onChange={(e) => setForm((s) => ({ ...s, court: e.target.value }))}>
            {COURTS.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Bench">
          <input
            className="text-input"
            placeholder="e.g. Court No. 4"
            value={form.bench}
            onChange={(e) => setForm((s) => ({ ...s, bench: e.target.value }))}
          />
        </FormField>
        <FormField label="Status">
          <select className="select" value={form.status} onChange={(e) => setForm((s) => ({ ...s, status: e.target.value }))}>
            {HEARING_STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Notes">
          <textarea className="textarea" value={form.notes} onChange={(e) => setForm((s) => ({ ...s, notes: e.target.value }))} />
        </FormField>
        <FormField label="Cause-list item no.">
          <input className="text-input" type="number" min="1" value={form.itemNumber} onChange={(e) => setForm((s) => ({ ...s, itemNumber: e.target.value }))} />
        </FormField>
        <FormField label="Outcome">
          <input className="text-input" value={form.outcome} onChange={(e) => setForm((s) => ({ ...s, outcome: e.target.value }))} placeholder="e.g. Adjourned" />
        </FormField>
        {error ? <p className="error-text">{error}</p> : null}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save hearing'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
