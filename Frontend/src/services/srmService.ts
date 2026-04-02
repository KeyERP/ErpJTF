import { authenticatedFetch } from '../utils/api';

const API_BASE_URL = '/api/srm';

export const srmService = {
    // Procurement Catalog
    getCatalog: async () => {
        const response = await authenticatedFetch(`${API_BASE_URL}/catalog`);
        if (!response.ok) throw new Error('Failed to fetch procurement catalog');
        return response.json();
    },

    // Supplier Offers
    submitOffer: async (data: { items: any[], notes?: string }) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/offers`, {
            method: 'POST',
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error('Failed to submit offer');
        return response.json();
    },

    getMyOffers: async () => {
        const response = await authenticatedFetch(`${API_BASE_URL}/my-offers`);
        if (!response.ok) throw new Error('Failed to fetch your offers');
        return response.json();
    }
};
