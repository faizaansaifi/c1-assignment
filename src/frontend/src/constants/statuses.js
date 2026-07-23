/** Kanban column order — must match backend state machine labels exactly. */
export const STATUSES = [
  'Open',
  'In Progress',
  'Resolved',
  'Closed',
  'Cancelled',
];

export const STATUS_LABELS = {
  Open: 'Open',
  'In Progress': 'In progress',
  Resolved: 'Resolved',
  Closed: 'Closed',
  Cancelled: 'Cancelled',
};
