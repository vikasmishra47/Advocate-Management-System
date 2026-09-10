import { useEffect, useState } from 'react';
import Modal from './Modal';
import FormField from './FormField';
import VerificationBadge from './VerificationBadge';
import { clientRules, validateFields } from '../utils/validators';
import { conflictCheck } from '../services/conflictService';
import { lookupIFSC } from '../services/ifscService';
import { verifyGSTIN } from '../services/gstinService';
import { lookupCompany } from '../services/mcaService';
import { verifyUdyam } from '../services/udyamService';
import { useExternalLookup } from '../hooks/useExternalLookup';

const IFSC_RE = /^[A-Za-z]{4}0[A-Za-z0-9]{6}$/;
const GSTIN_RE = /^[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][1-9A-Za-z]Z[0-9A-Za-z]$/;
const UDYAM_RE = /^UDYAM-[A-Za-z]{2}-\d{2}-\d{7}$/i;
const CIN_RE = /^[ULul][0-9]{5}[A-Za-z]{2}[0-9]{4}[A-Za-z]{3}[0-9]{6}$/;

function gstinMap(data) {
  const inactive = data.registrationStatus && data.registrationStatus !== 'Active';
  return { state: inactive ? 'inactive' : 'valid', data };
}

export default function ClientFormModal({ title = 'Add client', initial, onClose, onSave }) {
  const [form, setForm] = useState({
    name: initial?.name || '',
    phone: initial?.phone || '',
    email: initial?.email || '',
    address: initial?.address || '',
    gstin: initial?.gstin || '',
    cin: initial?.cin || '',
    udyamNumber: initial?.udyamNumber || '',
    ifsc: initial?.ifsc || '',
    bankName: initial?.bankName || '',
    bankBranch: initial?.bankBranch || '',
    bankAddress: initial?.bankAddress || '',
    bankCity: initial?.bankCity || '',
    bankState: initial?.bankState || '',
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');
  const [conflicts, setConflicts] = useState(null);
  const [mca, setMca] = useState({ state: 'idle', data: null, error: null });

  const ifscLookup = useExternalLookup(form.ifsc, lookupIFSC, {
    delay: 400,
    isReady: (v) => IFSC_RE.test(v),
  });
  const gstinLookup = useExternalLookup(form.gstin, verifyGSTIN, {
    delay: 400,
    isReady: (v) => v.length === 15 && GSTIN_RE.test(v),
    mapData: gstinMap,
  });
  const udyamLookup = useExternalLookup(form.udyamNumber, verifyUdyam, {
    delay: 400,
    isReady: (v) => UDYAM_RE.test(v),
  });

  useEffect(() => {
    if (ifscLookup.state !== 'valid' || !ifscLookup.data) return;
    const d = ifscLookup.data;
    setForm((f) => ({
      ...f,
      bankName: d.bank || f.bankName,
      bankBranch: d.branch || f.bankBranch,
      bankAddress: d.address || f.bankAddress,
      bankCity: d.city || f.bankCity,
      bankState: d.state || f.bankState,
    }));
  }, [ifscLookup.state, ifscLookup.data]);

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onVerifyCompany() {
    const cin = form.cin.trim();
    if (!CIN_RE.test(cin)) {
      setMca({ state: 'invalid', data: null, error: { message: 'CIN must be 21 characters' } });
      return;
    }
    setMca({ state: 'loading', data: null, error: null });
    try {
      const data = await lookupCompany(cin);
      setMca({ state: data.status && data.status !== 'Active' ? 'inactive' : 'valid', data, error: null });
      if (data.companyName && !form.name.trim()) {
        setField('name', data.companyName);
      }
    } catch (err) {
      const state = err.status === 503 || err.data?.code === 'NOT_CONFIGURED' ? 'not-configured' : 'invalid';
      setMca({ state, data: err.data?.details || null, error: err });
    }
  }

  async function submit(e) {
    e.preventDefault();
    const next = validateFields(form, clientRules);
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setServerError('');
    try {
      if (!initial && !conflicts) {
        const result = await conflictCheck({ name: form.name });
        if (result.warning) {
          setConflicts(result.matches);
          setBusy(false);
          return;
        }
      }
      await onSave(form);
      onClose();
    } catch (err) {
      setServerError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const gstinHint =
    gstinLookup.state === 'valid' && gstinLookup.data?.legalName
      ? `Registered name: ${gstinLookup.data.legalName}`
      : gstinLookup.state === 'not-configured'
        ? gstinLookup.error?.message || 'Checksum only — live GSTIN status is not configured.'
        : gstinLookup.error?.message;

  const ifscHint =
    ifscLookup.state === 'valid'
      ? [ifscLookup.data?.bank, ifscLookup.data?.branch].filter(Boolean).join(' · ')
      : ifscLookup.error?.message;

  const mcaHint =
    mca.state === 'valid' && mca.data
      ? [mca.data.companyName, mca.data.status, mca.data.registeredOffice].filter(Boolean).join(' · ')
      : mca.error?.message;

  const udyamHint =
    udyamLookup.state === 'valid' && udyamLookup.data?.enterpriseName
      ? `${udyamLookup.data.enterpriseName}${udyamLookup.data.status ? ` · ${udyamLookup.data.status}` : ''}`
      : udyamLookup.error?.message;

  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit}>
        <FormField label="Name" error={errors.name}>
          <input className="text-input" value={form.name} onChange={(e) => setField('name', e.target.value)} />
        </FormField>
        {gstinLookup.state === 'valid' && gstinLookup.data?.legalName && gstinLookup.data.legalName !== form.name ? (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setField('name', gstinLookup.data.legalName)}
          >
            Use registered GSTIN name
          </button>
        ) : null}
        <FormField label="Phone" error={errors.phone}>
          <input className="text-input" value={form.phone} onChange={(e) => setField('phone', e.target.value)} />
        </FormField>
        <FormField label="Email" error={errors.email}>
          <input className="text-input" type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} />
        </FormField>
        <FormField label="Address">
          <input className="text-input" value={form.address} onChange={(e) => setField('address', e.target.value)} />
        </FormField>

        <FormField
          label="GSTIN"
          badge={<VerificationBadge state={gstinLookup.state} />}
          hint={gstinHint}
        >
          <input
            className="text-input"
            value={form.gstin}
            onChange={(e) => setField('gstin', e.target.value.toUpperCase())}
            placeholder="Optional — 15 characters"
            autoComplete="off"
          />
        </FormField>

        <FormField label="CIN" badge={<VerificationBadge state={mca.state} />} hint={mcaHint}>
          <div className="field-with-action">
            <input
              className="text-input"
              value={form.cin}
              onChange={(e) => {
                setField('cin', e.target.value.toUpperCase());
                setMca({ state: 'idle', data: null, error: null });
              }}
              placeholder="Optional — company CIN"
              autoComplete="off"
            />
            <button type="button" className="btn btn-ghost" onClick={onVerifyCompany} disabled={mca.state === 'loading'}>
              {mca.state === 'loading' ? 'Verifying…' : 'Verify company'}
            </button>
          </div>
        </FormField>

        <FormField
          label="Udyam (MSME)"
          badge={<VerificationBadge state={udyamLookup.state} />}
          hint={udyamHint}
        >
          <input
            className="text-input"
            value={form.udyamNumber}
            onChange={(e) => setField('udyamNumber', e.target.value.toUpperCase())}
            placeholder="Optional — UDYAM-XX-00-0000000"
            autoComplete="off"
          />
        </FormField>

        <FormField label="IFSC" badge={<VerificationBadge state={ifscLookup.state} />} hint={ifscHint}>
          <input
            className="text-input"
            value={form.ifsc}
            onChange={(e) => setField('ifsc', e.target.value.toUpperCase())}
            placeholder="Optional — bank IFSC"
            autoComplete="off"
          />
        </FormField>
        <FormField label="Bank">
          <input className="text-input" value={form.bankName} onChange={(e) => setField('bankName', e.target.value)} />
        </FormField>
        <FormField label="Branch">
          <input className="text-input" value={form.bankBranch} onChange={(e) => setField('bankBranch', e.target.value)} />
        </FormField>

        {conflicts?.length ? (
          <div className="conflict-warning" role="alert">
            <strong>Possible conflict of interest</strong>
            <p>Matching clients or parties were found. Confirm before you proceed.</p>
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
        <p className="caveat">GSTIN, CIN, Udyam, and IFSC are optional. The record saves even if a lookup is unconfigured or fails.</p>
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : conflicts ? 'Proceed anyway' : 'Save client'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
