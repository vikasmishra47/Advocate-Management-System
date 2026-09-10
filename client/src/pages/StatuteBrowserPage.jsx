import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { IconChevronRight } from '@tabler/icons-react';
import ResearchNav from '../components/ResearchNav';
import FormField from '../components/FormField';
import Spinner from '../components/Spinner';
import EmptyState from '../components/EmptyState';
import { getStatutes } from '../services/researchService';

function groupByAct(rows) {
  const map = new Map();
  (rows || []).forEach((row) => {
    const key = row.actName || 'Other';
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(row);
  });
  return [...map.entries()];
}

export default function StatuteBrowserPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState(true);
  const [openId, setOpenId] = useState('');
  const [filter, setFilter] = useState(q);

  useEffect(() => {
    let cancelled = false;
    getStatutes()
      .then((data) => {
        if (!cancelled) setRows(data || []);
      })
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setFilter(q);
  }, [q]);

  const grouped = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    const filtered = needle
      ? rows.filter((row) =>
          [row.actName, row.sectionNumber, row.sectionTitle, row.sectionText]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(needle)
        )
      : rows;
    return groupByAct(filtered);
  }, [rows, filter]);

  return (
    <>
      <div className="section-header">
        <h2 className="section-title">Statute browser</h2>
      </div>
      <ResearchNav />
      <p className="caveat">
        A small, manually curated set of sections that come up in this firm’s matters — not a complete bare-act
        database. Related case law is linked by hand (or filled in automatically once a research subscription is
        configured).
      </p>
      <FormField label="Filter">
        <input
          className="text-input"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setParams(e.target.value ? { q: e.target.value } : {}, { replace: true });
          }}
          placeholder="Act, section, or keyword — e.g. 138, HMA, Order VII"
        />
      </FormField>
      {busy ? <Spinner /> : null}
      {!busy && !grouped.length ? <EmptyState>No matching sections in the curated set.</EmptyState> : null}
      {grouped.map(([act, sections]) => (
        <section key={act} className="statute-act">
          <h3 className="statute-act-title">{act}</h3>
          {sections.map((row) => {
            const open = openId === row._id;
            return (
              <div key={row._id} className="filing-row">
                <button type="button" className="list-item clickable" onClick={() => setOpenId(open ? '' : row._id)}>
                  <div className="list-item-main">
                    <div className="list-item-copy">
                      <div className="list-item-title">
                        s. {row.sectionNumber}
                        {row.sectionTitle ? ` — ${row.sectionTitle}` : ''}
                      </div>
                      <div className="list-item-meta">
                        {row.relatedCaseIds?.length
                          ? `${row.relatedCaseIds.length} linked ${row.relatedCaseIds.length === 1 ? 'matter' : 'matters'}`
                          : 'No linked matters yet'}
                      </div>
                    </div>
                  </div>
                  <IconChevronRight size={16} className={`row-chevron${open ? ' open' : ''}`} />
                </button>
                {open ? (
                  <div className="expand-block">
                    <p className="statute-text">{row.sectionText}</p>
                    {row.relatedCaseIds?.length ? (
                      <ul className="statute-related">
                        {row.relatedCaseIds.map((c) => (
                          <li key={c._id || c}>
                            <span className="list-item-title">{c.caseNumber}</span>
                            <span className="list-item-meta">
                              {' '}
                              {c.title} · {c.court}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="muted">No firm matters linked to this section yet.</p>
                    )}
                    <Link className="btn btn-ghost" to={`/research?q=${encodeURIComponent(`${act} ${row.sectionNumber}`)}`}>
                      Search judgments for this section
                    </Link>
                  </div>
                ) : null}
              </div>
            );
          })}
        </section>
      ))}
    </>
  );
}
