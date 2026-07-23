import { useCallback, useEffect, useMemo, useState } from 'react';
import { getTickets } from '../api/client';
import ErrorBanner from '../components/ErrorBanner';
import StatusFilter from '../components/StatusFilter';
import TicketCard from '../components/TicketCard';
import UserPicker from '../components/UserPicker';
import CreateTicketModal from '../components/CreateTicketModal';
import TicketDetailPage from './TicketDetailPage';
import { STATUSES, STATUS_LABELS } from '../constants/statuses';

const SEARCH_DEBOUNCE_MS = 300;

function useDebouncedValue(value, delay) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

export default function BoardPage() {
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);

  const debouncedSearch = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await getTickets({
        q: debouncedSearch,
        status: statusFilter,
      });
      setTickets(data.tickets ?? []);
    } catch (err) {
      setTickets([]);
      setError(err.message || 'Failed to load tickets.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const ticketsByStatus = useMemo(() => {
    const grouped = Object.fromEntries(STATUSES.map((status) => [status, []]));
    for (const ticket of tickets) {
      if (grouped[ticket.status]) {
        grouped[ticket.status].push(ticket);
      }
    }
    return grouped;
  }, [tickets]);

  const hasActiveFilters = debouncedSearch.trim().length > 0 || statusFilter.length > 0;
  const totalVisible = tickets.length;
  const showEmptyResults = !loading && !error && totalVisible === 0;

  function clearFilters() {
    setSearchInput('');
    setStatusFilter([]);
  }

  return (
    <div className="board-page">
      <header className="app-header">
        <div className="app-header-brand">
          <span className="app-logo" aria-hidden="true">
            ◫
          </span>
          <h1>Support Tickets</h1>
        </div>
        <div className="app-header-actions">
          <UserPicker />
          <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
            + New Ticket
          </button>
        </div>
      </header>

      <ErrorBanner message={error} onRetry={fetchTickets} />

      <div className="board-toolbar">
        <div className="search-field">
          <label className="toolbar-label" htmlFor="ticket-search">
            Search
          </label>
          <div className="search-input-wrap">
            <span className="search-icon" aria-hidden="true">
              ⌕
            </span>
            <input
              id="ticket-search"
              type="search"
              className="search-input"
              placeholder="Search title or description…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              autoComplete="off"
            />
          </div>
        </div>

        <StatusFilter selected={statusFilter} onChange={setStatusFilter} />

        <div className="toolbar-summary" aria-live="polite">
          {loading ? 'Loading…' : `${totalVisible} ticket${totalVisible === 1 ? '' : 's'}`}
        </div>
      </div>

      {showEmptyResults ? (
        <div className="board-empty">
          <h2>No tickets match your filters</h2>
          <p>Try clearing the search box or status filter.</p>
          {hasActiveFilters ? (
            <button type="button" className="btn btn-primary" onClick={clearFilters}>
              Clear filters
            </button>
          ) : null}
        </div>
      ) : null}

      <div className={`kanban-board ${loading ? 'kanban-board--loading' : ''}`}>
        {STATUSES.map((status) => {
          const columnTickets = ticketsByStatus[status] ?? [];

          return (
            <section key={status} className="kanban-column" aria-label={`${status} column`}>
              <header className="kanban-column-header">
                <h2>{STATUS_LABELS[status]}</h2>
                <span className="column-count">{columnTickets.length}</span>
              </header>

              <div className="kanban-column-body">
                {loading && columnTickets.length === 0 ? (
                  <div className="column-placeholder skeleton" />
                ) : null}

                {!loading && columnTickets.length === 0 ? (
                  <p className="column-empty">No tickets</p>
                ) : null}

                {columnTickets.map((ticket) => (
                  <TicketCard
                    key={ticket.id}
                    ticket={ticket}
                    selected={selectedTicketId === ticket.id}
                    onSelect={() => setSelectedTicketId(ticket.id)}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {selectedTicketId ? (
        <TicketDetailPage
          ticketId={selectedTicketId}
          onClose={() => setSelectedTicketId(null)}
          onTicketUpdated={() => fetchTickets()}
        />
      ) : null}

      <CreateTicketModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => fetchTickets()}
      />
    </div>
  );
}
