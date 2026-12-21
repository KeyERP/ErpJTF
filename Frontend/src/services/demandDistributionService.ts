import { authenticatedFetch } from '../utils/api';

const API_BASE_URL = '/api/demand-distribution';

export const demandDistributionService = {
    // Requests
    getRequests: async () => {
        const response = await authenticatedFetch(`${API_BASE_URL}/requests`);
        return await response.json();
    },
    getItemsSummary: async () => {
        const response = await authenticatedFetch(`${API_BASE_URL}/items-summary`);
        return await response.json();
    },
    getRequestDetails: async (id: number | string) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/requests/${id}`);
        return await response.json();
    },
    getApprovedRequests: async () => {
        const response = await authenticatedFetch(`${API_BASE_URL}/requests/approved`);
        return await response.json();
    },
    createRequest: async (data: any) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/requests`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        return await response.json();
    },
    approveRequest: async (id: number | string, approvalData?: any) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/requests/${id}/approve`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(approvalData || {}),
        });
        return await response.json();
    },

    // Distributions (legacy)
    getDistributions: async () => {
        const response = await authenticatedFetch(`${API_BASE_URL}/distributions`);
        return await response.json();
    },
    createDistribution: async (data: any) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/distributions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        return await response.json();
    },

    // Full document-chain tracking pipeline
    getTrackingPipeline: async () => {
        const response = await authenticatedFetch(`${API_BASE_URL}/tracking`);
        return await response.json();
    },
};
