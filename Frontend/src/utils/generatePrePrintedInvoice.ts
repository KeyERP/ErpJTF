import jsPDF from "jspdf";
import numberToWords from "./AmountInWords";

import {
    PREPRINTED_LAYOUT
} from "./prePrintedInvoiceLayout";

import { drawText } from "./pdfDraw";

import type {
    InvoicePDFData
} from "./generateInvoicePDF";

export async function generatePrePrintedInvoice(
    data: InvoicePDFData
): Promise<jsPDF> {

    const doc = new jsPDF({

        orientation: "portrait",

        unit: "mm",

        format: "letter"

    });

    doc.setFont("courier");

    doc.setFontSize(10);

    const formattedInvoiceDate = data.invoice_date
        ? new Date(data.invoice_date).toLocaleDateString('en-GB')
        : "";

    drawText(
        doc,
        formattedInvoiceDate,
        PREPRINTED_LAYOUT.date.x,
        PREPRINTED_LAYOUT.date.y
    );

    // Invoice type heading (TAX INVOICE / INVOICE)
    doc.setFont("courier", "bold");
    doc.setFontSize(11);
    drawText(
        doc,
        data.invoice_type === 'Tax Invoice' ? 'TAX INVOICE' : 'INVOICE',
        PREPRINTED_LAYOUT.invoiceType.x,
        PREPRINTED_LAYOUT.invoiceType.y,
        { align: 'center' }
    );
    doc.setFont("courier", "normal");
    doc.setFontSize(10);

    drawText(
        doc,
        data.invoice_number,
        PREPRINTED_LAYOUT.invoiceNo.x,
        PREPRINTED_LAYOUT.invoiceNo.y
    );

    drawText(
        doc,
        data.customer.tin ?? "",
        PREPRINTED_LAYOUT.purchaser.tin.x,
        PREPRINTED_LAYOUT.purchaser.tin.y
    );

    drawText(
        doc,
        data.customer.name,
        PREPRINTED_LAYOUT.purchaser.name.x,
        PREPRINTED_LAYOUT.purchaser.name.y
    );

    drawText(
        doc,
        data.customer.address ?? "",
        PREPRINTED_LAYOUT.purchaser.address.x,
        PREPRINTED_LAYOUT.purchaser.address.y
    );

    drawText(
        doc,
        data.customer.email ?? "",
        PREPRINTED_LAYOUT.purchaser.email.x,
        PREPRINTED_LAYOUT.purchaser.email.y
    );

    drawText(
        doc,
        data.customer.tel ?? "",
        PREPRINTED_LAYOUT.purchaser.tel.x,
        PREPRINTED_LAYOUT.purchaser.tel.y
    );

    const formattedDeliveryDate = data.date_of_delivery
        ? new Date(data.date_of_delivery).toLocaleDateString('en-GB')
        : "";

    drawText(
        doc,
        formattedDeliveryDate,
        PREPRINTED_LAYOUT.deliveryDate.x,
        PREPRINTED_LAYOUT.deliveryDate.y
    );

    drawText(
        doc,
        data.place_of_supply ?? "",
        PREPRINTED_LAYOUT.placeOfSupply.x,
        PREPRINTED_LAYOUT.placeOfSupply.y
    );

    let y = PREPRINTED_LAYOUT.table.startY;

    data.items.forEach((item, index) => {

        const itemAmount = item.quantity * item.unit_price;

        // Ref. column: sequential row number
        drawText(doc,
            String(index + 1),
            PREPRINTED_LAYOUT.table.refX,
            y);

        drawText(doc,
            item.item_name,
            PREPRINTED_LAYOUT.table.descriptionX,
            y);

        const uomLabel = item.uom?.trim().toLowerCase() === 'each'
            ? 'EA'
            : item.uom ?? "";

        drawText(doc,
            uomLabel,
            PREPRINTED_LAYOUT.table.unitX,
            y);

        drawText(doc,
            item.quantity.toFixed(2),
            PREPRINTED_LAYOUT.table.qtyX,
            y,
            { align: "right" });

        drawText(doc,
            item.unit_price.toFixed(2),
            PREPRINTED_LAYOUT.table.rateX,
            y,
            { align: "right" });

        drawText(doc,
            itemAmount.toFixed(2),
            PREPRINTED_LAYOUT.table.itemAmountX,
            y,
            { align: "right" });

        drawText(doc,
            (item.discount_percentage ?? 0).toFixed(2),
            PREPRINTED_LAYOUT.table.discountX,
            y,
            { align: "right" });

        drawText(doc,
            item.total.toFixed(2),
            PREPRINTED_LAYOUT.table.totalX,
            y,
            { align: "right" });

        y += PREPRINTED_LAYOUT.table.rowHeight;

    });

    // ── RIGHT SECTION: Totals summary (x: 140.5 → 210.5, 7cm wide) ────────
    const lx  = PREPRINTED_LAYOUT.footer.totalsLabelX;
    const vx  = PREPRINTED_LAYOUT.footer.totalsValueX;
    const totalValueOfSupply = data.subTotal - (data.discountAmount || 0);

    doc.setFont("courier", "normal");
    doc.setFontSize(9);

    // Row 1 – Total Value of Supply
    drawText(doc, "Total Value of Supply",        lx, PREPRINTED_LAYOUT.footer.totalValueOfSupply.y);
    drawText(doc, `Rs. ${totalValueOfSupply.toFixed(2)}`, vx, PREPRINTED_LAYOUT.footer.totalValueOfSupply.y, { align: "right" });

    // Row 2 – VAT (only when applicable)
    let nextTotalsY = PREPRINTED_LAYOUT.footer.vatAmount.y;
    if (data.includeVat) {
        drawText(doc, "VAT Amount (18%)",             lx, nextTotalsY);
        drawText(doc, `Rs. ${data.vatAmount.toFixed(2)}`, vx, nextTotalsY, { align: "right" });
        nextTotalsY += PREPRINTED_LAYOUT.footer.extraTaxRowSpacing;
    }

    // Additional applied taxes (e.g. 5% new tax)
    (data.appliedTaxes || []).forEach((t) => {
        drawText(doc, `${t.tax_name} (${t.tax_rate}%)`,   lx, nextTotalsY);
        drawText(doc, `Rs. ${t.tax_amount.toFixed(2)}`,    vx, nextTotalsY, { align: "right" });
        nextTotalsY += PREPRINTED_LAYOUT.footer.extraTaxRowSpacing;
    });

    // Last row – Grand Total (bold), label split across two lines to avoid overflow
    doc.setFont("courier", "bold");
    const grandTotalY = PREPRINTED_LAYOUT.footer.grandTotal.y;
    drawText(doc, "Total Amount",  lx, grandTotalY);
    drawText(doc, "(Incl. VAT)",   lx, grandTotalY + 4);
    drawText(doc, `Rs. ${data.grandTotal.toFixed(2)}`, vx, grandTotalY + 2, { align: "right" });
    doc.setFont("courier", "normal");

    // ── LEFT SECTION: labels & values (x: 5.5 → 140.5, 13.5cm wide) ────────
    doc.setFontSize(9);

    // Amount in words — wrapped to 2 lines so it stays within the 13.5cm left box
    // Available width = 140.5mm - amountWords.x = ~88mm; use splitTextToSize to wrap.
    const amountWordsFull = numberToWords(data.grandTotal);
    const maxAmountWordsWidth = 88;  // mm available before the divider
    const amountWordLines = doc.splitTextToSize(amountWordsFull, maxAmountWordsWidth);
    const awX = PREPRINTED_LAYOUT.footer.amountWords.x;
    const awY = PREPRINTED_LAYOUT.footer.amountWords.y;
    doc.text(amountWordLines.slice(0, 2), awX, awY, { lineHeightFactor: 1.4 });

    drawText(
        doc,
        data.paymentMode ?? "",
        PREPRINTED_LAYOUT.footer.paymentMode.x,
        PREPRINTED_LAYOUT.footer.paymentMode.y
    );

    const timeOnly = data.preparedAt.includes(',') 
        ? data.preparedAt.split(',')[1].trim()   // "7/6/2026, 3:45:00 PM" → "3:45:00 PM"
        : data.preparedAt;                        // already a time string

    drawText(
        doc,
        `${data.preparedBy} || ${timeOnly}`,
        PREPRINTED_LAYOUT.footer.preparedBy.x,
        PREPRINTED_LAYOUT.footer.preparedBy.y
    );

    drawText(
        doc,
        `${data.salesCode} / ${data.salesmanCode}`,
        PREPRINTED_LAYOUT.footer.salesCode.x,
        PREPRINTED_LAYOUT.footer.salesCode.y
    );

    return doc;

}
