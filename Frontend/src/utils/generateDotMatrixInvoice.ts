import jsPDF from "jspdf";
import numberToWords from "./AmountInWords";
import { PREPRINTED_LAYOUT } from "./prePrintedInvoiceLayout";
import { drawText } from "./pdfDraw";
import { formatSalesPerson, type InvoicePDFData } from "./generateInvoicePDF";
import { formatDate } from "./dateUtils";

const DEFAULT_COMPANY = {
    tin: '174022291',
    name: 'VIS ERP SYSTEM',
    address: 'Main Street, Colombo, Sri Lanka',
    email: 'info@vis-erp.lk',
    tel: '011 2345678',
};

function fmtDate(value?: string): string {
    if (!value) return 'N/A';
    return formatDate(value) || 'N/A';
}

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

export async function generateDotMatrixInvoice(data: InvoicePDFData): Promise<jsPDF> {
    const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "letter"
    });

    const isTax = String(data.invoice_type || '').toLowerCase().includes('tax') && !String(data.invoice_type || '').toLowerCase().includes('non');
    const isProforma = Boolean(data.isProforma);

    if (isProforma) {
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        doc.saveGraphicsState();
        doc.setGState(new (doc as any).GState({ opacity: 0.14 }));
        doc.setFont("helvetica", "bold");
        doc.setFontSize(96);
        doc.setTextColor(140, 140, 140);
        doc.text("DRAFT", pageWidth / 2, pageHeight / 2 + 15, { align: "center", angle: 45 });
        doc.restoreGraphicsState();
    }

    doc.setFont("courier");
    doc.setTextColor(0, 0, 0);
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.2);

    // 1. Company Header
    doc.setFont("courier", "bold");
    doc.setFontSize(14);
    doc.text(DEFAULT_COMPANY.name, 108, 12, { align: "center" });

    doc.setFont("courier", "normal");
    doc.setFontSize(9);
    doc.text(DEFAULT_COMPANY.address, 108, 17, { align: "center" });
    doc.text(`Tel: ${DEFAULT_COMPANY.tel} | Email: ${DEFAULT_COMPANY.email}`, 108, 22, { align: "center" });
    doc.text(`VAT NO: ${DEFAULT_COMPANY.tin} - 7000`, 108, 27, { align: "center" });

    // Decorative dashed line below header
    doc.line(5.5, 30, 210.5, 30);

    // 2. Large Bold Invoice Type Heading
    doc.setFont("courier", "bold");
    doc.setFontSize(15);
    doc.text(isProforma ? 'PROFORMA INVOICE' : (isTax ? 'TAX INVOICE' : 'INVOICE'), 108, 36, { align: 'center' });

    // 3. Date & Invoice No labels + data (Larger & Bold)
    doc.setFont("courier", "bold");
    doc.setFontSize(11);
    doc.text(`DATE: ${fmtDate(data.invoice_date)}`, 6, 43);
    doc.text(`${isProforma ? 'PROFORMA NO' : 'INVOICE NO'}: ${data.invoice_number || ''}`, 126, 43);

    // 4. Supplier & Purchaser Details Boxes
    doc.rect(5.5, 47, 102.5, 35); // Supplier box
    doc.rect(108, 47, 102.5, 35); // Purchaser box

    doc.setFont("courier", "bold");
    doc.setFontSize(9);
    doc.text("Supplier Details:", 7, 51);
    doc.text("Purchaser Details:", 110, 51);

    doc.setFont("courier", "normal");
    // Supplier
    doc.text("TIN    :", 7, 56);
    drawText(doc, DEFAULT_COMPANY.tin, 26, 56);
    doc.text("Name   :", 7, 61);
    drawText(doc, DEFAULT_COMPANY.name, 26, 61);
    doc.text("Address:", 7, 66);

    const supplierAddressLines = doc.splitTextToSize(DEFAULT_COMPANY.address, 75);
    doc.text(supplierAddressLines, 26, 66);

    doc.text("Email  :", 7, 74);
    drawText(doc, DEFAULT_COMPANY.email, 26, 74);
    doc.text("Tel No :", 7, 79);
    drawText(doc, DEFAULT_COMPANY.tel, 26, 79);

    // Purchaser
    doc.text("TIN    :", 110, 56);
    drawText(doc, data.customer.tin ?? "N/A", 129, 56);
    doc.text("Name   :", 110, 61);
    drawText(doc, data.customer.name, 129, 61);
    doc.text("Address:", 110, 66);

    const purchaserAddressLines = doc.splitTextToSize(data.customer.address ?? "N/A", 75);
    doc.text(purchaserAddressLines, 129, 66);

    doc.text("Email  :", 110, 74);
    drawText(doc, data.customer.email ?? "N/A", 129, 74);
    doc.text("Tel No :", 110, 79);
    drawText(doc, data.customer.tel ?? "N/A", 129, 79);

    // 5. Delivery / Validity Details Row
    doc.rect(5.5, 84, 205, 8);
    doc.setFont("courier", "bold");
    doc.text(isProforma ? "Valid Until   :" : "Delivery Date :", 7, 89);
    doc.setFont("courier", "normal");
    drawText(doc, fmtDate(isProforma ? data.valid_until : data.date_of_delivery), 38, 89);

    doc.setFont("courier", "bold");
    doc.text("Place of Supply:", 110, 89);
    doc.setFont("courier", "normal");
    drawText(doc, data.place_of_supply ?? "N/A", 148, 89);

    // 6. Additional Information (if any) Box
    doc.rect(5.5, 93, 205, 8);
    doc.setFont("courier", "bold");
    doc.text("Additional Information (if any) :", 7, 98);
    doc.setFont("courier", "normal");
    const extraInfoText = data.additionalInfo && data.additionalInfo.trim() ? data.additionalInfo.trim() : 'N/A';
    drawText(doc, extraInfoText, 76, 98);

    // X coordinates configuration for table columns
    const tblCols = {
        ref: 7,
        desc: 15,
        uom: 96,
        qty: 122,
        rate: 146,
        itemAmt: 170,
        discount: 183,
        total: 209.5
    };

    // 7. Table Headers (Two-line layout for Order Quantity and Amount Excluding VAT)
    const startTableY = 103;
    doc.setFont("courier", "bold");
    doc.setFontSize(8.5);
    doc.line(5.5, startTableY, 210.5, startTableY);

    // Header Line 1
    doc.text("Ref", tblCols.ref, startTableY + 4);
    doc.text("Description of Goods", tblCols.desc, startTableY + 4);
    doc.text("U/M", tblCols.uom, startTableY + 4);
    doc.text("Order", tblCols.qty, startTableY + 4, { align: "right" });
    doc.text("Unit Rate", tblCols.rate, startTableY + 4, { align: "right" });
    doc.text("Item Amount", tblCols.itemAmt, startTableY + 4, { align: "right" });
    doc.text("Dis.%", tblCols.discount, startTableY + 4, { align: "right" });
    doc.text("Amount", tblCols.total, startTableY + 4, { align: "right" });

    // Header Line 2
    doc.text("Quantity", tblCols.qty, startTableY + 8, { align: "right" });
    if (isTax) {
        doc.text("Excl. VAT", tblCols.total, startTableY + 8, { align: "right" });
    }

    doc.line(5.5, startTableY + 10, 210.5, startTableY + 10);

    // 8. Table Data Items
    doc.setFont("courier", "normal");
    doc.setFontSize(8.5);
    let y = startTableY + 15;

    data.items.forEach((item, index) => {
        const qty = Number(item.quantity) || 0;
        const unitPrice = Number(item.unit_price) || 0;
        const itemAmount = qty * unitPrice;
        const discPct = Math.round(Number(item.discount_percentage) || 0);
        const lineTotal = Number(item.total) || 0;

        // Ref column is sequential number 1, 2, 3...
        drawText(doc, String(index + 1), tblCols.ref, y);

        const itemName = item.item_name || '-';
        const truncatedName = itemName.length > 44 ? itemName.substring(0, 41) + "..." : itemName;
        drawText(doc, truncatedName, tblCols.desc, y);

        const uomLabel = item.uom?.trim().toLowerCase() === 'each' ? 'EA' : item.uom ?? "-";
        drawText(doc, uomLabel, tblCols.uom, y);

        drawText(doc, qty.toFixed(2), tblCols.qty, y, { align: "right" });
        drawText(doc, fmtMoney(unitPrice), tblCols.rate, y, { align: "right" });
        drawText(doc, fmtMoney(itemAmount), tblCols.itemAmt, y, { align: "right" });
        drawText(doc, discPct.toString(), tblCols.discount, y, { align: "right" });
        drawText(doc, fmtMoney(lineTotal), tblCols.total, y, { align: "right" });

        y += 6;
    });

    // Separator line under table items
    doc.line(5.5, y - 2, 210.5, y - 2);

    // 9. Footer Section
    doc.rect(5.5, 237, 205, 35);
    doc.line(5.5, 242, 210.5, 242);
    doc.line(140.5, 242, 140.5, 272);

    // Cheques / Proforma notice text
    doc.setFont("courier", "bold");
    doc.setFontSize(7.5);
    doc.text(
        isProforma
            ? "PROFORMA INVOICE - DRAFT QUOTATION ONLY (NOT A LEGAL TAX INVOICE)."
            : "CHEQUES TO BE DRAWN IN FAVOUR OF \"VIS ERP SYSTEM\" AND CROSSED \"A/C PAYEE\" ONLY.",
        7,
        240.5
    );

    // Left Footer Labels (Prepared By and Sales Code on the same line with zero overlap)
    doc.setFont("courier", "bold");
    doc.setFontSize(8.5);
    doc.text("Amount in Words:", 7, 247);
    doc.text("Payment Mode   :", 7, 256);
    doc.text("Prepared By    :", 7, 265);
    doc.text("Sales Code     :", 75, 265);

    // Right Footer Summary calculation and drawing
    const lx = PREPRINTED_LAYOUT.footer.totalsLabelX;
    const vx = PREPRINTED_LAYOUT.footer.totalsValueX;

    doc.setFont("courier", "normal");
    doc.setFontSize(8.5);

    const subTotalLabel = isTax ? "Total Value of Supply" : "Subtotal";
    drawText(doc, subTotalLabel, lx, 246);
    drawText(doc, `Rs. ${fmtMoney(data.subTotal)}`, vx, 246, { align: "right" });

    let nextTotalsY = 252;
    if (data.includeVat || (isProforma && data.vatAmount > 0)) {
        drawText(doc, "VAT Amount (18%)", lx, nextTotalsY);
        drawText(doc, `Rs. ${fmtMoney(data.vatAmount)}`, vx, nextTotalsY, { align: "right" });
        nextTotalsY += 6;
    }

    if (data.discountAmount && data.discountAmount > 0) {
        drawText(doc, "Discount Amount", lx, nextTotalsY);
        drawText(doc, `-Rs. ${fmtMoney(data.discountAmount)}`, vx, nextTotalsY, { align: "right" });
        nextTotalsY += 6;
    }

    (data.appliedTaxes || []).forEach((t) => {
        drawText(doc, `${t.tax_name} (${t.tax_rate}%)`, lx, nextTotalsY);
        drawText(doc, `Rs. ${fmtMoney(t.tax_amount)}`, vx, nextTotalsY, { align: "right" });
        nextTotalsY += 6;
    });

    // Grand Total (bold)
    doc.setFont("courier", "bold");
    const grandTotalY = 264;
    const grandTotalLabel = isTax ? "Total Amount" : "Total Amount";
    drawText(doc, grandTotalLabel, lx, grandTotalY);
    if (isTax) {
        drawText(doc, "(Incl. VAT)", lx, grandTotalY + 4);
    }
    drawText(doc, `Rs. ${fmtMoney(data.grandTotal)}`, vx, grandTotalY + 2, { align: "right" });
    doc.setFont("courier", "normal");

    // Dynamic Left Section Values
    const amountWordsFull = numberToWords(data.grandTotal);
    const maxAmountWordsWidth = 98;
    const amountWordLines = doc.splitTextToSize(amountWordsFull, maxAmountWordsWidth);
    doc.text(amountWordLines.slice(0, 2), 40, 247, { lineHeightFactor: 1.4 });

    drawText(doc, data.paymentMode ?? "N/A", 40, 256);

    const formattedPreparedBy = cleanPreparedBy(data.preparedBy, data.preparedAt);
    const preparedLines = doc.splitTextToSize(formattedPreparedBy, 37);
    doc.text(preparedLines.slice(0, 2), 36, 265);

    const salesPersonText = formatSalesPerson(data.salesCode, data.salesmanCode);
    const salesPersonLines = doc.splitTextToSize(salesPersonText, 36);
    doc.text(salesPersonLines.slice(0, 2), 104, 265);

    return doc;
}

