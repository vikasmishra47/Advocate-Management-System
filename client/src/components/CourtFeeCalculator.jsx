import { useState } from 'react';
import FormField from '../components/FormField';
import { STATES, SUIT_TYPES } from '../utils/constants';
import { calculateCourtFee } from '../services/courtFeeService';
import RateFreshness from './RateFreshness';

export default function CourtFeeCalculator() {
  const [claimValue, setClaimValue] = useState('');
  const [state, setState] = useState('Delhi');
  const [suitType, setSuitType] = useState('Civil suit');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await calculateCourtFee({ claimValue: Number(claimValue), state, suitType });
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
        <FormField label="Claim / suit value">
          <input className="text-input" type="number" min="0" required placeholder="e.g. 500000" value={claimValue} onChange={(e) => setClaimValue(e.target.value)} />
        </FormField>
        <FormField label="State">
          <select className="select" value={state} onChange={(e) => setState(e.target.value)}>
            {STATES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </FormField>
        <FormField label="Suit type">
          <select className="select" value={suitType} onChange={(e) => setSuitType(e.target.value)}>
            {SUIT_TYPES.map((s) => (
              <option key={s}>{s}</option>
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
            <span>Court fee</span>
            <strong>{result.feeFormatted}</strong>
          </div>
          <div className="result-row">
            <span>Mode</span>
            <strong>{result.mode === 'flat' ? 'Flat fee' : 'Ad valorem'}</strong>
          </div>
          {result.note ? <p className="caveat">{result.note}</p> : null}
          <RateFreshness lastUpdated={result.lastUpdated} sourceNote={result.sourceNote} usingDefaults={result.usingDefaults} />
        </div>
      ) : null}
    </div>
  );
}
