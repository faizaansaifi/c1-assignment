import { useEffect, useState } from 'react';
import { createTicket, getUsers } from '../api/client';
import { useSelectedUser } from '../context/UserContext';
import { applyApiFormErrors } from '../utils/applyApiFormErrors';
import { unwrapTicket } from '../utils/unwrapApi';

const PRIORITIES = ['Low', 'Medium', 'High'];

const EMPTY_FORM = {
  title: '',
  description: '',
  priority: 'Medium',
  assignedTo: '',
};

export default function CreateTicketModal({ open, onClose, onCreated }) {
  const { selectedUserId } = useSelectedUser();

  const [form, setForm] = useState(EMPTY_FORM);
  const [users, setUsers] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [usersLoadError, setUsersLoadError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    setForm(EMPTY_FORM);
    setFieldErrors({});
    setFormError(null);
    setUsersLoadError(null);

    getUsers()
      .then((data) => {
        setUsers(data.users ?? []);
        setUsersLoadError(null);
      })
      .catch((err) => {
        setUsers([]);
        setUsersLoadError(err.message || 'Could not load users for assignee picker.');
      });
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => {
      if (!prev[field]) {
        return prev;
      }
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setFormError(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    if (!selectedUserId) {
      setFormError('Select a user in the header before creating a ticket.');
      return;
    }

    setSubmitting(true);

    try {
      const data = await createTicket({
        title: form.title,
        description: form.description,
        priority: form.priority,
        createdBy: selectedUserId,
        assignedTo: form.assignedTo || null,
      });
      onCreated?.(unwrapTicket(data));
      onClose();
    } catch (err) {
      applyApiFormErrors(err, setFieldErrors, setFormError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-root" role="presentation">
      <button
        type="button"
        className="modal-backdrop"
        aria-label="Close create ticket dialog"
        onClick={onClose}
      />

      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-ticket-title"
      >
        <header className="modal-header">
          <h2 id="create-ticket-title">Create ticket</h2>
          <button type="button" className="detail-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>

        <form className="modal-form" onSubmit={handleSubmit} noValidate>
          {!selectedUserId ? (
            <p className="field-hint">Select a user in the header to create tickets.</p>
          ) : null}

          {formError ? (
            <div className="form-banner form-banner--error" role="alert">
              {formError}
            </div>
          ) : null}

          <div className="form-field">
            <label htmlFor="create-title">
              Title <span className="required">*</span>
            </label>
            <input
              id="create-title"
              type="text"
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={fieldErrors.title ? 'create-title-error' : undefined}
            />
            {fieldErrors.title ? (
              <p id="create-title-error" className="field-error">
                {fieldErrors.title}
              </p>
            ) : null}
          </div>

          <div className="form-field">
            <label htmlFor="create-description">
              Description <span className="required">*</span>
            </label>
            <textarea
              id="create-description"
              rows={4}
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              aria-invalid={Boolean(fieldErrors.description)}
              aria-describedby={fieldErrors.description ? 'create-description-error' : undefined}
            />
            {fieldErrors.description ? (
              <p id="create-description-error" className="field-error">
                {fieldErrors.description}
              </p>
            ) : null}
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="create-priority">
                Priority <span className="required">*</span>
              </label>
              <select
                id="create-priority"
                value={form.priority}
                onChange={(e) => updateField('priority', e.target.value)}
                aria-invalid={Boolean(fieldErrors.priority)}
                aria-describedby={fieldErrors.priority ? 'create-priority-error' : undefined}
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              {fieldErrors.priority ? (
                <p id="create-priority-error" className="field-error">
                  {fieldErrors.priority}
                </p>
              ) : null}
            </div>

            <div className="form-field">
              <label htmlFor="create-assignee">Assignee</label>
              {usersLoadError ? (
                <p className="field-hint field-hint--error">{usersLoadError}</p>
              ) : null}
              <select
                id="create-assignee"
                value={form.assignedTo}
                onChange={(e) => updateField('assignedTo', e.target.value)}
                aria-invalid={Boolean(fieldErrors.assignedTo)}
                aria-describedby={fieldErrors.assignedTo ? 'create-assignee-error' : undefined}
              >
                <option value="">Unassigned</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name}
                  </option>
                ))}
              </select>
              {fieldErrors.assignedTo ? (
                <p id="create-assignee-error" className="field-error">
                  {fieldErrors.assignedTo}
                </p>
              ) : null}
            </div>
          </div>

          {fieldErrors.createdBy ? (
            <p className="field-error">{fieldErrors.createdBy}</p>
          ) : null}

          {fieldErrors.status ? (
            <p className="field-error">{fieldErrors.status}</p>
          ) : null}

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting || !selectedUserId}>
              {submitting ? 'Creating…' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
