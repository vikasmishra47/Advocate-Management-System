import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { IconPercentage, IconReportMoney, IconChevronRight } from '@tabler/icons-react';
import Tabs from '../components/Tabs';
import ReferenceCard from '../components/ReferenceCard';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import VerificationBadge from '../components/VerificationBadge';
import { verifyGSTIN } from '../services/gstinService';
import { useExternalLookup } from '../hooks/useExternalLookup';
import StatusBadge from '../components/StatusBadge';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import Panel from '../components/Panel';
import ListItem from '../components/ListItem';
import ViewToggle from '../components/ViewToggle';
import KanbanBoard from '../components/KanbanBoard';
import StageBarChart from '../components/StageBarChart';
import PrimaryButton from '../components/PrimaryButton';
import { useViewMode } from '../hooks/useViewMode';
import { GST_REFERENCES, GST_PERIOD_TYPES, GST_RETURN_TYPES, GST_STAGES, GST_RATE_SLABS } from '../utils/constants';
import { useGSTFilings } from '../hooks/useGSTFilings';
import { useClients } from '../hooks/useClients';
import { useApp } from '../context/AppContext';
import { calculateLiability, createGSTFiling, advanceGSTStage, toggleGSTChecklistItem } from '../services/gstService';
import { formatDate } from '../utils/formatDate';
import { formatCurrency } from '../utils/formatCurrency';

const ICONS = {
  percentage: IconPercentage,
  report: IconReportMoney,
};

const TABS = [
  { id: 'reference', label: 'Return reference' },
  { id: 'calculator', label: 'Liability calculator' },
  { id: 'checklist', label: 'Document checklist' },
  { id: 'tracker', label: 'Filing status tracker' },
];

export default function GSTPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'reference';
  const { data: items, isLoading, error } = useGSTFilings();
  const { data: clients } = useClients();
  const { addToast, bumpData } = useApp();
  const [reference, setReference] = useState(null);
  const [adding, setAdding] = useState(false);
  const [pulsing, setPulsing] = useState({});

  function setTab(id) {
    setParams(id === 'reference' ? {} : { tab: id }, { replace: true });
  }

  async function onAdvance(item) {
    try {
      await advanceGSTStage(item._id);
      addToast('Stage advanced', 'success');
      setPulsing((s) => ({ ...s, [item._id]: true }));
      setTimeout(() => setPulsing((s) => ({ ...s, [item._id]: false })), 900);
      bumpData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  return (
    <>
      <Tabs value={tab} onChange={setTab} tabs={TABS} />
      {tab === 'reference' ? (
        <div className="card-grid">
          {GST_REFERENCES.map((tpl) => {
            const Icon = ICONS[tpl.icon] || IconPercentage;
            return (
              <ReferenceCard
                key={tpl.type}
                icon={<Icon size={18} />}
                title={tpl.title}
                subtitle={tpl.subtitle}
                onClick={() => setReference(tpl)}
              />
            );
          })}
        </div>
      ) : null}
      {tab === 'calculator' ? <LiabilityCalculator /> : null}
      {tab === 'checklist' ? (
        isLoading ? (
          <Spinner />
        ) : error ? (
          <p className="error-text">{error.message}</p>
        ) : (
          <ChecklistPanel items={items || []} onChange={bumpData} onError={(m) => addToast(m, 'error')} />
        )
      ) : null}
      {tab === 'tracker' ? (
        isLoading ? (
          <Spinner />
        ) : error ? (
          <p className="error-text">{error.message}</p>
        ) : (
          <Tracker
            items={items || []}
            pulsing={pulsing}
            onAdd={() => setAdding(true)}
            onAdvance={onAdvance}
            onMove={async (item, stage) => {
              try {
                await advanceGSTStage(item._id, stage);
                addToast(`Moved to ${stage}`, 'success');
                bumpData();
              } catch (err) {
                addToast(err.message, 'error');
                throw err;
              }
            }}
          />
        )
      ) : null}
      {reference ? <ReferenceDetail reference={reference} onClose={() => setReference(null)} /> : null}
      {adding ? (
        <AddFiling
          clients={clients}
          onClose={() => setAdding(false)}
          onCreated={() => {
            bumpData();
            setAdding(false);
          }}
        />
      ) : null}
    </>
  );
}

function ReferenceDetail({ reference, onClose }) {
  return (
    <Modal title={reference.title} onClose={onClose}>
      <p className="ref-lead">{reference.subtitle}</p>
      <p className="ref-note">Typical due date: {reference.due}</p>
      <p className="ref-note">Read-only reference — this does not generate a draft.</p>
      <ul className="ref-list">
        {reference.covers.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <div className="modal-actions">
        <button type="button" className="btn btn-primary" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}

function LiabilityCalculator() {
  const [taxableValue, setTaxableValue] = useState('');
  const [rateSlab, setRateSlab] = useState(18);
  const [inputTaxCredit, setInputTaxCredit] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await calculateLiability({
        taxableValue: Number(taxableValue),
        rateSlab: Number(rateSlab),
        inputTaxCredit: Number(inputTaxCredit) || 0,
      });
      setResult(data);
    } catch (err) {
      setError(err.message);
      setResult(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="calc-panel">
      <form onSubmit={submit}>
        <FormField label="Taxable value">
          <input
            className="text-input"
            type="number"
            min="0"
            required
            placeholder="e.g. 250000"
            value={taxableValue}
            onChange={(e) => setTaxableValue(e.target.value)}
          />
        </FormField>
        <FormField label="Rate slab">
          <select className="select" value={rateSlab} onChange={(e) => setRateSlab(Number(e.target.value))}>
            {GST_RATE_SLABS.map((r) => (
              <option key={r} value={r}>
                {r}%
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Input tax credit available">
          <input
            className="text-input"
            type="number"
            min="0"
            placeholder="e.g. 18000"
            value={inputTaxCredit}
            onChange={(e) => setInputTaxCredit(e.target.value)}
          />
        </FormField>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Calculating…' : 'Calculate'}
        </button>
      </form>
      {error ? <p className="error-text">{error}</p> : null}
      {result ? (
        <div className="result-box" role="status">
          <div className="result-row">
            <span>Output tax</span>
            <strong>{result.outputTaxFormatted}</strong>
          </div>
          <div className="result-row">
            <span>ITC claimed</span>
            <strong>{result.inputTaxCreditFormatted}</strong>
          </div>
          <div className="result-row">
            <span>Net payable</span>
            <strong>{result.netPayableFormatted}</strong>
          </div>
          {result.note ? <p className="caveat">{result.note}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

function ChecklistPanel({ items, onChange, onError }) {
  const clients = useMemo(() => {
    const seen = new Map();
    items.forEach((i) => {
      const id = i.client?._id || i.client;
      if (id && !seen.has(String(id))) seen.set(String(id), i.client);
    });
    return [...seen.entries()].map(([id, client]) => ({ id, name: client?.name || 'Client' }));
  }, [items]);

  const [clientId, setClientId] = useState(clients[0]?.id || '');
  const forClient = items.filter((i) => String(i.client?._id || i.client) === String(clientId || clients[0]?.id));
  const [selectedId, setSelectedId] = useState(forClient[0]?._id || '');
  const selected = forClient.find((i) => i._id === selectedId) || forClient[0];
  const done = selected?.checklist?.filter((c) => c.checked).length || 0;
  const total = selected?.checklist?.length || 0;

  return (
    <div className="checklist-panel">
      <FormField label="Client">
        <select
          className="select"
          value={clientId || clients[0]?.id || ''}
          onChange={(e) => {
            setClientId(e.target.value);
            setSelectedId('');
          }}
        >
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </FormField>
      {forClient.length > 1 ? (
        <FormField label="Period">
          <select className="select" value={selected?._id || ''} onChange={(e) => setSelectedId(e.target.value)}>
            {forClient.map((i) => (
              <option key={i._id} value={i._id}>
                {i.period} · {i.returnType}
              </option>
            ))}
          </select>
        </FormField>
      ) : null}
      {!selected ? (
        <EmptyState>No GST filing is being tracked for this client. Add one in Filing status tracker.</EmptyState>
      ) : (
        <>
          <p className="progress-label">
            {done}/{total} collected · {selected.client?.name} — {selected.period} · {selected.returnType}
          </p>
          <div className="checklist">
            {selected.checklist.map((entry, index) => (
              <label key={entry.item} className="check-item">
                <input
                  type="checkbox"
                  checked={entry.checked}
                  onChange={async () => {
                    try {
                      await toggleGSTChecklistItem(selected._id, { index, checked: !entry.checked });
                      onChange();
                    } catch (err) {
                      onError(err.message);
                    }
                  }}
                />
                <span>{entry.item}</span>
              </label>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Tracker({ items, pulsing, onAdd, onAdvance, onMove }) {
  const [openId, setOpenId] = useState(null);
  const [view, setView] = useViewMode('legalhelp-view-gst');

  return (
    <Panel
      icon={<IconPercentage size={16} />}
      title="GST filings"
      layoutId="dash-stat-gst"
      actions={
        <div className="toolbar">
          <ViewToggle value={view} onChange={setView} />
          <PrimaryButton onClick={onAdd}>Add filing</PrimaryButton>
        </div>
      }
    >
      <StageBarChart columns={GST_STAGES} items={items} getColumn={(item) => item.stage} />
      {view === 'board' ? (
        <KanbanBoard
          columns={GST_STAGES}
          items={items}
          getId={(item) => item._id}
          getColumn={(item) => item.stage}
          columnKey="stage"
          onMove={onMove}
          renderCard={(item) => (
            <>
              <div className="kanban-card-title">{item.client?.name || 'Client'}</div>
              <div className="kanban-card-meta">{item.gstin} · {item.period} · {item.returnType}</div>
              <div className="kanban-card-due">Due {formatDate(item.dueDate)}</div>
            </>
          )}
        />
      ) : items.length ? (
        items.map((item) => {
          const open = openId === item._id;
          return (
            <div key={item._id} className="filing-row">
              <ListItem
                onClick={() => setOpenId(open ? null : item._id)}
                title={item.client?.name || 'Client'}
                meta={[`${item.gstin} · ${item.period} · ${item.returnType}`, `Due ${formatDate(item.dueDate)}`]}
                fields={[
                  { label: 'GSTIN', value: item.gstin },
                  { label: 'Period', value: `${item.period} · ${item.returnType}` },
                  { label: 'Due', value: formatDate(item.dueDate) },
                ]}
                trailing={
                  <div className="list-item-trailing">
                    <StatusBadge status={item.stage} pulse={Boolean(pulsing[item._id])} />
                    <IconChevronRight size={16} className={`row-chevron${open ? ' open' : ''}`} />
                  </div>
                }
              />
              {open ? (
                <div className="expand-block">
                  <dl className="detail-grid">
                    <dt>GSTIN</dt>
                    <dd>{item.gstin}</dd>
                    <dt>Period</dt>
                    <dd>
                      {item.period} ({item.periodType})
                    </dd>
                    <dt>Stage</dt>
                    <dd>{item.stage}</dd>
                    <dt>Due date</dt>
                    <dd>{formatDate(item.dueDate)}</dd>
                    <dt>Filed</dt>
                    <dd>{item.filedDate ? formatDate(item.filedDate) : '—'}</dd>
                    <dt>Tax payable</dt>
                    <dd>{item.taxPayable != null ? formatCurrency(item.taxPayable) : '—'}</dd>
                    <dt>Assigned</dt>
                    <dd>{item.assignedTo?.name || '—'}</dd>
                    <dt>Notes</dt>
                    <dd>{item.notes || '—'}</dd>
                  </dl>
                  {item.stage !== 'Acknowledged' ? (
                    <button type="button" className="btn btn-ghost" onClick={() => onAdvance(item)}>
                      Advance to {GST_STAGES[Math.min(GST_STAGES.indexOf(item.stage) + 1, GST_STAGES.length - 1)]}
                    </button>
                  ) : (
                    <span className="muted">Complete</span>
                  )}
                </div>
              ) : null}
            </div>
          );
        })
      ) : (
        <EmptyState>No GST filings are being tracked.</EmptyState>
      )}
    </Panel>
  );
}

function AddFiling({ clients, onClose, onCreated }) {
  const { addToast } = useApp();
  const [form, setForm] = useState({
    client: clients?.[0]?._id || '',
    gstin: '',
    periodType: 'Monthly',
    period: '',
    returnType: 'GSTR-1',
    dueDate: '',
    notes: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const gstinLookup = useExternalLookup(form.gstin, verifyGSTIN, {
    delay: 400,
    isReady: (v) => /^[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][1-9A-Za-z]Z[0-9A-Za-z]$/.test(v),
    mapData: (data) => ({
      state: data.registrationStatus && data.registrationStatus !== 'Active' ? 'inactive' : 'valid',
      data,
    }),
  });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await createGSTFiling(form);
      addToast('GST filing added', 'success');
      onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Track a GST filing" onClose={onClose}>
      <form onSubmit={submit}>
        <FormField label="Client">
          <select className="select" required value={form.client} onChange={(e) => setForm((s) => ({ ...s, client: e.target.value }))}>
            <option value="">Select client</option>
            {(clients || []).map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField
          label="GSTIN"
          badge={<VerificationBadge state={gstinLookup.state} />}
          hint={
            gstinLookup.state === 'valid'
              ? `${gstinLookup.data?.legalName || ''} · ${gstinLookup.data?.registrationStatus || ''}`.trim()
              : gstinLookup.error?.message
          }
        >
          <input
            className="text-input"
            required
            placeholder="e.g. 07AABCR1234A1Z5"
            value={form.gstin}
            onChange={(e) => setForm((s) => ({ ...s, gstin: e.target.value.toUpperCase() }))}
          />
        </FormField>
        <FormField label="Period type">
          <select className="select" value={form.periodType} onChange={(e) => setForm((s) => ({ ...s, periodType: e.target.value }))}>
            {GST_PERIOD_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Period">
          <input
            className="text-input"
            required
            placeholder="e.g. Aug 2026 or Q2 FY26-27"
            value={form.period}
            onChange={(e) => setForm((s) => ({ ...s, period: e.target.value }))}
          />
        </FormField>
        <FormField label="Return type">
          <select className="select" value={form.returnType} onChange={(e) => setForm((s) => ({ ...s, returnType: e.target.value }))}>
            {GST_RETURN_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Due date">
          <input
            className="text-input"
            type="date"
            required
            value={form.dueDate}
            onChange={(e) => setForm((s) => ({ ...s, dueDate: e.target.value }))}
          />
        </FormField>
        <FormField label="Notes">
          <textarea className="textarea" value={form.notes} onChange={(e) => setForm((s) => ({ ...s, notes: e.target.value }))} />
        </FormField>
        {error ? <p className="error-text">{error}</p> : null}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Add'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
