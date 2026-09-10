import { useEffect, useState } from 'react';
import { createSavedResearch, getSavedResearch, addSavedResearchItem, itemFromResult } from '../services/researchService';

export default function SaveToResearchPicker({ result, linkedCaseId, onClose, onSaved }) {
  const [folders, setFolders] = useState([]);
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    getSavedResearch()
      .then((rows) => {
        if (!cancelled) setFolders(rows || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function addTo(id) {
    setBusy(true);
    setError('');
    try {
      await addSavedResearchItem(id, itemFromResult(result));
      onSaved?.('Saved to research');
      onClose?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function createNew(e) {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    setError('');
    try {
      const folder = await createSavedResearch({
        title: title.trim(),
        linkedCase: linkedCaseId || undefined,
        items: [itemFromResult(result)],
      });
      onSaved?.(`Saved to ${folder.title}`);
      onClose?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="save-research-picker">
      <p className="save-research-picker-title">Save to research</p>
      {folders.length ? (
        <ul className="save-research-list">
          {folders.map((folder) => (
            <li key={folder._id}>
              <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => addTo(folder._id)}>
                {folder.title}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">No folders yet — create one below.</p>
      )}
      <form className="inline-form save-research-new" onSubmit={createNew}>
        <input
          className="text-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New folder name"
          aria-label="New research folder name"
        />
        <button type="submit" className="btn btn-primary" disabled={busy || !title.trim()}>
          Create and save
        </button>
      </form>
      {error ? <p className="error-text">{error}</p> : null}
      <button type="button" className="btn btn-ghost" onClick={onClose}>
        Cancel
      </button>
    </div>
  );
}
