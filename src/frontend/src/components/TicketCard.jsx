import PriorityBadge from './PriorityBadge';

function shortId(id) {
  return id ? `#${id.slice(-6)}` : '#??????';
}

function initials(name) {
  if (!name) {
    return '—';
  }
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function TicketCard({ ticket, selected = false, onSelect }) {
  const assigneeName = ticket.assignedToUser?.name;

  return (
    <article
      className={`ticket-card ${selected ? 'ticket-card--selected' : ''}`}
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect?.();
        }
      }}
      role="button"
      aria-pressed={selected}
    >
      <div className="ticket-card-top">
        <span className="ticket-id">{shortId(ticket.id)}</span>
        <PriorityBadge priority={ticket.priority} />
      </div>
      <h3 className="ticket-title" title={ticket.title}>
        {ticket.title}
      </h3>
      <div className="ticket-card-footer">
        <span
          className={`assignee-avatar ${assigneeName ? '' : 'unassigned'}`}
          title={assigneeName || 'Unassigned'}
        >
          {initials(assigneeName)}
        </span>
      </div>
    </article>
  );
}
