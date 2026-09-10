import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { IconExternalLink, IconPlayerPlay, IconRefresh } from '@tabler/icons-react';
import Modal from './Modal';
import StatusBadge from './StatusBadge';
import Tabs from './Tabs';
import FormField from './FormField';
import CaseTimeline from './CaseTimeline';
import { formatDate, toDateInput } from '../utils/formatDate';
import { formatCurrency } from '../utils/formatCurrency';
import { LAYOUT_TRANSITION } from '../utils/motion';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { getCase } from '../services/caseService';
import { getStatusProvider, syncCaseStatus } from '../services/caseStatusService';
import { getExpenses, createExpense, deleteExpense } from '../services/expenseService';
import { createTask, toggleTask } from '../services/taskService';
import { sendCaseMessage } from '../services/notificationService';
import { createEsignRequest } from '../services/esignService';
import { getDocuments } from '../services/documentService';
import { useTimer } from '../context/TimerContext';
import { useApp } from '../context/AppContext';
import { CASE_STATUSES, EXPENSE_CATEGORIES, getCourtPortal } from '../utils/constants';
import JudgmentSearchPanel from './JudgmentSearchPanel';
import CaseLinkedResearch from './CaseLinkedResearch';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'timeline', label: 'Order sheet' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'expenses', label: 'Expenses' },
  { id: 'research', label: 'Research' },
];

function researchUrls(item) {
  const q = encodeURIComponent(`${item.caseNumber || ''} ${item.title || ''}`.trim());
  return {
    kanoon: `https://indiankanoon.org/search/?formInput=${q}`,
    scc: `https://www.scconline.com/search?q=${q}`,
  };
}

export default function CaseDetailModal({ item, onClose, onEdit, onDelete }) {
  const reduce = usePrefersReducedMotion();
  const transition = reduce ? { duration: 0 } : LAYOUT_TRANSITION;
  const { addToast, bumpData } = useApp();
  const timer = useTimer();
  const [tab, setTab] = useState('overview');
  const [full, setFull] = useState(item);
  const [expenses, setExpenses] = useState([]);
  const [busy, setBusy] = useState(false);
  const [ecourtsOpen, setEcourtsOpen] = useState(false);
  const [manual, setManual] = useState({ nextHearingDate: '', status: '', stage: '', lastHearingOutcome: '' });
  const [provider, setProvider] = useState(null);
  const [taskLabel, setTaskLabel] = useState('');
  const [expenseForm, setExpenseForm] = useState({ description: '', category: 'Other', amount: '', date: '', billable: true });
  const [message, setMessage] = useState('');
  const [esign, setEsign] = useState({ document: '', recipientName: '', recipientEmail: '', result: null });
  const [docs, setDocs] = useState([]);

  const client = full.client;

  useEffect(() => {
    let cancelled = false;
    getCase(item._id)
      .then((data) => {
        if (!cancelled) setFull(data);
      })
      .catch(() => {});
    getStatusProvider(item._id)
      .then((data) => {
        if (!cancelled) setProvider(data);
      })
      .catch(() => {});
    getExpenses({ case: item._id })
      .then((rows) => {
        if (!cancelled) setExpenses(rows || []);
      })
      .catch(() => {});
    getDocuments({ client: item.client?._id || item.client })
      .then((rows) => {
        if (!cancelled) setDocs(Array.isArray(rows) ? rows : []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [item._id, item.client]);

  function prefillManual(from) {
    const latest = (from.orderSheet || []).slice(-1)[0];
    setManual({
      nextHearingDate: toDateInput(from.nextHearingDate),
      status: from.status || 'Active',
      stage: '',
      lastHearingOutcome: latest?.summary || '',
    });
  }

  function openManualForm() {
    prefillManual(full);
    setEcourtsOpen(true);
  }

  async function onRefresh() {
    if (!provider?.automated) {
      openManualForm();
      return;
    }
    setBusy(true);
    try {
      const data = await syncCaseStatus(item._id);
      if (data.needsManual) {
        openManualForm();
        addToast(data.message || 'Automated fetch is not available — record what you found on the court portal.', 'info');
      } else {
        setFull(data);
        bumpData();
        addToast('Case status refreshed', 'success');
      }
    } catch (err) {
      openManualForm();
      addToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function onManualSave(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const data = await syncCaseStatus(item._id, manual);
      setFull(data.needsManual ? data.case : data);
      setEcourtsOpen(false);
      bumpData();
      addToast('Status recorded', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  async function onAddTask(e) {
    e.preventDefault();
    if (!taskLabel.trim()) return;
    try {
      const created = await createTask({ case: item._id, label: taskLabel.trim() });
      setFull((c) => ({ ...c, tasks: [...(c.tasks || []), created] }));
      setTaskLabel('');
      bumpData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function onToggleTask(task) {
    try {
      const updated = await toggleTask(task._id);
      setFull((c) => ({
        ...c,
        tasks: (c.tasks || []).map((t) => (t._id === updated._id ? updated : t)),
      }));
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function onAddExpense(e) {
    e.preventDefault();
    try {
      const created = await createExpense({
        ...expenseForm,
        case: item._id,
        amount: Number(expenseForm.amount),
      });
      setExpenses((list) => [created, ...list]);
      setExpenseForm({ description: '', category: 'Other', amount: '', date: '', billable: true });
      bumpData();
      addToast('Expense added', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function onSendMessage(e) {
    e.preventDefault();
    try {
      await sendCaseMessage(item._id, { body: message });
      addToast('WhatsApp message sent', 'success');
      setMessage('');
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  async function onRequestSign(e) {
    e.preventDefault();
    try {
      const result = await createEsignRequest(esign);
      setEsign((s) => ({ ...s, result }));
      addToast('Signature request created', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  const links = researchUrls(full);
  const limitationUrgent = full.limitationDate && new Date(full.limitationDate) - Date.now() < 14 * 86400000;
  const checked = lastCheckedInfo(full.lastSyncedAt, provider?.staleAfterDays);
  const portal = provider?.courtPortal || getCourtPortal(full.court, full.cnrNumber);
  const automated = Boolean(provider?.automated);
  const providerLabel = provider?.label || 'Manual';

  return (
    <Modal
      wide
      title={
        <motion.span layoutId={`case-title-${item._id}`} transition={transition}>
          {client?.name || 'Unknown'} — {full.title}
        </motion.span>
      }
      onClose={onClose}
    >
      <Tabs value={tab} onChange={setTab} tabs={TABS} />

      {tab === 'overview' ? (
        <>
          <dl className="detail-grid">
            <dt>Client</dt>
            <dd>{client?.name || '—'}</dd>
            <dt>Case number</dt>
            <dd>{full.caseNumber}</dd>
            <dt>CNR</dt>
            <dd>
              <div className="cnr-row">
                <span>{full.cnrNumber || '—'}</span>
                <a className="btn btn-ghost" href={portal.url} target="_blank" rel="noreferrer">
                  Open on eCourts <IconExternalLink size={14} />
                </a>
                <button type="button" className="btn btn-ghost" onClick={onRefresh} disabled={busy}>
                  <IconRefresh size={14} /> {automated ? 'Refresh now' : 'Sync status'}
                </button>
              </div>
              <div className="provider-badge-row">
                <StatusBadge status={automated ? `Auto-synced via ${providerLabel}` : 'Manual'} variant={automated ? 'ready' : 'dim'} />
                <span className={checked.stale ? 'urgent-text' : 'last-checked'}>
                  {checked.text}
                  {full.lastSyncedBy?.name ? ` · ${full.lastSyncedBy.name}` : ''}
                </span>
              </div>
              {provider && !automated && provider.provider !== 'manual' ? (
                <p className="caveat">{provider.message}</p>
              ) : null}
              {portal.supportsCnrQuery ? null : (
                <p className="caveat">
                  {full.cnrNumber
                    ? `Paste CNR ${full.cnrNumber} on the court site. The portal does not accept a pre-filled CNR (CAPTCHA / form gate).`
                    : 'Opens the official case-status search. Add a CNR on the case to copy it across.'}
                </p>
              )}
            </dd>
            <dt>Opposing party</dt>
            <dd>{full.opposingParty || '—'}</dd>
            <dt>Court</dt>
            <dd>{full.court}</dd>
            <dt>Type</dt>
            <dd>{full.caseType || '—'}</dd>
            <dt>Filing date</dt>
            <dd>{formatDate(full.filingDate)}</dd>
            <dt>Next hearing</dt>
            <dd>{formatDate(full.nextHearingDate)}</dd>
            <dt>Limitation</dt>
            <dd>
              {full.limitationDate ? (
                <span className={limitationUrgent ? 'urgent-text' : ''}>
                  {formatDate(full.limitationDate)}
                  {full.limitationDescription ? ` · ${full.limitationDescription}` : ''}
                </span>
              ) : (
                '—'
              )}
            </dd>
            <dt>Status</dt>
            <dd>
              <StatusBadge status={full.status} layoutId={`case-badge-${item._id}`} />
              {full.caseOutcome && full.caseOutcome !== 'Ongoing' ? (
                <StatusBadge status={full.caseOutcome} variant={full.caseOutcome === 'Lost' ? 'urgent' : undefined} />
              ) : null}
            </dd>
            <dt>Notes</dt>
            <dd>{full.notes || '—'}</dd>
          </dl>
          <div className="detail-actions-row">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={async () => {
                try {
                  await timer.start(full);
                  addToast('Timer started', 'success');
                } catch (err) {
                  addToast(err.message, 'error');
                }
              }}
            >
              <IconPlayerPlay size={14} /> Start timer
            </button>
          </div>
          {ecourtsOpen ? (
            <form className="inline-form" onSubmit={onManualSave}>
              <p className="caveat">
                {automated
                  ? 'Automated fetch failed or is unavailable. Record what you found on the official portal.'
                  : 'Check the court or eCourts yourself, then record what you found. This timestamps last checked for the team — it does not scrape the portal.'}
              </p>
              <FormField label="Next hearing">
                <input className="text-input" type="date" value={manual.nextHearingDate} onChange={(e) => setManual((s) => ({ ...s, nextHearingDate: e.target.value }))} />
              </FormField>
              <FormField label="Status">
                <select className="select" value={manual.status} onChange={(e) => setManual((s) => ({ ...s, status: e.target.value }))}>
                  {CASE_STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </FormField>
              <FormField label="Stage">
                <input className="text-input" value={manual.stage} onChange={(e) => setManual((s) => ({ ...s, stage: e.target.value }))} placeholder="e.g. Evidence, Arguments" />
              </FormField>
              <FormField label="Last hearing outcome">
                <textarea className="textarea" value={manual.lastHearingOutcome} onChange={(e) => setManual((s) => ({ ...s, lastHearingOutcome: e.target.value }))} />
              </FormField>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                Save what I found
              </button>
            </form>
          ) : null}
          <form className="inline-form" onSubmit={onSendMessage}>
            <FormField label="WhatsApp reminder to client">
              <textarea
                className="textarea"
                placeholder="Will not send until Twilio credentials are configured."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </FormField>
            <button type="submit" className="btn btn-ghost" disabled={!message.trim()}>
              Send message
            </button>
          </form>
          <form className="inline-form" onSubmit={onRequestSign}>
            <p className="caveat">
              Lightweight e-sign is not a certified digital signature under the IT Act. Use a licensed provider where
              statutory e-sign is required.
            </p>
            <FormField label="Document">
              <select className="select" value={esign.document} onChange={(e) => setEsign((s) => ({ ...s, document: e.target.value }))} required>
                <option value="">Select document</option>
                {docs.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.fileName}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField label="Recipient name">
              <input className="text-input" value={esign.recipientName} onChange={(e) => setEsign((s) => ({ ...s, recipientName: e.target.value }))} required />
            </FormField>
            <FormField label="Recipient email">
              <input className="text-input" type="email" value={esign.recipientEmail} onChange={(e) => setEsign((s) => ({ ...s, recipientEmail: e.target.value }))} required />
            </FormField>
            <button type="submit" className="btn btn-ghost">
              Create signature link
            </button>
            {esign.result?.signUrl ? (
              <p className="caveat">
                Share: {esign.result.signUrl}
                <br />
                {esign.result.disclaimer}
              </p>
            ) : null}
          </form>
        </>
      ) : null}

      {tab === 'timeline' ? <CaseTimeline caseItem={full} /> : null}

      {tab === 'tasks' ? (
        <div className="checklist">
          {(full.tasks || []).map((task) => (
            <label key={task._id} className="check-item">
              <input type="checkbox" checked={Boolean(task.completed)} onChange={() => onToggleTask(task)} />
              <span>
                {task.label}
                {task.assignedTo?.name ? <em className="list-item-meta"> · {task.assignedTo.name}</em> : null}
              </span>
            </label>
          ))}
          <form className="inline-form" onSubmit={onAddTask}>
            <FormField label="Add task">
              <input className="text-input" value={taskLabel} onChange={(e) => setTaskLabel(e.target.value)} placeholder="e.g. File additional affidavit" />
            </FormField>
            <button type="submit" className="btn btn-primary">
              Add
            </button>
          </form>
        </div>
      ) : null}

      {tab === 'expenses' ? (
        <div>
          {expenses.map((exp) => (
            <div key={exp._id} className="list-item">
              <div className="list-item-copy">
                <div className="list-item-title">{exp.description}</div>
                <div className="list-item-meta">
                  {exp.category} · {formatDate(exp.date)} · {exp.billable ? 'Billable' : 'Non-billable'}
                  {exp.invoiced ? ' · Invoiced' : ''}
                </div>
              </div>
              <div className="list-item-trailing">
                <strong>{formatCurrency(exp.amount)}</strong>
                {!exp.invoiced ? (
                  <button type="button" className="btn btn-ghost" onClick={() => deleteExpense(exp._id).then(() => setExpenses((l) => l.filter((x) => x._id !== exp._id)))}>
                    Remove
                  </button>
                ) : null}
              </div>
            </div>
          ))}
          <form className="inline-form" onSubmit={onAddExpense}>
            <FormField label="Description">
              <input className="text-input" required value={expenseForm.description} onChange={(e) => setExpenseForm((s) => ({ ...s, description: e.target.value }))} />
            </FormField>
            <FormField label="Category">
              <select className="select" value={expenseForm.category} onChange={(e) => setExpenseForm((s) => ({ ...s, category: e.target.value }))}>
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Amount">
              <input className="text-input" type="number" min="1" required value={expenseForm.amount} onChange={(e) => setExpenseForm((s) => ({ ...s, amount: e.target.value }))} />
            </FormField>
            <FormField label="Date">
              <input className="text-input" type="date" required value={expenseForm.date} onChange={(e) => setExpenseForm((s) => ({ ...s, date: e.target.value }))} />
            </FormField>
            <button type="submit" className="btn btn-primary">
              Add expense
            </button>
          </form>
        </div>
      ) : null}

      {tab === 'research' ? (
        <div className="research-links">
          <CaseLinkedResearch caseId={full._id} />
          <JudgmentSearchPanel
            initialQuery={`${full.title || ''} ${full.caseNumber || ''} ${full.opposingParty || ''}`.trim()}
            initialCourt={full.court || ''}
            linkedCaseId={full._id}
          />
          <p className="caveat">
            Official court portals open in a new tab. Headnotes and citator graphs need a separate research data
            licence and are not scraped from here.
          </p>
          <a className="btn btn-ghost" href={links.kanoon} target="_blank" rel="noreferrer">
            Search on Indian Kanoon <IconExternalLink size={14} />
          </a>
          <a className="btn btn-ghost" href={links.scc} target="_blank" rel="noreferrer">
            Search on SCC Online <IconExternalLink size={14} />
          </a>
        </div>
      ) : null}

      <div className="modal-actions">
        {onDelete ? (
          <button type="button" className="btn btn-ghost btn-danger" onClick={() => onDelete(item)}>
            Delete
          </button>
        ) : null}
        {onEdit ? (
          <button type="button" className="btn btn-ghost" onClick={() => onEdit(full)}>
            Edit
          </button>
        ) : null}
        <button type="button" className="btn btn-primary" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
