import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

function numberToWords(num: number): string {
    if (!num || isNaN(num) || num <= 0) return 'Zero';
    const a = [
        '', 'One ', 'Two ', 'Three ', 'Four ', 'Five ', 'Six ', 'Seven ', 'Eight ', 'Nine ', 'Ten ',
        'Eleven ', 'Twelve ', 'Thirteen ', 'Fourteen ', 'Fifteen ', 'Sixteen ', 'Seventeen ', 'Eighteen ', 'Nineteen '
    ];
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    const inWords = (n: number): string => {
        if (n < 20) return a[n];
        const digit = n % 10;
        if (n < 100) return b[Math.floor(n / 10)] + (digit ? '-' + a[digit] : ' ');
        if (n < 1000) return a[Math.floor(n / 100)] + 'Hundred ' + (n % 100 === 0 ? '' : 'and ' + inWords(n % 100));
        if (n < 1000000) return inWords(Math.floor(n / 1000)) + 'Thousand ' + (n % 1000 !== 0 ? inWords(n % 1000) : '');
        if (n < 1000000000) return inWords(Math.floor(n / 1000000)) + 'Million ' + (n % 1000000 !== 0 ? inWords(n % 1000000) : '');
        return inWords(Math.floor(n / 1000000000)) + 'Billion ' + (n % 1000000000 !== 0 ? inWords(n % 1000000000) : '');
    };

    return inWords(Math.floor(num)).trim();
}

const fmtCurrency = (val: any) => {
    const n = Number(val) || 0;
    return 'Rs. ' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export async function generatePurchaseOrderPDF(order: any): Promise<void> {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const startX = 14;
    let currentY = 14;

    const DARK_NAVY: [number, number, number] = [30, 41, 59];
    const ACCENT_INDIGO: [number, number, number] = [79, 70, 229];
    const TEXT_MUTED: [number, number, number] = [100, 116, 139];
    const BORDER_COLOR: [number, number, number] = [203, 213, 225];
    const BG_LIGHT: [number, number, number] = [248, 250, 252];

    // Try adding company logo if it exists
    try {
        const img = new Image();
        img.src = '/IT_logo.png';
        await new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
        });
        if (img.complete && img.naturalWidth > 0) {
            doc.addImage(img, 'PNG', startX, currentY - 2, 16, 16);
        }
    } catch (_) {
        // Logo optional
    }

    // ── COMPANY HEADER ────────────────────────────────────────────────────────
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(...DARK_NAVY);
    doc.text('VIS ERP SYSTEM', startX + 18, currentY + 4);

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...TEXT_MUTED);
    doc.text('VIS Manufacturing & Logistics Ltd • Supply Chain Division', startX + 18, currentY + 9);
    doc.text('124 Industrial Zone, Colombo, Sri Lanka | Tel: +94 11 234 5678', startX + 18, currentY + 13);
    doc.text('Email: procurement@viserp.com | VAT / Reg No: PV-9874523-A', startX + 18, currentY + 17);

    // ── PO TITLE & META (Right Side) ──────────────────────────────────────────
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(...ACCENT_INDIGO);
    doc.text('PURCHASE ORDER', pageWidth - startX, currentY + 4, { align: 'right' });

    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...DARK_NAVY);
    doc.text(`PO Number: ${order.po_number || ''}`, pageWidth - startX, currentY + 10, { align: 'right' });

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...TEXT_MUTED);
    doc.text(`Date: ${order.order_date ? new Date(order.order_date).toLocaleDateString() : 'N/A'}`, pageWidth - startX, currentY + 14.5, { align: 'right' });
    doc.text(`Status: ${(order.status || 'SENT').toUpperCase()}`, pageWidth - startX, currentY + 19, { align: 'right' });

    currentY += 23;

    // Header divider
    doc.setDrawColor(...DARK_NAVY);
    doc.setLineWidth(0.6);
    doc.line(startX, currentY, pageWidth - startX, currentY);

    currentY += 5;

    // ── VENDOR & SHIP TO BOXES ───────────────────────────────────────────────
    const boxWidth = (pageWidth - startX * 2 - 6) / 2;
    const boxHeight = 34;

    // Vendor Box (Left)
    doc.setFillColor(...BG_LIGHT);
    doc.setDrawColor(...BORDER_COLOR);
    doc.setLineWidth(0.3);
    doc.roundedRect(startX, currentY, boxWidth, boxHeight, 2, 2, 'FD');

    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...ACCENT_INDIGO);
    doc.text('VENDOR / SUPPLIER DETAILS', startX + 4, currentY + 5.5);

    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...DARK_NAVY);
    doc.text(String(order.supplier_name || 'N/A'), startX + 4, currentY + 11.5);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...TEXT_MUTED);
    doc.text(`Supplier Code: ${order.supplier_code || 'SUP-' + (order.supplier_id || '')}`, startX + 4, currentY + 16.5);
    doc.text(`Email: ${order.supplier_email || 'N/A'}`, startX + 4, currentY + 21);
    doc.text(`Vendor ID: #${order.supplier_id || 'N/A'}`, startX + 4, currentY + 25.5);
    doc.text(`Commercial Address: Registered Supplier Unit`, startX + 4, currentY + 30);

    // Ship To Box (Right)
    const rightBoxX = startX + boxWidth + 6;
    doc.setFillColor(...BG_LIGHT);
    doc.setDrawColor(...BORDER_COLOR);
    doc.roundedRect(rightBoxX, currentY, boxWidth, boxHeight, 2, 2, 'FD');

    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...ACCENT_INDIGO);
    doc.text('SHIP TO / DELIVERY DESTINATION', rightBoxX + 4, currentY + 5.5);

    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...DARK_NAVY);
    doc.text('VIS ERP Central Logistics Hub', rightBoxX + 4, currentY + 11.5);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...TEXT_MUTED);
    doc.text('Attention: Goods Receiving & Inward QA Desk', rightBoxX + 4, currentY + 16.5);
    doc.text(`Delivery Date: ${order.expected_date ? new Date(order.expected_date).toLocaleDateString() : 'Immediate / As agreed'}`, rightBoxX + 4, currentY + 21);
    doc.text('Location: Dock #3, Main Logistics Terminal, Colombo', rightBoxX + 4, currentY + 25.5);
    doc.text('Contact: +94 11 234 5679 (logistics@viserp.com)', rightBoxX + 4, currentY + 30);

    currentY += boxHeight + 6;

    // ── LINE ITEMS TABLE ─────────────────────────────────────────────────────
    const tableHead = [['#', 'Item Code', 'Description & Specifications', 'Qty', 'UOM', 'Unit Price', 'Total Amount']];
    const tableBody = (order.items && order.items.length > 0)
        ? order.items.map((it: any, idx: number) => {
            const lineTotal = Number(it.total_price) || (Number(it.quantity) * Number(it.unit_price)) || 0;
            return [
                String(idx + 1),
                String(it.stock_number || `ITEM-${it.item_id}`),
                String(it.description || 'Stock Item'),
                Number(it.quantity || 0).toLocaleString('en-US'),
                String(it.unit || 'pcs'),
                fmtCurrency(it.unit_price),
                fmtCurrency(lineTotal)
            ];
        })
        : [['-', '-', 'No items recorded for this purchase order', '-', '-', '-', '-']];

    autoTable(doc, {
        head: tableHead,
        body: tableBody,
        startY: currentY,
        theme: 'grid',
        headStyles: {
            fillColor: DARK_NAVY,
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 8.5,
            halign: 'left',
            valign: 'middle',
            cellPadding: 3,
        },
        styles: {
            fontSize: 8,
            cellPadding: 3,
            textColor: [30, 41, 59],
            lineColor: BORDER_COLOR,
            lineWidth: 0.1,
        },
        columnStyles: {
            0: { cellWidth: 10, halign: 'center' },
            1: { cellWidth: 26, halign: 'left', fontStyle: 'bold' },
            2: { cellWidth: 'auto', halign: 'left' },
            3: { cellWidth: 16, halign: 'right', fontStyle: 'bold' },
            4: { cellWidth: 14, halign: 'center' },
            5: { cellWidth: 28, halign: 'right' },
            6: { cellWidth: 32, halign: 'right', fontStyle: 'bold' },
        },
        alternateRowStyles: {
            fillColor: [248, 250, 252],
        },
        margin: { left: startX, right: startX },
    });

    currentY = (doc as any).lastAutoTable.finalY + 5;

    // Check if we need a new page for footer summary
    if (currentY > pageHeight - 65) {
        doc.addPage();
        currentY = 16;
    }

    // ── SUMMARY & NOTES (Side by side) ───────────────────────────────────────
    const summaryColW = (pageWidth - startX * 2 - 6);
    const leftW = summaryColW * 0.58;
    const rightW = summaryColW * 0.42;
    const totalQty = order.items?.reduce((sum: number, it: any) => sum + Number(it.quantity || 0), 0) || order.total_qty || 0;
    const words = numberToWords(order.total_amount);

    // Left Box: Words & Instructions
    doc.setFillColor(...BG_LIGHT);
    doc.setDrawColor(...BORDER_COLOR);
    doc.setLineWidth(0.3);
    doc.roundedRect(startX, currentY, leftW, 32, 2, 2, 'FD');

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...ACCENT_INDIGO);
    doc.text('AMOUNT IN WORDS:', startX + 3, currentY + 5);

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...DARK_NAVY);
    const splitWords = doc.splitTextToSize(`${words} Rupees Only`, leftW - 6);
    doc.text(splitWords, startX + 3, currentY + 10);

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...ACCENT_INDIGO);
    doc.text('NOTES & SPECIAL INSTRUCTIONS:', startX + 3, currentY + 18);

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...TEXT_MUTED);
    const splitNotes = doc.splitTextToSize(order.notes || 'Ensure delivery is accompanied by official commercial invoice, packing list, and material test certificates.', leftW - 6);
    doc.text(splitNotes, startX + 3, currentY + 22.5);

    // Right Box: Financial Totals
    const rightX = startX + leftW + 6;
    doc.setFillColor(...BG_LIGHT);
    doc.setDrawColor(...BORDER_COLOR);
    doc.roundedRect(rightX, currentY, rightW, 32, 2, 2, 'FD');

    const drawSummaryRow = (lbl: string, val: string, yPos: number, isBold: boolean = false) => {
        doc.setFontSize(8);
        doc.setFont('helvetica', isBold ? 'bold' : 'normal');
        doc.setTextColor(isBold ? DARK_NAVY[0] : TEXT_MUTED[0], isBold ? DARK_NAVY[1] : TEXT_MUTED[1], isBold ? DARK_NAVY[2] : TEXT_MUTED[2]);
        doc.text(lbl, rightX + 3, yPos);
        doc.text(val, rightX + rightW - 3, yPos, { align: 'right' });
    };

    drawSummaryRow('Total Line Items:', `${order.items?.length || 0} Products`, currentY + 6);
    drawSummaryRow('Total Quantity:', `${totalQty} Units`, currentY + 12);
    drawSummaryRow('Subtotal Amount:', fmtCurrency(order.total_amount), currentY + 18);
    drawSummaryRow('Taxes & Duties:', 'Included', currentY + 24);

    // Grand Total Banner inside right box
    doc.setFillColor(...DARK_NAVY);
    doc.rect(rightX, currentY + 26, rightW, 6, 'F');
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text('GRAND TOTAL:', rightX + 3, currentY + 30.5);
    doc.text(fmtCurrency(order.total_amount), rightX + rightW - 3, currentY + 30.5, { align: 'right' });

    currentY += 36;

    // ── TERMS & CONDITIONS ───────────────────────────────────────────────────
    doc.setFillColor(...BG_LIGHT);
    doc.setDrawColor(...BORDER_COLOR);
    doc.roundedRect(startX, currentY, pageWidth - startX * 2, 17, 2, 2, 'FD');

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...DARK_NAVY);
    doc.text('STANDARD PURCHASE ORDER CONDITIONS:', startX + 3, currentY + 4.5);

    doc.setFontSize(6.8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...TEXT_MUTED);
    doc.text('1. Goods must conform strictly to technical specifications, approved samples, and quantities indicated herein.', startX + 3, currentY + 8);
    doc.text(`2. Quote Purchase Order Number (${order.po_number}) on all dispatch notes, commercial invoices, and shipping consignments.`, startX + 3, currentY + 11.5);
    doc.text('3. Acceptance is conditional upon physical verification and Quality Assurance clearance by the receiving warehouse.', startX + 3, currentY + 15);

    currentY += 21;

    // ── SIGNATURES BLOCK ─────────────────────────────────────────────────────
    const sigColW = (pageWidth - startX * 2) / 3;

    const drawSig = (title: string, sub: string, colIdx: number) => {
        const xCenter = startX + colIdx * sigColW + sigColW / 2;
        doc.setDrawColor(...BORDER_COLOR);
        doc.setLineWidth(0.3);
        doc.line(xCenter - 22, currentY + 10, xCenter + 22, currentY + 10);

        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(...DARK_NAVY);
        doc.text(title, xCenter, currentY + 14, { align: 'center' });

        doc.setFontSize(7);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(...TEXT_MUTED);
        doc.text(sub, xCenter, currentY + 17.5, { align: 'center' });
    };

    drawSig('Prepared By', 'Procurement Officer', 0);
    drawSig('Approved By', 'Head of Supply Chain / Finance', 1);
    drawSig('Supplier Acceptance', 'Authorized Signatory & Stamp', 2);

    // ── FOOTER ───────────────────────────────────────────────────────────────
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...TEXT_MUTED);
    doc.text(
        `This is a computer-generated Purchase Order issued by VIS ERP System • Document: ${order.po_number || ''} • Page 1 of 1`,
        pageWidth / 2,
        pageHeight - 6,
        { align: 'center' }
    );

    // Save PDF
    const cleanNumber = (order.po_number || 'PO').replace(/[^a-zA-Z0-9_-]/g, '_');
    doc.save(`Purchase_Order_${cleanNumber}.pdf`);
}
