import { useMemo, useState } from 'react';

export default function DataTable({ columns, rows, rowKey = '_id', onRowClick, className, empty }) {
  const [sort, setSort] = useState({ key: null, dir: 'asc' });

  const sorted = useMemo(() => {
    if (!sort.key) return rows || [];
    const col = columns.find((c) => c.key === sort.key);
    const copy = [...(rows || [])];
    copy.sort((a, b) => {
      const av = col?.sortValue ? col.sortValue(a) : a[sort.key];
      const bv = col?.sortValue ? col.sortValue(b) : b[sort.key];
      if (av == null) return 1;
      if (bv == null) return -1;
      if (typeof av === 'number' && typeof bv === 'number') return sort.dir === 'asc' ? av - bv : bv - av;
      return sort.dir === 'asc' ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
    });
    return copy;
  }, [rows, sort, columns]);

  if (!rows?.length) return empty || null;

  return (
    <div className={`data-table ${className || ''}`.trim()} role="table">
      <div className={`table-head ${className || ''}`.trim()} role="row">
        {columns.map((col) => (
          <span key={col.key} role="columnheader">
            {col.sortable ? (
              <button
                type="button"
                className="sort"
                onClick={() =>
                  setSort((s) => ({
                    key: col.key,
                    dir: s.key === col.key && s.dir === 'asc' ? 'desc' : 'asc',
                  }))
                }
              >
                {col.header}
              </button>
            ) : (
              col.header
            )}
          </span>
        ))}
      </div>
      {sorted.map((row) => {
        const key = typeof rowKey === 'function' ? rowKey(row) : row[rowKey];
        const Tag = onRowClick ? 'button' : 'div';
        return (
          <Tag
            key={key}
            type={onRowClick ? 'button' : undefined}
            className={`table-row ${className || ''}`.trim()}
            role="row"
            onClick={onRowClick ? () => onRowClick(row) : undefined}
          >
            {columns.map((col, i) => (
              <span key={col.key} role="cell" data-label={i === 0 ? undefined : col.header} className={i === 0 ? 'cell-primary' : ''}>
                {col.render ? col.render(row) : row[col.key]}
              </span>
            ))}
          </Tag>
        );
      })}
    </div>
  );
}
