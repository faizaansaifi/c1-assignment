import { ApiError } from '../api/client';
import { mapFieldErrors } from './mapFieldErrors';

/**
 * @returns {{ fieldErrors: Record<string, string>, bannerMessage: string | null }}
 */
export function parseApiFormErrors(err) {
  if (!(err instanceof ApiError)) {
    return {
      fieldErrors: {},
      bannerMessage: err.message || 'Request failed.',
    };
  }

  const fieldErrors = err.details ? mapFieldErrors(err.details) : {};

  if (err.code === 'INVALID_USER') {
    const field = err.message?.includes('assignedTo') ? 'assignedTo' : 'createdBy';
    if (!fieldErrors[field]) {
      fieldErrors[field] = err.message;
    }
  }

  let bannerMessage = null;
  if (err.code === 'NETWORK_ERROR' || err.status >= 500) {
    bannerMessage = err.message;
  } else if (fieldErrors._form) {
    bannerMessage = fieldErrors._form;
  } else if (Object.keys(fieldErrors).length === 0) {
    bannerMessage = err.message;
  }

  return { fieldErrors, bannerMessage };
}

/**
 * Map an ApiError onto form field errors and optional banner message.
 * @returns {Record<string, string>} field errors that were applied
 */
export function applyApiFormErrors(err, setFieldErrors, setFormError) {
  const { fieldErrors, bannerMessage } = parseApiFormErrors(err);

  if (Object.keys(fieldErrors).length > 0) {
    setFieldErrors(fieldErrors);
  }

  setFormError(bannerMessage);
  return fieldErrors;
}
