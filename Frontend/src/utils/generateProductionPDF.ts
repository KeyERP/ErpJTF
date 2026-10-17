import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDate } from './dateUtils';

export async function generateProductionPDF(
    docType: 'job-orders' | 'material-requests' | 'internal-issues' | 'fgrns',
    data: any
): Promise<jsPDF> {
    // A5 Landscape: 210mm x 148mm
    const doc = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a5'
    });

    const pageWidth = doc.internal.pageSize.getWidth();   // 210 mm
    const pageHeight = doc.internal.pageSize.getHeight(); // 148 mm
    const startX = 6;
    const startY = 6;
    const cardWidth = pageWidth - (startX * 2);           // 198 mm
    const cardHeight = pageHeight - (startY * 2);          // 136 mm

    const primaryBlue = [29, 78, 216]; // Brand primary blue

    // Utility: Draw Dotted Line
    const drawDottedLine = (pdfDoc: jsPDF, x1: number, y1: number, x2: number) => {
        pdfDoc.saveGraphicsState();
        try {
            pdfDoc.setLineDashPattern([1.5, 1.5], 0);
            pdfDoc.setLineWidth(0.3);
            pdfDoc.line(x1, y1, x2, y1);
        } catch (e) {
            pdfDoc.setLineWidth(0.2);
            pdfDoc.line(x1, y1, x2, y1);
        }
        pdfDoc.restoreGraphicsState();
    };

    // Outer boundary box
    doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
    doc.setLineWidth(0.4);
    doc.rect(startX, startY, cardWidth, cardHeight);

    // Load Logo if available
    try {
        const logoUrl = '/IT_logo.png';
        const img = new Image();
        img.src = logoUrl;
        await new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
        });
        if (img.complete && img.naturalWidth > 0) {
            doc.addImage(img, 'PNG', startX + 3, startY + 2.5, 12, 12);
        }
    } catch (e) { }

    // Brand Header Text
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
    doc.text("VIS ERP SYSTEM", startX + 17, startY + 7.5);

    // Document Title & Doc Number
    let docTitle = "";
    let docNumber = "";
    switch (docType) {
        case 'job-orders':
            docTitle = "JOB ORDER";
            docNumber = data.jo_number || `JO-${data.id || ''}`;
            break;
        case 'material-requests':
            docTitle = "MATERIAL REQUEST";
            docNumber = data.mr_number || `MR-${data.id || ''}`;
            break;
        case 'internal-issues':
            docTitle = "INTERNAL ISSUE DOCUMENT (IID)";
            docNumber = data.iid_number || `IID-${data.id || ''}`;
            break;
        case 'fgrns':
            docTitle = "FINISHED GOODS RECEIVED NOTE (FGRN)";
            docNumber = data.fgrn_number || `FGRN-${data.id || ''}`;
            break;
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(51, 65, 85);
    doc.text(docTitle, startX + 17, startY + 12.5);

    // Top Right Doc Badge Box
    const badgeWidth = 60;
    const badgeHeight = 11;
    const badgeX = startX + cardWidth - badgeWidth - 2;
    const badgeY = startY + 2.5;

    doc.setDrawColor(203, 213, 225);
    doc.setFillColor(248, 250, 252);
    doc.rect(badgeX, badgeY, badgeWidth, badgeHeight, 'FD');

    doc.setFontSize(7.5);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(100, 116, 139);
    doc.text("DOCUMENT NO / REF", badgeX + 4, badgeY + 4);

    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
    doc.text(docNumber, badgeX + badgeWidth - 4, badgeY + 8.5, { align: 'right' });

    // Header Separator Line
    doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
    doc.setLineWidth(0.4);
    doc.line(startX, startY + 16, startX + cardWidth, startY + 16);

    // ─────────────────────────────────────────────────────────────────────────
    // DOCUMENT SPECIFIC CONTENT
    // ─────────────────────────────────────────────────────────────────────────

    if (docType === 'job-orders') {
        // JOB ORDER - Tabular Layout & Specifications (No Signatures)
        const metaY = startY + 19;

        // Header Metadata Table (autoTable)
        autoTable(doc, {
            startY: metaY,
            margin: { left: startX + 2, right: startX + 2 },
            tableWidth: cardWidth - 4,
            theme: 'plain',
            styles: { fontSize: 9, cellPadding: 2, textColor: [30, 41, 59] },
            columnStyles: {
                0: { fontStyle: 'bold', cellWidth: 38, textColor: [71, 85, 105] },
                1: { fontStyle: 'normal', cellWidth: 60 },
                2: { fontStyle: 'bold', cellWidth: 38, textColor: [71, 85, 105] },
                3: { fontStyle: 'normal', cellWidth: 58 }
            },
            body: [
                ['Finished Good Item:', String(data.item_name || '-'), 'Demand Source:', String(data.demand_source || 'Manual')],
                ['Scheduled Quantity:', `${data.quantity || 0} ${data.uom || ''}`, 'Start Date:', data.start_date ? formatDate(data.start_date) : '-'],
                ['Total Target Weight:', data.weight ? `${data.weight} kg` : '-', 'End Date:', data.end_date ? formatDate(data.end_date) : '-'],
                ['Order Reference:', String(data.reference_no || '-'), 'Status:', String(data.status || 'Draft')],
            ]
        });

        const table1Y = (doc as any).lastAutoTable.finalY + 4;

        // Table 2: Tabular Specification & Item Summary
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("PRODUCTION SPECIFICATIONS & ITEM DETAILS", startX + 4, table1Y);

        const items = data.items && data.items.length > 0 ? data.items : [
            {
                stock_number: data.reference_no || 'FG-ITEM',
                item_name: data.item_name || '-',
                uom: data.uom || 'Pcs',
                quantity: data.quantity || 0,
                weight: data.weight ? `${data.weight} kg` : '-',
                remarks: data.remarks || 'Standard production procedures apply.'
            }
        ];

        autoTable(doc, {
            startY: table1Y + 3,
            margin: { left: startX + 2, right: startX + 2 },
            tableWidth: cardWidth - 4,
            head: [['NO', 'STOCK / REF NO', 'ITEM DESCRIPTION', 'UOM', 'QTY', 'WEIGHT', 'PRODUCTION REMARKS']],
            body: items.map((item: any, idx: number) => [
                idx + 1,
                item.stock_number || item.stock_no || '-',
                item.item_name || item.description || data.item_name || '-',
                item.uom || data.uom || 'Pcs',
                item.quantity || data.quantity || 0,
                item.weight !== undefined ? (typeof item.weight === 'number' ? `${item.weight} kg` : item.weight) : (data.weight ? `${data.weight} kg` : '-'),
                item.remarks || data.remarks || 'Standard production run'
            ]),
            styles: { fontSize: 8.5, cellPadding: 3, lineColor: [203, 213, 225], lineWidth: 0.2 },
            headStyles: { fillColor: [29, 78, 216], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9 },
            columnStyles: {
                0: { cellWidth: 10, halign: 'center' },
                1: { cellWidth: 32, fontStyle: 'bold' },
                2: { cellWidth: 55 },
                3: { cellWidth: 16, halign: 'center' },
                4: { cellWidth: 18, halign: 'right', fontStyle: 'bold' },
                5: { cellWidth: 22, halign: 'right' },
                6: { cellWidth: 41 }
            }
        });
    }

    else if (docType === 'material-requests') {
        // MATERIAL REQUEST - Enhanced Tabular Layout (No Signatures)
        const metaY = startY + 19;

        // Header Metadata Table
        autoTable(doc, {
            startY: metaY,
            margin: { left: startX + 2, right: startX + 2 },
            tableWidth: cardWidth - 4,
            theme: 'plain',
            styles: { fontSize: 9, cellPadding: 2, textColor: [30, 41, 59] },
            columnStyles: {
                0: { fontStyle: 'bold', cellWidth: 38, textColor: [71, 85, 105] },
                1: { fontStyle: 'normal', cellWidth: 60 },
                2: { fontStyle: 'bold', cellWidth: 38, textColor: [71, 85, 105] },
                3: { fontStyle: 'normal', cellWidth: 58 }
            },
            body: [
                ['Reference Job Order:', String(data.jo_number || 'N/A'), 'Request Status:', String(data.status || 'Draft')],
                ['Remarks / Purpose:', String(data.remarks || '-'), 'Created Date:', data.created_at ? formatDate(data.created_at) : '-']
            ]
        });

        const table1Y = (doc as any).lastAutoTable.finalY + 3;

        // Raw Material Items Table
        const items = data.items || [];

        autoTable(doc, {
            startY: table1Y,
            margin: { left: startX + 2, right: startX + 2 },
            tableWidth: cardWidth - 4,
            head: [['NO', 'STOCK NUMBER', 'RAW MATERIAL DESCRIPTION', 'UOM', 'REQ QTY', 'LOT NO', 'SERIAL NO']],
            body: items.map((item: any, idx: number) => [
                idx + 1,
                item.stock_number || item.stock_no || '-',
                item.description || item.item_name || '-',
                item.uom || 'Pcs',
                item.quantity || item.quantity_requested || 0,
                item.lot_no || '-',
                item.serial_no || '-'
            ]),
            styles: { fontSize: 8.5, cellPadding: 3, lineColor: [203, 213, 225], lineWidth: 0.2 },
            headStyles: { fillColor: [29, 78, 216], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9 },
            columnStyles: {
                0: { cellWidth: 10, halign: 'center' },
                1: { cellWidth: 34, fontStyle: 'bold' },
                2: { cellWidth: 68 },
                3: { cellWidth: 18, halign: 'center' },
                4: { cellWidth: 22, halign: 'right', fontStyle: 'bold' },
                5: { cellWidth: 21, halign: 'center' },
                6: { cellWidth: 21, halign: 'center' }
            }
        });
    }

    else if (docType === 'internal-issues') {
        // INTERNAL ISSUE DOCUMENT (IID) - Tabular Layout + 4 Signature Blocks
        const metaY = startY + 18;

        autoTable(doc, {
            startY: metaY,
            margin: { left: startX + 2, right: startX + 2 },
            tableWidth: cardWidth - 4,
            theme: 'plain',
            styles: { fontSize: 8.5, cellPadding: 1.5, textColor: [30, 41, 59] },
            columnStyles: {
                0: { fontStyle: 'bold', cellWidth: 35, textColor: [71, 85, 105] },
                1: { fontStyle: 'normal', cellWidth: 33 },
                2: { fontStyle: 'bold', cellWidth: 25, textColor: [71, 85, 105] },
                3: { fontStyle: 'normal', cellWidth: 33 },
                4: { fontStyle: 'bold', cellWidth: 25, textColor: [71, 85, 105] },
                5: { fontStyle: 'normal', cellWidth: 43 }
            },
            body: [
                [
                    'Reference MR:', String(data.mr_number || 'N/A'),
                    'Job Order:', String(data.jo_number || 'N/A'),
                    'Issued Date:', data.issued_date ? formatDate(data.issued_date) : formatDate(data.created_at)
                ],
                [
                    'Issued From:', String(data.warehouse_name || '-'),
                    'Issued To:', String(data.issued_to || '-'),
                    'Status:', String(data.status || 'Issued')
                ]
            ]
        });

        const table1Y = (doc as any).lastAutoTable.finalY + 2;
        const items = data.items || [];
        const hasJst = items.some((i: any) => i.jst_number);

        autoTable(doc, {
            startY: table1Y,
            margin: { left: startX + 2, right: startX + 2 },
            tableWidth: cardWidth - 4,
            head: [hasJst 
                ? ['NO', 'STOCK NUMBER', 'MATERIAL DESCRIPTION', 'UOM', 'REQ QTY', 'ISSUE QTY', 'LOT NO', 'SERIAL NO', 'JST NO']
                : ['NO', 'STOCK NUMBER', 'MATERIAL DESCRIPTION', 'UOM', 'REQ QTY', 'ISSUE QTY', 'WEIGHT', 'LOT / SERIAL']
            ],
            body: items.map((item: any, idx: number) => {
                if (hasJst) {
                    let serialText = item.serial_no || '-';
                    if (typeof item.serial_no === 'string' && item.serial_no.trim().startsWith('[')) {
                        try {
                            const parsed = JSON.parse(item.serial_no);
                            if (Array.isArray(parsed) && parsed.length > 0) {
                                serialText = `${parsed.length} Serials (${parsed[0].serial_no}..${parsed[parsed.length - 1].serial_no})`;
                            }
                        } catch (e) {}
                    }
                    return [
                        idx + 1,
                        item.stock_number || item.stock_no || '-',
                        item.description || item.item_name || '-',
                        item.uom || 'Pcs',
                        item.quantity_requested || item.quantity || 0,
                        item.quantity_issued || 0,
                        item.lot_no || '-',
                        serialText,
                        item.jst_number || '-'
                    ];
                }
                let serialText = `${item.lot_no || '-'} / ${item.serial_no || '-'}`;
                if (typeof item.serial_no === 'string' && item.serial_no.trim().startsWith('[')) {
                    try {
                        const parsed = JSON.parse(item.serial_no);
                        if (Array.isArray(parsed) && parsed.length > 0) {
                            serialText = `${item.lot_no || 'Lot'}\n${parsed.length} Serials (${parsed[0].serial_no}..${parsed[parsed.length - 1].serial_no})`;
                        }
                    } catch (e) {}
                } else if (Array.isArray(item.serial_items) && item.serial_items.length > 0) {
                    const parsed = item.serial_items;
                    serialText = `${item.lot_no || 'Lot'}\n${parsed.length} Serials (${parsed[0].serial_no}..${parsed[parsed.length - 1].serial_no})`;
                }
                return [
                    idx + 1,
                    item.stock_number || item.stock_no || '-',
                    item.description || item.item_name || '-',
                    item.uom || 'Pcs',
                    item.quantity_requested || item.quantity || 0,
                    item.quantity_issued || 0,
                    item.weight ? `${item.weight} kg` : '-',
                    serialText
                ];
            }),
            styles: { fontSize: 8.5, cellPadding: 2.5, lineColor: [203, 213, 225], lineWidth: 0.2 },
            headStyles: { fillColor: [220, 38, 38], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9 },
            columnStyles: hasJst ? {
                0: { cellWidth: 9, halign: 'center' },
                1: { cellWidth: 26, fontStyle: 'bold' },
                2: { cellWidth: 46 },
                3: { cellWidth: 13, halign: 'center' },
                4: { cellWidth: 16, halign: 'right' },
                5: { cellWidth: 16, halign: 'right', fontStyle: 'bold' },
                6: { cellWidth: 18, halign: 'center' },
                7: { cellWidth: 25, halign: 'center' },
                8: { cellWidth: 25, halign: 'center', fontStyle: 'bold' }
            } : {
                0: { cellWidth: 10, halign: 'center' },
                1: { cellWidth: 30, fontStyle: 'bold' },
                2: { cellWidth: 56 },
                3: { cellWidth: 15, halign: 'center' },
                4: { cellWidth: 18, halign: 'right' },
                5: { cellWidth: 20, halign: 'right', fontStyle: 'bold' },
                6: { cellWidth: 19, halign: 'right' },
                7: { cellWidth: 26, halign: 'center' }
            }
        });

        // ─────────────────────────────────────────────────────────────────────
        // SIGNATURE FOOTER FOR IID: Prepared by, Received by, Approved by, Date
        // ─────────────────────────────────────────────────────────────────────
        const sigY = startY + cardHeight - 16;
        const blockW = 42;
        const gap = 6;
        const colStartX = startX + 6;

        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(30, 41, 59);

        // 1. Prepared By
        const x1 = colStartX;
        drawDottedLine(doc, x1, sigY, x1 + blockW);
        doc.text("Prepared By", x1 + (blockW / 2), sigY + 4, { align: 'center' });

        // 2. Received By
        const x2 = x1 + blockW + gap;
        drawDottedLine(doc, x2, sigY, x2 + blockW);
        doc.text("Received By", x2 + (blockW / 2), sigY + 4, { align: 'center' });

        // 3. Approved By
        const x3 = x2 + blockW + gap;
        drawDottedLine(doc, x3, sigY, x3 + blockW);
        doc.text("Approved By", x3 + (blockW / 2), sigY + 4, { align: 'center' });

        // 4. Date
        const x4 = x3 + blockW + gap;
        drawDottedLine(doc, x4, sigY, x4 + blockW);
        doc.text("Date", x4 + (blockW / 2), sigY + 4, { align: 'center' });
    }

    else if (docType === 'fgrns') {
        // FINISHED GOODS RECEIVED NOTE (FGRN) - Tabular Layout + 6 Signature Blocks
        const metaY = startY + 18;

        autoTable(doc, {
            startY: metaY,
            margin: { left: startX + 2, right: startX + 2 },
            tableWidth: cardWidth - 4,
            theme: 'plain',
            styles: { fontSize: 8.5, cellPadding: 1.5, textColor: [30, 41, 59] },
            columnStyles: {
                0: { fontStyle: 'bold', cellWidth: 35, textColor: [71, 85, 105] },
                1: { fontStyle: 'normal', cellWidth: 33 },
                2: { fontStyle: 'bold', cellWidth: 25, textColor: [71, 85, 105] },
                3: { fontStyle: 'normal', cellWidth: 33 },
                4: { fontStyle: 'bold', cellWidth: 25, textColor: [71, 85, 105] },
                5: { fontStyle: 'normal', cellWidth: 43 }
            },
            body: [
                [
                    'Reference IID:', String(data.iid_number || 'N/A'),
                    'Job Order:', String(data.jo_number || 'N/A'),
                    'Batch Number:', String(data.batch_no || 'N/A')
                ],
                [
                    'Warehouse:', String(data.warehouse_name || '-'),
                    'Status:', String(data.status || 'Received'),
                    'Received Date:', data.created_at ? formatDate(data.created_at) : '-'
                ]
            ]
        });

        const table1Y = (doc as any).lastAutoTable.finalY + 2;
        const items = data.items || [];

        autoTable(doc, {
            startY: table1Y,
            margin: { left: startX + 2, right: startX + 2 },
            tableWidth: cardWidth - 4,
            head: [['NO', 'STOCK NUMBER', 'FINISHED GOOD ITEM DESCRIPTION', 'UOM', 'PRODUCED QTY', 'WEIGHT', 'LOT / SERIAL']],
            body: items.map((item: any, idx: number) => {
                let lotSerial = '-';
                const lot = item.lot_no || '';
                const sn = (item.serial_no && !item.serial_no.trim().startsWith('[')) ? item.serial_no : '';
                if (lot && sn && sn !== '-') {
                    lotSerial = `${lot} / ${sn}`;
                } else if (sn && sn !== '-') {
                    lotSerial = sn;
                } else if (lot) {
                    lotSerial = lot;
                }
                return [
                    idx + 1,
                    item.stock_number || item.stock_no || '-',
                    item.description || item.item_name || '-',
                    item.uom || 'Pcs',
                    item.quantity_produced || item.quantity || 0,
                    item.weight ? `${item.weight} kg` : '-',
                    lotSerial
                ];
            }),
            styles: { fontSize: 8.5, cellPadding: 2.5, lineColor: [203, 213, 225], lineWidth: 0.2 },
            headStyles: { fillColor: [22, 163, 74], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9 },
            columnStyles: {
                0: { cellWidth: 10, halign: 'center' },
                1: { cellWidth: 32, fontStyle: 'bold' },
                2: { cellWidth: 52 },
                3: { cellWidth: 16, halign: 'center' },
                4: { cellWidth: 24, halign: 'right', fontStyle: 'bold' },
                5: { cellWidth: 18, halign: 'right' },
                6: { cellWidth: 42, halign: 'center' }
            }
        });

        // ─────────────────────────────────────────────────────────────────────
        // SIGNATURE FOOTER FOR FGRN: Prepared by, Received by, Counting Staff 1, Counting Staff 2, Approved by, Date
        // ─────────────────────────────────────────────────────────────────────
        const sigY = startY + cardHeight - 16;
        const blockW = 28;
        const gap = 5;
        const colStartX = startX + 3;

        doc.setFontSize(7.5);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(30, 41, 59);

        // 1. Prepared By
        const x1 = colStartX;
        drawDottedLine(doc, x1, sigY, x1 + blockW);
        doc.text("Prepared By", x1 + (blockW / 2), sigY + 4, { align: 'center' });

        // 2. Received By
        const x2 = x1 + blockW + gap;
        drawDottedLine(doc, x2, sigY, x2 + blockW);
        doc.text("Received By", x2 + (blockW / 2), sigY + 4, { align: 'center' });

        // 3. Counting Staff 1
        const x3 = x2 + blockW + gap;
        drawDottedLine(doc, x3, sigY, x3 + blockW);
        doc.text("Counting Staff 1", x3 + (blockW / 2), sigY + 4, { align: 'center' });

        // 4. Counting Staff 2
        const x4 = x3 + blockW + gap;
        drawDottedLine(doc, x4, sigY, x4 + blockW);
        doc.text("Counting Staff 2", x4 + (blockW / 2), sigY + 4, { align: 'center' });

        // 5. Approved By
        const x5 = x4 + blockW + gap;
        drawDottedLine(doc, x5, sigY, x5 + blockW);
        doc.text("Approved By", x5 + (blockW / 2), sigY + 4, { align: 'center' });

        // 6. Date
        const x6 = x5 + blockW + gap;
        drawDottedLine(doc, x6, sigY, x6 + blockW);
        doc.text("Date", x6 + (blockW / 2), sigY + 4, { align: 'center' });
    }

    return doc;
}
