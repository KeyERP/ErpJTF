import { authenticatedFetch } from '../utils/api';

export interface DashboardStats {
    counts: {
        total_invoices: number;
        total_sales: number;
        paid_amount: number;
        overdue_amount: number;
    };
    recent_invoices: {
        id: string; // invoice_number
        client: string;
        amount: number;
        due: string; // date
    }[];
    top_items: {
        name: string;
        units: number;
    }[];
    slow_items?: {
        name: string;
        units: number;
    }[];
    customer_stats?: {
        name: string;
        value: number;
    }[];
    sales_trend: {
        name: string; // e.g. "Mon" or date
        sales: number;
    }[];
    monthly_sales_trend?: {
        name: string;
        sales: number;
    }[];
    daily_activities?: {
        time: string;
        action: string;
    }[];
}

export const fetchDashboardStats = async (): Promise<DashboardStats | null> => {
    try {
        const res = await authenticatedFetch('/api/dashboard/stats');
        if (!res.ok) {
            console.error("Failed to fetch dashboard stats:", res.statusText);
            return null;
        }
        const data = await res.json();
        if (data.success) {
            return data;
        }
        return null;
    } catch (error) {
        console.error("Error fetching dashboard stats:", error);
        return null;
    }
};
