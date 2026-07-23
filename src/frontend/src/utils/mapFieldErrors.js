/**
 * Map API error.details to { fieldName: firstMessage } for inline form errors.
 * @param {Record<string, unknown> | undefined} details
 * @returns {Record<string, string>}
 */
export function mapFieldErrors(details) {
  if (!details || typeof details !== 'object') {
    return {};
  }

  /** @type {Record<string, string>} */
  const mapped = {};

  for (const [key, messages] of Object.entries(details)) {
    if (Array.isArray(messages) && messages[0]) {
      mapped[key] = String(messages[0]);
    } else if (typeof messages === 'string') {
      mapped[key] = messages;
    }
  }

  return mapped;
}
