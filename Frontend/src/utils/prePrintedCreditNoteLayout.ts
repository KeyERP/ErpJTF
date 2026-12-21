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
        y: 39, // Shifted 9mm down (29.5 -> 38.5)
    },

    vatRegNo: {
        x: 38, // Same as invoiceDate.x
        y: 54, // 5.6cm from the top
    },

    svatNo: {
        x: 107, // Same as invoiceNo.x
        y: 55, // 5.6cm from the top
    },

    invoiceDate: {
        x: 38,
        y: 62, // Shifted 15mm down (44.5 -> 59.5)
    },

    invoiceNo: {
        x: 107, // Shifted 5mm right (102 -> 107)
        y: 62, // Shifted 15mm down (44.5 -> 59.5)
    },

    creditNoteNo: {
        x: 190, // Shifted 14mm right (175 -> 189)
        y: 39, // Shifted 9mm down (29.5 -> 38.5)
    },

    creditNoteDate: {
        x: 190, // Shifted 14mm right (175 -> 189)
        y: 47, // Shifted 9mm down (35.5 -> 44.5)
    },

    handChitDate: {
        x: 190, // Shifted 14mm right (175 -> 189)
        y: 55, // Shifted 9mm down (41 -> 50)
    },

    lessInvoiceNo: {
        x: 190, // Shifted 14mm right (175 -> 189)
        y: 62, // Shifted 9mm down (47 -> 56)
    },

    table: {
        startY: 79, // Shifted 20mm down (57 -> 77)
        rowHeight: 6.5,

        lineNoX: 14,
        refDocNoX: 22, // Shifted 4mm right (18 -> 22)
        qtyX: 62, // Shifted 10mm right (52 -> 62)
        itemX: 65, // Shifted 9mm right (56 -> 65)
        unitRateX: 147, // Shifted 5mm left (152 -> 147)
        salesValueX: 168, // Shifted 4mm left (172 -> 168)
        vatX: 188, // Shifted 4mm left (192 -> 188)
        totalSalesX: 214,
    },

    footer: {
        grandTotalX: 214,
        grandTotalY: 110, // Shifted 20mm up (130 -> 110)

        checkedByX: 35,
        approvedByX: 85,
        userIdX: 159, // Shifted 7mm left (166 -> 159)
        timeX: 199, // Shifted 2mm left (201 -> 199)
        y: 131, // Shifted 2mm down (129 -> 131)
    }
};
