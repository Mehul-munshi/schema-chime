const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/$/, '');

const REQUEST_TIMEOUT_MS = 30_000;

function getAuthHeaders() {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function responseBody(response) {
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return await response.json();
  }
  const text = await response.text();
  return text ? text : null;
}

async function request(path, options = {}, signal) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const combinedSignal = signal
    ? AbortSignal.any([signal, controller.signal])
    : controller.signal;

  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
    signal: combinedSignal,
    ...options,
  });

  clearTimeout(timeoutId);

  if (response.status === 401) {
    localStorage.removeItem('token');
    window.dispatchEvent(new Event('auth:logout'));
    throw new Error('Authentication required');
  }

  if (!response.ok) {
    let message = `Request failed (${response.status} ${response.statusText})`;
    try {
      const data = await responseBody(response);
      if (data?.error) {
        message = data.error;
      } else if (data?.message) {
        message = data.message;
      } else if (Array.isArray(data?.errors) && data.errors.length > 0) {
        message = data.errors.map((e) => e.defaultMessage || e.message).join(', ');
      } else if (data && typeof data === 'object' && !Array.isArray(data)) {
        const entries = Object.entries(data)
          .filter(([, v]) => typeof v === 'string' && v)
          .map(([k, v]) => `${k}: ${v}`);
        if (entries.length > 0) message = entries.join('; ');
      } else if (typeof data === 'string' && data) {
        message = data;
      }
    } catch {
      // keep default message
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return null;
  }

  const data = await responseBody(response);
  return data;
}

export function fetchEndpoints(signal) {
  return request('/api/endpoints', {}, signal);
}

export function createEndpoint(payload) {
  return request('/api/endpoints', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchEndpointDetail(id, signal) {
  return request(`/api/endpoints/${id}`, {}, signal);
}

export function triggerEndpointCheck(id) {
  return request(`/api/endpoints/${id}/check`, {
    method: 'POST',
  });
}

export function acceptEndpointBaseline(id) {
  return request(`/api/endpoints/${id}/accept-baseline`, {
    method: 'POST',
  });
}

export function deleteEndpoint(id) {
  return request(`/api/endpoints/${id}`, {
    method: 'DELETE',
  });
}

export function fetchAlerts(signal) {
  return request('/api/alerts', {}, signal);
}

export function resolveAlert(id) {
  return request(`/api/alerts/${id}/resolve`, {
    method: 'PUT',
  });
}

export function runGuestCheck(payload) {
  return request('/api/public/check', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function login(email, password) {
  const response = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) {
    const errorData = await responseBody(response);
    throw new Error(errorData?.message || 'Login failed');
  }
  return responseBody(response);
}

export async function register(fullName, email, password) {
  const response = await fetch(`${API_BASE}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fullName, email, password }),
  });
  if (!response.ok) {
    const errorData = await responseBody(response);
    throw new Error(errorData?.message || 'Registration failed');
  }
  return responseBody(response);
}
