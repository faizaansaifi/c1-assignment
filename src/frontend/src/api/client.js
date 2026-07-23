const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

export class ApiError extends Error {
  constructor(message, status, code, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function parseJson(response) {
  const text = await response.text();
  if (!text) {
    return {};
  }
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

/**
 * @param {string} path - Path relative to API base (e.g. "/tickets")
 * @param {RequestInit} [options]
 */
export async function request(path, options = {}) {
  const url = `${API_BASE}${path}`;
  let response;

  try {
    response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError(
      'Could not reach the server. Check that the API is running and try again.',
      0,
      'NETWORK_ERROR'
    );
  }

  const data = await parseJson(response);

  if (!response.ok) {
    throw new ApiError(
      data.error?.message || `Request failed (${response.status})`,
      response.status,
      data.error?.code,
      data.error?.details
    );
  }

  return data;
}

/**
 * @param {{ q?: string, status?: string[] }} [params]
 */
export function getTickets(params = {}) {
  const search = new URLSearchParams();

  if (params.q?.trim()) {
    search.set('q', params.q.trim());
  }

  if (params.status?.length) {
    for (const value of params.status) {
      search.append('status', value);
    }
  }

  const query = search.toString();
  return request(`/tickets${query ? `?${query}` : ''}`);
}

export function getUsers() {
  return request('/users');
}

export function getTicket(id) {
  return request(`/tickets/${id}`);
}

export function updateTicket(id, body) {
  return request(`/tickets/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
}

export function transitionTicketStatus(id, status) {
  return request(`/tickets/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export function createComment(ticketId, body) {
  return request(`/tickets/${ticketId}/comments`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function createTicket(body) {
  return request('/tickets', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}
