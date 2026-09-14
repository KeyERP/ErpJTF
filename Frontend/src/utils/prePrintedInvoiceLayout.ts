// src/utils/prePrintedInvoiceLayout.ts
//
// Physical measurements of the pre-printed bill:
// ─────────────────────────────────────────────────────────────────
// Page        : Letter  216 × 279 mm
// Left margin : ~5.5 mm
// Right margin: ~210.5 mm  (page width - 5.5 mm)
//
// BOTTOM RECTANGLE
//   Total length : 20.5 cm = 205 mm  (x: 5.5 → 210.5)
//   Height       :  3.0 cm =  30 mm
//   Top edge     : ~237 mm  (y = 237)
//   Bottom edge  : ~267 mm  (y = 267)
//
//   Left section (13.5 cm = 135 mm) : x 5.5 → 140.5
//     Contains: Amount in words, Mode of payment, User ID & Time, Sales Code
//
//   Right section (7 cm = 70 mm)    : x 140.5 → 210.5
//     Contains: Total Value of Supply, VAT, Extra taxes, Grand Total
//
// CORRECTION LOG (applied from printed test sheet, 2026-07-06):
//   Date              : +1.5cm down
//   Invoice No        : +1.5cm down, +1cm right
//   Date of Delivery  : -0.5cm up
//   Place of Supply   : -0.5cm up
//   Item list start   : +0.7cm down
//   Ref X             : -1cm left
//   Description X     : -1cm left
//   U/M X             : -1.4cm left
//   Order Qty X       : -1cm left
//   Unit Rate X       : -0.8cm left
//   Item Amount X     : +0.2cm right
//   Item Dis% X       : -0.1cm left
//   Amount (total) X  : +0.8cm right
//   Amount in words   : +1cm right, +0.2cm down
//   Mode of payment   : +1cm right, +0.2cm down
//   User ID           : -0.6cm up, +0.5cm right
//   Time              : -0.6cm up, -2.5cm left
//   Sales Code        : -0.6cm up, -4cm left
// ─────────────────────────────────────────────────────────────────

export const PRINT_OFFSET = {
    x: 0,
    y: 0,
};

export const PREPRINTED_LAYOUT = {

    page: {
        width: 216,      // Letter
        height: 279,
    },

    // Corrected: +15mm down
    date: {
        x: 18,
        y: 39,
    },

    invoiceType: {
        x: 108,   // horizontally centered in the top box
        y: 30,    // corrected: -8mm up
    },

    // Corrected: +15mm down, +10mm right
    invoiceNo: {
        x: 170,
        y: 39,
    },

    supplier: {

        tin: {
            x: 33,
            y: 42,
        },

        name: {
            x: 33,
            y: 49,
        },

        address: {
            x: 33,
            y: 56,
        },

        email: {
            x: 33,
            y: 69,
        },

        tel: {
            x: 33,
            y: 76,
        }

    },

    purchaser: {

        tin: {
            x: 140,
            y: 47,
        },

        name: {
            x: 140,
            y: 53, // Shifted 4mm down (49 -> 53)
        },

        address: {
            x: 140,
            y: 59, // Shifted 3mm down (56 -> 59)
        },

        email: {
            x: 140,
            y: 69,
        },

        tel: {
            x: 140,
            y: 76,
        }

    },

    // Corrected: -5mm up
    deliveryDate: {
        x: 34,
        y: 84,
    },

    // Corrected: -5mm up
    placeOfSupply: {
        x: 139,
        y: 84,
    },

    table: {

        // Corrected: +7mm down
        startY: 113,

        rowHeight: 7,

        refX: 8,    // shifted right to center inside column (2 -> 8)
        descriptionX: 18,   // shifted right to start inside column (12 -> 18)
        unitX: 98,   // corrected: -14mm left
        qtyX: 118,  // corrected: -10mm left
        rateX: 139,  // corrected: -8mm left
        itemAmountX: 169,  // corrected: +2mm right
        discountX: 182,  // corrected: -1mm left
        totalX: 209.5, // adjusted 1.5mm left to ensure last digit is not hidden in margin

    },

    // ── BOTTOM RECTANGLE ────────────────────────────────────────────────────
    // Rectangle: x=5.5, y=237, w=205, h=30
    // Divider between left/right at x=140.5
    footer: {

        // ── LEFT SECTION (x: 5.5 → 140.5, 13.5 cm) ──────────────────────
        // Corrected: -20mm left
        amountWords: {
            x: 32,
            y: 245,
        },

        // Corrected: -20mm left, +1mm down
        paymentMode: {
            x: 32,
            y: 253,
        },

        // User ID and Time merged into one field ("||" separator)
        // Corrected: -10mm left, +6mm down
        preparedBy: {
            x: 36, // Shifted right to avoid overlapping label "USER ID & TIME:"
            y: 261, // Shifted 1mm up (262 -> 261)
        },

        // Not used separately anymore — merged into preparedBy with "||" separator
        preparedTime: {
            x: 36, // Shifted right to avoid overlapping label "USER ID & TIME:"
            y: 261, // Shifted 1mm up (262 -> 261)
        },

        // Corrected: -10mm left, +6mm down
        salesCode: {
            x: 88, // Shifted right to avoid overlapping label "SALES CODE:"
            y: 261, // Shifted 1mm up (262 -> 261)
        },

        approvedBy: {
            x: 175,
            y: 256,
        },

        // ── RIGHT SECTION (x: 140.5 → 210.5, 7 cm) ──────────────────────
        totalsLabelX: 143,
        totalsValueX: 209,

        totalValueOfSupply: {
            y: 236, // Shifted up (238 -> 236)
        },

        vatAmount: {
            y: 241.5, // Shifted up (245 -> 241.5)
        },

        extraTaxStartY: 247, // Shifted up (252 -> 247)
        extraTaxRowSpacing: 5.5, // Reduced spacing to match paper lines (7 -> 5.5)

        grandTotal: {
            y: 254, // Shifted up to fit grand total box (259 -> 254)
        },

    }

};