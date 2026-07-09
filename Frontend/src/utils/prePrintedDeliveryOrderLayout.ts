// src/utils/prePrintedDeliveryOrderLayout.ts
//
// Physical measurements of the pre-printed Delivery Order bill:
// ─────────────────────────────────────────────────────────────────
// Page size   : Width 21.7cm (217mm), Length 13.9cm (139mm)
// Margins     : ~10mm left and right
// ─────────────────────────────────────────────────────────────────

export const PRINT_OFFSET = {
    x: 0,
    y: 0,
};

export const PREPRINTED_DO_LAYOUT = {
    page: {
        width: 217,      // Custom half-page layout
        height: 139,
    },

    customerName: {
        x: 28,           // next to M/S. (23 + 5)
        y: 17,           // (20 - 3)
    },

    metadata: {
        y: 27,           // Row containing Invoice Date, Invoice No, D.O. No, Location (28 - 1)
        invoiceDateX: 40, // (34 + 6)
        invoiceNoX: 85,  // (74 + 11)
        doNoX: 157,      // (138 + 19)
        locationX: 202,  // (184 + 18)
    },

    table: {
        startY: 42,       // First item line Y
        rowHeight: 6.5,

        lineNoX: 9,        // (14 - 5)
        stockNoX: 21,      // (26 - 5)
        descriptionX: 40,  // (45 - 5)
        uomX: 138,         // (143 - 5)
        orderedQtyX: 171,  // right-aligned (176 - 5)
        issuedQtyX: 192,   // right-aligned (197 - 5)
        balanceQtyX: 213,  // right-aligned (218 - 5)

    },

    footer: {
        y1: 114,          // Row for Bo. No., Name, N.I.C No. (111 + 3)
        boNoX: 88,        // (74 + 14)
        receiverNameX: 121, // (104 + 17)
        nicNoX: 178,      // (168 + 10)

        y2: 129,          // Row for Vehicle No., User ID, Time (127 + 2)
        vehicleNoX: 122,  // (106 + 16)
        userIdX: 166,     // (154 + 12)
        timeX: 201,       // (186 + 15)
    }
};

