import { useEffect, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { IconChevronRight, IconGripVertical, IconTrash } from '@tabler/icons-react';
import ResearchNav from '../components/ResearchNav';
import FormField from '../components/FormField';
import EmptyState from '../components/EmptyState';
import Spinner from '../components/Spinner';
import JudgmentViewerModal from '../components/JudgmentViewerModal';
import { getCitationFormats, copyText } from '../utils/citationFormat';
import { getCases } from '../services/caseService';
import {
  createSavedResearch,
  deleteSavedResearch,
  getSavedResearch,
  removeSavedResearchItem,
  reorderSavedResearchItems,
  updateSavedResearch,
} from '../services/researchService';
import { useApp } from '../context/AppContext';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

function SortableItem({ item, disabled, children }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item._id,
    disabled,
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.45 : 1,
  };
  return (
    <li ref={setNodeRef} style={style} className="saved-research-item">
      <button type="button" className="drag-handle" aria-label="Reorder" {...attributes} {...listeners}>
        <IconGripVertical size={16} />
      </button>
      {children}
    </li>
  );
}

export default function SavedResearchPage() {
  const { addToast } = useApp();
  const reduce = usePrefersReducedMotion();
  const [folders, setFolders] = useState([]);
  const [cases, setCases] = useState([]);
  const [openId, setOpenId] = useState('');
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(true);
  const [viewer, setViewer] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  async function reload() {
    const [rows, caseRows] = await Promise.all([getSavedResearch(), getCases().catch(() => [])]);
    setFolders(rows || []);
    setCases(caseRows || []);
  }

  useEffect(() => {
    let cancelled = false;
    setBusy(true);
    reload()
      .catch((err) => addToast(err.message, 'error'))
      .finally(() => {
        if (!cancelled) setBusy(false);
      });
    return () => {
      cancelled = true;
    };
  }, [addToast]);

  async function createFolder(e) {
    e.preventDefault();
    if (!title.trim()) return;
    const created = await createSavedResearch({ title: title.trim() });
    setTitle('');
    setFolders((list) => [created, ...list]);
    setOpenId(created._id);
    addToast('Folder created', 'success');
  }

  async function onLinkCase(folder, linkedCase) {
    const updated = await updateSavedResearch(folder._id, { linkedCase: linkedCase || null });
    setFolders((list) => list.map((row) => (row._id === folder._id ? updated : row)));
  }

  async function onDeleteFolder(folder) {
    await deleteSavedResearch(folder._id);
    setFolders((list) => list.filter((row) => row._id !== folder._id));
    addToast('Folder deleted', 'success');
  }

  async function onRemoveItem(folder, itemId) {
    const updated = await removeSavedResearchItem(folder._id, itemId);
    setFolders((list) => list.map((row) => (row._id === folder._id ? updated : row)));
  }

  async function onDragEnd(folder, event) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const ids = folder.items.map((row) => row._id);
    const oldIndex = ids.indexOf(active.id);
    const newIndex = ids.indexOf(over.id);
    const nextIds = arrayMove(ids, oldIndex, newIndex);
    setFolders((list) =>
      list.map((row) =>
        row._id === folder._id
          ? { ...row, items: arrayMove(row.items, oldIndex, newIndex) }
          : row
      )
    );
    try {
      const updated = await reorderSavedResearchItems(folder._id, nextIds);
      setFolders((list) => list.map((row) => (row._id === folder._id ? updated : row)));
    } catch (err) {
      addToast(err.message, 'error');
      reload();
    }
  }

  return (
    <>
      <div className="section-header">
        <h2 className="section-title">Saved research</h2>
      </div>
      <ResearchNav />
      <p className="caveat">
        Folders are yours. Link one to a matter to surface it on that case’s Research tab, then drag authorities
        into the order you will cite them.
      </p>
      <form className="inline-form" onSubmit={createFolder}>
        <FormField label="New folder">
          <input
            className="text-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder='e.g. Precedents for CP 56/2025'
          />
        </FormField>
        <button type="submit" className="btn btn-primary" disabled={!title.trim()}>
          Create folder
        </button>
      </form>
      {busy ? <Spinner /> : null}
      {!busy && !folders.length ? <EmptyState>No saved research yet.</EmptyState> : null}
      <div className="saved-research-list">
        {folders.map((folder) => {
          const open = openId === folder._id;
          const linked = folder.linkedCase;
          return (
            <div key={folder._id} className="filing-row">
              <button type="button" className="list-item clickable" onClick={() => setOpenId(open ? '' : folder._id)}>
                <div className="list-item-main">
                  <div className="list-item-copy">
                    <div className="list-item-title">{folder.title}</div>
                    <div className="list-item-meta">
                      {folder.items.length} {folder.items.length === 1 ? 'item' : 'items'}
                      {linked ? ` · ${linked.caseNumber || linked.title}` : ''}
                    </div>
                  </div>
                </div>
                <IconChevronRight size={16} className={`row-chevron${open ? ' open' : ''}`} />
              </button>
              {open ? (
                <div className="expand-block">
                  <FormField label="Linked case">
                    <select
                      className="select"
                      value={linked?._id || linked || ''}
                      onChange={(e) => onLinkCase(folder, e.target.value)}
                    >
                      <option value="">Not linked</option>
                      {cases.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.caseNumber} — {c.title}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  {linked?._id || linked ? (
                    <p className="muted">
                      Also shown on the case Research tab.
                    </p>
                  ) : null}
                  {folder.items.length ? (
                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={(event) => onDragEnd(folder, event)}
                    >
                      <SortableContext
                        items={folder.items.map((row) => row._id)}
                        strategy={verticalListSortingStrategy}
                      >
                        <ul className="saved-research-items">
                          {folder.items.map((item) => {
                            const cite = getCitationFormats(item)[0]?.value;
                            return (
                              <SortableItem key={item._id} item={item} disabled={reduce}>
                                <div className="saved-research-item-body">
                                  <p className="list-item-title">{item.title}</p>
                                  <p className="list-item-meta">{cite}</p>
                                  {item.notes ? <p className="muted">{item.notes}</p> : null}
                                  <div className="judgment-result-actions">
                                    {item.inAppViewable && item.directPdfUrl ? (
                                      <button type="button" className="btn btn-primary" onClick={() => setViewer(item)}>
                                        View
                                      </button>
                                    ) : item.sourceUrl ? (
                                      <a className="btn btn-ghost" href={item.sourceUrl} target="_blank" rel="noreferrer">
                                        Open source
                                      </a>
                                    ) : null}
                                    <button
                                      type="button"
                                      className="btn btn-ghost"
                                      onClick={async () => {
                                        await copyText(cite);
                                        addToast('Citation copied', 'success');
                                      }}
                                    >
                                      Copy citation
                                    </button>
                                    <button
                                      type="button"
                                      className="btn btn-ghost"
                                      onClick={() => onRemoveItem(folder, item._id)}
                                    >
                                      Remove
                                    </button>
                                  </div>
                                </div>
                              </SortableItem>
                            );
                          })}
                        </ul>
                      </SortableContext>
                    </DndContext>
                  ) : (
                    <p className="muted">This folder is empty. Save results from Search.</p>
                  )}
                  <button type="button" className="btn btn-ghost btn-danger" onClick={() => onDeleteFolder(folder)}>
                    <IconTrash size={14} /> Delete folder
                  </button>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      {viewer ? (
        <JudgmentViewerModal
          result={{
            ...viewer,
            pdfUrl: viewer.sourceUrl,
            fallbackUrl: viewer.sourceUrl,
          }}
          onClose={() => setViewer(null)}
        />
      ) : null}
    </>
  );
}
