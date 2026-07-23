/**
 * Pure ticket status state machine.
 *
 * No Express, no Mongoose, no I/O — safe to import from routes, services, and tests.
 * Source of truth for legal transitions (see project-context.md).
 */

/** All known ticket statuses (display order). */
const STATUSES = Object.freeze([
  'Open',
  'In Progress',
  'Resolved',
  'Closed',
  'Cancelled',
]);

/**
 * Adjacency map: current status → allowed next statuses.
 * Terminal states (`Closed`, `Cancelled`) map to empty arrays.
 */
const TRANSITIONS = Object.freeze({
  Open: Object.freeze(['In Progress', 'Cancelled']),
  'In Progress': Object.freeze(['Resolved', 'Cancelled']),
  Resolved: Object.freeze(['Closed']),
  Closed: Object.freeze([]),
  Cancelled: Object.freeze([]),
});

/**
 * @param {string} fromStatus
 * @param {string} toStatus
 * @returns {boolean} true only for the five legal edges defined in project-context
 */
function canTransition(fromStatus, toStatus) {
  if (fromStatus === toStatus) {
    return false;
  }

  const allowed = TRANSITIONS[fromStatus];
  if (!allowed) {
    return false;
  }

  return allowed.includes(toStatus);
}

/**
 * @param {string} fromStatus
 * @returns {string[]} copy of valid target statuses; [] for unknown or terminal states
 */
function getValidNextStatuses(fromStatus) {
  const allowed = TRANSITIONS[fromStatus];
  if (!allowed) {
    return [];
  }
  return [...allowed];
}

module.exports = {
  STATUSES,
  TRANSITIONS,
  canTransition,
  getValidNextStatuses,
};
