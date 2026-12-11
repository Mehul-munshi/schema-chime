const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080').replace(/\/$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status} ${response.statusText})`;
    try {
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await response.json();
        if (data?.message) {
          message = data.message;
        } else if (Array.isArray(data?.errors) && data.errors.length > 0) {
          message = data.errors.map((e) => e.defaultMessage || e.message).join(', ');
        }
      } else {
        const text = await response.text();
        if (text) message = text;
      }
    } catch {
      // keep default message
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return null;
  }

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export function fetchEndpoints() {
  return request('/api/endpoints');
}

export function createEndpoint(payload) {
  return request('/api/endpoints', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchEndpointDetail(id) {
  return request(`/api/endpoints/${id}`);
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

export function fetchAlerts() {
  return request('/api/alerts');
}

export function resolveAlert(id) {
  return request(`/api/alerts/${id}/resolve`, {
    method: 'PUT',
  });
}
