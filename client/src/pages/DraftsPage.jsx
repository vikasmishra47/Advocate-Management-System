import { useMemo, useState } from 'react';
import {
  IconMail,
  IconGavel,
  IconWritingSign,
  IconSignature,
  IconFileText,
  IconHome,
  IconCheck,
  IconPencil,
  IconTrash,
} from '@tabler/icons-react';
import { motion } from 'framer-motion';
import Tabs from '../components/Tabs';
import TemplateCard from '../components/TemplateCard';
import Modal from '../components/Modal';
import FormField from '../components/FormField';
import StatusBadge from '../components/StatusBadge';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import ConfirmDialog from '../components/ConfirmDialog';
import Panel from '../components/Panel';
import ListItem from '../components/ListItem';
import { LEGAL_TEMPLATES } from '../utils/constants';
import { useDrafts } from '../hooks/useDrafts';
import { useCases } from '../hooks/useCases';
import { useApp } from '../context/AppContext';
import { createDraft, updateDraft, deleteDraft, generateAIDraft } from '../services/draftService';
import { formatDate } from '../utils/formatDate';
import { LAYOUT_TRANSITION } from '../utils/motion';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

const ICONS = {
  mail: IconMail,
  gavel: IconGavel,
  writing: IconWritingSign,
  signature: IconSignature,
  fileText: IconFileText,
  home: IconHome,
};

export default function DraftsPage() {
  const [tab, setTab] = useState('templates');
  const { data: drafts, isLoading, error } = useDrafts();
  const { data: cases } = useCases();
  const { addToast, bumpData } = useApp();
  const [template, setTemplate] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  return (
    <>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'templates', label: 'Template library' },
          { id: 'ai', label: 'AI-assisted draft' },
          { id: 'mine', label: 'My drafts' },
        ]}
      />
      {tab === 'templates' ? (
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
      ) : null}
      {tab === 'ai' ? (
        <AiPanel
          cases={cases}
          onCreated={() => {
            bumpData();
            setTab('mine');
          }}
        />
      ) : null}
      {tab === 'mine' ? (
        isLoading ? (
          <Spinner />
        ) : error ? (
          <p className="error-text">{error.message}</p>
        ) : (
          <MyDrafts
            drafts={drafts}
            onEdit={setEditing}
            onReview={async (d) => {
              try {
                await updateDraft(d._id, { status: 'Reviewed' });
                addToast('Marked as reviewed', 'success');
                bumpData();
              } catch (err) {
                addToast(err.message, 'error');
              }
            }}
            onDelete={setDeleting}
          />
        )
      ) : null}
      {template ? (
        <TemplateForm
          template={template}
          cases={cases}
          onClose={() => setTemplate(null)}
          onCreated={() => {
            bumpData();
            setTab('mine');
            setTemplate(null);
          }}
        />
      ) : null}
      {editing ? (
        <EditDraft
          draft={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            bumpData();
            setEditing(null);
          }}
        />
      ) : null}
      {deleting ? (
        <ConfirmDialog
          title="Delete draft"
          message={`Delete “${deleting.title}”?`}
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            try {
              await deleteDraft(deleting._id);
              addToast('Draft deleted', 'success');
              bumpData();
              setDeleting(null);
            } catch (err) {
              addToast(err.message, 'error');
            }
          }}
        />
      ) : null}
    </>
  );
}

function caseLabel(item) {
  const name = item.client?.name || 'Client';
  return `${name} — ${item.caseNumber}`;
}

function TemplateForm({ template, cases, onClose, onCreated }) {
  const { addToast } = useApp();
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
      addToast('Draft generated', 'success');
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

function AiPanel({ cases, onCreated }) {
  const { addToast } = useApp();
  const [facts, setFacts] = useState('');
  const [linkedCase, setLinkedCase] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await generateAIDraft({ facts, linkedCase: linkedCase || undefined });
      addToast('AI draft generated — review before filing', 'success');
      onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ai-panel">
      <form onSubmit={submit}>
        <FormField label="Link to a case — optional">
          <select className="select" value={linkedCase} onChange={(e) => setLinkedCase(e.target.value)}>
            <option value="">Link to a case — optional</option>
            {(cases || []).map((c) => (
              <option key={c._id} value={c._id}>
                {caseLabel(c)}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Facts">
          <textarea
            className="textarea"
            required
            placeholder="Record the facts the draft should rely on"
            value={facts}
            onChange={(e) => setFacts(e.target.value)}
          />
        </FormField>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Generating…' : 'Generate draft'}
        </button>
        <p className="caveat">AI draft should always be reviewed before filing.</p>
        {error ? <p className="error-text">{error}</p> : null}
      </form>
    </div>
  );
}

function MyDrafts({ drafts, onEdit, onReview, onDelete }) {
  if (!drafts?.length) return <EmptyState>No drafts yet. Generate one from a template or the AI assistant.</EmptyState>;
  return (
    <Panel icon={<IconFileText size={16} />} title="My drafts" layoutId="dash-stat-drafts">
      {drafts.map((d) => (
        <ListItem
          key={d._id}
          title={d.title}
          titleLayoutId={`draft-title-${d._id}`}
          meta={[d.linkedCase?.caseNumber || 'No linked case', `Edited ${formatDate(d.updatedAt)}`]}
          fields={[
            { label: 'Case', value: d.linkedCase?.caseNumber || 'No linked case' },
            { label: 'Edited', value: formatDate(d.updatedAt) },
          ]}
          onClick={() => onEdit(d)}
          trailing={<StatusBadge status={d.status} />}
          actions={
            <span className="row-actions">
              {d.status !== 'Reviewed' ? (
                <button type="button" className="icon-btn" title="Mark reviewed" onClick={(e) => { e.stopPropagation(); onReview(d); }}>
                  <IconCheck size={16} />
                </button>
              ) : null}
              <button type="button" className="icon-btn" title="Edit" onClick={(e) => { e.stopPropagation(); onEdit(d); }}>
                <IconPencil size={16} />
              </button>
              <button type="button" className="icon-btn" title="Delete" onClick={(e) => { e.stopPropagation(); onDelete(d); }}>
                <IconTrash size={16} />
              </button>
            </span>
          }
        />
      ))}
    </Panel>
  );
}

function EditDraft({ draft, onClose, onSaved }) {
  const { addToast } = useApp();
  const reduce = usePrefersReducedMotion();
  const [title, setTitle] = useState(draft.title);
  const [content, setContent] = useState(draft.content);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await updateDraft(draft._id, { title, content });
      addToast('Draft saved', 'success');
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      title={
        <motion.span layoutId={`draft-title-${draft._id}`} transition={reduce ? { duration: 0 } : LAYOUT_TRANSITION}>
          {draft.title}
        </motion.span>
      }
      onClose={onClose}
      wide
    >
      <form onSubmit={submit}>
        <FormField label="Draft name">
          <input className="text-input" required value={title} onChange={(e) => setTitle(e.target.value)} />
        </FormField>
        <FormField label="Content">
          <textarea className="textarea textarea-tall" required value={content} onChange={(e) => setContent(e.target.value)} />
        </FormField>
        {draft.type === 'ai-generated' ? <p className="caveat">Review before filing. This is not a substitute for counsel&apos;s judgment.</p> : null}
        {error ? <p className="error-text">{error}</p> : null}
        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
