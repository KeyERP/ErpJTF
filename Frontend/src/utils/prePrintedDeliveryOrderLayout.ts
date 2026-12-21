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
        x: 15,           // next to M/S. (28 - 13)
        y: 20,           // Shifted 2mm down (18 -> 20)
    },

    metadata: {
        y: 30,           // Shifted 2mm down (28 -> 30)
        invoiceDateX: 28, // (40 - 12)
        invoiceNoX: 73,  // (85 - 12)
        doNoX: 151,      // (157 - 6)
        locationX: 196,  // (202 - 6)
    },

    table: {
        startY: 44,       // Shifted 2mm down (42 -> 44)
        rowHeight: 6.5,

        lineNoX: 6,        // (9 - 3)
        stockNoX: 13,      // (21 - 8)
        descriptionX: 32,  // (40 - 8)
        uomX: 138,         // (143 - 5)
        orderedQtyX: 168,  // right-aligned (171 - 3)
        issuedQtyX: 192,   // right-aligned (197 - 5)
        balanceQtyX: 213,  // right-aligned (218 - 5)

    },

    footer: {
        y1: 121,          // Shifted 2mm down (119 -> 121)
        boNoX: 78,        // (88 - 10)
        receiverNameX: 113, // (121 - 8)
        nicNoX: 172,      // (178 - 6)

        y2: 136,          // Shifted 2mm down (134 -> 136)
        vehicleNoX: 114,  // (122 - 8)
        userIdX: 160,     // (166 - 6)
        timeX: 195,       // (201 - 6)
    }
};

