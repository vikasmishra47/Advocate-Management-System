import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { IconReceiptTax, IconFileDollar, IconChevronRight } from '@tabler/icons-react';
import Tabs from '../components/Tabs';
import ReferenceCard from '../components/ReferenceCard';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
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
import { ITR_REFERENCES, ITR_TYPES, ITR_STAGES, FINANCIAL_YEARS } from '../utils/constants';
import { useITRFilings } from '../hooks/useITRFilings';
import { useClients } from '../hooks/useClients';
import { useApp } from '../context/AppContext';
import { calculateTax, createITRFiling, advanceITRStage, toggleITRChecklistItem } from '../services/itrService';
import RateFreshness from '../components/RateFreshness';
import { formatDate } from '../utils/formatDate';
import { formatCurrency } from '../utils/formatCurrency';

const ICONS = {
  receipt: IconReceiptTax,
  fileDollar: IconFileDollar,
};

const TABS = [
  { id: 'templates', label: 'Filing checklist templates' },
  { id: 'calculator', label: 'Tax calculator' },
  { id: 'checklist', label: 'Document checklist' },
  { id: 'tracker', label: 'Filing status tracker' },
];

export default function ITRPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'templates';
  const { data: items, isLoading, error } = useITRFilings();
  const { data: clients } = useClients();
  const { addToast, bumpData } = useApp();
  const [reference, setReference] = useState(null);
  const [adding, setAdding] = useState(false);
  const [pulsing, setPulsing] = useState({});

  function setTab(id) {
    setParams(id === 'templates' ? {} : { tab: id }, { replace: true });
  }

  async function onAdvance(item) {
    try {
      await advanceITRStage(item._id);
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
      {tab === 'templates' ? (
        <div className="card-grid">
          {ITR_REFERENCES.map((tpl) => {
            const Icon = ICONS[tpl.icon] || IconReceiptTax;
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
      {tab === 'calculator' ? <TaxCalculator /> : null}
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
                await advanceITRStage(item._id, stage);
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
      <p className="ref-note">Read-only document checklist — this does not generate a draft.</p>
      <ul className="ref-list">
        {reference.documents.map((item) => (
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

function TaxCalculator() {
  const [income, setIncome] = useState('');
  const [regime, setRegime] = useState('old');
  const [financialYear, setFinancialYear] = useState('FY2025-26');
  const [section80C, setSection80C] = useState('');
  const [section80D, setSection80D] = useState('');
  const [hra, setHra] = useState('');
  const [standardDeduction, setStandardDeduction] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const oldRegime = regime === 'old';

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const payload = { income: Number(income), regime, financialYear };
      if (oldRegime) {
        payload.section80C = Number(section80C) || 0;
        payload.section80D = Number(section80D) || 0;
        payload.hra = Number(hra) || 0;
        if (standardDeduction !== '') payload.standardDeduction = Number(standardDeduction);
      }
      const data = await calculateTax(payload);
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
        <FormField label="Gross annual income">
          <input
            className="text-input"
            type="number"
            min="0"
            required
            placeholder="e.g. 1200000"
            value={income}
            onChange={(e) => setIncome(e.target.value)}
          />
        </FormField>
        <FormField label="Regime">
          <div className="regime-toggle" role="group" aria-label="Tax regime">
            <button type="button" className={`btn ${regime === 'old' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setRegime('old')}>
              Old regime
            </button>
            <button type="button" className={`btn ${regime === 'new' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setRegime('new')}>
              New regime
            </button>
          </div>
        </FormField>
        <FormField label="Financial year">
          <select className="select" value={financialYear} onChange={(e) => setFinancialYear(e.target.value)}>
            {FINANCIAL_YEARS.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </FormField>
        <div className={oldRegime ? '' : 'fields-disabled'}>
          <FormField label="Section 80C">
            <input
              className="text-input"
              type="number"
              min="0"
              placeholder="e.g. 150000"
              disabled={!oldRegime}
              value={section80C}
              onChange={(e) => setSection80C(e.target.value)}
            />
          </FormField>
          <FormField label="Section 80D">
            <input
              className="text-input"
              type="number"
              min="0"
              placeholder="e.g. 25000"
              disabled={!oldRegime}
              value={section80D}
              onChange={(e) => setSection80D(e.target.value)}
            />
          </FormField>
          <FormField label="HRA">
            <input
              className="text-input"
              type="number"
              min="0"
              placeholder="Exempt HRA amount"
              disabled={!oldRegime}
              value={hra}
              onChange={(e) => setHra(e.target.value)}
            />
          </FormField>
          <FormField label="Standard deduction">
            <input
              className="text-input"
              type="number"
              min="0"
              placeholder="Leave blank for the table default"
              disabled={!oldRegime}
              value={standardDeduction}
              onChange={(e) => setStandardDeduction(e.target.value)}
            />
          </FormField>
        </div>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Calculating…' : 'Calculate'}
        </button>
      </form>
      {error ? <p className="error-text">{error}</p> : null}
      {result ? (
        <div className="result-box" role="status">
          <div className="result-row">
            <span>Tax payable</span>
            <strong>{result.taxFormatted}</strong>
          </div>
          <div className="result-row">
            <span>Cess (4%)</span>
            <strong>{result.cessFormatted}</strong>
          </div>
          <div className="result-row">
            <span>Total liability</span>
            <strong>{result.totalFormatted}</strong>
          </div>
          <p className="caveat">Estimate only — verify against current Income Tax Act provisions.</p>
          <RateFreshness lastUpdated={result.lastUpdated} sourceNote={result.sourceNote} usingDefaults={result.usingDefaults} />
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
        <FormField label="Assessment year">
          <select className="select" value={selected?._id || ''} onChange={(e) => setSelectedId(e.target.value)}>
            {forClient.map((i) => (
              <option key={i._id} value={i._id}>
                AY {i.assessmentYear} · {i.itrType}
              </option>
            ))}
          </select>
        </FormField>
      ) : null}
      {!selected ? (
        <EmptyState>No ITR filing is being tracked for this client. Add one in Filing status tracker.</EmptyState>
      ) : (
        <>
          <p className="progress-label">
            {done}/{total} collected · {selected.client?.name} — AY {selected.assessmentYear}
          </p>
          <div className="checklist">
            {selected.checklist.map((entry, index) => (
              <label key={entry.item} className="check-item">
                <input
                  type="checkbox"
                  checked={entry.checked}
                  onChange={async () => {
                    try {
                      await toggleITRChecklistItem(selected._id, { index, checked: !entry.checked });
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
  const [view, setView] = useViewMode('legalhelp-view-itr');

  return (
    <Panel
      icon={<IconReceiptTax size={16} />}
      title="ITR filings"
      layoutId="dash-stat-itr"
      actions={
        <div className="toolbar">
          <ViewToggle value={view} onChange={setView} />
          <PrimaryButton onClick={onAdd}>Add filing</PrimaryButton>
        </div>
      }
    >
      <StageBarChart columns={ITR_STAGES} items={items} getColumn={(item) => item.stage} />
      {view === 'board' ? (
        <KanbanBoard
          columns={ITR_STAGES}
          items={items}
          getId={(item) => item._id}
          getColumn={(item) => item.stage}
          columnKey="stage"
          onMove={onMove}
          renderCard={(item) => (
            <>
              <div className="kanban-card-title">{item.client?.name || 'Client'}</div>
              <div className="kanban-card-meta">AY {item.assessmentYear} · {item.itrType}</div>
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
                meta={[`AY ${item.assessmentYear} · ${item.itrType}`, `Due ${formatDate(item.dueDate)}`]}
                fields={[
                  { label: 'Assessment', value: `AY ${item.assessmentYear} · ${item.itrType}` },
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
                    <dt>Stage</dt>
                    <dd>{item.stage}</dd>
                    <dt>Due date</dt>
                    <dd>{formatDate(item.dueDate)}</dd>
                    <dt>Filed</dt>
                    <dd>{item.filedDate ? formatDate(item.filedDate) : '—'}</dd>
                    <dt>Refund</dt>
                    <dd>{item.refundAmount != null ? formatCurrency(item.refundAmount) : '—'}</dd>
                    <dt>Assigned</dt>
                    <dd>{item.assignedTo?.name || '—'}</dd>
                    <dt>Notes</dt>
                    <dd>{item.notes || '—'}</dd>
                  </dl>
                  {item.stage !== 'Processed' ? (
                    <button type="button" className="btn btn-ghost" onClick={() => onAdvance(item)}>
                      Advance to {ITR_STAGES[Math.min(ITR_STAGES.indexOf(item.stage) + 1, ITR_STAGES.length - 1)]}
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
        <EmptyState>No ITR filings are being tracked.</EmptyState>
      )}
    </Panel>
  );
}

function AddFiling({ clients, onClose, onCreated }) {
  const { addToast } = useApp();
  const [form, setForm] = useState({
    client: clients?.[0]?._id || '',
    assessmentYear: '2026-27',
    itrType: 'ITR-1',
    dueDate: '',
    notes: '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await createITRFiling(form);
      addToast('ITR filing added', 'success');
      onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Track an ITR filing" onClose={onClose}>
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
        <FormField label="Assessment year">
          <input
            className="text-input"
            required
            placeholder="e.g. 2026-27"
            value={form.assessmentYear}
            onChange={(e) => setForm((s) => ({ ...s, assessmentYear: e.target.value }))}
          />
        </FormField>
        <FormField label="ITR type">
          <select className="select" value={form.itrType} onChange={(e) => setForm((s) => ({ ...s, itrType: e.target.value }))}>
            {ITR_TYPES.map((t) => (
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
