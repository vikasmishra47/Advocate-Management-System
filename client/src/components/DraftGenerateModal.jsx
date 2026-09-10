import { useMemo, useState } from 'react';
import { IconFileText, IconGavel, IconHome, IconMail, IconSignature, IconWritingSign } from '@tabler/icons-react';
import Modal from './Modal';
import FormField from './FormField';
import TemplateCard from './TemplateCard';
import { LEGAL_TEMPLATES } from '../utils/constants';
import { useCases } from '../hooks/useCases';
import { useApp } from '../context/AppContext';
import { createDraft } from '../services/draftService';

const ICONS = {
  mail: IconMail,
  gavel: IconGavel,
  writing: IconWritingSign,
  signature: IconSignature,
  fileText: IconFileText,
  home: IconHome,
};

function caseLabel(item) {
  return `${item.client?.name || 'Client'} — ${item.caseNumber}`;
}

export default function DraftGenerateModal({ onClose }) {
  const { data: cases } = useCases();
  const { addToast, bumpData } = useApp();
  const [template, setTemplate] = useState(null);

  if (!template) {
    return (
      <Modal title="Generate draft" onClose={onClose} wide>
        <div className="card-grid">
          {LEGAL_TEMPLATES.map((tpl) => {
            const Icon = ICONS[tpl.icon] || IconFileText;
            return (
              <TemplateCard
                key={tpl.name}
                icon={<Icon size={18} />}
                title={tpl.name}
                subtitle={tpl.subtitle}
                onClick={() => setTemplate(tpl)}
              />
            );
          })}
        </div>
      </Modal>
    );
  }

  return (
    <TemplateForm
      template={template}
      cases={cases}
      onClose={onClose}
      onBack={() => setTemplate(null)}
      onCreated={() => {
        addToast('Draft generated', 'success');
        bumpData();
        onClose();
      }}
    />
  );
}

function TemplateForm({ template, cases, onClose, onBack, onCreated }) {
  const initial = useMemo(() => {
    const values = { linkedCase: '' };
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
      const fields = {};
      template.fields.forEach((f) => {
        fields[f.name] = form[f.name];
      });
      const headline = form.sender || form.accused || form.deponent || form.client || form.defendant || form.landlord || 'Untitled';
      await createDraft({
        title: `${template.name} — ${headline}`,
        type: 'template',
        templateName: template.name,
        linkedCase: form.linkedCase || undefined,
        fields,
      });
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
            {f.type === 'textarea' ? (
              <textarea
                className="textarea"
                required={f.required !== false}
                placeholder={f.placeholder}
                value={form[f.name]}
                onChange={(e) => setForm((s) => ({ ...s, [f.name]: e.target.value }))}
              />
            ) : (
              <input
                className="text-input"
                required={f.required !== false}
                placeholder={f.placeholder}
                value={form[f.name]}
                onChange={(e) => setForm((s) => ({ ...s, [f.name]: e.target.value }))}
              />
            )}
          </FormField>
        ))}
        <FormField label="Link to a case (optional)">
          <select className="select" value={form.linkedCase} onChange={(e) => setForm((s) => ({ ...s, linkedCase: e.target.value }))}>
            <option value="">No linked case</option>
            {(cases || []).map((c) => (
              <option key={c._id} value={c._id}>
                {caseLabel(c)}
              </option>
            ))}
          </select>
        </FormField>
        {error ? <p className="error-text">{error}</p> : null}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onBack} disabled={busy}>
            Back
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Generating…' : 'Generate'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
