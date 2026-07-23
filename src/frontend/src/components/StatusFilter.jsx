import { useEffect, useRef, useState } from 'react';
import { STATUSES, STATUS_LABELS } from '../constants/statuses';

export default function StatusFilter({ selected, onChange }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const label =
    selected.length === 0
      ? 'All statuses'
      : selected.length === 1
        ? STATUS_LABELS[selected[0]]
        : `${selected.length} statuses`;

  function toggleStatus(status) {
    if (selected.includes(status)) {
      onChange(selected.filter((s) => s !== status));
    } else {
      onChange([...selected, status]);
    }
  }

  function clearAll() {
    onChange([]);
    setOpen(false);
  }

  return (
    <div className="status-filter" ref={rootRef}>
      <label className="toolbar-label" htmlFor="status-filter-trigger">
        Status
      </label>
      <button
        id="status-filter-trigger"
        type="button"
        className="status-filter-trigger"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        {label}
        <span className="chevron" aria-hidden="true">
          ▾
        </span>
      </button>

      {open ? (
        <div className="status-filter-menu" role="listbox" aria-multiselectable="true">
          <div className="status-filter-menu-header">
            <span>Filter by status</span>
            <button type="button" className="link-btn" onClick={clearAll}>
              Clear
            </button>
          </div>
          {STATUSES.map((status) => (
            <label key={status} className="status-filter-option">
              <input
                type="checkbox"
                checked={selected.includes(status)}
                onChange={() => toggleStatus(status)}
              />
              <span>{STATUS_LABELS[status]}</span>
            </label>
          ))}
        </div>
      ) : null}
    </div>
  );
}
