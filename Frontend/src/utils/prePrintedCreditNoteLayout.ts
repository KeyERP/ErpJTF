// src/utils/prePrintedCreditNoteLayout.ts
//
// Physical measurements of the pre-printed Credit Note:
// ─────────────────────────────────────────────────────────────────
// Page size   : Width 21.7cm (217mm), Length 13.9cm (139mm)
// Margins     : ~10mm left and right
// ─────────────────────────────────────────────────────────────────

export const PREPRINTED_CN_LAYOUT = {
    page: {
        width: 217,      // Custom half-page layout
        height: 139,
    },

    customerName: {
        x: 22,
        y: 29.5,
    },

    vatRegNo: {
        x: 38,
        y: 37,
    },

    svatNo: {
        x: 102,
        y: 37,
    },

    invoiceDate: {
        x: 38,
        y: 44.5,
    },

    invoiceNo: {
        x: 102,
        y: 44.5,
    },

    creditNoteNo: {
        x: 175,
        y: 29.5,
    },

    creditNoteDate: {
        x: 175,
        y: 35.5,
    },

    handChitDate: {
        x: 175,
        y: 41,
    },

    lessInvoiceNo: {
        x: 175,
        y: 47,
    },

    table: {
        startY: 57,
        rowHeight: 6.5,

        lineNoX: 14,
        refDocNoX: 18,
        qtyX: 52,
        itemX: 56,
        unitRateX: 152,
        salesValueX: 172,
        vatX: 192,
        totalSalesX: 214,
    },

    footer: {
        grandTotalX: 214,
        grandTotalY: 110,

        checkedByX: 35,
        approvedByX: 85,
        userIdX: 166,
        timeX: 201,
        y: 129,
    }
};
