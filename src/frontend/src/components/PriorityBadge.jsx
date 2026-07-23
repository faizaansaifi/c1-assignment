const PRIORITY_CLASS = {
  Low: 'priority-low',
  Medium: 'priority-medium',
  High: 'priority-high',
};

export default function PriorityBadge({ priority }) {
  const className = PRIORITY_CLASS[priority] || 'priority-unknown';

  return (
    <span className={`priority-badge ${className}`} title={`Priority: ${priority}`}>
      {priority}
    </span>
  );
}
