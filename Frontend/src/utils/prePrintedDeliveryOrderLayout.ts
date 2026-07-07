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
        x: 23,           // next to M/S.
        y: 20,
    },

    metadata: {
        y: 28,           // Row containing Invoice Date, Invoice No, D.O. No, Location
        invoiceDateX: 34,
        invoiceNoX: 74,
        doNoX: 138,
        locationX: 184,
    },

    table: {
        startY: 42,       // First item line Y
        rowHeight: 6.5,

        stockNoX: 12,
        descriptionX: 34,
        uomX: 130,
        orderedQtyX: 151,  // right-aligned
        issuedQtyX: 172,   // right-aligned
        balanceQtyX: 198,  // right-aligned
    },

    footer: {
        y1: 111,          // Row for Bo. No., Name, N.I.C No.
        boNoX: 74,
        receiverNameX: 104,
        nicNoX: 168,

        y2: 127,          // Row for Vehicle No., User ID, Time
        vehicleNoX: 106,
        userIdX: 154,
        timeX: 186,
    }
};
