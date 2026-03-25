import { authenticatedFetch } from '../utils/api';

const API_BASE_URL = '/api/crm';

export const crmService = {
    // Catalog
    getCatalog: async () => {
        const response = await authenticatedFetch(`${API_BASE_URL}/catalog`);
        return response.json();
    },

    // Purchase Requests
    createRequest: async (data: any) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/requests`, {
            method: 'POST',
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error('Failed to create purchase request');
        return response.json();
    },
    getRequests: async () => {
        const response = await authenticatedFetch(`${API_BASE_URL}/requests`);
        return response.json();
    },
    getRequestById: async (id: number) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/requests/${id}`);
        return response.json();
    },
    updateRequestStatus: async (id: number, status: string) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/requests/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
        });
        if (!response.ok) throw new Error('Failed to update request status');
        return response.json();
    },
    convertRequestToOrder: async (id: number) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/requests/${id}/convert`, {
            method: 'POST',
        });
        if (!response.ok) throw new Error('Failed to convert request to order');
        return response.json();
    },

    // Price Rules
    getPriceRules: async () => {
        const response = await authenticatedFetch(`${API_BASE_URL}/price-rules`);
        return response.json();
    },

    updateCatalogItem: async (data: any) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/catalog-items`, {
            method: 'PATCH',
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error('Failed to update catalog item');
        return response.json();
    },

    getStockBalances: async (itemId: number) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/stock-balances/${itemId}`);
        return response.json();
    },

    updateStockBalance: async (data: any) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/stock-balances`, {
            method: 'PATCH',
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error('Failed to update stock balance');
        return response.json();
    }
};
