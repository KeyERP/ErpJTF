import { authenticatedFetch } from '../utils/api';

export const demandForecastService = {
  getRequests: async () => {
    const res = await authenticatedFetch('/api/demand-forecasts/requests');
    return await res.json();
  },

  createRequest: async (payload: any) => {
    const res = await authenticatedFetch('/api/demand-forecasts/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    return await res.json();
  },

  approveRequest: async (id: number | string, type: 'Raw Material' | 'Procurement') => {
    const res = await authenticatedFetch(`/api/demand-forecasts/requests/${id}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type })
    });
    return await res.json();
  },

  getRequestById: async (id: number | string) => {
    const res = await authenticatedFetch(`/api/demand-forecasts/requests/${id}`);
    return await res.json();
  }
};
