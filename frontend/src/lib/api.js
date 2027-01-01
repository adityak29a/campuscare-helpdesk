const API_ROOT = import.meta.env.VITE_API_BASE_URL || '/api/v1';

async function request(path, options = {}) {
  const response = await fetch(`${API_ROOT}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await response.json() : null;
  if (!response.ok) {
    const detail = payload?.detail || payload?.message || `Request failed (${response.status})`;
    throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
  }
  return payload;
}

export const api = {
  health: () => request('/health'),
  summary: () => request('/analytics/summary'),
  tickets: (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value && value !== 'All') params.set(key, value);
    });
    return request(`/tickets${params.size ? `?${params.toString()}` : ''}`);
  },
  ticket: (id) => request(`/tickets/${encodeURIComponent(id)}`),
  create: (data) => request('/tickets', { method: 'POST', body: JSON.stringify(data) }),
  transition: (id, data) => request(`/tickets/${encodeURIComponent(id)}/transition`, {
    method: 'POST', body: JSON.stringify(data),
  }),
};
