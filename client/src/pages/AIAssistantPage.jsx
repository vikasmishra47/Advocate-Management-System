import { useEffect, useState } from 'react';
import {
  IconBrandWhatsapp,
  IconChecklist,
  IconCopy,
  IconFileText,
  IconMail,
  IconMessageCircle,
  IconSparkles,
} from '@tabler/icons-react';
import Tabs from '../components/Tabs';
import Panel from '../components/Panel';
import FormField from '../components/FormField';
import PrimaryButton from '../components/PrimaryButton';
import Spinner from '../components/Spinner';
import { useCases } from '../hooks/useCases';
import { useApp } from '../context/AppContext';
import {
  askCaseQuestion,
  draftClientUpdate,
  generateHearingPrep,
  getAIStatus,
  summarizeDocument,
} from '../services/aiService';

const AI_TABS = [
  { id: 'client-update', label: 'Client Update' },
  { id: 'summarize', label: 'Summarize' },
  { id: 'hearing-prep', label: 'Hearing Prep' },
  { id: 'ask', label: 'Ask AI' },
];

export default function AIAssistantPage() {
  const [tab, setTab] = useState('client-update');
  const [status, setStatus] = useState(null);
  const { data: cases } = useCases();
  const { addToast } = useApp();

  // Client Update state (WhatsApp / Email · English / Hinglish)
  const [updateCaseId, setUpdateCaseId] = useState('');
  const [updateClientName, setUpdateClientName] = useState('');
  const [updateOutcome, setUpdateOutcome] = useState('');
  const [updateChannel, setUpdateChannel] = useState('whatsapp');
  const [updateLanguage, setUpdateLanguage] = useState('hinglish');
  const [updateNextDate, setUpdateNextDate] = useState('');
  const [updateLoading, setUpdateLoading] = useState(false);
  const [updateResult, setUpdateResult] = useState(null);

  // Summarizer state
  const [sumTitle, setSumTitle] = useState('');
  const [sumText, setSumText] = useState('');
  const [sumLoading, setSumLoading] = useState(false);
  const [sumResult, setSumResult] = useState(null);

  // Hearing Prep state
  const [prepCaseId, setPrepCaseId] = useState('');
  const [prepCaseType, setPrepCaseType] = useState('Civil');
  const [prepDate, setPrepDate] = useState('');
  const [prepNotes, setPrepNotes] = useState('');
  const [prepSaveTasks, setPrepSaveTasks] = useState(false);
  const [prepLoading, setPrepLoading] = useState(false);
  const [prepResult, setPrepResult] = useState(null);

  // Case Q&A state
  const [question, setQuestion] = useState('');
  const [askLoading, setAskLoading] = useState(false);
  const [askResult, setAskResult] = useState(null);

  useEffect(() => {
    let active = true;
    getAIStatus()
      .then((res) => {
        if (active) setStatus(res);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const notify = (message, tone = 'success') => {
    if (typeof addToast === 'function') addToast(message, tone);
  };

  async function handleCopy(text) {
    try {
      await navigator.clipboard.writeText(text);
      notify('Copied to clipboard');
    } catch {
      notify('Unable to copy automatically — please copy manually.', 'error');
    }
  }

  async function handleClientUpdate(e) {
    e.preventDefault();
    if (!updateOutcome.trim()) {
      notify('Please enter the hearing outcome or update.', 'error');
      return;
    }
    setUpdateLoading(true);
    try {
      const res = await draftClientUpdate({
        caseId: updateCaseId || undefined,
        clientName: updateClientName || undefined,
        update: updateOutcome.trim(),
        channel: updateChannel,
        language: updateLanguage,
        nextHearingDate: updateNextDate || undefined,
      });
      setUpdateResult(res);
    } catch (err) {
      notify(err?.response?.data?.message || 'Failed to draft client update.', 'error');
    } finally {
      setUpdateLoading(false);
    }
  }

  async function handleSummarize(e) {
    e.preventDefault();
    if (!sumText.trim()) {
      notify('Please paste document or judgment text.', 'error');
      return;
    }
    setSumLoading(true);
    try {
      const res = await summarizeDocument({
        title: sumTitle.trim() || undefined,
        text: sumText.trim(),
      });
      setSumResult(res);
    } catch (err) {
      notify(err?.response?.data?.message || 'Failed to summarize document.', 'error');
    } finally {
      setSumLoading(false);
    }
  }

  async function handleHearingPrep(e) {
    e.preventDefault();
    setPrepLoading(true);
    try {
      const res = await generateHearingPrep({
        caseId: prepCaseId || undefined,
        caseType: prepCaseType,
        hearingDate: prepDate || undefined,
        notes: prepNotes.trim() || undefined,
        createTasks: prepSaveTasks && Boolean(prepCaseId),
      });
      setPrepResult(res);
      if (prepSaveTasks && prepCaseId && res?.data?.createdTasks?.length) {
        notify(`Saved ${res.data.createdTasks.length} tasks to case`);
      }
    } catch (err) {
      notify(err?.response?.data?.message || 'Failed to generate hearing checklist.', 'error');
    } finally {
      setPrepLoading(false);
    }
  }

  async function handleAsk(e) {
    e.preventDefault();
    if (!question.trim()) {
      notify('Please enter your question.', 'error');
      return;
    }
    setAskLoading(true);
    try {
      const res = await askCaseQuestion({ question: question.trim() });
      setAskResult(res);
    } catch (err) {
      notify(err?.response?.data?.message || 'Failed to answer question.', 'error');
    } finally {
      setAskLoading(false);
    }
  }

  const caseList = Array.isArray(cases) ? cases : [];
  const whatsappUrl = updateResult?.data?.message
    ? `https://wa.me/?text=${encodeURIComponent(updateResult.data.message)}`
    : '';
  const mailtoUrl = updateResult?.data?.message
    ? `mailto:?subject=${encodeURIComponent(updateResult.data.subject || 'Case Update')}&body=${encodeURIComponent(updateResult.data.message)}`
    : '';

  return (
    <div className="page-stack">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
            <IconSparkles size={22} /> AI Assistant
          </h1>
          <p className="muted" style={{ marginTop: 4 }}>
            Client updates (WhatsApp / Email · English / Hinglish), document summaries, hearing prep checklists, and case Q&amp;A.
          </p>
        </div>
        <span className={`ai-status-pill${status?.configured ? ' live' : ''}`}>
          <span className="ai-status-dot" aria-hidden="true" />
          {status?.configured ? `Gemini Live (${status.model})` : 'Free Fallback Mode (Add GEMINI_API_KEY for live AI)'}
        </span>
      </div>

      <Tabs tabs={AI_TABS} value={tab} onChange={setTab} />

      <div key={tab} className="page-transition">
      {tab === 'client-update' ? (
        <Panel title="Client Status Update Drafter (WhatsApp / Email)">
          <form onSubmit={handleClientUpdate} style={{ display: 'grid', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <FormField label="Case (Optional)" htmlFor="ai-update-case">
                <select
                  id="ai-update-case"
                  className="input"
                  value={updateCaseId}
                  onChange={(e) => setUpdateCaseId(e.target.value)}
                >
                  <option value="">General / no linked case</option>
                  {caseList.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.title} ({c.caseNumber})
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Client Name (if no case selected)" htmlFor="ai-update-client">
                <input
                  id="ai-update-client"
                  className="input"
                  placeholder="e.g. Ravi Kumar"
                  value={updateClientName}
                  onChange={(e) => setUpdateClientName(e.target.value)}
                />
              </FormField>

              <FormField label="Channel" htmlFor="ai-update-channel">
                <select
                  id="ai-update-channel"
                  className="input"
                  value={updateChannel}
                  onChange={(e) => setUpdateChannel(e.target.value)}
                >
                  <option value="whatsapp">WhatsApp</option>
                  <option value="email">Email</option>
                </select>
              </FormField>

              <FormField label="Language" htmlFor="ai-update-lang">
                <select
                  id="ai-update-lang"
                  className="input"
                  value={updateLanguage}
                  onChange={(e) => setUpdateLanguage(e.target.value)}
                >
                  <option value="hinglish">Hinglish</option>
                  <option value="english">English</option>
                </select>
              </FormField>

              <FormField label="Next Hearing Date (Optional)" htmlFor="ai-update-next">
                <input
                  id="ai-update-next"
                  type="date"
                  className="input"
                  value={updateNextDate}
                  onChange={(e) => setUpdateNextDate(e.target.value)}
                />
              </FormField>
            </div>

            <div className="ai-full-field">
              <FormField label="Hearing Outcome / Case Update" htmlFor="ai-update-outcome">
                <textarea
                  id="ai-update-outcome"
                  className="input"
                  rows={4}
                  placeholder="e.g. Arguments heard partly today. Court granted 2 weeks to file reply and listed matter for final hearing."
                  value={updateOutcome}
                  onChange={(e) => setUpdateOutcome(e.target.value)}
                />
              </FormField>
            </div>

            <div>
              <PrimaryButton type="submit" disabled={updateLoading}>
                {updateLoading ? <Spinner size={16} /> : <IconMessageCircle size={16} />} Draft Client Message
              </PrimaryButton>
            </div>
          </form>

          {updateResult?.data ? (
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border, rgba(255,255,255,0.12))' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8, flexWrap: 'wrap' }}>
                <strong>
                  {updateResult.data.channel === 'email' ? `Subject: ${updateResult.data.subject}` : 'WhatsApp Draft'}
                </strong>
                <span className="muted" style={{ fontSize: 12 }}>
                  Source: {updateResult.meta?.provider || 'fallback'}
                </span>
              </div>
              <pre
                style={{
                  whiteSpace: 'pre-wrap',
                  fontFamily: 'inherit',
                  background: 'rgba(255,255,255,0.04)',
                  padding: 14,
                  borderRadius: 10,
                  border: '1px solid var(--border, rgba(255,255,255,0.12))',
                }}
              >
                {updateResult.data.message}
              </pre>
              <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
                <button type="button" className="btn-secondary" onClick={() => handleCopy(updateResult.data.message)}>
                  <IconCopy size={15} /> Copy Message
                </button>
                <a className="btn-secondary" href={whatsappUrl} target="_blank" rel="noreferrer">
                  <IconBrandWhatsapp size={15} /> Open in WhatsApp
                </a>
                <a className="btn-secondary" href={mailtoUrl}>
                  <IconMail size={15} /> Open in Email
                </a>
              </div>
              <p className="muted" style={{ fontSize: 12, marginTop: 10 }}>{updateResult.data.disclaimer}</p>
            </div>
          ) : null}
        </Panel>
      ) : null}

      {tab === 'summarize' ? (
        <Panel title="Document / Judgment Summarizer">
          <form onSubmit={handleSummarize} style={{ display: 'grid', gap: 14 }}>
            <FormField label="Document Title (Optional)" htmlFor="ai-sum-title">
              <input
                id="ai-sum-title"
                className="input"
                placeholder="e.g. Legal Notice / Bail Order / FIR"
                value={sumTitle}
                onChange={(e) => setSumTitle(e.target.value)}
              />
            </FormField>
            <FormField label="Paste Legal Text" htmlFor="ai-sum-text">
              <textarea
                id="ai-sum-text"
                className="input"
                rows={7}
                placeholder="Paste notice, FIR, order sheet, or judgment excerpt here..."
                value={sumText}
                onChange={(e) => setSumText(e.target.value)}
              />
            </FormField>
            <div>
              <PrimaryButton type="submit" disabled={sumLoading}>
                {sumLoading ? <Spinner size={16} /> : <IconFileText size={16} />} Summarize
              </PrimaryButton>
            </div>
          </form>

          {sumResult?.data ? (
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border, rgba(255,255,255,0.12))', display: 'grid', gap: 12 }}>
              <div className="muted" style={{ fontSize: 12 }}>Source: {sumResult.meta?.provider || 'fallback'}</div>
              <div>
                <strong>Key Points</strong>
                <ul>{sumResult.data.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>
              </div>
              {sumResult.data.keyDates?.length ? (
                <div><strong>Key Dates:</strong> {sumResult.data.keyDates.join(', ')}</div>
              ) : null}
              {sumResult.data.sections?.length ? (
                <div><strong>Sections / References:</strong> {sumResult.data.sections.join(', ')}</div>
              ) : null}
              {sumResult.data.parties?.length ? (
                <div><strong>Parties:</strong> {sumResult.data.parties.join(', ')}</div>
              ) : null}
              {sumResult.data.actionItems?.length ? (
                <div>
                  <strong>Action Items</strong>
                  <ul>{sumResult.data.actionItems.map((a, i) => <li key={i}>{a}</li>)}</ul>
                </div>
              ) : null}
              <p className="muted" style={{ fontSize: 12 }}>{sumResult.data.disclaimer}</p>
            </div>
          ) : null}
        </Panel>
      ) : null}

      {tab === 'hearing-prep' ? (
        <Panel title="Auto Hearing Prep & Task Checklist">
          <form onSubmit={handleHearingPrep} style={{ display: 'grid', gap: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <FormField label="Link Case (Optional)" htmlFor="ai-prep-case">
                <select
                  id="ai-prep-case"
                  className="input"
                  value={prepCaseId}
                  onChange={(e) => setPrepCaseId(e.target.value)}
                >
                  <option value="">Standalone checklist</option>
                  {caseList.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.title} ({c.caseNumber})
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField label="Case Type" htmlFor="ai-prep-type">
                <select
                  id="ai-prep-type"
                  className="input"
                  value={prepCaseType}
                  onChange={(e) => setPrepCaseType(e.target.value)}
                >
                  <option value="Civil">Civil</option>
                  <option value="Criminal">Criminal</option>
                  <option value="Family">Family</option>
                  <option value="Commercial">Commercial</option>
                  <option value="Tax">Tax</option>
                </select>
              </FormField>

              <FormField label="Hearing Date" htmlFor="ai-prep-date">
                <input
                  id="ai-prep-date"
                  type="date"
                  className="input"
                  value={prepDate}
                  onChange={(e) => setPrepDate(e.target.value)}
                />
              </FormField>
            </div>

            <FormField label="Notes (Optional)" htmlFor="ai-prep-notes">
              <textarea
                id="ai-prep-notes"
                className="input"
                rows={3}
                placeholder="Any specific stage, witness, reply, or documents needed..."
                value={prepNotes}
                onChange={(e) => setPrepNotes(e.target.value)}
              />
            </FormField>

            {prepCaseId ? (
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={prepSaveTasks}
                  onChange={(e) => setPrepSaveTasks(e.target.checked)}
                />
                <span>Also save generated checklist directly into Case Tasks</span>
              </label>
            ) : null}

            <div>
              <PrimaryButton type="submit" disabled={prepLoading}>
                {prepLoading ? <Spinner size={16} /> : <IconChecklist size={16} />} Generate Checklist
              </PrimaryButton>
            </div>
          </form>

          {prepResult?.data ? (
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border, rgba(255,255,255,0.12))' }}>
              <p style={{ marginTop: 0 }}><strong>{prepResult.data.summary}</strong></p>
              <ul>
                {prepResult.data.tasks.map((t, i) => (
                  <li key={i}>
                    {t.label}
                    {t.dueDate ? ` — due ${new Date(t.dueDate).toLocaleDateString('en-IN')}` : ''}
                  </li>
                ))}
              </ul>
              {prepResult.data.createdTasks?.length ? (
                <p style={{ color: '#4ade80', fontSize: 13 }}>
                  Saved {prepResult.data.createdTasks.length} tasks to the selected case.
                </p>
              ) : null}
              <p className="muted" style={{ fontSize: 12 }}>{prepResult.data.disclaimer}</p>
            </div>
          ) : null}
        </Panel>
      ) : null}

      {tab === 'ask' ? (
        <Panel title="Ask AI (Search Cases, Hearings & Drafts)">
          <form onSubmit={handleAsk} style={{ display: 'grid', gap: 14 }}>
            <FormField label="Your Question" htmlFor="ai-ask-question">
              <input
                id="ai-ask-question"
                className="input"
                placeholder="e.g. Pending bail matters ya next hearing kab hai?"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
            </FormField>
            <div>
              <PrimaryButton type="submit" disabled={askLoading}>
                {askLoading ? <Spinner size={16} /> : <IconSparkles size={16} />} Ask Workspace AI
              </PrimaryButton>
            </div>
          </form>

          {askResult?.data ? (
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border, rgba(255,255,255,0.12))' }}>
              <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>
                Source: {askResult.meta?.provider || 'fallback'}
              </div>
              <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', margin: 0 }}>
                {askResult.data.answer}
              </pre>
              {askResult.data.references?.length ? (
                <div style={{ marginTop: 12 }}>
                  <strong>Matched Records:</strong>
                  <ul>
                    {askResult.data.references.map((r) => (
                      <li key={`${r.type}-${r.id}`}>[{r.type}] {r.title}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <p className="muted" style={{ fontSize: 12 }}>{askResult.data.disclaimer}</p>
            </div>
          ) : null}
        </Panel>
      ) : null}
      </div>
    </div>
  );
}
