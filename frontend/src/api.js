
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

async function request(path, options = {}) {
  const token = localStorage.getItem('appointo_token');

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong');
  }

  return data;
}

export const api = {
  signup: (payload) =>
    request('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  me: () => request('/auth/me'),

  logout: () => {
    localStorage.removeItem('appointo_token');
  },

  businesses: () => request('/businesses'),
  business: (id) => request(`/businesses/${id}`),
  availability: (businessId, date) =>
  request(`/businesses/${businessId}/availability?date=${date}`),
  bookings: () => request('/bookings'),

  createBooking: (payload) =>
    request('/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateBooking: (id, status) =>
    request(`/bookings/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  createBusiness: (payload) =>
    request('/businesses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createService: (businessId, payload) =>
    request(`/businesses/${businessId}/services`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
