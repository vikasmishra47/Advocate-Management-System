import { useEffect, useState } from 'react';
import FormField from '../components/FormField';
import Spinner from '../components/Spinner';
import Panel from '../components/Panel';
import Tabs from '../components/Tabs';
import { useAuth } from '../hooks/useAuth';
import { useApp } from '../context/AppContext';
import { getRateTables, updateRateTable } from '../services/rateTableService';
import { STATES, SUIT_TYPES, FINANCIAL_YEARS } from '../utils/constants';
import { formatDate } from '../utils/formatDate';

const TABS = [
  { id: 'stampDuty', label: 'Stamp duty' },
  { id: 'courtFee', label: 'Court fee' },
  { id: 'incomeTax', label: 'Income tax' },
];

function percent(rate) {
  return rate == null ? '' : String(Math.round(Number(rate) * 10000) / 100);
}

function fromPercent(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n / 100 : 0;
}

export default function RateTablesPage() {
  const { user } = useAuth();
  const { addToast, bumpData } = useApp();
  const admin = user?.role === 'admin';
  const [tab, setTab] = useState('stampDuty');
  const [tables, setTables] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getRateTables()
      .then((data) => {
        if (!cancelled) setTables(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function save(key, payload) {
    setBusy(true);
    try {
      const data = await updateRateTable(key, payload);
      setTables((prev) => ({ ...prev, [key]: data }));
      addToast('Rates updated', 'success');
      bumpData();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  if (!tables && !error) return <Spinner />;
  if (error) return <p className="error-text">{error}</p>;

  return (
    <>
      <div className="section-header">
        <h2 className="section-title">Update rates</h2>
      </div>
      <p className="caveat">
        Gazette notifications are published as PDFs without an API. Record the new figures here when a notification
        changes a rate, with a source note so everyone can see how current the tables are. This does not scrape
        e-Gazette.
      </p>
      <Tabs value={tab} onChange={setTab} tabs={TABS} />
      {tab === 'stampDuty' ? (
        <StampDutyEditor table={tables.stampDuty} admin={admin} busy={busy} onSave={save} />
      ) : null}
      {tab === 'courtFee' ? (
        <CourtFeeEditor table={tables.courtFee} admin={admin} busy={busy} onSave={save} />
      ) : null}
      {tab === 'incomeTax' ? (
        <TaxEditor table={tables.incomeTax} admin={admin} busy={busy} onSave={save} />
      ) : null}
    </>
  );
}

function Meta({ table }) {
  return (
    <p className="caveat">
      {table.lastUpdated
        ? `Last updated ${formatDate(table.lastUpdated)}${table.updatedBy?.name ? ` · ${table.updatedBy.name}` : ''}`
        : 'Built-in placeholder rates — not yet confirmed against a gazette notification.'}
      {table.sourceNote ? ` · ${table.sourceNote}` : ''}
    </p>
  );
}

function StampDutyEditor({ table, admin, busy, onSave }) {
  const [rates, setRates] = useState(() =>
    Object.fromEntries(STATES.map((s) => [s, { ...(table.rates[s] || { dutyRate: 0.06, regFeeRate: 0.01 }) }]))
  );
  const [sourceNote, setSourceNote] = useState(table.sourceNote || '');

  function setRate(state, field, value) {
    setRates((r) => ({ ...r, [state]: { ...r[state], [field]: fromPercent(value) } }));
  }

  return (
    <Panel title="Stamp duty & registration">
      <Meta table={table} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave('stampDuty', { rates, sourceNote });
        }}
      >
        <div className="rate-grid">
          {STATES.map((state) => (
            <div key={state} className="rate-row">
              <strong>{state}</strong>
              <FormField label="Stamp duty %">
                <input
                  className="text-input"
                  type="number"
                  min="0"
                  step="0.01"
                  disabled={!admin}
                  value={percent(rates[state].dutyRate)}
                  onChange={(e) => setRate(state, 'dutyRate', e.target.value)}
                />
              </FormField>
              <FormField label="Registration %">
                <input
                  className="text-input"
                  type="number"
                  min="0"
                  step="0.01"
                  disabled={!admin}
                  value={percent(rates[state].regFeeRate)}
                  onChange={(e) => setRate(state, 'regFeeRate', e.target.value)}
                />
              </FormField>
            </div>
          ))}
        </div>
        <FormField label="Source note" hint="e.g. Updated per Gazette notification dated 1 April 2026">
          <input
            className="text-input"
            required
            disabled={!admin}
            value={sourceNote}
            onChange={(e) => setSourceNote(e.target.value)}
          />
        </FormField>
        {admin ? (
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save stamp duty rates'}
          </button>
        ) : (
          <p className="caveat">Only an admin can update these tables.</p>
        )}
      </form>
    </Panel>
  );
}

function CourtFeeEditor({ table, admin, busy, onSave }) {
  const [state, setState] = useState('Delhi');
  const [rates, setRates] = useState(() => structuredClone(table.rates));
  const [sourceNote, setSourceNote] = useState(table.sourceNote || '');
  const row = rates[state] || {};

  function setCell(suit, field, value) {
    setRates((r) => ({
      ...r,
      [state]: {
        ...r[state],
        [suit]: { ...r[state][suit], [field]: value },
      },
    }));
  }

  return (
    <Panel title="Court fee schedule">
      <Meta table={table} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave('courtFee', { rates, sourceNote });
        }}
      >
        <FormField label="State">
          <select className="select" value={state} onChange={(e) => setState(e.target.value)}>
            {STATES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </FormField>
        {SUIT_TYPES.map((suit) => {
          const cell = row[suit] || { mode: 'flat', fee: 0 };
          return (
            <div key={suit} className="rate-row">
              <strong>{suit}</strong>
              <FormField label="Mode">
                <select
                  className="select"
                  disabled={!admin}
                  value={cell.mode}
                  onChange={(e) => setCell(suit, 'mode', e.target.value)}
                >
                  <option value="ad_valorem">Ad valorem</option>
                  <option value="flat">Flat</option>
                </select>
              </FormField>
              {cell.mode === 'flat' ? (
                <FormField label="Fee (₹)">
                  <input
                    className="text-input"
                    type="number"
                    min="0"
                    disabled={!admin}
                    value={cell.fee ?? ''}
                    onChange={(e) => setCell(suit, 'fee', Number(e.target.value))}
                  />
                </FormField>
              ) : (
                <>
                  <FormField label="Rate %">
                    <input
                      className="text-input"
                      type="number"
                      min="0"
                      step="0.01"
                      disabled={!admin}
                      value={percent(cell.rate)}
                      onChange={(e) => setCell(suit, 'rate', fromPercent(e.target.value))}
                    />
                  </FormField>
                  <FormField label="Min">
                    <input
                      className="text-input"
                      type="number"
                      min="0"
                      disabled={!admin}
                      value={cell.min ?? ''}
                      onChange={(e) => setCell(suit, 'min', Number(e.target.value))}
                    />
                  </FormField>
                  <FormField label="Max">
                    <input
                      className="text-input"
                      type="number"
                      min="0"
                      disabled={!admin}
                      value={cell.max ?? ''}
                      onChange={(e) => setCell(suit, 'max', Number(e.target.value))}
                    />
                  </FormField>
                </>
              )}
            </div>
          );
        })}
        <FormField label="Source note">
          <input
            className="text-input"
            required
            disabled={!admin}
            value={sourceNote}
            onChange={(e) => setSourceNote(e.target.value)}
          />
        </FormField>
        {admin ? (
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save court fee schedule'}
          </button>
        ) : (
          <p className="caveat">Only an admin can update these tables.</p>
        )}
      </form>
    </Panel>
  );
}

function TaxEditor({ table, admin, busy, onSave }) {
  const [sourceNote, setSourceNote] = useState(table.sourceNote || '');
  const year = FINANCIAL_YEARS.includes('FY2025-26') ? 'FY2025-26' : FINANCIAL_YEARS[0];
  const slabs = table.rates?.[year] || table.rates?.[Object.keys(table.rates || {})[0]] || {};

  return (
    <Panel title="Income tax slabs">
      <Meta table={table} />
      <p className="caveat">
        Slab numbers still come from the built-in Finance Act table for each year (see {year} below). Record a source
        note when you have confirmed them against the Act — do not treat placeholders as notified rates.
      </p>
      {['old', 'new'].map((regime) => (
        <div key={regime} className="rate-row">
          <strong>{regime === 'old' ? 'Old regime' : 'New regime'}</strong>
          <ul className="caveat">
            {(slabs[regime]?.slabs || []).map((s, i) => (
              <li key={i}>
                Up to {s.upTo === Infinity || s.upTo == null ? '∞' : s.upTo.toLocaleString('en-IN')} · {Math.round((s.rate || 0) * 100)}%
              </li>
            ))}
          </ul>
        </div>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave('incomeTax', { sourceNote });
        }}
      >
        <FormField label="Source note">
          <input
            className="text-input"
            required
            disabled={!admin}
            value={sourceNote}
            onChange={(e) => setSourceNote(e.target.value)}
            placeholder="e.g. Confirmed against Finance Act 2026"
          />
        </FormField>
        {admin ? (
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Record confirmation'}
          </button>
        ) : (
          <p className="caveat">Only an admin can update these tables.</p>
        )}
      </form>
    </Panel>
  );
}
