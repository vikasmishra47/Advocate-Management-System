import { useEffect, useState, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { IconCopy, IconDownload, IconExternalLink, IconLayoutSidebarRightCollapse, IconLayoutSidebarRightExpand } from '@tabler/icons-react';
import Modal from './Modal';
import Spinner from './Spinner';
import Tabs from './Tabs';
import { downloadBlob, fetchJudgmentDocument } from '../services/judgmentSearchService';
import { getAnnotations, getCitedBy, getCites, getResearchStatus, saveAnnotations } from '../services/researchService';
import { copyText, getCitationFormats } from '../utils/citationFormat';
import { useApp } from '../context/AppContext';
import { useBreakpoint } from '../hooks/useBreakpoint';

const PdfJudgmentReader = lazy(() => import('./PdfJudgmentReader'));

function documentKey(result) {
  return result.directPdfUrl || result.pdfUrl || result.sourceUrl || result.title;
}

function CitatorList({ rows }) {
  if (!rows?.length) return <p className="muted">None returned by the provider.</p>;
  return (
    <ul className="research-citator-list">
      {rows.map((row, i) => (
        <li key={row.providerCaseId || row.pdfUrl || `${row.title}-${i}`}>
          <p className="list-item-title">{row.title}</p>
          <p className="list-item-meta">{[row.court, row.date, row.citation].filter(Boolean).join(' Â· ')}</p>
        </li>
      ))}
    </ul>
  );
}

export default function JudgmentViewerModal({ result, onClose }) {
  const { addToast } = useApp();
  const { isMobile } = useBreakpoint();
  const [blobUrl, setBlobUrl] = useState('');
  const [blob, setBlob] = useState(null);
  const [error, setError] = useState('');
  const [fallbackUrl, setFallbackUrl] = useState(result.fallbackUrl || result.pdfUrl);
  const [busy, setBusy] = useState(true);
  const [sidebar, setSidebar] = useState(true);
  const [readerTab, setReaderTab] = useState('document');
  const [highlights, setHighlights] = useState([]);
  const [research, setResearch] = useState(null);
  const [cites, setCites] = useState(null);
  const [citedBy, setCitedBy] = useState(null);
  const [citatorError, setCitatorError] = useState('');

  const filename = `${(result.title || 'judgment').replace(/[<>:"/\\|?*]+/g, ' ').trim().slice(0, 80) || 'judgment'}.pdf`;
  const originalUrl = result.fallbackUrl || result.pdfUrl || result.directPdfUrl;
  const key = documentKey(result);
  const formats = getCitationFormats(result);
  const acts = Array.isArray(result.actsCited) ? result.actsCited.filter(Boolean) : [];

  useEffect(() => {
    let cancelled = false;
    let objectUrl = '';
    setBusy(true);
    setError('');
    fetchJudgmentDocument(result.directPdfUrl, result.court, { filename: result.title })
      .then((file) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(file);
        setBlob(file);
        setBlobUrl(objectUrl);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message || 'Could not load the judgment PDF');
        setFallbackUrl(err.fallbackUrl || originalUrl);
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [result.directPdfUrl, result.court, result.title, originalUrl]);

  useEffect(() => {
    let cancelled = false;
    getAnnotations(key)
      .then((doc) => {
        if (!cancelled) setHighlights(doc.highlights || []);
      })
      .catch(() => {});
    getResearchStatus()
      .then((info) => {
        if (!cancelled) setResearch(info);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [key]);

  useEffect(() => {
    if (!research?.configured || !result.providerCaseId) {
      setCites(null);
      setCitedBy(null);
      return undefined;
    }
    let cancelled = false;
    Promise.all([getCites(result.providerCaseId), getCitedBy(result.providerCaseId)])
      .then(([out, later]) => {
        if (cancelled) return;
        setCites(out || []);
        setCitedBy(later || []);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err.notConfigured) {
          setResearch((s) => (s ? { ...s, configured: false } : s));
        } else {
          setCitatorError(err.message);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [research?.configured, result.providerCaseId]);

  async function persist(next) {
    setHighlights(next);
    try {
      const saved = await saveAnnotations(key, next);
      setHighlights(saved.highlights || next);
    } catch (err) {
      addToast(err.message || 'Could not save highlight', 'error');
    }
  }

  function download() {
    if (blob) downloadBlob(blob, filename);
  }

  async function copyFormat(value) {
    try {
      await copyText(value);
      addToast('Citation copied', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  }

  const citatorGate = !research?.configured;
  const showDocument = !isMobile || readerTab === 'document';
  const showDetails = isMobile ? readerTab === 'details' : sidebar;

  const details = (
          <aside className="research-reader-side">
            <section>
              <h3>Citation</h3>
              {formats.map((fmt) => (
                <div key={fmt.id} className="research-cite-row">
                  <div>
                    <span className="muted">{fmt.label}</span>
                    <p>{fmt.value}</p>
                  </div>
                  <button type="button" className="btn btn-ghost" onClick={() => copyFormat(fmt.value)}>
                    <IconCopy size={14} /> Copy
                  </button>
                </div>
              ))}
            </section>
            <section>
              <h3>Acts & sections referred</h3>
              {acts.length ? (
                <ul className="research-act-list">
                  {acts.map((tag) => (
                    <li key={tag}>
                      <Link to={`/research/statutes?q=${encodeURIComponent(tag)}`}>{tag}</Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">
                  {citatorGate
                    ? 'Automatic act tagging needs a research data subscription. Add tags when you save the case, or browse the curated statute list.'
                    : 'The provider did not return acts for this judgment.'}
                </p>
              )}
              <Link className="btn btn-ghost" to="/research/statutes">
                Open statute browser
              </Link>
            </section>
            <section>
              <h3>Citator</h3>
              {citatorGate ? (
                <div className="research-gated">
                  <p>Available with a research data subscription</p>
                  <p className="muted">
                    Later cases citing this judgment, and cases this judgment cites, come from a licensed citator
                    â€” not from the court PDF.
                  </p>
                </div>
              ) : (
                <>
                  {citatorError ? <p className="error-text">{citatorError}</p> : null}
                  {!result.providerCaseId ? (
                    <p className="muted">This result has no provider case id, so the citator cannot be queried.</p>
                  ) : (
                    <>
                      <h4>Cases this judgment cites</h4>
                      <CitatorList rows={cites} />
                      <h4>Later cases citing this judgment</h4>
                      <CitatorList rows={citedBy} />
                    </>
                  )}
                </>
              )}
            </section>
            <section>
              <h3>Personal annotations</h3>
              {highlights.length ? (
                <ul className="research-annotation-list">
                  {highlights.map((h) => (
                    <li key={h._id || `${h.pageNumber}-${h.text}`}>
                      <span className={`research-hl-swatch research-hl-${h.color || 'gold'}`} />
                      <div>
                        <p className="muted">Page {h.pageNumber}</p>
                        <p>{h.note || h.text}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">Select text in the judgment to highlight it. Notes stay on this device account.</p>
              )}
            </section>
          </aside>
  );

  return (
    <Modal title={result.title || 'Judgment'} onClose={onClose} size="reader">
      <p className="judgment-attribution">
        Source: {result.court || 'Court'} â€” official judgment portal
      </p>
      <div className="judgment-viewer-toolbar">
        <button type="button" className="btn btn-primary" onClick={download} disabled={!blob}>
          <IconDownload size={16} /> Download PDF
        </button>
        {originalUrl ? (
          <a className="btn btn-ghost" href={originalUrl} target="_blank" rel="noreferrer">
            Open original <IconExternalLink size={14} />
          </a>
        ) : null}
        {isMobile ? null : (
          <button type="button" className="btn btn-ghost" onClick={() => setSidebar((v) => !v)}>
            {sidebar ? <IconLayoutSidebarRightCollapse size={16} /> : <IconLayoutSidebarRightExpand size={16} />}
            {sidebar ? 'Hide metadata' : 'Show metadata'}
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Close
        </button>
      </div>
      {isMobile ? (
        <Tabs
          value={readerTab}
          onChange={setReaderTab}
          tabs={[
            { id: 'document', label: 'Document' },
            { id: 'details', label: 'Details' },
          ]}
        />
      ) : null}
      {busy ? <Spinner /> : null}
      {error ? (
        <div className="judgment-viewer-fallback">
          <p className="error-text">{error}</p>
          {fallbackUrl ? (
            <a className="btn btn-primary" href={fallbackUrl} target="_blank" rel="noreferrer">
              Open on court portal <IconExternalLink size={14} />
            </a>
          ) : null}
        </div>
      ) : null}
      <div className={`research-reader${showDetails && showDocument ? '' : ' is-collapsed'}${isMobile ? ' is-tabbed' : ''}`}>
        {showDocument ? (
        <div className="research-reader-main">
          {blob ? (
            <Suspense fallback={<Spinner />}>
              <PdfJudgmentReader
                blob={blob}
                highlights={highlights}
                onAddHighlight={(h) => persist([...highlights, h])}
                onRemoveHighlight={(h) =>
                  persist(highlights.filter((row) => (row._id && h._id ? row._id !== h._id : row !== h)))
                }
              />
            </Suspense>
          ) : blobUrl ? (
            <iframe title="Judgment PDF" className="judgment-viewer-frame" src={blobUrl} />
          ) : null}
        </div>
        ) : null}
        {showDetails ? details : null}
      </div>
    </Modal>
  );
}
