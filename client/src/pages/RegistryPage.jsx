import { useMemo, useState } from 'react';
import { IconHomeDollar, IconGift, IconKey, IconBuildingBank } from '@tabler/icons-react';
import Tabs from '../components/Tabs';
import TemplateCard from '../components/TemplateCard';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import StatusBadge from '../components/StatusBadge';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import { DEED_TEMPLATES, STATES, PROPERTY_TYPES, DEED_TYPES, REGISTRY_STAGES } from '../utils/constants';
import { useRegistryItems } from '../hooks/useRegistryItems';
import { useClients } from '../hooks/useClients';
import { useApp } from '../context/AppContext';
import { createDraft } from '../services/draftService';
import {
  calculateStampDuty,
  createRegistryItem,
  advanceRegistryStage,
  toggleChecklistItem,
} from '../services/registryService';
import RateFreshness from '../components/RateFreshness';
import { formatDate } from '../utils/formatDate';
import { useNavigate } from 'react-router-dom';
import Panel from '../components/Panel';
import ListItem from '../components/ListItem';
import ViewToggle from '../components/ViewToggle';
import KanbanBoard from '../components/KanbanBoard';
import PrimaryButton from '../components/PrimaryButton';
import { useViewMode } from '../hooks/useViewMode';

const ICONS = {
  homeDollar: IconHomeDollar,
  gift: IconGift,
  key: IconKey,
  bank: IconBuildingBank,
};

export default function RegistryPage() {
  const [tab, setTab] = useState('deeds');
  const { data: items, isLoading, error } = useRegistryItems();
  const { data: clients } = useClients();
  const { addToast, bumpData } = useApp();
  const navigate = useNavigate();
  const [deed, setDeed] = useState(null);
  const [adding, setAdding] = useState(false);

  return (
    <>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'deeds', label: 'Deed templates' },
          { id: 'stamp', label: 'Stamp duty calculator' },
          { id: 'checklist', label: 'Document checklist' },
          { id: 'tracker', label: 'Status tracker' },
        ]}
      />
      {tab === 'deeds' ? (
        <div className="card-grid">
          {DEED_TEMPLATES.map((tpl) => {
            const Icon = ICONS[tpl.icon] || IconBuildingBank;
            return (
              <TemplateCard
                key={tpl.name}
                icon={<Icon size={18} />}
                title={tpl.name}
                subtitle={tpl.subtitle}
                onClick={() => setDeed(tpl)}
              />
            );
          })}
        </div>
      ) : null}
      {tab === 'stamp' ? <StampCalculator /> : null}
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
            onAdd={() => setAdding(true)}
            onAdvance={async (item) => {
              try {
                await advanceRegistryStage(item._id);
                addToast('Stage advanced', 'success');
                bumpData();
              } catch (err) {
                addToast(err.message, 'error');
              }
            }}
            onMove={async (item, stage) => {
              try {
                await advanceRegistryStage(item._id, stage);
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
      {deed ? (
        <DeedForm
          template={deed}
          onClose={() => setDeed(null)}
          onCreated={() => {
            bumpData();
            setDeed(null);
            navigate('/drafts');
          }}
        />
      ) : null}
      {adding ? (
        <AddRegistry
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

function DeedForm({ template, onClose, onCreated }) {
  const { addToast } = useApp();
  const initial = useMemo(() => {
    const values = {};
    template.fields.forEach((f) => {
      values[f.name] = '';
    });
    return values;
  }, [template]);
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await createDraft({
        title: `${template.name} — ${form.property || form.seller || form.donor || form.lessor || form.mortgagor}`,
        type: 'template',
        templateName: template.name,
        fields: form,
      });
      addToast('Deed draft generated', 'success');
      onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={template.name} onClose={onClose}>
      <form onSubmit={submit}>
        {template.fields.map((f) => (
          <FormField key={f.name} label={f.label}>
            <input
              className="text-input"
              required
              placeholder={f.placeholder}
              value={form[f.name]}
              onChange={(e) => setForm((s) => ({ ...s, [f.name]: e.target.value }))}
            />
          </FormField>
        ))}
        {error ? <p className="error-text">{error}</p> : null}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Generating…' : 'Generate'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function StampCalculator() {
  const [state, setState] = useState('Delhi');
  const [value, setValue] = useState('');
  const [propertyType, setPropertyType] = useState('Residential');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await calculateStampDuty({ value: Number(value), state, propertyType });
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
        <FormField label="State">
          <select className="select" value={state} onChange={(e) => setState(e.target.value)}>
            {STATES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Property value">
          <input
            className="text-input"
            type="number"
            min="1"
            required
            placeholder="e.g. 1234567"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </FormField>
        <FormField label="Property type">
          <select className="select" value={propertyType} onChange={(e) => setPropertyType(e.target.value)}>
            {PROPERTY_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </FormField>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Calculating…' : 'Calculate'}
        </button>
      </form>
      {error ? <p className="error-text">{error}</p> : null}
      {result ? (
        <div className="result-box" role="status">
          <div className="result-row">
            <span>Estimated stamp duty</span>
            <strong>{result.dutyFormatted}</strong>
          </div>
          <div className="result-row">
            <span>Registration fee</span>
            <strong>{result.registrationFeeFormatted}</strong>
          </div>
          <p className="caveat">{result.note}</p>
          <RateFreshness lastUpdated={result.lastUpdated} sourceNote={result.sourceNote} usingDefaults={result.usingDefaults} />
        </div>
      ) : null}
    </div>
  );
}

function ChecklistPanel({ items, onChange, onError }) {
  const [state, setState] = useState('Delhi');
  const inState = items.filter((i) => i.state === state);
  const [selectedId, setSelectedId] = useState(inState[0]?._id || '');
  const selected = inState.find((i) => i._id === selectedId) || inState[0];
  const done = selected?.checklist?.filter((c) => c.checked).length || 0;
  const total = selected?.checklist?.length || 0;

  return (
    <div className="checklist-panel">
      <FormField label="State">
        <select
          className="select"
          value={state}
          onChange={(e) => {
            setState(e.target.value);
            setSelectedId('');
          }}
        >
          {STATES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </FormField>
      {inState.length > 1 ? (
        <FormField label="Property">
          <select className="select" value={selected?._id || ''} onChange={(e) => setSelectedId(e.target.value)}>
            {inState.map((i) => (
              <option key={i._id} value={i._id}>
                {i.client?.name} — {i.propertyDescription}
              </option>
            ))}
          </select>
        </FormField>
      ) : null}
      {!selected ? (
        <EmptyState>No registration is being tracked for this state. Add one in Status tracker.</EmptyState>
      ) : (
        <>
          <p className="progress-label">
            {done}/{total} collected · {selected.client?.name} — {selected.propertyDescription}
          </p>
          <div className="checklist">
            {selected.checklist.map((entry, index) => (
              <label key={entry.item} className="check-item">
                <input
                  type="checkbox"
                  checked={entry.checked}
                  onChange={async () => {
                    try {
                      await toggleChecklistItem(selected._id, { index, checked: !entry.checked });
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

function Tracker({ items, onAdd, onAdvance, onMove }) {
  const [view, setView] = useViewMode('legalhelp-view-registry');

  return (
    <Panel
      icon={<IconBuildingBank size={16} />}
      title="In-progress registrations"
      layoutId="dash-stat-registry"
      actions={
        <div className="toolbar">
          <ViewToggle value={view} onChange={setView} />
          <PrimaryButton onClick={onAdd}>Add registration</PrimaryButton>
        </div>
      }
    >
      {view === 'board' ? (
        <KanbanBoard
          columns={REGISTRY_STAGES}
          items={items}
          getId={(item) => item._id}
          getColumn={(item) => item.stage}
          columnKey="stage"
          onMove={onMove}
          renderCard={(item) => (
            <>
              <div className="kanban-card-title">{item.client?.name || 'Client'}</div>
              <div className="kanban-card-meta">{item.propertyDescription}</div>
              <div className="kanban-card-due">{item.state} · Updated {formatDate(item.updatedAt)}</div>
            </>
          )}
        />
      ) : items.length ? (
        items.map((item) => (
          <ListItem
            key={item._id}
            title={item.client?.name || 'Client'}
            meta={[item.propertyDescription, `${item.state} · Updated ${formatDate(item.updatedAt)}`]}
            fields={[
              { label: 'Property', value: item.propertyDescription },
              { label: 'State', value: item.state },
              { label: 'Updated', value: formatDate(item.updatedAt) },
            ]}
            trailing={<StatusBadge status={item.stage} />}
            actions={
              item.stage !== 'Registered' ? (
                <button type="button" className="btn btn-ghost" onClick={() => onAdvance(item)}>
                  Advance
                </button>
              ) : (
                <span className="muted">Complete</span>
              )
            }
          />
        ))
      ) : (
        <EmptyState>No registrations are being tracked.</EmptyState>
      )}
    </Panel>
  );
}

function AddRegistry({ clients, onClose, onCreated }) {
  const { addToast } = useApp();
  const [form, setForm] = useState({
    client: clients?.[0]?._id || '',
    propertyDescription: '',
    state: 'Delhi',
    deedType: 'Sale',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await createRegistryItem(form);
      addToast('Registration added', 'success');
      onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Track a registration" onClose={onClose}>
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
        <FormField label="Property">
          <input
            className="text-input"
            required
            placeholder="Address or brief description"
            value={form.propertyDescription}
            onChange={(e) => setForm((s) => ({ ...s, propertyDescription: e.target.value }))}
          />
        </FormField>
        <FormField label="State">
          <select className="select" value={form.state} onChange={(e) => setForm((s) => ({ ...s, state: e.target.value }))}>
            {STATES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Deed type">
          <select className="select" value={form.deedType} onChange={(e) => setForm((s) => ({ ...s, deedType: e.target.value }))}>
            {DEED_TYPES.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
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
