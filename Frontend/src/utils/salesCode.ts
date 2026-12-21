// ─────────────────────────────────────────────────────────────────────────
// Sales Code and Salesman Code Configuration
//
// Rules:
// 1. System generated / regular invoices: SC-003
// 2. Agent related invoices: SC-004
// 3. Admin Suthan (user_id = 1): SM-022
// 4. Other users / agents: Assigned sequential salesman codes (SM-001 ... SM-028)
// ─────────────────────────────────────────────────────────────────────────

export const SYSTEM_SALES_CODE = 'SC-003';
export const AGENT_SALES_CODE = 'SC-004';
export const ADMIN_SUTHAN_SALESMAN_CODE = 'SM-022';

/**
 * Returns the proper Sales Code:
 * - 'SC-004' for Agent invoices
 * - 'SC-003' for System/Regular invoices
 */
export function getSalesCode(isAgent: boolean = false): string {
    return isAgent ? AGENT_SALES_CODE : SYSTEM_SALES_CODE;
}

/**
 * Backward-compatible helper for invoice creation:
 * Returns SC-004 for agent invoices, SC-003 for system invoices.
 */
export function getNextSalesCode(_existingInvoices?: any[], isAgent: boolean = false): string {
    return isAgent ? AGENT_SALES_CODE : SYSTEM_SALES_CODE;
}

/**
 * Derives the Salesman Code for a given user or agent.
 * Admin Suthan (id = 1) is strictly SM-022.
 * Other users use their stored salesman_code or mapped code.
 */
export function getSalesmanCode(userOrId: any): string {
    if (!userOrId) return ADMIN_SUTHAN_SALESMAN_CODE;

    if (typeof userOrId === 'object') {
        if (userOrId.salesman_code) return userOrId.salesman_code;
        if (userOrId.salesman_number) return userOrId.salesman_number;
        const name = String(userOrId.name || '').toLowerCase();
        if (userOrId.id === 1 || name.includes('suthan')) {
            return ADMIN_SUTHAN_SALESMAN_CODE;
        }
        if (userOrId.agent_code === 'AGT-001') return 'SM-027';
        if (userOrId.agent_code === 'AGT-002') return 'SM-028';
        const idNum = Number(userOrId.id) || 1;
        if (idNum === 1) return ADMIN_SUTHAN_SALESMAN_CODE;
        return `SM-${String(idNum).padStart(3, '0')}`;
    }

    const idNum = Number(userOrId);
    if (idNum === 1) return ADMIN_SUTHAN_SALESMAN_CODE;
    return `SM-${String(idNum).padStart(3, '0')}`;
}
