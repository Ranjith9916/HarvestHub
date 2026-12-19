const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const TOKEN_KEY = 'hh_auth_token';

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage quota / privacy mode failures
  }
}

async function request(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    cache: 'no-store',
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.ok === false) {
    const firstDetail =
      Array.isArray(data.details) && data.details[0]?.message
        ? `: ${data.details[0].message}`
        : '';
    const err = new Error(
      (data.message || `Request failed (${response.status})`) + firstDetail
    );
    err.status = response.status;
    err.details = data.details;
    throw err;
  }

  return data;
}

export const api = {
  baseUrl: API_BASE_URL,

  health: () => request('/health'),

  auth: {
    register: (payload) =>
      request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
    login: (payload) =>
      request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
    me: () => request('/auth/me'),
    updateProfile: (payload) =>
      request('/auth/profile', { method: 'PATCH', body: JSON.stringify(payload) }),
  },

  products: {
    list: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
      });
      const query = qs.toString();
      return request(`/products${query ? `?${query}` : ''}`);
    },
    getById: (id) => request(`/products/${id}`),
    create: (payload) =>
      request('/products', { method: 'POST', body: JSON.stringify(payload) }),
    update: (id, payload) =>
      request(`/products/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
    toggleStatus: (id) =>
      request(`/products/${id}/status`, { method: 'PATCH' }),
    remove: (id) =>
      request(`/products/${id}`, { method: 'DELETE' }),
    addReview: (id, payload) =>
      request(`/products/${id}/reviews`, { method: 'POST', body: JSON.stringify(payload) }),
  },

  orders: {
    list: () => request('/orders'),
    getById: (id) => request(`/orders/${id}`),
    create: (payload) =>
      request('/orders', { method: 'POST', body: JSON.stringify(payload) }),
    simulatePayment: (id, payload) =>
      request(`/orders/${id}/payment`, { method: 'POST', body: JSON.stringify(payload) }),
    requestCancel: (id, payload = {}) =>
      request(`/orders/${id}/cancel`, { method: 'POST', body: JSON.stringify(payload) }),
    verifyCancel: (id, payload) =>
      request(`/orders/${id}/cancel-verify`, { method: 'PATCH', body: JSON.stringify(payload) }),
    updateStatus: (id, payload) =>
      request(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify(payload) }),
  },

  groupPurchases: {
    list: () => request('/group-purchases'),
    getById: (id) => request(`/group-purchases/${id}`),
    create: (payload) =>
      request('/group-purchases', { method: 'POST', body: JSON.stringify(payload) }),
    join: (id, payload) =>
      request(`/group-purchases/${id}/join`, { method: 'POST', body: JSON.stringify(payload) }),
    remove: (id) =>
      request(`/group-purchases/${id}`, { method: 'DELETE' }),
  },

  harvests: {
    list: () => request('/harvests'),
    getById: (id) => request(`/harvests/${id}`),
    create: (payload) =>
      request('/harvests', { method: 'POST', body: JSON.stringify(payload) }),
    toggleAvailability: (id) =>
      request(`/harvests/${id}/availability`, { method: 'PATCH' }),
    reserve: (id, payload) =>
      request(`/harvests/${id}/reserve`, { method: 'POST', body: JSON.stringify(payload) }),
    updateReservationStatus: (harvestId, reservationId, status) =>
      request(`/harvests/${harvestId}/reservations/${reservationId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
  },

  wholesale: {
    list: () => request('/wholesale'),
    create: (payload) =>
      request('/wholesale', { method: 'POST', body: JSON.stringify(payload) }),
    negotiate: (id, payload) =>
      request(`/wholesale/${id}/negotiate`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    updateBulkStatus: (id, status) =>
      request(`/wholesale/${id}/bulk-status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
  },

  services: {
    list: () => request('/services'),
    getById: (id) => request(`/services/${id}`),
    create: (payload) =>
      request('/services', { method: 'POST', body: JSON.stringify(payload) }),
    toggleAvailability: (id) =>
      request(`/services/${id}/availability`, { method: 'PATCH' }),
    remove: (id) =>
      request(`/services/${id}`, { method: 'DELETE' }),
    addReview: (id, payload) =>
      request(`/services/${id}/reviews`, { method: 'POST', body: JSON.stringify(payload) }),
  },

  bookings: {
    list: () => request('/bookings'),
    create: (payload) =>
      request('/bookings', { method: 'POST', body: JSON.stringify(payload) }),
    updateStatus: (id, status) =>
      request(`/bookings/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
  },

  admin: {
    overview: () => request('/admin/overview'),
    listUsers: () => request('/admin/users'),
    toggleUserStatus: (id) =>
      request(`/admin/users/${id}/status`, { method: 'PATCH' }),
    verifyFarmer: (id, verificationStatus) =>
      request(`/admin/farmers/${id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ verificationStatus }),
      }),
    verifyProvider: (id, verificationStatus) =>
      request(`/admin/providers/${id}/verify`, {
        method: 'PATCH',
        body: JSON.stringify({ verificationStatus }),
      }),
    moderateProduct: (id, moderationStatus) =>
      request(`/admin/products/${id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ moderationStatus }),
      }),
    listReviews: () => request('/admin/reviews'),
    removeReview: (id) =>
      request(`/admin/reviews/${id}`, { method: 'DELETE' }),
  },

  categories: {
    list: () => request('/categories'),
    create: (payload) =>
      request('/categories', { method: 'POST', body: JSON.stringify(payload) }),
    remove: (id) =>
      request(`/categories/${id}`, { method: 'DELETE' }),
  },

  marketPrices: {
    list: (params = {}) => {
      const qs = new URLSearchParams();
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
      });
      const query = qs.toString();
      return request(`/market-prices${query ? `?${query}` : ''}`);
    },
    create: (payload) =>
      request('/market-prices', { method: 'POST', body: JSON.stringify(payload) }),
    syncMarketPrices: (payload = {}) =>
      request('/market-prices/sync', { method: 'POST', body: JSON.stringify(payload) }),
  },
};

export const syncMarketPrices = api.marketPrices.syncMarketPrices;

export default api;
