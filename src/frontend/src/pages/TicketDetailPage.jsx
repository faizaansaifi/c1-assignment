import { useCallback, useEffect, useState } from 'react';
import {
  ApiError,
  createComment,
  getTicket,
  getUsers,
  transitionTicketStatus,
  updateTicket,
} from '../api/client';
import { useSelectedUser } from '../context/UserContext';
import { STATUS_LABELS } from '../constants/statuses';
import PriorityBadge from '../components/PriorityBadge';
import { parseApiFormErrors } from '../utils/applyApiFormErrors';
import { unwrapComment, unwrapTicket } from '../utils/unwrapApi';

const PRIORITIES = ['Low', 'Medium', 'High'];

function shortId(id) {
  return id ? `#${id.slice(-6)}` : '#??????';
}

function formatDateTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export default function TicketDetailPage({ ticketId, onClose, onTicketUpdated }) {
  const { selectedUserId } = useSelectedUser();

  const [ticket, setTicket] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [assignedTo, setAssignedTo] = useState('');

  const [fieldErrors, setFieldErrors] = useState({});
  const [saveMessage, setSaveMessage] = useState(null);
  const [saving, setSaving] = useState(false);

  const [transitionError, setTransitionError] = useState(null);
  const [transitioning, setTransitioning] = useState(false);

  const [commentMessage, setCommentMessage] = useState('');
  const [commentError, setCommentError] = useState(null);
  const [commentFieldErrors, setCommentFieldErrors] = useState({});
  const [postingComment, setPostingComment] = useState(false);
  const [usersLoadError, setUsersLoadError] = useState(null);

  const loadTicket = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await getTicket(ticketId);
      const t = unwrapTicket(data);
      setTicket(t);
      setTitle(t.title);
      setDescription(t.description);
      setPriority(t.priority);
      setAssignedTo(t.assignedTo ?? '');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'NOT_FOUND') {
        onTicketUpdated?.();
        onClose?.();
        return;
      }
      setLoadError(err.message || 'Failed to load ticket.');
      setTicket(null);
    } finally {
      setLoading(false);
    }
  }, [ticketId, onClose, onTicketUpdated]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

  useEffect(() => {
    getUsers()
      .then((data) => {
        setUsers(data.users ?? []);
        setUsersLoadError(null);
      })
      .catch((err) => {
        setUsers([]);
        setUsersLoadError(err.message || 'Could not load users for assignee picker.');
      });
  }, []);

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  async function handleSave(event) {
    event.preventDefault();
    setSaving(true);
    setFieldErrors({});
    setSaveMessage(null);

    try {
      const body = {
        title,
        description,
        priority,
        assignedTo: assignedTo || null,
      };
      const data = await updateTicket(ticketId, body);
      const updated = unwrapTicket(data);
      setTicket((prev) => ({
        ...updated,
        comments: prev?.comments ?? updated.comments ?? [],
      }));
      setSaveMessage('Changes saved.');
      onTicketUpdated?.(updated);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'NOT_FOUND') {
        onTicketUpdated?.();
        onClose?.();
        return;
      }
      const { fieldErrors: nextFieldErrors, bannerMessage } = parseApiFormErrors(err);
      if (Object.keys(nextFieldErrors).length > 0) {
        setFieldErrors(nextFieldErrors);
      }
      setSaveMessage(bannerMessage || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(event) {
    const nextStatus = event.target.value;
    if (!nextStatus) return;

    setTransitioning(true);
    setTransitionError(null);

    try {
      const data = await transitionTicketStatus(ticketId, nextStatus);
      const updated = unwrapTicket(data);
      setTicket((prev) => ({
        ...updated,
        comments: prev?.comments ?? [],
      }));
      onTicketUpdated?.(updated);
      event.target.value = '';
    } catch (err) {
      if (err instanceof ApiError && err.code === 'NOT_FOUND') {
        onTicketUpdated?.();
        onClose?.();
        return;
      }
      setTransitionError(err.message || 'Status change failed.');
      if (err instanceof ApiError && err.code === 'INVALID_TRANSITION') {
        await loadTicket();
      }
    } finally {
      setTransitioning(false);
    }
  }

  async function handlePostComment(event) {
    event.preventDefault();
    setCommentError(null);
    setCommentFieldErrors({});

    if (!selectedUserId) {
      setCommentError('Select a user in the header before posting a comment.');
      return;
    }

    if (!commentMessage.trim()) {
      setCommentError('Comment cannot be empty.');
      return;
    }

    setPostingComment(true);

    try {
      const data = await createComment(ticketId, {
        message: commentMessage.trim(),
        createdBy: selectedUserId,
      });
      const comment = unwrapComment(data);
      setTicket((prev) => ({
        ...prev,
        comments: [...(prev?.comments ?? []), comment],
      }));
      setCommentMessage('');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'NOT_FOUND') {
        onTicketUpdated?.();
        onClose?.();
        return;
      }
      const { fieldErrors: nextFieldErrors, bannerMessage } = parseApiFormErrors(err);
      if (Object.keys(nextFieldErrors).length > 0) {
        setCommentFieldErrors(nextFieldErrors);
      }
      setCommentError(
        bannerMessage || nextFieldErrors.message || 'Failed to post comment.'
      );
    } finally {
      setPostingComment(false);
    }
  }

  const validNextStates = ticket?.validNextStates ?? [];

  return (
    <>
      <button
        type="button"
        className="detail-backdrop"
        aria-label="Close ticket detail"
        onClick={onClose}
      />

      <aside className="detail-drawer" role="dialog" aria-modal="true" aria-labelledby="detail-title">
        {loading ? (
          <div className="detail-loading">
            <p>Loading ticket…</p>
          </div>
        ) : null}

        {!loading && loadError ? (
          <div className="detail-error">
            <p>{loadError}</p>
            <button type="button" className="btn btn-secondary" onClick={loadTicket}>
              Retry
            </button>
          </div>
        ) : null}

        {!loading && ticket ? (
          <>
            <header className="detail-header">
              <div className="detail-header-text">
                <span className="ticket-id">{shortId(ticket.id)}</span>
                <h2 id="detail-title" className="detail-title">
                  {ticket.title}
                </h2>
              </div>
              <button type="button" className="detail-close" onClick={onClose} aria-label="Close">
                ×
              </button>
            </header>

            <div className="detail-meta">
              <span className="status-pill">{STATUS_LABELS[ticket.status] || ticket.status}</span>
              <PriorityBadge priority={ticket.priority} />
              <span className="detail-meta-item">
                Created by {ticket.createdByUser?.name ?? 'Unknown'} ·{' '}
                {formatDateTime(ticket.createdAt)}
              </span>
              <span className="detail-meta-item">Updated {formatDateTime(ticket.updatedAt)}</span>
            </div>

            <form className="detail-form" onSubmit={handleSave}>
              <div className="form-field">
                <label htmlFor="detail-title-input">Title</label>
                <input
                  id="detail-title-input"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
                {fieldErrors.title ? (
                  <p className="field-error">{fieldErrors.title}</p>
                ) : null}
              </div>

              <div className="form-field">
                <label htmlFor="detail-description">Description</label>
                <textarea
                  id="detail-description"
                  rows={5}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
                {fieldErrors.description ? (
                  <p className="field-error">{fieldErrors.description}</p>
                ) : null}
              </div>

              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="detail-priority">Priority</label>
                  <select
                    id="detail-priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.priority ? (
                    <p className="field-error">{fieldErrors.priority}</p>
                  ) : null}
                </div>

                <div className="form-field">
                  <label htmlFor="detail-assignee">Assignee</label>
                  {usersLoadError ? (
                    <p className="field-hint field-hint--error">{usersLoadError}</p>
                  ) : null}
                  <select
                    id="detail-assignee"
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value)}
                  >
                    <option value="">Unassigned</option>
                    {users.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.assignedTo ? (
                    <p className="field-error">{fieldErrors.assignedTo}</p>
                  ) : null}
                </div>
              </div>

              <div className="form-actions">
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : 'Save'}
                </button>
                {saveMessage ? (
                  <span
                    className={`save-message ${
                      saveMessage !== 'Changes saved.' || Object.keys(fieldErrors).length > 0
                        ? 'save-message--error'
                        : ''
                    }`}
                  >
                    {saveMessage}
                  </span>
                ) : null}
              </div>
            </form>

            <section className="detail-status-section">
              <h3>Move to</h3>
              {validNextStates.length > 0 ? (
                <select
                  className="status-transition-select"
                  defaultValue=""
                  disabled={transitioning}
                  onChange={handleStatusChange}
                  aria-label="Change ticket status"
                >
                  <option value="" disabled>
                    Select next status…
                  </option>
                  {validNextStates.map((status) => (
                    <option key={status} value={status}>
                      {STATUS_LABELS[status] || status}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="field-hint">
                  This ticket is {STATUS_LABELS[ticket.status] || ticket.status} and cannot be
                  moved further.
                </p>
              )}
              {transitionError ? (
                <div className="transition-error" role="alert">
                  {transitionError}
                </div>
              ) : null}
            </section>

            <section className="detail-comments">
              <h3>Comments</h3>

              <div className="comment-thread">
                {(ticket.comments ?? []).length === 0 ? (
                  <p className="field-hint">No comments yet. Be the first to reply.</p>
                ) : (
                  (ticket.comments ?? []).map((comment) => (
                    <article key={comment.id} className="comment-item">
                      <header className="comment-header">
                        <strong>{comment.createdByUser?.name ?? 'Unknown'}</strong>
                        <time dateTime={comment.createdAt}>{formatDateTime(comment.createdAt)}</time>
                      </header>
                      <p className="comment-body">{comment.message}</p>
                    </article>
                  ))
                )}
              </div>

              <form className="comment-form" onSubmit={handlePostComment}>
                <label htmlFor="comment-input" className="visually-hidden">
                  Add comment
                </label>
                <textarea
                  id="comment-input"
                  rows={3}
                  placeholder="Add a comment…"
                  value={commentMessage}
                  onChange={(e) => setCommentMessage(e.target.value)}
                  disabled={!selectedUserId || postingComment}
                />
                {!selectedUserId ? (
                  <p className="field-hint">Select a user in the header to post a comment.</p>
                ) : null}
                {commentFieldErrors.message ? (
                  <p className="field-error">{commentFieldErrors.message}</p>
                ) : null}
                {commentFieldErrors.createdBy ? (
                  <p className="field-error">{commentFieldErrors.createdBy}</p>
                ) : null}
                {commentError ? <p className="field-error">{commentError}</p> : null}
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={!selectedUserId || postingComment}
                >
                  {postingComment ? 'Posting…' : 'Post'}
                </button>
              </form>
            </section>
          </>
        ) : null}
      </aside>
    </>
  );
}
