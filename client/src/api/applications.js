import { api } from './client.js';

const path = (id) => `/applications/${encodeURIComponent(id)}`;

export const applicationsApi = {
  list({ status, sort, search } = {}) {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (sort) params.set('sort', sort);
    if (search) params.set('search', search);
    const query = params.toString();
    return api.get(`/applications${query ? `?${query}` : ''}`).then((data) => data.applications);
  },
  stats: () => api.get('/applications/stats').then((data) => data.stats),
  get: (id) => api.get(path(id)).then((data) => data.application),
  create: (fields) => api.post('/applications', fields).then((data) => data.application),
  update: (id, changes) => api.patch(path(id), changes).then((data) => data.application),
  remove: (id) => api.delete(path(id)),
};
