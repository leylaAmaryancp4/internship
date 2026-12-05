const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export async function request(path, { token, ...options } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result.message || 'Something went wrong. Please try again.');
  }

  return result;
}

export function createUser(token, payload) {
  return request('/api/users', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function listUsers(token) {
  return request('/api/users', { token });
}

export function replaceUser(token, id, payload) {
  return request(`/api/users/${id}`, {
    method: 'PUT',
    token,
    body: JSON.stringify(payload),
  });
}

export function patchUser(token, id, payload) {
  return request(`/api/users/${id}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
  });
}

export function deleteUser(token, id) {
  return request(`/api/users/${id}`, {
    method: 'DELETE',
    token,
  });
}

export function login(email, password) {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function refreshSession() {
  return request('/api/auth/refresh', { method: 'POST' });
}

export function fetchMe(token) {
  return request('/api/auth/me', { token });
}

export function logout(token) {
  return request('/api/auth/logout', { method: 'POST', token });
}

export function updateProfile(token, payload) {
  return request('/api/auth/profile', {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
  });
}
