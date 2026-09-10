import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { IconChevronRight } from '@tabler/icons-react';
import { getCitationFormats } from '../utils/citationFormat';
import { getSavedResearch } from '../services/researchService';

export default function CaseLinkedResearch({ caseId }) {
  const [folders, setFolders] = useState([]);
  const [openId, setOpenId] = useState('');

  useEffect(() => {
    if (!caseId) return undefined;
    let cancelled = false;
    getSavedResearch({ linkedCase: caseId })
      .then((rows) => {
        if (!cancelled) setFolders(rows || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [caseId]);

  if (!folders.length) {
    return (
      <p className="muted">
        No research folder is linked to this matter yet.{' '}
        <Link to="/research/saved">Create one</Link> and set the linked case, or save a search result into a new
        folder from here.
      </p>
    );
  }

  return (
    <div className="case-linked-research">
      <h3 className="panel-title">Linked research</h3>
      {folders.map((folder) => {
        const open = openId === folder._id;
        return (
          <div key={folder._id} className="filing-row">
            <button type="button" className="list-item clickable" onClick={() => setOpenId(open ? '' : folder._id)}>
              <div className="list-item-main">
                <div className="list-item-copy">
                  <div className="list-item-title">{folder.title}</div>
                  <div className="list-item-meta">
                    {folder.items.length} {folder.items.length === 1 ? 'item' : 'items'}
                  </div>
                </div>
              </div>
              <IconChevronRight size={16} className={`row-chevron${open ? ' open' : ''}`} />
            </button>
            {open ? (
              <div className="expand-block">
                {folder.items.map((item) => (
                  <article key={item._id} className="judgment-result">
                    <p className="judgment-result-title">{item.title}</p>
                    <p className="list-item-meta">{getCitationFormats(item)[0]?.value}</p>
                    {item.notes ? <p className="muted">{item.notes}</p> : null}
                  </article>
                ))}
                <Link className="btn btn-ghost" to="/research/saved">
                  Open saved research
                </Link>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
