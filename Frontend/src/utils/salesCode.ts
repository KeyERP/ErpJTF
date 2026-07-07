// ─────────────────────────────────────────────────────────────────────────
// Auto-generates Sales Code (per-invoice) and Salesman Code (per-user).
//
// IMPORTANT LIMITATION: getNextSalesCode() computes "max existing + 1" on
// the client from whatever invoice list is already loaded. This is fine for
// low-traffic/single-admin use, but if two people can create invoices at
// the same time, two invoices could get the same code (a race condition).
// For real safety, this increment should happen server-side (e.g. the
// backend returns the next sales_code the same way it already generates
// invoice_number). Swap getNextSalesCode's body for an API call once that
// endpoint exists — the call sites don't need to change.
// ─────────────────────────────────────────────────────────────────────────

const SALES_CODE_PREFIX = 'SC-';
const SALESMAN_CODE_PREFIX = 'SM-';

/**
 * Given a list of existing invoices (each optionally having a `sales_code`
 * field like "SC-004"), returns the next sequential code, e.g. "SC-005".
 */
export function getNextSalesCode(existingInvoices: { sales_code?: string }[]): string {
    let maxNum = 0;
    for (const inv of existingInvoices) {
        const match = inv.sales_code?.match(/(\d+)$/);
        if (match) {
            const n = parseInt(match[1], 10);
            if (n > maxNum) maxNum = n;
        }
    }
    return `${SALES_CODE_PREFIX}${String(maxNum + 1).padStart(3, '0')}`;
}

/**
 * Derives a stable code for the logged-in salesperson from their user id,
 * so it never needs to be typed manually. e.g. user.id = 7 -> "SM-007"
 */
export function getSalesmanCode(userId: number | string): string {
    return `${SALESMAN_CODE_PREFIX}${String(userId).padStart(3, '0')}`;
}
