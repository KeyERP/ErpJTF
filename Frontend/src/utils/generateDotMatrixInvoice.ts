import jsPDF from "jspdf";
import numberToWords from "./AmountInWords";
import { PREPRINTED_LAYOUT } from "./prePrintedInvoiceLayout";
import { drawText } from "./pdfDraw";
import type { InvoicePDFData } from "./generateInvoicePDF";

const DEFAULT_COMPANY = {
    tin: '174022291',
    name: 'VIS ERP SYSTEM',
    address: 'Main Street, Colombo, Sri Lanka',
    email: 'info@vis-erp.lk',
    tel: '011 2345678',
};

function fmtDate(value?: string): string {
    if (!value) return 'N/A';
    const d = new Date(value);
    if (isNaN(d.getTime())) return String(value);
    return d.toLocaleDateString('en-GB'); // DD/MM/YYYY
}

export async function generateDotMatrixInvoice(data: InvoicePDFData): Promise<jsPDF> {
    const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "letter"
    });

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

    // 2. Invoice Type
    doc.setFont("courier", "bold");
    doc.setFontSize(12);
    doc.text(data.invoice_type === 'Tax Invoice' ? 'TAX INVOICE' : 'INVOICE', 108, 35, { align: 'center' });

    // 3. Date & Invoice No labels + data
    doc.setFont("courier", "normal");
    doc.setFontSize(9);
    doc.text("DATE:", 6, 42);
    drawText(doc, fmtDate(data.invoice_date), 18, 42);

    doc.text("INVOICE NO:", 142, 42);
    drawText(doc, data.invoice_number, 170, 42);

    // 4. Supplier & Purchaser Details Boxes
    // Draw outer boxes
    doc.rect(5.5, 46, 102.5, 35); // Supplier box
    doc.rect(108, 46, 102.5, 35); // Purchaser box

    doc.setFont("courier", "bold");
    doc.text("Supplier Details:", 7, 50);
    doc.text("Purchaser Details:", 110, 50);

    doc.setFont("courier", "normal");
    // Supplier
    doc.text("TIN    :", 7, 55);
    drawText(doc, DEFAULT_COMPANY.tin, 26, 55);
    doc.text("Name   :", 7, 60);
    drawText(doc, DEFAULT_COMPANY.name, 26, 60);
    doc.text("Address:", 7, 65);
    
    // Split address if too long
    const supplierAddressLines = doc.splitTextToSize(DEFAULT_COMPANY.address, 75);
    doc.text(supplierAddressLines, 26, 65);

    doc.text("Email  :", 7, 73);
    drawText(doc, DEFAULT_COMPANY.email, 26, 73);
    doc.text("Tel No :", 7, 78);
    drawText(doc, DEFAULT_COMPANY.tel, 26, 78);

    // Purchaser
    doc.text("TIN    :", 110, 55);
    drawText(doc, data.customer.tin ?? "N/A", 129, 55);
    doc.text("Name   :", 110, 60);
    drawText(doc, data.customer.name, 129, 60);
    doc.text("Address:", 110, 65);

    const purchaserAddressLines = doc.splitTextToSize(data.customer.address ?? "N/A", 75);
    doc.text(purchaserAddressLines, 129, 65);

    doc.text("Email  :", 110, 73);
    drawText(doc, data.customer.email ?? "N/A", 129, 73);
    doc.text("Tel No :", 110, 78);
    drawText(doc, data.customer.tel ?? "N/A", 129, 78);

    // 5. Delivery Details Row
    doc.rect(5.5, 83, 205, 8);
    doc.text("Delivery Date :", 7, 88);
    drawText(doc, fmtDate(data.date_of_delivery), 38, 88);

    doc.text("Place of Supply:", 110, 88);
    drawText(doc, data.place_of_supply ?? "N/A", 148, 88);

    // X coordinates configuration for table columns
    const tblCols = {
        ref: 7,
        desc: 18,
        uom: 98,
        qty: 122,
        rate: 145,
        itemAmt: 170,
        discount: 186,
        total: 211
    };

    // 6. Table Headers
    doc.setFont("courier", "bold");
    doc.line(5.5, 96, 210.5, 96);
    doc.text("Ref", tblCols.ref, 100);
    doc.text("Description of Goods", tblCols.desc, 100);
    doc.text("U/M", tblCols.uom, 100);
    doc.text("Order Qty", tblCols.qty, 100, { align: "right" });
    doc.text("Unit Rate", tblCols.rate, 100, { align: "right" });
    doc.text("Item Amount", tblCols.itemAmt, 100, { align: "right" });
    doc.text("Dis.%", tblCols.discount, 100, { align: "right" });
    doc.text("Net Amount", tblCols.total, 100, { align: "right" });
    doc.line(5.5, 103, 210.5, 103);

    // 7. Table Data Items
    doc.setFont("courier", "normal");
    let y = PREPRINTED_LAYOUT.table.startY;

    data.items.forEach((item, index) => {
        const itemAmount = item.quantity * item.unit_price;

        drawText(doc, String(index + 1), tblCols.ref, y);
        
        // Truncate description if too long
        const itemName = item.item_name;
        const truncatedName = itemName.length > 40 ? itemName.substring(0, 37) + "..." : itemName;
        drawText(doc, truncatedName, tblCols.desc, y);

        const uomLabel = item.uom?.trim().toLowerCase() === 'each' ? 'EA' : item.uom ?? "";
        drawText(doc, uomLabel, tblCols.uom, y);

        drawText(doc, item.quantity.toFixed(2), tblCols.qty, y, { align: "right" });
        drawText(doc, item.unit_price.toFixed(2), tblCols.rate, y, { align: "right" });
        drawText(doc, itemAmount.toFixed(2), tblCols.itemAmt, y, { align: "right" });
        drawText(doc, (item.discount_percentage ?? 0).toFixed(2), tblCols.discount, y, { align: "right" });
        drawText(doc, item.total.toFixed(2), tblCols.total, y, { align: "right" });

        y += PREPRINTED_LAYOUT.table.rowHeight;
    });

    // Separator line under table items
    doc.line(5.5, y - 2, 210.5, y - 2);

    // 8. Footer Section (Borders and labels)
    // Draw bottom rectangle (height increased to 35mm to accommodate the cheques notice cleanly)
    doc.rect(5.5, 237, 205, 35);
    // Horizontal divider for the cheques notice
    doc.line(5.5, 242, 210.5, 242);
    // Vertical divider inside bottom rectangle
    doc.line(140.5, 242, 140.5, 272);

    // Cheques notice text
    doc.setFont("courier", "bold");
    doc.setFontSize(7.5);
    doc.text("CHEQUES TO BE DRAWN IN FAVOUR OF \"VIS ERP SYSTEM\" AND CROSSED \"A/C PAYEE\" ONLY.", 7, 240.5);

    // Left Footer Labels
    doc.setFont("courier", "bold");
    doc.setFontSize(9);
    doc.text("Amount in Words:", 7, 247);
    doc.text("Payment Mode   :", 7, 256);
    doc.text("Prepared By    :", 7, 265);

    // Right Footer Summary calculation and drawing
    const lx = PREPRINTED_LAYOUT.footer.totalsLabelX;
    const vx = PREPRINTED_LAYOUT.footer.totalsValueX;
    const totalValueOfSupply = data.subTotal - (data.discountAmount || 0);

    doc.setFont("courier", "normal");
    doc.setFontSize(9);

    // Row 1 – Total Value of Supply
    drawText(doc, "Total Value of Supply", lx, 246);
    drawText(doc, `Rs. ${totalValueOfSupply.toFixed(2)}`, vx, 246, { align: "right" });

    // Row 2 – VAT
    let nextTotalsY = 252;
    if (data.includeVat) {
        drawText(doc, "VAT Amount (18%)", lx, nextTotalsY);
        drawText(doc, `Rs. ${data.vatAmount.toFixed(2)}`, vx, nextTotalsY, { align: "right" });
        nextTotalsY += 6;
    }

    // Additional applied taxes
    (data.appliedTaxes || []).forEach((t) => {
        drawText(doc, `${t.tax_name} (${t.tax_rate}%)`, lx, nextTotalsY);
        drawText(doc, `Rs. ${t.tax_amount.toFixed(2)}`, vx, nextTotalsY, { align: "right" });
        nextTotalsY += 6;
    });

    // Grand Total (bold)
    doc.setFont("courier", "bold");
    const grandTotalY = 264;
    drawText(doc, "Total Amount", lx, grandTotalY);
    drawText(doc, "(Incl. VAT)", lx, grandTotalY + 4);
    drawText(doc, `Rs. ${data.grandTotal.toFixed(2)}`, vx, grandTotalY + 2, { align: "right" });
    doc.setFont("courier", "normal");

    // Dynamic Left Section Values
    const amountWordsFull = numberToWords(data.grandTotal);
    const maxAmountWordsWidth = 98;
    const amountWordLines = doc.splitTextToSize(amountWordsFull, maxAmountWordsWidth);
    doc.text(amountWordLines.slice(0, 2), 44, 247, { lineHeightFactor: 1.4 });

    drawText(doc, data.paymentMode ?? "", 44, 256);

    const timeOnly = data.preparedAt.includes(',') 
        ? data.preparedAt.split(',')[1].trim()
        : data.preparedAt;

    drawText(doc, `${data.preparedBy} || ${timeOnly}`, 44, 265);

    doc.setFont("courier", "bold");
    doc.text("Sales Code:", 80, 265);
    doc.setFont("courier", "normal");
    drawText(doc, `${data.salesCode} / ${data.salesmanCode}`, 104, 265);

    return doc;
}
