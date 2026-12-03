import { authenticatedFetch } from '../utils/api';

const API_BASE_URL = '/api/inventory';

export const inventoryService = {
    // Dashboard
    getDashboardStats: async () => {
        const response = await authenticatedFetch(`${API_BASE_URL}/dashboard/stats`);
        return response.json();
    },

    // GRN
    createGRN: async (data: any) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/grn`, {
            method: 'POST',
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error('Failed to create GRN');
        return response.json();
    },
    getGRNs: async () => {
        const response = await authenticatedFetch(`${API_BASE_URL}/grn`);
        return response.json();
    },
    getGRNById: async (id: string) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/grn/${id}`);
        return response.json();
    },

    // Adjustments
    createAdjustment: async (data: any) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/adjustment`, {
            method: 'POST',
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error('Failed to create adjustment');
        return response.json();
    },
    approveAdjustment: async (id: string) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/adjustment/${id}/approve`, {
            method: 'POST',
        });
        if (!response.ok) throw new Error('Failed to approve adjustment');
        return response.json();
    },
    getAdjustments: async () => {
        const response = await authenticatedFetch(`${API_BASE_URL}/adjustment`);
        return response.json();
    },

    // Transfers
    createTransfer: async (data: any) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/transfer`, {
            method: 'POST',
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error('Failed to create transfer');
        return response.json();
    },
    sendTransfer: async (id: string) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/transfer/${id}/send`, {
            method: 'POST',
        });
        if (!response.ok) throw new Error('Failed to send transfer');
        return response.json();
    },
    receiveTransfer: async (id: string) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/transfer/${id}/receive`, {
            method: 'POST',
        });
        if (!response.ok) throw new Error('Failed to receive transfer');
        return response.json();
    },
    getTransfers: async () => {
        const response = await authenticatedFetch(`${API_BASE_URL}/transfer`);
        return response.json();
    },
};
