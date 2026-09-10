export default function ViewToggle({ value, onChange }) {
  return (
    <div className="view-toggle" role="group" aria-label="View mode">
      <button
        type="button"
        className={`view-toggle-btn${value === 'table' ? ' active' : ''}`}
        aria-pressed={value === 'table'}
        onClick={() => onChange('table')}
      >
        Table
      </button>
      <button
        type="button"
        className={`view-toggle-btn${value === 'board' ? ' active' : ''}`}
        aria-pressed={value === 'board'}
        onClick={() => onChange('board')}
      >
        Board
      </button>
    </div>
  );
}
