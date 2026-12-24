import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import numberToWords from './AmountInWords';
import { formatDate } from './dateUtils';

// ─────────────────────────────────────────────────────────────────────────
// Canonical invoice PDF layout with IRD compliance, updated headings,
// decimal Order Quantity, integer Dis.%, comma-formatted currency,
// non-overlapping Prepared By / Sales Code, and Additional Information box.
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
    invoice_date: string;
    invoice_type: 'Tax Invoice' | 'Non-Tax Invoice' | 'Agent Invoice' | string;
    isProforma?: boolean;
    valid_until?: string;
    date_of_delivery?: string;
    place_of_supply?: string;
    additionalInfo?: string;

    customer: {
        name: string;
        address?: string;
        email?: string;
        tel?: string;
        tin?: string;
    };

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

    salesCode: string;
    salesmanCode: string;
    preparedBy: string;   // Admin / user name
    preparedAt: string;   // Time or date-time string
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

// Formats number into standard currency format: 100,000.00
function fmtMoney(amount?: number | string): string {
    const num = typeof amount === 'number' ? amount : parseFloat(String(amount || 0));
    return (isNaN(num) ? 0 : num).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

export function formatSalesPerson(salesCode?: string, salesmanCode?: string): string {
    const empNo = (salesCode || '').trim();
    const empName = (salesmanCode || '').trim();
    const validNo = empNo && empNo !== 'N/A' && empNo !== '—';
    const validName = empName && empName !== 'N/A' && empName !== '—';
    if (validNo && validName) return `${empNo} | ${empName}`;
    if (validNo) return empNo;
    if (validName) return empName;
    return 'N/A';
}

// Clean preparedBy string to show only "Username || Time" (removes date part if present)
function cleanPreparedBy(preparedByStr: string, preparedAtStr: string): string {
    if (!preparedByStr) preparedByStr = 'User';

    // If preparedByStr already contains '||', strip out any date pattern like 09/15/2026 or 2026-09-15
    if (preparedByStr.includes('||')) {
        const parts = preparedByStr.split('||').map(p => p.trim());
        const userPart = parts[0] || 'User';
        const rest = parts.slice(1).join(' ');
        // Extract time (e.g. 02:21 PM or 14:21)
        const timeMatch = rest.match(/(\d{1,2}:\d{2}(?:\s*:\d{2})?(?:\s*[AP]M)?)/i);
        if (timeMatch) {
            return `${userPart} || ${timeMatch[1]}`;
        }
        return `${userPart} || ${rest.replace(/\b\d{2}\/\d{2}\/\d{4}\b|\b\d{4}-\d{2}-\d{2}\b/g, '').trim()}`;
    }

    // Extract time from preparedAtStr if available
    const timeMatch = preparedAtStr ? preparedAtStr.match(/(\d{1,2}:\d{2}(?:\s*:\d{2})?(?:\s*[AP]M)?)/i) : null;
    const timeVal = timeMatch ? timeMatch[1] : (preparedAtStr || '');

    return timeVal ? `${preparedByStr} || ${timeVal}` : preparedByStr;
}

export async function generateInvoicePDF(data: InvoicePDFData): Promise<jsPDF> {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const startX = 14;
    let currentY = 15;

    const isTax = String(data.invoice_type || '').toLowerCase().includes('tax') && !String(data.invoice_type || '').toLowerCase().includes('non');
    const isProforma = Boolean(data.isProforma);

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
    doc.text('VIS ERP SYSTEM', pageWidth / 2, 14, { align: 'center' });

    // Large Bold Heading for PROFORMA INVOICE / TAX INVOICE / INVOICE
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...INK);
    doc.text(isProforma ? 'PROFORMA INVOICE' : (isTax ? 'TAX INVOICE' : 'INVOICE'), pageWidth / 2, 23, { align: 'center' });

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...PRIMARY_BLUE);
    doc.text('ISO 9001: 2015', pageWidth - 14, 12, { align: 'right' });
    doc.text('VAT NO: 174022291 - 7000', pageWidth - 14, 17, { align: 'right' });

    doc.setDrawColor(...PRIMARY_BLUE);
    doc.setLineWidth(0.4);
    doc.line(startX, 30, pageWidth - 14, 30);

    currentY = 34;

    // ── DATE / INVOICE NO ROW (Larger & Bold) ─────────────────────────────
    doc.setDrawColor(...PRIMARY_BLUE);
    doc.setLineWidth(0.3);
    doc.rect(startX, currentY, pageWidth - 28, 9);
    doc.line(pageWidth / 2, currentY, pageWidth / 2, currentY + 9);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...INK);
    doc.text(`DATE:  ${fmtDate(data.invoice_date)}`, startX + 3, currentY + 6.5);
    doc.text(`${isProforma ? 'PROFORMA NO' : 'INVOICE NO'}:  ${data.invoice_number || ''}`, pageWidth / 2 + 3, currentY + 6.5);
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

    // ── DELIVERY / VALIDITY / PLACE OF SUPPLY ROW ──────────────────────────
    doc.rect(startX, currentY, pageWidth - 28, 8);
    doc.line(pageWidth / 2, currentY, pageWidth / 2, currentY + 8);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...INK);
    if (isProforma) {
        doc.text(`Valid Until : ${fmtDate(data.valid_until)}`, startX + 2, currentY + 5.5);
    } else {
        doc.text(`Delivery Date : ${fmtDate(data.date_of_delivery)}`, startX + 2, currentY + 5.5);
    }
    doc.text(`Place of Supply : ${data.place_of_supply || 'N/A'}`, pageWidth / 2 + 2, currentY + 5.5);
    currentY += 8;

    // ── ADDITIONAL INFORMATION (IF ANY) BOX ───────────────────────────────
    doc.rect(startX, currentY, pageWidth - 28, 8);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...PRIMARY_BLUE);
    doc.text('Additional Information (if any) :', startX + 2, currentY + 5.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...INK);
    const extraInfoText = data.additionalInfo && data.additionalInfo.trim() ? data.additionalInfo.trim() : 'N/A';
    doc.text(extraInfoText, startX + 54, currentY + 5.5);
    currentY += 12;

    // ── ITEMS TABLE ─────────────────────────────────────────────────────────
    const headerAmount = isTax ? "Amount\nExcl. VAT" : "Amount";
    const tableColumn = ['Ref.', 'Description of Goods', 'U/M', 'Order\nQuantity', 'Unit Rate', 'Item Amount', 'Dis.%', headerAmount];
    
    const tableRows = data.items.map((item) => {
        const qty = Number(item.quantity) || 0;
        const unitPrice = Number(item.unit_price) || 0;
        const itemAmount = qty * unitPrice; // before discount
        const discPct = Math.round(Number(item.discount_percentage) || 0);
        const lineTotal = Number(item.total) || 0;

        return [
            item.stock_number || '-',
            item.item_name || '-',
            item.uom || '-',
            qty.toFixed(2),             // Decimal format e.g. 1.00
            fmtMoney(unitPrice),        // Thousands separated e.g. 2,542.37
            fmtMoney(itemAmount),       // Thousands separated e.g. 2,542.37
            discPct.toString(),         // Integer without decimals e.g. 0
            fmtMoney(lineTotal),        // Thousands separated e.g. 2,542.37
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
            valign: 'middle',
        },
        styles: {
            fontSize: 8,
            cellPadding: 2,
            textColor: INK,
            lineColor: PRIMARY_BLUE,
            lineWidth: 0.1,
        },
        columnStyles: {
            0: { cellWidth: 10, halign: 'left' },     // Ref brought closer to Description
            1: { cellWidth: 'auto', halign: 'left' },  // Description gets max width for long text
            2: { cellWidth: 11, halign: 'center' },   // U/M compact
            3: { cellWidth: 18, halign: 'right' },    // Order Quantity
            4: { cellWidth: 22, halign: 'right' },    // Unit Rate
            5: { cellWidth: 24, halign: 'right' },    // Item Amount
            6: { cellWidth: 12, halign: 'right' },    // Dis.%
            7: { cellWidth: 26, halign: 'right' },    // Amount / Amount Excluding VAT
        },
        margin: { left: startX, right: 14 },
    });

    currentY = (doc as any).lastAutoTable.finalY + 6;

    // ── FOOTER: Cheque Notice + VAT / Grand Total Breakdown ─────────────────
    const footerBoxY = currentY;
    const footerBoxH = 30;
    const leftBoxW = (pageWidth - 28) * 0.55;
    const rightBoxW = (pageWidth - 28) * 0.45;
    const rightBoxX = startX + leftBoxW;

    // Left box — Cheque instructions + Amount in Words + Payment Mode
    doc.setDrawColor(...PRIMARY_BLUE);
    doc.setLineWidth(0.3);
    doc.rect(startX, footerBoxY, leftBoxW, footerBoxH);

    doc.setFontSize(6.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(150, 120, 0);
    const chequeLines = doc.splitTextToSize(
        isProforma
            ? 'PROFORMA INVOICE — FOR QUOTATION PURPOSES ONLY (NOT A TAX INVOICE).'
            : `CHEQUES TO BE DRAWN IN FAVOUR OF "${supplier.name}" AND CROSSED "A/C PAYEE" ONLY.`,
        leftBoxW - 4
    );
    doc.text(chequeLines, startX + 2, footerBoxY + 5);

    const afterChequeY = footerBoxY + 5 + chequeLines.length * 3.2 + 3;
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...PRIMARY_BLUE);
    doc.text('Amount in Words:', startX + 2, afterChequeY);
    
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(60, 60, 60);
    const wordsLines = doc.splitTextToSize(numberToWords(data.grandTotal), leftBoxW - 32);
    doc.text(wordsLines, startX + 28, afterChequeY);

    const afterWordsY = afterChequeY + Math.max(1, wordsLines.length) * 3.8 + 2;
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...PRIMARY_BLUE);
    doc.text('Payment Mode :', startX + 2, afterWordsY);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...INK);
    doc.text(data.paymentMode || 'N/A', startX + 28, afterWordsY);

    // Right box — VAT / Grand Total breakdown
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

    const subTotalLabel = isTax ? 'Total Value of Supply' : 'Subtotal';
    drawTotalsRow(subTotalLabel, `Rs. ${fmtMoney(data.subTotal)}`);
    if (data.includeVat) {
        drawTotalsRow('VAT Amount (18%)', `Rs. ${fmtMoney(data.vatAmount)}`);
    }
    if (data.discountAmount && data.discountAmount > 0) {
        drawTotalsRow('Discount Amount', `-Rs. ${fmtMoney(data.discountAmount)}`);
    }
    (data.appliedTaxes || []).forEach((t) => {
        drawTotalsRow(`${t.tax_name} (${t.tax_rate}%)`, `Rs. ${fmtMoney(t.tax_amount)}`);
    });

    const grandTotalLabel = isTax ? 'Total Amount\n(Incl. VAT)' : 'Total Amount';
    drawTotalsRow(grandTotalLabel, `Rs. ${fmtMoney(data.grandTotal)}`, true);

    currentY = footerBoxY + footerBoxH + 8;

    // ── PREPARED BY / SALES CODE / APPROVED BY (Non-overlapping layout) ─────
    doc.setDrawColor(160, 160, 160);
    doc.setLineWidth(0.3);
    doc.line(startX, currentY, pageWidth - 14, currentY);

    const formattedPreparedBy = cleanPreparedBy(data.preparedBy, data.preparedAt);
    const salesPersonText = formatSalesPerson(data.salesCode, data.salesmanCode);

    // Column positioning to ensure ZERO overlap
    const pCol1X = startX;
    const pCol2X = startX + 75;
    const pCol3X = startX + 145;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(40, 40, 40);
    doc.text('Prepared By  :', pCol1X, currentY + 6);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...INK);
    const preparedLines = doc.splitTextToSize(formattedPreparedBy, 50);
    doc.text(preparedLines.slice(0, 2), pCol1X + 22, currentY + 6);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(40, 40, 40);
    doc.text('Sales Code :', pCol2X, currentY + 6);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...INK);
    const salesPersonLines = doc.splitTextToSize(salesPersonText, 48);
    doc.text(salesPersonLines.slice(0, 2), pCol2X + 20, currentY + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.text('................................', pCol3X, currentY + 5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(40, 40, 40);
    doc.text('Approved by', pCol3X + 5, currentY + 9);

    // Bottom contact bar
    const bottomY = pageHeight - 8;
    doc.setDrawColor(...PRIMARY_BLUE);
    doc.setLineWidth(1.2);
    doc.line(startX, bottomY - 4, pageWidth - 14, bottomY - 4);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...PRIMARY_BLUE);
    doc.text('+94-773732310', startX, bottomY);
    doc.text('sales@vis-erp.lk', pageWidth - 14, bottomY, { align: 'right' });

    return doc;
}
