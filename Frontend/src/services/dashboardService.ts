import { authenticatedFetch } from '../utils/api';

export interface DashboardStats {
    counts: {
        total_invoices: number;
        total_sales: number;
        paid_amount: number;
        overdue_amount: number;
        total_increment_percent: number;
        paid_growth_percent: number;
        overdue_reduction_percent: number;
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
        time?: string;
        timestamp?: string;
        action: string;
    }[];
    total_invoice_trend?: { name: string; value: number }[];
    paid_invoice_trend?: { name: string; value: number }[];
    overdue_invoice_trend?: { name: string; value: number }[];
}


export const fetchDashboardStats = async (): Promise<DashboardStats | null> => {
    try {
        const res = await authenticatedFetch('/api/dashboard/stats');
        if (!res.ok) {
            console.error("Failed to fetch dashboard stats:", res.statusText);
            return null;
        }
        const data = await res.json();
        const { success, ...stats } = data;
            return stats as any;
        return null;
    } catch (error) {
        console.error("Error fetching dashboard stats:", error);
        return null;
    }
};
