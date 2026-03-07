const API_BASE = '/api';

function authHeaders() {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders(),
      ...(options.headers || {})
    },
    ...options
  });

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!response.ok) {
    const message = data?.message || 'Request failed';
    throw new Error(message);
  }

  return data;
}

export const api = {
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload), headers: {} }),

  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload), headers: {} }),

  validateToken: () => request('/auth/validate', { method: 'GET' }),

  listHabits: () => request('/habits'),

  createHabit: (payload) =>
    request('/habits', { method: 'POST', body: JSON.stringify(payload) }),

  deleteHabit: (id) => request(`/habits/${id}`, { method: 'DELETE' }),

  listBehaviorLogs: () => request('/behavior-logs'),

  createBehaviorLog: (payload) =>
    request('/behavior-logs', { method: 'POST', body: JSON.stringify(payload) }),

  listContradictions: () => request('/contradictions'),

  getAnalysis: (habitId) => request(`/contradictions/habit/${habitId}/analysis`)
};
