import { useEffect, useState } from 'react';
import { IconChevronRight, IconCopy, IconDownload, IconExternalLink } from '@tabler/icons-react';
import FormField from './FormField';
import Spinner from './Spinner';
import JudgmentViewerModal from './JudgmentViewerModal';
import SaveToResearchPicker from './SaveToResearchPicker';
import { COURTS, RESEARCH_CASE_TYPES } from '../utils/constants';
import { copyText, getCitationFormats } from '../utils/citationFormat';
import { highlightQuery } from '../utils/highlightQuery';
import { downloadBlob, fetchJudgmentDocument, searchJudgments } from '../services/judgmentSearchService';
import { getResearchStatus, getSearchHistory } from '../services/researchService';
import { useApp } from '../context/AppContext';

function filenameFrom(row) {
  const base = String(row.title || 'judgment')
    .replace(/[<>:"/\\|?*]+/g, ' ')
    .trim()
    .slice(0, 80);
  return `${base || 'judgment'}.pdf`;
}

function emptyFilters(court = '') {
  return {
    courts: court ? [court] : [],
    dateFrom: '',
    dateTo: '',
    judge: '',
    acts: [],
    party: '',
    caseType: '',
  };
}

function filtersFromHistory(row) {
  const f = row.filters || {};
  return {
    courts: Array.isArray(f.courts) ? f.courts : f.court ? [f.court] : [],
    dateFrom: f.dateFrom || '',
    dateTo: f.dateTo || '',
    judge: f.judge || '',
    acts: Array.isArray(f.actsCited) ? f.actsCited : f.actsCited ? [f.actsCited] : [],
    party: f.party || '',
    caseType: f.caseType || '',
  };
}

function resultKey(row, index) {
  return `${row.providerCaseId || row.court || 'row'}-${row.pdfUrl || row.sourceUrl || index}`;
}

export default function JudgmentSearchPanel({
  initialQuery = '',
  initialCourt = '',
  linkedCaseId,
  showHistory = false,
}) {
  const { addToast } = useApp();
  const [query, setQuery] = useState(initialQuery);
  const [filters, setFilters] = useState(() => emptyFilters(initialCourt));
  const [actDraft, setActDraft] = useState('');
  const [advanced, setAdvanced] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState([]);
  const [researchConfigured, setResearchConfigured] = useState(false);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [viewer, setViewer] = useState(null);
  const [saveFor, setSaveFor] = useState(null);
  const [downloadKey, setDownloadKey] = useState('');

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (initialCourt) {
      setFilters((s) => ({ ...s, courts: s.courts.length ? s.courts : [initialCourt] }));
    }
  }, [initialCourt]);

  useEffect(() => {
    let cancelled = false;
    getResearchStatus()
      .then((info) => {
        if (!cancelled) setResearchConfigured(Boolean(info?.configured));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!showHistory) return undefined;
    let cancelled = false;
    getSearchHistory()
      .then((rows) => {
        if (!cancelled) setHistory(rows || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [showHistory, result]);

  function toggleCourt(court) {
    setFilters((s) => {
      const has = s.courts.includes(court);
      return { ...s, courts: has ? s.courts.filter((c) => c !== court) : [...s.courts, court] };
    });
  }

  function addAct(value) {
    const tag = String(value || '').trim();
    if (!tag) return;
    setFilters((s) => (s.acts.includes(tag) ? s : { ...s, acts: [...s.acts, tag] }));
    setActDraft('');
  }

  async function runSearch(nextQuery, nextFilters) {
    const q = (nextQuery ?? query).trim();
    if (!q) return;
    const f = nextFilters || filters;
    setBusy(true);
    setError('');
    try {
      const data = await searchJudgments({
        q,
        courts: f.courts,
        dateFrom: f.dateFrom,
        dateTo: f.dateTo,
        judge: f.judge,
        actsCited: f.acts,
        party: f.party,
        caseType: f.caseType,
      });
      setResult(data);
      setResearchConfigured(Boolean(data.research?.configured));
    } catch (err) {
      setError(err.message);
      setResult(null);
    } finally {
      setBusy(false);
    }
  }

  function submit(e) {
    e.preventDefault();
    runSearch();
  }

  function rerun(row) {
    const nextFilters = filtersFromHistory(row);
    setQuery(row.query);
    setFilters(nextFilters);
    runSearch(row.query, nextFilters);
  }

  async function downloadRow(row) {
    setDownloadKey(`${row.court}-${row.directPdfUrl}`);
    setError('');
    try {
      const blob = await fetchJudgmentDocument(row.directPdfUrl, row.court, { filename: row.title });
      downloadBlob(blob, filenameFrom(row));
    } catch (err) {
      const fallback = err.fallbackUrl || row.fallbackUrl || row.pdfUrl;
      if (fallback) window.open(fallback, '_blank', 'noopener,noreferrer');
      setError(err.message || 'Could not download the judgment PDF');
    } finally {
      setDownloadKey('');
    }
  }

  async function copyCitation(row) {
    try {
      const [first] = getCitationFormats(row);
      await copyText(first?.value);
      addToast('Citation copied', 'success');
    } catch (err) {
      addToast(err.message || 'Could not copy citation', 'error');
    }
  }

  const licensedHits = (result?.results || []).filter((row) => row.kind === 'licensed-research' || row.headnote);

  return (
    <div className="judgment-search research-search">
      {showHistory ? (
        <div className="research-history">
          <button type="button" className="research-toggle" onClick={() => setHistoryOpen((v) => !v)}>
            <IconChevronRight size={16} className={`row-chevron${historyOpen ? ' open' : ''}`} />
            Recent searches
          </button>
          {historyOpen ? (
            <div className="expand-block">
              {history.length ? (
                <ul className="research-history-list">
                  {history.map((row) => (
                    <li key={row._id}>
                      <button type="button" className="btn btn-ghost" onClick={() => rerun(row)}>
                        {row.query}
                        {row.filters?.courts?.length ? (
                          <span className="muted"> · {row.filters.courts.join(', ')}</span>
                        ) : null}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">Searches you run will appear here.</p>
              )}
            </div>
          ) : null}
        </div>
      ) : null}

      <form className="research-search-form" onSubmit={submit}>
        <FormField label="Case name, citation, or keywords">
          <input
            className="text-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. Kesavananda Bharati, (1973) 4 SCC 225"
          />
        </FormField>
        <button type="submit" className="btn btn-primary" disabled={busy || !query.trim()}>
          {busy ? 'Searching…' : 'Search'}
        </button>
      </form>

      <button type="button" className="research-toggle" onClick={() => setAdvanced((v) => !v)}>
        <IconChevronRight size={16} className={`row-chevron${advanced ? ' open' : ''}`} />
        Advanced filters
      </button>
      {advanced ? (
        <div className="expand-block research-filters">
          <FormField label="Courts">
            <div className="research-court-grid">
              {COURTS.map((c) => (
                <label key={c} className="research-check">
                  <input type="checkbox" checked={filters.courts.includes(c)} onChange={() => toggleCourt(c)} />
                  {c}
                </label>
              ))}
            </div>
          </FormField>
          <div className="research-filter-row">
            <FormField label="From">
              <input
                className="text-input"
                type="date"
                value={filters.dateFrom}
                onChange={(e) => setFilters((s) => ({ ...s, dateFrom: e.target.value }))}
              />
            </FormField>
            <FormField label="To">
              <input
                className="text-input"
                type="date"
                value={filters.dateTo}
                onChange={(e) => setFilters((s) => ({ ...s, dateTo: e.target.value }))}
              />
            </FormField>
            <FormField label="Judge / bench">
              <input
                className="text-input"
                value={filters.judge}
                onChange={(e) => setFilters((s) => ({ ...s, judge: e.target.value }))}
                placeholder="e.g. Chandrachud"
              />
            </FormField>
          </div>
          <div className="research-filter-row">
            <FormField label="Party name">
              <input
                className="text-input"
                value={filters.party}
                onChange={(e) => setFilters((s) => ({ ...s, party: e.target.value }))}
              />
            </FormField>
            <FormField label="Case type">
              <select
                className="select"
                value={filters.caseType}
                onChange={(e) => setFilters((s) => ({ ...s, caseType: e.target.value }))}
              >
                <option value="">Any</option>
                {RESEARCH_CASE_TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </FormField>
          </div>
          <FormField
            label="Acts & sections referred"
            hint="Press Enter to add a tag, e.g. IPC 302 or CPC Order VII Rule 11"
          >
            <div className="research-tags">
              {filters.acts.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className="research-tag"
                  onClick={() => setFilters((s) => ({ ...s, acts: s.acts.filter((a) => a !== tag) }))}
                >
                  {tag} ×
                </button>
              ))}
              <input
                className="text-input"
                value={actDraft}
                onChange={(e) => setActDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault();
                    addAct(actDraft.replace(/,+$/, ''));
                  }
                }}
                placeholder="IPC 302"
              />
            </div>
          </FormField>
          {!researchConfigured ? (
            <p className="caveat research-tier-note">
              Enhanced search available with a research subscription — date range, judge, party, and act filters
              become a structured query only after a licensed provider is configured. Until then, court selection
              narrows official portal links; other fields are passed through as extra keywords where the court
              search accepts them.
            </p>
          ) : null}
        </div>
      ) : null}

      {error ? <p className="error-text">{error}</p> : null}
      {busy && !result ? <Spinner /> : null}
      {result ? (
        <div className="judgment-results">
          <p className="caveat">{result.disclaimer}</p>
          {result.research && !result.research.configured ? (
            <p className="caveat">{result.research.message}</p>
          ) : null}
          {result.commercial && !result.commercial.configured && result.commercial.message && result.research?.configured ? (
            <p className="caveat">{result.commercial.message}</p>
          ) : null}
          {result.results?.length ? (
            result.results.map((row, index) => {
              const tags = Array.isArray(row.actsCited) ? row.actsCited.filter(Boolean) : [];
              const headnote = researchConfigured && row.headnote ? row.headnote : '';
              const formats = getCitationFormats(row);
              return (
                <article key={resultKey(row, index)} className="judgment-result research-result-card">
                  <p className="judgment-result-title">{row.title}</p>
                  <p className="research-neutral-cite">{formats[0]?.value}</p>
                  {headnote ? <p className="research-headnote">{highlightQuery(headnote, query)}</p> : null}
                  {tags.length ? (
                    <div className="research-tags">
                      {tags.map((tag) => (
                        <span key={tag} className="research-tag is-static">
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  <p className="judgment-attribution">{row.attribution || `Source: ${row.court || 'Court'}`}</p>
                  {row.note ? <p className="caveat">{row.note}</p> : null}
                  <div className="judgment-result-actions">
                    {row.inAppViewable && row.directPdfUrl ? (
                      <>
                        <button type="button" className="btn btn-primary" onClick={() => setViewer(row)}>
                          View
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          onClick={() => downloadRow(row)}
                          disabled={downloadKey === `${row.court}-${row.directPdfUrl}`}
                        >
                          <IconDownload size={16} />
                          {downloadKey === `${row.court}-${row.directPdfUrl}` ? 'Downloading…' : 'Download PDF'}
                        </button>
                      </>
                    ) : row.pdfUrl ? (
                      <a className="btn btn-primary" href={row.pdfUrl} target="_blank" rel="noreferrer">
                        View <IconExternalLink size={14} />
                      </a>
                    ) : null}
                    <button type="button" className="btn btn-ghost" onClick={() => setSaveFor(row)}>
                      Save to research
                    </button>
                    <button type="button" className="btn btn-ghost" onClick={() => copyCitation(row)}>
                      <IconCopy size={14} /> Copy citation
                    </button>
                    {row.fallbackUrl || row.pdfUrl ? (
                      <a className="btn btn-ghost" href={row.fallbackUrl || row.pdfUrl} target="_blank" rel="noreferrer">
                        Open original <IconExternalLink size={14} />
                      </a>
                    ) : null}
                  </div>
                  {saveFor === row ? (
                    <SaveToResearchPicker
                      result={row}
                      linkedCaseId={linkedCaseId}
                      onClose={() => setSaveFor(null)}
                      onSaved={(msg) => addToast(msg, 'success')}
                    />
                  ) : null}
                </article>
              );
            })
          ) : (
            <p className="muted">No official portals are configured for this court yet.</p>
          )}
          {researchConfigured && !licensedHits.length ? (
            <p className="muted">The licensed provider returned no structured hits for this query.</p>
          ) : null}
        </div>
      ) : null}
      {viewer ? <JudgmentViewerModal result={viewer} onClose={() => setViewer(null)} /> : null}
    </div>
  );
}
