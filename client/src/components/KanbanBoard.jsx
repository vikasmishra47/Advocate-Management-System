import { useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  KeyboardSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import EmptyState from './EmptyState';

function columnDropId(column) {
  return `col:${column}`;
}

function parseColumnId(id, columns) {
  const value = String(id);
  if (value.startsWith('col:')) return value.slice(4);
  if (columns.includes(value)) return value;
  return null;
}

function SortableCard({ id, children, disabled }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id, disabled });
  const style = {
    transform: CSS.Transform.toString(transform && { ...transform, scaleX: 1, scaleY: 1 }),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  return (
    <article ref={setNodeRef} style={style} className={`kanban-card${isDragging ? ' is-dragging' : ''}`} {...attributes} {...listeners}>
      {children}
    </article>
  );
}

function Column({ column, items, getId, renderCard, disabled }) {
  const { setNodeRef, isOver } = useDroppable({ id: columnDropId(column) });
  const ids = items.map(getId);

  return (
    <div className={`kanban-col${isOver ? ' is-over' : ''}`}>
      <header className="kanban-col-head">
        <h3>{column}</h3>
        <span>{items.length}</span>
      </header>
      <div ref={setNodeRef} className="kanban-col-body">
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          {items.length ? (
            items.map((item) => (
              <SortableCard key={getId(item)} id={getId(item)} disabled={disabled}>
                {renderCard(item)}
              </SortableCard>
            ))
          ) : (
            <p className="kanban-empty">Drop here</p>
          )}
        </SortableContext>
      </div>
    </div>
  );
}

export default function KanbanBoard({ columns, items, getId, getColumn, columnKey, onMove, renderCard }) {
  const reduce = usePrefersReducedMotion();
  const [local, setLocal] = useState(items || []);
  const [activeId, setActiveId] = useState(null);

  useEffect(() => {
    setLocal(items || []);
  }, [items]);

  const grouped = useMemo(() => {
    const map = Object.fromEntries((columns || []).map((c) => [c, []]));
    local.forEach((item) => {
      const col = getColumn(item);
      if (map[col]) map[col].push(item);
    });
    return map;
  }, [columns, local, getColumn]);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: reduce ? 1000 : 6 } }),
    useSensor(TouchSensor, { activationConstraint: reduce ? { delay: 10000, tolerance: 0 } : { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function findColumnOf(id) {
    const asColumn = parseColumnId(id, columns);
    if (asColumn) return asColumn;
    const match = local.find((item) => getId(item) === id);
    return match ? getColumn(match) : null;
  }

  function findItem(id) {
    return local.find((item) => getId(item) === id);
  }

  function handleDragStart(event) {
    setActiveId(event.active.id);
  }

  function handleDragOver(event) {
    const { active, over } = event;
    if (!over) return;
    const from = findColumnOf(active.id);
    const to = findColumnOf(over.id);
    if (!from || !to || from === to) return;
    setLocal((prev) => prev.map((item) => (getId(item) === active.id ? { ...item, [columnKey]: to } : item)));
  }

  async function handleDragEnd(event) {
    const { active, over } = event;
    setActiveId(null);
    if (!over) return;
    const to = findColumnOf(over.id);
    const original = (items || []).find((item) => getId(item) === active.id);
    if (!original || !to) return;
    const from = getColumn(original);
    if (from === to) return;
    try {
      await onMove(original, to);
    } catch {
      setLocal(items || []);
    }
  }

  const activeItem = activeId ? findItem(activeId) : null;

  if (!columns?.length) return <EmptyState>No pipeline stages configured.</EmptyState>;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveId(null)}
    >
      <div className="kanban-board">
        {columns.map((column) => (
          <Column
            key={column}
            column={column}
            items={grouped[column] || []}
            getId={getId}
            renderCard={renderCard}
            disabled={reduce}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={reduce ? null : { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}>
        {activeItem ? <article className="kanban-card kanban-card-overlay">{renderCard(activeItem)}</article> : null}
      </DragOverlay>
    </DndContext>
  );
}
