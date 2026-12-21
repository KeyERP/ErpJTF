export type FulfillmentStatus = 'Issued fully' | 'Partially issued' | 'Not Issued';
export type PaymentStatus = 'Outstanding' | 'Partially Paid' | 'Paid';
export type ActionTagKey = 'BO' | 'CREDIT_NOTE' | 'SPECIAL_DISCOUNT' | 'MRS' | 'CANCELLED';

export interface ActionTag {
    key: ActionTagKey;
    label: string;
    subtext?: string;
    colorClass: string;
}

export interface InvoiceStatusCalculation {
    isCancelled: boolean;
    fulfillment: {
        status: FulfillmentStatus;
        label: string;
        colorClass: string;
        deliveredQty: number;
        totalQty: number;
        percentage: number;
    };
    payment: {
        status: PaymentStatus;
        label: string;
        colorClass: string;
        totalPaid: number;
        outstandingAmount: number;
        grandTotal: number;
    };
    tags: ActionTag[];
}

/**
 * Calculates the multi-dimensional Option A status for any invoice row or detail object
 */
export function calculateInvoiceStatus(inv: any): InvoiceStatusCalculation {
    if (!inv) {
        return {
            isCancelled: false,
            fulfillment: { status: 'Not Issued', label: 'Not Issued', colorClass: 'bg-slate-500/10 text-slate-500 border border-slate-500/20', deliveredQty: 0, totalQty: 0, percentage: 0 },
            payment: { status: 'Outstanding', label: 'Outstanding', colorClass: 'bg-purple-500/10 text-purple-500 border border-purple-500/20', totalPaid: 0, outstandingAmount: 0, grandTotal: 0 },
            tags: []
        };
    }

    const isCancelled = inv.status === 0 || inv.status === '0' || inv.is_active === 0 || String(inv.status).toLowerCase() === 'cancelled' || String(inv.status).toLowerCase() === 'inactive';

    // 1. Fulfillment calculation
    const totalQty = parseFloat(inv.total_qty || (inv.items ? inv.items.reduce((s: number, i: any) => s + (parseFloat(i.quantity) || 0), 0) : 0)) || 0;
    const deliveredQty = parseFloat(inv.delivered_qty || (inv.items ? inv.items.reduce((s: number, i: any) => s + (parseFloat(i.delivered_qty) || 0), 0) : 0)) || 0;
    const deliveryStatus = String(inv.delivery_status || '').toLowerCase();

    let fulfillmentStatus: FulfillmentStatus = 'Not Issued';
    let fulfillmentColor = 'bg-slate-500/10 text-slate-500 border border-slate-500/20';

    const percentage = totalQty > 0 ? Math.min(100, Math.round((deliveredQty / totalQty) * 100)) : 0;

    if (deliveryStatus === 'fulfilled' || (totalQty > 0 && deliveredQty >= totalQty)) {
        fulfillmentStatus = 'Issued fully';
        fulfillmentColor = 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20';
    } else if (deliveryStatus === 'partial' || deliveredQty > 0) {
        fulfillmentStatus = 'Partially issued';
        fulfillmentColor = 'bg-amber-500/10 text-amber-500 border border-amber-500/20';
    } else {
        fulfillmentStatus = 'Not Issued';
        fulfillmentColor = 'bg-blue-500/10 text-blue-500 border border-blue-500/20';
    }

    // 2. Payment & Outstanding calculation
    const grandTotal = parseFloat(inv.grand_total) || 0;
    const totalPaid = parseFloat(inv.total_paid) || 0;
    const outstandingAmount = inv.outstanding_amount !== undefined 
        ? Math.max(0, parseFloat(inv.outstanding_amount) || 0)
        : Math.max(0, grandTotal - totalPaid);

    let paymentStatus: PaymentStatus = 'Outstanding';
    let paymentColor = 'bg-rose-500/10 text-rose-500 border border-rose-500/20';

    if (grandTotal > 0 && outstandingAmount <= 0.01) {
        paymentStatus = 'Paid';
        paymentColor = 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20';
    } else if (totalPaid > 0) {
        paymentStatus = 'Partially Paid';
        paymentColor = 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20';
    } else {
        paymentStatus = 'Outstanding';
        paymentColor = 'bg-rose-500/10 text-rose-500 border border-rose-500/20';
    }

    // 3. Action tags (B/O, Credit note, Special discount, MRS, Cancelled)
    const tags: ActionTag[] = [];

    if (isCancelled) {
        tags.push({
            key: 'CANCELLED',
            label: 'Cancelled',
            colorClass: 'bg-red-600 text-white font-black tracking-wider'
        });
    }

    // B/O (Balance Order)
    const hasBo = !!inv.has_bo || Number(inv.bo_count || 0) > 0 || (inv.balance_orders && inv.balance_orders.length > 0 && inv.balance_orders.some((b: any) => b.status !== 'Closed'));
    if (hasBo) {
        const boNumbers = inv.balance_orders && inv.balance_orders.length > 0 
            ? inv.balance_orders.map((b: any) => b.bo_number).filter(Boolean).join(', ')
            : '';
        tags.push({
            key: 'BO',
            label: 'B/O',
            subtext: boNumbers || (inv.bo_count ? `${inv.bo_count} B/O` : undefined),
            colorClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30'
        });
    }

    // Credit Note
    const hasCreditNote = !!inv.has_credit_note || Number(inv.cn_count || 0) > 0 || (inv.credit_notes && inv.credit_notes.length > 0);
    if (hasCreditNote) {
        const cnNumbers = inv.credit_notes && inv.credit_notes.length > 0 
            ? inv.credit_notes.map((c: any) => c.credit_note_no).filter(Boolean).join(', ')
            : '';
        tags.push({
            key: 'CREDIT_NOTE',
            label: 'Credit note',
            subtext: cnNumbers || (inv.cn_count ? `${inv.cn_count} CN` : undefined),
            colorClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30'
        });
    }

    // Special Discount
    const hasSpecialDiscount = !!inv.has_special_discount || Number(inv.sd_count || 0) > 0 || (inv.special_discounts && inv.special_discounts.length > 0) || (inv.discount_amount && parseFloat(inv.discount_amount) > 0);
    if (hasSpecialDiscount) {
        tags.push({
            key: 'SPECIAL_DISCOUNT',
            label: 'Special discount',
            colorClass: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/30'
        });
    }

    // MRS (Material Return)
    const hasMrs = !!inv.has_mrs || Number(inv.mr_count || 0) > 0 || (inv.material_returns && inv.material_returns.length > 0) || (inv.returned_qty && parseFloat(inv.returned_qty) > 0);
    if (hasMrs) {
        const mrNumbers = inv.material_returns && inv.material_returns.length > 0 
            ? inv.material_returns.map((m: any) => m.return_number).filter(Boolean).join(', ')
            : '';
        tags.push({
            key: 'MRS',
            label: 'MRS',
            subtext: mrNumbers || (inv.mr_count ? `${inv.mr_count} Returns` : undefined),
            colorClass: 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-500/30'
        });
    }

    return {
        isCancelled,
        fulfillment: {
            status: fulfillmentStatus,
            label: fulfillmentStatus,
            colorClass: fulfillmentColor,
            deliveredQty,
            totalQty,
            percentage
        },
        payment: {
            status: paymentStatus,
            label: paymentStatus,
            colorClass: paymentColor,
            totalPaid,
            outstandingAmount,
            grandTotal
        },
        tags
    };
}
