import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import numberToWords from './AmountInWords';
import { formatDate } from './dateUtils';
import { formatMoney } from '../contexts/CurrencyContext';

// ─────────────────────────────────────────────────────────────────────────
// This is the ONE canonical invoice PDF layout, based on the "Invoice_40"
// design. It is used both when creating a new invoice (InvoiceCreate.tsx)
// and when viewing/downloading an existing one (DocumentViewerModal.tsx),
// so the two flows never drift apart again.
// ─────────────────────────────────────────────────────────────────────────

export interface InvoicePDFItem {
    item_name: string;
    stock_number?: string;
    uom?: string;
    quantity: number;
    unit_price: number;
    discount_percentage?: number;
    total: number; // final line total AFTER discount
}

export interface AppliedTaxLine {
    tax_name: string;
    tax_rate: number;
    tax_amount: number;
}

export interface InvoicePDFData {
    invoice_number: string;
    invoice_date: string;           // display-ready date string, e.g. "2026-07-01"
    invoice_type: 'Tax Invoice' | 'Non-Tax Invoice';
    date_of_delivery?: string;
    place_of_supply?: string;

    customer: {
        name: string;
        address?: string;
        email?: string;
        tel?: string;
        tin?: string;
    };

    // Optional overrides for the "Supplier's Details" box. Defaults to the
    // standard company info if not provided.
    supplier?: {
        tin?: string;
        name?: string;
        address?: string;
        email?: string;
        tel?: string;
    };

    items: InvoicePDFItem[];

    subTotal: number;
    discountAmount?: number;
    includeVat: boolean;
    vatAmount: number;
    appliedTaxes?: AppliedTaxLine[];
    grandTotal: number;

    paymentMode?: string;

    // Auto-generated / auto-detected — never manually typed by the user.
    salesCode: string;
    salesmanCode: string;
    preparedBy: string;   // real admin name, from auth context
    preparedAt: string;   // formatted date/time string, captured at print time
}

const PRIMARY_BLUE: [number, number, number] = [29, 78, 216];
const HEADER_LIGHT_BLUE: [number, number, number] = [219, 234, 254];
const INK: [number, number, number] = [30, 41, 59];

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

export async function generateInvoicePDF(data: InvoicePDFData): Promise<jsPDF> {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const startX = 14;
    let currentY = 15;

    // ── HEADER: Logo + Company + ISO/VAT + Invoice-type heading ──────────
    try {
        const img = new Image();
        img.src = '/IT_logo.png';
        await new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
        });
        if (img.complete && img.naturalWidth > 0) {
            doc.addImage(img, 'PNG', startX, 8, 22, 22);
        }
    } catch (_) { /* logo optional */ }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(...PRIMARY_BLUE);
    doc.text('VIS ERP SYSTEM', pageWidth / 2, 16, { align: 'center' });

    // Tax Invoice / Invoice heading — requested fix #5
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...INK);
    doc.text(data.invoice_type === 'Tax Invoice' ? 'TAX INVOICE' : 'INVOICE', pageWidth / 2, 23, { align: 'center' });

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...PRIMARY_BLUE);
    doc.text('ISO 9001: 2015', pageWidth - 14, 12, { align: 'right' });
    doc.text('VAT NO: 174022291 - 7000', pageWidth - 14, 17, { align: 'right' });

    doc.setDrawColor(...PRIMARY_BLUE);
    doc.setLineWidth(0.4);
    doc.line(startX, 32, pageWidth - 14, 32);

    currentY = 37;

    // ── DATE / INVOICE NO ROW ──────────────────────────────────────────────
    doc.setDrawColor(...PRIMARY_BLUE);
    doc.setLineWidth(0.3);
    doc.rect(startX, currentY, pageWidth - 28, 9);
    doc.line(pageWidth / 2, currentY, pageWidth / 2, currentY + 9);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...INK);
    doc.text(`DATE : ${fmtDate(data.invoice_date)}`, startX + 2, currentY + 6);
    doc.text(`INVOICE NO : ${data.invoice_number}`, pageWidth / 2 + 2, currentY + 6);
    currentY += 9;

    // ── SUPPLIER / PURCHASER DETAILS ───────────────────────────────────────
    const detailsHeight = 38;
    doc.rect(startX, currentY, pageWidth - 28, detailsHeight);
    doc.line(pageWidth / 2, currentY, pageWidth / 2, currentY + detailsHeight);

    const supplier = { ...DEFAULT_COMPANY, ...(data.supplier || {}) };

    const drawDetailSection = (title: string, details: Record<string, string | undefined>, x: number, y: number) => {
        doc.setFontSize(8.5);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...PRIMARY_BLUE);
        doc.text(title, x + (pageWidth / 2 - startX) / 2, y + 4, { align: 'center' });

        const drawRow = (label: string, value: string | undefined, rowY: number) => {
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(...PRIMARY_BLUE);
            doc.text(label, x + 2, rowY);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(...INK);
            const valLines = doc.splitTextToSize(`: ${value || 'N/A'}`, (pageWidth / 2 - startX) - 16);
            doc.text(valLines, x + 15, rowY);
            return rowY + valLines.length * 4;
        };

        let nextY = y + 9;
        nextY = drawRow('TIN', details.tin, nextY);
        nextY = drawRow('Name', details.name, nextY);
        drawRow('Address', details.address, nextY);

        const emailTelY = y + detailsHeight - 8;
        drawRow('Email', details.email, emailTelY);
        drawRow('Tel No', details.tel, emailTelY + 5);
    };

    drawDetailSection("Supplier's Details", supplier, startX, currentY);
    drawDetailSection("Purchaser's Details", data.customer, pageWidth / 2, currentY);
    currentY += detailsHeight;

    // ── DELIVERY / PLACE OF SUPPLY ROW ─────────────────────────────────────
    doc.rect(startX, currentY, pageWidth - 28, 8);
    doc.line(pageWidth / 2, currentY, pageWidth / 2, currentY + 8);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...INK);
    doc.text(`Date of Delivery : ${fmtDate(data.date_of_delivery)}`, startX + 2, currentY + 5.5);
    doc.text(`Place of Supply : ${data.place_of_supply || 'N/A'}`, pageWidth / 2 + 2, currentY + 5.5);
    currentY += 12;

    // ── ITEMS TABLE ─────────────────────────────────────────────────────────
    const tableColumn = ['Ref.', 'Description of Goods', 'U/M', 'Order Qty', 'Unit Rate', 'Item Amount', 'Item Dis.%', 'Amount'];
    const tableRows = data.items.map((item) => {
        const itemAmount = item.quantity * item.unit_price; // before discount
        return [
            item.stock_number || '-',
            item.item_name,
            item.uom || '-',
            Math.round(item.quantity).toString(),
            item.unit_price.toFixed(2),
            itemAmount.toFixed(2),
            (item.discount_percentage || 0).toFixed(2),
            item.total.toFixed(2), // after discount — the real line total
        ];
    });

    autoTable(doc, {
        head: [tableColumn],
        body: tableRows,
        startY: currentY,
        theme: 'grid',
        headStyles: {
            fillColor: HEADER_LIGHT_BLUE,
            textColor: PRIMARY_BLUE,
            fontStyle: 'bold',
            lineColor: PRIMARY_BLUE,
            lineWidth: 0.1,
            halign: 'center',
        },
        styles: {
            fontSize: 8,
            cellPadding: 2,
            textColor: INK,
            lineColor: PRIMARY_BLUE,
            lineWidth: 0.1,
        },
        columnStyles: {
            0: { cellWidth: 14 },
            1: { cellWidth: 'auto' },
            2: { cellWidth: 14, halign: 'center' },
            3: { cellWidth: 18, halign: 'right' },
            4: { cellWidth: 22, halign: 'right' },
            5: { cellWidth: 24, halign: 'right' },
            6: { cellWidth: 18, halign: 'right' },
            7: { cellWidth: 24, halign: 'right' },
        },
        margin: { left: startX, right: 14 },
    });

    currentY = (doc as any).lastAutoTable.finalY + 6;

    // ── FOOTER: two adjacent boxes — cheque note (small) + VAT/Grand Total ──
    // Fix requested: previously one full-width box; now split into a smaller
    // left box and an adjacent right box holding the VAT/total breakdown.
    const footerBoxY = currentY;
    const footerBoxH = 30;
    const leftBoxW = (pageWidth - 28) * 0.55;
    const rightBoxW = (pageWidth - 28) * 0.45;
    const rightBoxX = startX + leftBoxW;

    // Left box — cheque instructions + amount in words + payment mode
    doc.setDrawColor(...PRIMARY_BLUE);
    doc.setLineWidth(0.3);
    doc.rect(startX, footerBoxY, leftBoxW, footerBoxH);

    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(150, 120, 0);
    const chequeLines = doc.splitTextToSize(
        `CHEQUES TO BE DRAWN IN FAVOUR OF "${supplier.name}" AND CROSSED "A/C PAYEE" ONLY.`,
        leftBoxW - 4
    );
    doc.text(chequeLines, startX + 2, footerBoxY + 5);

    const afterChequeY = footerBoxY + 5 + chequeLines.length * 3.2 + 4;
    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(60, 60, 60);
    const wordsLines = doc.splitTextToSize(`Amount in Words: ${numberToWords(data.grandTotal)}`, leftBoxW - 4);
    doc.text(wordsLines, startX + 2, afterChequeY);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...INK);
    doc.text(`Mode of Payment: ${data.paymentMode || 'N/A'}`, startX + 2, afterChequeY + wordsLines.length * 3.6 + 4);

    // Right box — VAT / Grand Total breakdown, adjacent to the left box
    doc.setDrawColor(...PRIMARY_BLUE);
    doc.rect(rightBoxX, footerBoxY, rightBoxW, footerBoxH);

    const rowH = 7;
    let rowY = footerBoxY;
    const drawTotalsRow = (label: string, value: string, highlight = false) => {
        if (highlight) {
            doc.setFillColor(...PRIMARY_BLUE);
            doc.rect(rightBoxX, rowY, rightBoxW, rowH, 'F');
            doc.setTextColor(255, 255, 255);
        } else {
            doc.setTextColor(...INK);
        }
        doc.setFont('helvetica', highlight ? 'bold' : 'normal');
        doc.setFontSize(highlight ? 9 : 8.5);
        doc.text(label, rightBoxX + 2, rowY + rowH / 2 + 1.5);
        doc.text(value, rightBoxX + rightBoxW - 2, rowY + rowH / 2 + 1.5, { align: 'right' });
        rowY += rowH;
    };

    drawTotalsRow('Subtotal (Excluding VAT)', formatMoney(data.subTotal));
    if (data.includeVat) {
        drawTotalsRow('VAT Amount (18%)', formatMoney(data.vatAmount));
    }
    const netTotal = data.subTotal + (data.includeVat ? data.vatAmount : 0);
    drawTotalsRow('Net Total', formatMoney(netTotal), true);
    if (data.discountAmount && data.discountAmount > 0) {
        drawTotalsRow('Discount Amount', `-${formatMoney(data.discountAmount)}`);
    }
    (data.appliedTaxes || []).forEach((t) => {
        drawTotalsRow(`${t.tax_name} (${t.tax_rate}%)`, formatMoney(t.tax_amount));
    });
    drawTotalsRow('Grand Total', formatMoney(data.grandTotal), true);

    currentY = footerBoxY + footerBoxH + 8;

    // ── USER / SALES CODE / SALESMAN CODE / APPROVED BY ────────────────────
    doc.setDrawColor(160, 160, 160);
    doc.setLineWidth(0.3);
    doc.line(startX, currentY, pageWidth - 14, currentY);

    const colW = (pageWidth - 28) / 4;
    const col1X = startX;
    const col2X = startX + colW;
    const col3X = startX + colW * 2;
    const col4X = startX + colW * 3;
    const labelY = currentY + 6;
    const valueY = currentY + 11;

    const drawFooterCol = (x: number, label: string, value: string) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(40, 40, 40);
        doc.text(label, x, labelY);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...INK);
        doc.text(value, x, valueY);
    };

    drawFooterCol(col1X, 'PREPARED BY :', data.preparedBy);
    drawFooterCol(col2X, 'DATE & TIME :', data.preparedAt);
    drawFooterCol(col3X, 'SALES CODE / SALESMAN CODE :', `${data.salesCode} / ${data.salesmanCode}`);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.text('................................', col4X, currentY + 9);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(40, 40, 40);
    doc.text('Approved by', col4X, currentY + 14);

    // Bottom contact bar
    const bottomY = pageHeight - 10;
    doc.setDrawColor(...PRIMARY_BLUE);
    doc.setLineWidth(1.2);
    doc.line(startX, bottomY - 5, pageWidth - 14, bottomY - 5);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...PRIMARY_BLUE);
    doc.text('+94-773732310', 40, bottomY);
    doc.text('sales@vis-erp.lk', pageWidth - 14, bottomY, { align: 'right' });

    return doc;
}
