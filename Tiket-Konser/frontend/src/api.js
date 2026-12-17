const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export function resolveMediaUrl(url) {
  if (!url || typeof url !== 'string') return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:')) {
    return url;
  }
  if (url.startsWith('/uploads/')) {
    return API_BASE_URL ? `${API_BASE_URL}${url}` : url;
  }
  return url;
}

export function getStoredSession() {
  try {
    const token = localStorage.getItem('token') || '';
    const rawUser = localStorage.getItem('user_session') || localStorage.getItem('user');
    const user = rawUser ? JSON.parse(rawUser) : null;
    if (!token || !user || !user.email) return null;
    return { token, user };
  } catch {
    return null;
  }
}

export function saveStoredSession(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user_session', JSON.stringify(user));
  localStorage.setItem('user', JSON.stringify(user));
  localStorage.removeItem('sonata_admin_role');
  window.dispatchEvent(new Event('sonata:sync'));
}

export function clearStoredSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('user_session');
  localStorage.removeItem('user');
  localStorage.removeItem('sonata_admin_role');
  window.dispatchEvent(new Event('sonata:sync'));
}

export function getRedirectPathForRole(role) {
  if (role === 'super_admin') return '/super-admin';
  if (role === 'admin') return '/admin';
  return '/';
}

async function request(path, options = {}) {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    throw new Error(data.message || 'Permintaan gagal');
  }

  return data;
}

export const authApi = {
  register: (payload) =>
    request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload) =>
    request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: (token) =>
    request('/api/auth/me', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    }),
};

export const eventsApi = {
  list: () => request('/api/events'),
  detail: (id) => request(`/api/events/${id}`),
  promos: () => request('/api/promos'),
  salesStatus: () => request('/api/sales-status'),
};

export const checkoutApi = {
  paymentMethods: () => request('/api/payment-methods'),
  checkout: (token, payload) =>
    request('/api/checkout', {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }),
  purchase: (token, payload) =>
    request('/api/orders/purchase', {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }),
  myTickets: (token, email) => {
    const qs = email ? `?email=${encodeURIComponent(email)}` : '';
    return request(`/api/tickets/my${qs}`, {
      method: 'GET',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  },
};

export const adminApi = {
  uploadImage: (token, file) => {
    const formData = new FormData();
    formData.append('image', file);
    return request('/api/admin/upload', {
      method: 'POST',
      body: formData,
      headers: { Authorization: `Bearer ${token}` },
    });
  },
  getOrders: (token) =>
    request('/api/admin/orders', {
      headers: { Authorization: `Bearer ${token}` },
    }),
  updateOrderStatus: (token, id, status) =>
    request(`/api/admin/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
      headers: { Authorization: `Bearer ${token}` },
    }),
  resendOrderEmail: (token, id) =>
    request(`/api/admin/orders/${id}/resend-email`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }),
  deleteOrder: (token, id) =>
    request(`/api/admin/orders/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }),
  getAnalytics: (token) =>
    request('/api/admin/analytics', {
      headers: { Authorization: `Bearer ${token}` },
    }),
  getSales: (token) =>
    request('/api/admin/sales', {
      headers: { Authorization: `Bearer ${token}` },
    }),
  toggleSales: (token, payload) =>
    request('/api/admin/sales', {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: { Authorization: `Bearer ${token}` },
    }),
  getEvents: (token) =>
    request('/api/admin/events', {
      headers: { Authorization: `Bearer ${token}` },
    }),
  createEvent: (token, payloadOrFormData) =>
    request('/api/admin/events', {
      method: 'POST',
      body: payloadOrFormData instanceof FormData ? payloadOrFormData : JSON.stringify(payloadOrFormData),
      headers: { Authorization: `Bearer ${token}` },
    }),
  updateEvent: (token, id, payloadOrFormData) =>
    request(`/api/admin/events/${id}`, {
      method: 'PUT',
      body: payloadOrFormData instanceof FormData ? payloadOrFormData : JSON.stringify(payloadOrFormData),
      headers: { Authorization: `Bearer ${token}` },
    }),
  deleteEvent: (token, id) =>
    request(`/api/admin/events/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }),
  getPromos: (token) =>
    request('/api/admin/promos', {
      headers: { Authorization: `Bearer ${token}` },
    }),
  createPromo: (token, payload) =>
    request('/api/admin/promos', {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: { Authorization: `Bearer ${token}` },
    }),
  updatePromo: (token, id, payload) =>
    request(`/api/admin/promos/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
      headers: { Authorization: `Bearer ${token}` },
    }),
  deletePromo: (token, id) =>
    request(`/api/admin/promos/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }),
};

export const superAdminApi = {
  getUsers: (token) =>
    request('/api/super-admin/users', {
      headers: { Authorization: `Bearer ${token}` },
    }),
  createUser: (token, payload) =>
    request('/api/super-admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: { Authorization: `Bearer ${token}` },
    }),
  updateUserRole: (token, id, role) =>
    request(`/api/super-admin/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
      headers: { Authorization: `Bearer ${token}` },
    }),
  deleteUser: (token, id) =>
    request(`/api/super-admin/users/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }),
};

export { API_BASE_URL };
