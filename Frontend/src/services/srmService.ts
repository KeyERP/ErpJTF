import { authenticatedFetch } from '../utils/api';

const API_BASE_URL = '/api/srm';

export const srmService = {
    // Procurement Catalog
    getCatalog: async () => {
        const response = await authenticatedFetch(`${API_BASE_URL}/catalog`);
        if (!response.ok) throw new Error('Failed to fetch procurement catalog');
        return response.json();
    },

    updateCatalogItem: async (data: any) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/catalog/update`, {
            method: 'POST',
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error('Failed to update catalog item');
        return response.json();
    },

    // Supplier Requests
    submitRequest: async (data: { items: any[], notes?: string }) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/requests`, {
            method: 'POST',
            body: JSON.stringify(data),
        });
        if (!response.ok) throw new Error('Failed to submit request');
        return response.json();
    },

    getRequests: async () => {
        const response = await authenticatedFetch(`${API_BASE_URL}/requests`);
        if (!response.ok) throw new Error('Failed to fetch requests');
        return response.json();
    },

    getRequestDetails: async (id: number) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/requests/${id}`);
        if (!response.ok) throw new Error('Failed to fetch request details');
        return response.json();
    },

    convertRequestToPO: async (id: number) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/requests/${id}/convert`, {
            method: 'POST',
        });
        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Failed to convert request to PO');
        }
        return response.json();
    },

    // Purchase Orders
    getPurchaseOrders: async () => {
        const response = await authenticatedFetch(`${API_BASE_URL}/pos`);
        if (!response.ok) throw new Error('Failed to fetch purchase orders');
        return response.json();
    },

    getActivePOs: async (supplierId?: number) => {
        const url = supplierId ? `${API_BASE_URL}/pos/active?supplier_id=${supplierId}` : `${API_BASE_URL}/pos/active`;
        const response = await authenticatedFetch(url);
        if (!response.ok) throw new Error('Failed to fetch active POs');
        return response.json();
    },

    getPODetails: async (id: number) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/pos/${id}`);
        if (!response.ok) throw new Error('Failed to fetch PO details');
        return response.json();
    },

    createPurchaseOrder: async (data: any) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/pos`, {
            method: 'POST',
            body: JSON.stringify(data),
        });
        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Failed to create Purchase Order');
        }
        return response.json();
    },

    updateRequestStatus: async (id: number, status: string) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/requests/${id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status }),
        });
        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Failed to update request status');
        }
        return response.json();
    },

    updatePurchaseOrderStatus: async (id: number, status: string) => {
        const response = await authenticatedFetch(`${API_BASE_URL}/pos/${id}/status`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status }),
        });
        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error || 'Failed to update purchase order status');
        }
        return response.json();
    }
};
