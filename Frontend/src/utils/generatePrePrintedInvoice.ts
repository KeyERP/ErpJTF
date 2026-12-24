import jsPDF from "jspdf";
import numberToWords from "./AmountInWords";
import { PREPRINTED_LAYOUT } from "./prePrintedInvoiceLayout";
import { drawText } from "./pdfDraw";
import { formatDate } from "./dateUtils";
import { formatSalesPerson, type InvoicePDFData } from "./generateInvoicePDF";

function fmtMoney(amount?: number | string): string {
    const num = typeof amount === 'number' ? amount : parseFloat(String(amount || 0));
    return (isNaN(num) ? 0 : num).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

function cleanPreparedBy(preparedByStr: string, preparedAtStr: string): string {
    if (!preparedByStr) preparedByStr = 'User';
    if (preparedByStr.includes('||')) {
        const parts = preparedByStr.split('||').map(p => p.trim());
        const userPart = parts[0] || 'User';
        const rest = parts.slice(1).join(' ');
        const timeMatch = rest.match(/(\d{1,2}:\d{2}(?:\s*:\d{2})?(?:\s*[AP]M)?)/i);
        if (timeMatch) {
            return `${userPart} || ${timeMatch[1]}`;
        }
        return `${userPart} || ${rest.replace(/\b\d{2}\/\d{2}\/\d{4}\b|\b\d{4}-\d{2}-\d{2}\b/g, '').trim()}`;
    }
    const timeMatch = preparedAtStr ? preparedAtStr.match(/(\d{1,2}:\d{2}(?:\s*:\d{2})?(?:\s*[AP]M)?)/i) : null;
    const timeVal = timeMatch ? timeMatch[1] : (preparedAtStr || '');
    return timeVal ? `${preparedByStr} || ${timeVal}` : preparedByStr;
}

export async function generatePrePrintedInvoice(
    data: InvoicePDFData
): Promise<jsPDF> {
    const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "letter"
    });

    const isTax = String(data.invoice_type || '').toLowerCase().includes('tax') && !String(data.invoice_type || '').toLowerCase().includes('non');

    doc.setFont("courier");
    doc.setFontSize(10);

    const formattedInvoiceDate = formatDate(data.invoice_date);

    drawText(
        doc,
        formattedInvoiceDate,
        PREPRINTED_LAYOUT.date.x,
        PREPRINTED_LAYOUT.date.y
    );

    // Invoice type heading (TAX INVOICE / INVOICE)
    doc.setFont("courier", "bold");
    doc.setFontSize(13);
    drawText(
        doc,
        isTax ? 'TAX INVOICE' : 'INVOICE',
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

    const formattedDeliveryDate = formatDate(data.date_of_delivery);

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
        const qty = Number(item.quantity) || 0;
        const unitPrice = Number(item.unit_price) || 0;
        const itemAmount = qty * unitPrice;
        const discPct = Math.round(Number(item.discount_percentage) || 0);
        const lineTotal = Number(item.total) || 0;

        // Ref. column: stock_number or row index
        drawText(doc,
            item.stock_number || String(index + 1),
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
            qty.toFixed(2),
            PREPRINTED_LAYOUT.table.qtyX,
            y,
            { align: "right" });

        drawText(doc,
            fmtMoney(unitPrice),
            PREPRINTED_LAYOUT.table.rateX,
            y,
            { align: "right" });

        drawText(doc,
            fmtMoney(itemAmount),
            PREPRINTED_LAYOUT.table.itemAmountX,
            y,
            { align: "right" });

        drawText(doc,
            discPct.toString(),
            PREPRINTED_LAYOUT.table.discountX,
            y,
            { align: "right" });

        drawText(doc,
            fmtMoney(lineTotal),
            PREPRINTED_LAYOUT.table.totalX,
            y,
            { align: "right" });

        y += PREPRINTED_LAYOUT.table.rowHeight;
    });

    // ── RIGHT SECTION: Totals summary ────────
    const lx  = PREPRINTED_LAYOUT.footer.totalsLabelX;
    const vx  = PREPRINTED_LAYOUT.footer.totalsValueX;

    doc.setFont("courier", "normal");
    doc.setFontSize(9);

    const subTotalLabel = isTax ? "Total Value of Supply" : "Subtotal";
    drawText(doc, subTotalLabel, lx, PREPRINTED_LAYOUT.footer.totalValueOfSupply.y);
    drawText(doc, `Rs. ${fmtMoney(data.subTotal)}`, vx, PREPRINTED_LAYOUT.footer.totalValueOfSupply.y, { align: "right" });

    let nextTotalsY = PREPRINTED_LAYOUT.footer.vatAmount.y;
    if (data.includeVat) {
        drawText(doc, "VAT Amount (18%)", lx, nextTotalsY);
        drawText(doc, `Rs. ${fmtMoney(data.vatAmount)}`, vx, nextTotalsY, { align: "right" });
        nextTotalsY += PREPRINTED_LAYOUT.footer.extraTaxRowSpacing;
    }

    (data.appliedTaxes || []).forEach((t) => {
        drawText(doc, `${t.tax_name} (${t.tax_rate}%)`, lx, nextTotalsY);
        drawText(doc, `Rs. ${fmtMoney(t.tax_amount)}`, vx, nextTotalsY, { align: "right" });
        nextTotalsY += PREPRINTED_LAYOUT.footer.extraTaxRowSpacing;
    });

    doc.setFont("courier", "bold");
    const grandTotalY = PREPRINTED_LAYOUT.footer.grandTotal.y;
    drawText(doc, "Total Amount", lx, grandTotalY);
    if (isTax) {
        drawText(doc, "(Incl. VAT)", lx, grandTotalY + 4);
    }
    drawText(doc, `Rs. ${fmtMoney(data.grandTotal)}`, vx, grandTotalY + 2, { align: "right" });
    doc.setFont("courier", "normal");

    // ── LEFT SECTION: labels & values ────────
    doc.setFontSize(9);

    const amountWordsFull = numberToWords(data.grandTotal);
    const maxAmountWordsWidth = 88;
    const amountWordLines = doc.splitTextToSize(amountWordsFull, maxAmountWordsWidth);
    const awX = PREPRINTED_LAYOUT.footer.amountWords.x;
    const awY = PREPRINTED_LAYOUT.footer.amountWords.y;
    doc.text(amountWordLines.slice(0, 2), awX, awY, { lineHeightFactor: 1.4 });

    drawText(
        doc,
        data.paymentMode ?? "N/A",
        PREPRINTED_LAYOUT.footer.paymentMode.x,
        PREPRINTED_LAYOUT.footer.paymentMode.y
    );

    const formattedPreparedBy = cleanPreparedBy(data.preparedBy, data.preparedAt);

    drawText(
        doc,
        formattedPreparedBy,
        PREPRINTED_LAYOUT.footer.preparedBy.x,
        PREPRINTED_LAYOUT.footer.preparedBy.y
    );

    const salesPersonText = formatSalesPerson(data.salesCode, data.salesmanCode);
    const salesPersonLines = doc.splitTextToSize(salesPersonText, 50);
    doc.text(
        salesPersonLines.slice(0, 2),
        PREPRINTED_LAYOUT.footer.salesCode.x,
        PREPRINTED_LAYOUT.footer.salesCode.y
    );

    return doc;
}

