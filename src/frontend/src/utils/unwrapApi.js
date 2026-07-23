import { ApiError } from '../api/client';

export function unwrapTicket(data) {
  if (!data?.ticket) {
    throw new ApiError('Server response was missing ticket data.', 0, 'INVALID_RESPONSE');
  }
  return data.ticket;
}

export function unwrapComment(data) {
  if (!data?.comment) {
    throw new ApiError('Server response was missing comment data.', 0, 'INVALID_RESPONSE');
  }
  return data.comment;
}
