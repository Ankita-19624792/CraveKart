const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

export async function apiRequest(path, { method = 'GET', body, token, headers = {} } = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }
  return data;
}

export const authApi = {
  register: (payload) => apiRequest('/api/auth/register', { method: 'POST', body: payload }),
  login: (payload) => apiRequest('/api/auth/login', { method: 'POST', body: payload }),
  demoLogin: (payload) => apiRequest('/api/auth/demo-login', { method: 'POST', body: payload }),
  me: (token) => apiRequest('/api/auth/me', { token }),
};

export const userApi = {
  getProfile: (token) => apiRequest('/api/users/profile', { token }),
  updateProfile: (token, body) => apiRequest('/api/users/profile', { method: 'PATCH', token, body }),
  updatePreferences: (token, body) =>
    apiRequest('/api/users/preferences', { method: 'PATCH', token, body }),
};

export const cafeApi = {
  listAll: () => apiRequest('/api/cafes'),
  getStats: (token, cafeId) => apiRequest(`/api/cafes/${cafeId}/stats`, { token }),
  toggleOnline: (token, cafeId) =>
    apiRequest(`/api/cafes/${cafeId}/online`, { method: 'PATCH', token }),
  addMenuItem: (token, cafeId, body) =>
    apiRequest(`/api/cafes/${cafeId}/menu`, { method: 'POST', token, body }),
  updateMenuItem: (token, cafeId, itemId, body) =>
    apiRequest(`/api/cafes/${cafeId}/menu/${itemId}`, { method: 'PATCH', token, body }),
  deleteMenuItem: (token, cafeId, itemId) =>
    apiRequest(`/api/cafes/${cafeId}/menu/${itemId}`, { method: 'DELETE', token }),
  getProfile: (token) => apiRequest('/api/cafes/profile', { token }),
  updateProfile: (token, body) => apiRequest('/api/cafes/profile', { method: 'PUT', token, body }),
  listRestaurants: (token) => apiRequest('/api/cafes/restaurants', { token }),
};

export const orderApi = {
  list: (token) => apiRequest('/api/orders', { token }),
  create: (token, body) => apiRequest('/api/orders', { method: 'POST', token, body }),
  updateStatus: (token, orderId, body) =>
    apiRequest(`/api/orders/${orderId}/status`, { method: 'PATCH', token, body }),
  cancel: (token, orderId, body) =>
    apiRequest(`/api/orders/${orderId}/cancel`, { method: 'PATCH', token, body }),
  assignVolunteer: (token, orderId) =>
    apiRequest(`/api/orders/${orderId}/assign-volunteer`, { method: 'POST', token }),
};

export const reviewApi = {
  list: () => apiRequest('/api/reviews'),
  create: (token, body) => apiRequest('/api/reviews', { method: 'POST', token, body }),
  reply: (token, reviewId, replyText) =>
    apiRequest(`/api/reviews/${reviewId}/reply`, {
      method: 'POST',
      token,
      body: { replyText },
    }),
  helpful: (token, reviewId) =>
    apiRequest(`/api/reviews/${reviewId}/helpful`, { method: 'POST', token }),
};

export const volunteerApi = {
  list: (token) => apiRequest('/api/volunteers', { token }),
  toggleMyOnline: (token) => apiRequest('/api/volunteers/me/online', { method: 'PATCH', token }),
  toggleStatusById: (token, volunteerId) =>
    apiRequest(`/api/volunteers/${volunteerId}/online`, { method: 'PATCH', token }),
};

export const adminApi = {
  getOverview: (token) => apiRequest('/api/admin/overview', { token }),
};

export const discoverApi = {
  searchFoods: (params = {}) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') sp.set(k, String(v));
    });
    const qs = sp.toString();
    return apiRequest(`/api/discover/foods${qs ? `?${qs}` : ''}`);
  },
  getMysteryBags: (params = {}) => {
    const sp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') sp.set(k, String(v));
    });
    const qs = sp.toString();
    return apiRequest(`/api/discover/mystery${qs ? `?${qs}` : ''}`);
  },
  getSimilarDishes: (itemId, limit = 4) =>
    apiRequest(`/api/discover/similar/${encodeURIComponent(itemId)}?limit=${limit}`),
  claimMysteryBag: (token, body) =>
    apiRequest('/api/discover/mystery/claim', { method: 'POST', token, body }),
};

export const resaleApi = {
  list: (token) => apiRequest('/api/resale', { token }),
  claim: (token, listingId, body = {}) =>
    apiRequest(`/api/resale/${listingId}/claim`, { method: 'POST', token, body }),
  listFromOrder: (token, orderId, body = {}) =>
    apiRequest(`/api/resale/from-order/${orderId}`, { method: 'POST', token, body }),
};

export const loyaltyApi = {
  getWallet: (token) => apiRequest('/api/loyalty', { token }),
  validate: (token, body) => apiRequest('/api/loyalty/validate', { method: 'POST', token, body }),
  redeem: (token, body) => apiRequest('/api/loyalty/redeem', { method: 'POST', token, body }),
};

export const paymentApi = {
  createSession: (token, body) =>
    apiRequest('/api/payments/session', { method: 'POST', token, body }),
  simulate: (token, body) =>
    apiRequest('/api/payments/simulate', { method: 'POST', token, body }),
};

export const communityApi = {
  listMessages: (token, roomId, limit = 50) =>
    apiRequest(`/api/community/${encodeURIComponent(roomId)}/messages?limit=${limit}`, { token }),
  sendMessage: (token, roomId, text) =>
    apiRequest(`/api/community/${encodeURIComponent(roomId)}/messages`, {
      method: 'POST',
      token,
      body: { text },
    }),
};

export { API_BASE_URL };
