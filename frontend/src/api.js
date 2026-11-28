const BASE = '/api'

function authHeaders() {
  const token = localStorage.getItem('asr_token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

async function handle(res) {
  if (!res.ok) {
    let detail = res.statusText
    try {
      const body = await res.json()
      detail = body.detail || detail
    } catch (_) {}
    throw new Error(detail)
  }
  if (res.status === 204) return null
  return res.json()
}

export const api = {
  login: (email, password) =>
    fetch(`${BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }).then(handle),

  register: (payload) =>
    fetch(`${BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).then(handle),

  me: () => fetch(`${BASE}/auth/me`, { headers: authHeaders() }).then(handle),

  listUsers: () => fetch(`${BASE}/auth/users`, { headers: authHeaders() }).then(handle),

  listGates: () => fetch(`${BASE}/gates`, { headers: authHeaders() }).then(handle),

  createGate: (payload) =>
    fetch(`${BASE}/gates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(payload),
    }).then(handle),

  updateGate: (id, payload) =>
    fetch(`${BASE}/gates/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(payload),
    }).then(handle),

  approveGate: (id) =>
    fetch(`${BASE}/gates/${id}/approve`, { method: 'POST', headers: authHeaders() }).then(handle),

  deleteGate: (id) =>
    fetch(`${BASE}/gates/${id}`, { method: 'DELETE', headers: authHeaders() }).then(handle),

  uploadEvidence: (gateId, file) => {
    const form = new FormData()
    form.append('file', file)
    return fetch(`${BASE}/gates/${gateId}/evidence`, {
      method: 'POST',
      headers: authHeaders(),
      body: form,
    }).then(handle)
  },

  dashboardSummary: () => fetch(`${BASE}/dashboard/summary`, { headers: authHeaders() }).then(handle),

  auditLog: (gateId) =>
    fetch(`${BASE}/audit-log${gateId ? `?gate_id=${gateId}` : ''}`, { headers: authHeaders() }).then(handle),
}

// The backend stores times in UTC without a timezone suffix (e.g. "2026-11-27T16:14:00").
// Without the "Z", browsers read that as local time, so in India every time showed
// 5h30m early. Mark it as UTC so it is shown in the viewer's own timezone.
export function parseServerDate(value) {
  if (!value) return null
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(value)
  return new Date(hasZone ? value : `${value}Z`)
}
