import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDate } from './dateUtils';

export interface StockConversionPDFData {
    id: number | string;
    conversion_number: string;
    conversion_date: string;
    warehouse_name?: string;
    po_number?: string;
    grn_number?: string;
    source_stock_number: string;
    source_description?: string;
    source_uom?: string;
    source_weight?: number | string;
    source_original_serial?: string;
    source_transformed_serial?: string;
    source_lot_number?: string;
    split_count?: number;
    total_output_weight?: number | string;
    scrap_weight?: number | string;
    remarks?: string;
    created_by_name?: string;
    created_at?: string;
    items: Array<{
        item_index: number;
        stock_number: string;
        description: string;
        uom: string;
        weight: number | string;
        serial_number: string;
        jst_number?: string;
        lot_number?: string;
    }>;
}

export const generateStockConversionPDF = async (data: StockConversionPDFData, shouldSave = true): Promise<jsPDF> => {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();   // 210mm
    const pageHeight = doc.internal.pageSize.getHeight(); // 297mm
    const margin = 12;
    const contentWidth = pageWidth - (margin * 2);        // 186mm

    const primaryBlue = [29, 78, 216]; // VIS ERP theme blue
    const darkSlate = [30, 41, 59];

    // 1. Header Box
    doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
    doc.setLineWidth(0.4);
    doc.rect(margin, margin, contentWidth, 24);

    // Try logo
    try {
        const logoUrl = '/IT_logo.png';
        const img = new Image();
        img.src = logoUrl;
        await new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve;
        });
        if (img.complete && img.naturalWidth > 0) {
            doc.addImage(img, 'PNG', margin + 3, margin + 2.5, 18, 18);
        }
    } catch (e) { }

    // Title
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
    doc.text("VIS ERP", margin + 24, margin + 9);

    doc.setFontSize(11);
    doc.setTextColor(darkSlate[0], darkSlate[1], darkSlate[2]);
    doc.text("STOCK CONVERSION & SLITTING FORM", margin + 24, margin + 15);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text("Production & Planning Module - Material Traceability Document", margin + 24, margin + 20);

    // Document Meta (Right side)
    const rightBoxX = margin + contentWidth - 65;
    doc.line(rightBoxX - 2, margin, rightBoxX - 2, margin + 24);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(darkSlate[0], darkSlate[1], darkSlate[2]);
    doc.text("CONVERSION NO:", rightBoxX, margin + 7);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
    doc.text(String(data.conversion_number || 'N/A'), rightBoxX + 30, margin + 7);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(darkSlate[0], darkSlate[1], darkSlate[2]);
    doc.text("DATE:", rightBoxX, margin + 13);
    doc.setFont("helvetica", "normal");
    doc.text(formatDate(data.conversion_date || new Date().toISOString()), rightBoxX + 30, margin + 13);

    doc.setFont("helvetica", "bold");
    doc.text("LOCATION:", rightBoxX, margin + 19);
    doc.setFont("helvetica", "normal");
    doc.text(String(data.warehouse_name || 'Production Store'), rightBoxX + 30, margin + 19);

    // 2. Mother Stock Details Card (Source Item before conversion)
    let curY = margin + 28;

    doc.setFillColor(240, 245, 255);
    doc.rect(margin, curY, contentWidth, 7, 'F');
    doc.rect(margin, curY, contentWidth, 36);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
    doc.text("1. MOTHER STOCK / RAW MATERIAL DETAILS (SOURCE BEFORE CONVERSION)", margin + 4, curY + 5);

    const c1 = margin + 4;
    const c2 = margin + 65;
    const c3 = margin + 128;

    const row1Y = curY + 12;
    const row2Y = curY + 20;
    const row3Y = curY + 28;

    doc.setFontSize(8);
    // Row 1
    doc.setFont("helvetica", "bold");
    doc.setTextColor(darkSlate[0], darkSlate[1], darkSlate[2]);
    doc.text("Stock Number:", c1, row1Y);
    doc.setFont("helvetica", "normal");
    doc.text(String(data.source_stock_number || '-'), c1 + 25, row1Y);

    doc.setFont("helvetica", "bold");
    doc.text("Purchase Order:", c2, row1Y);
    doc.setFont("helvetica", "normal");
    doc.text(String(data.po_number || '-'), c2 + 25, row1Y);

    doc.setFont("helvetica", "bold");
    doc.text("GRN Number:", c3, row1Y);
    doc.setFont("helvetica", "normal");
    doc.text(String(data.grn_number || '-'), c3 + 22, row1Y);

    // Row 2
    doc.setFont("helvetica", "bold");
    doc.text("Description:", c1, row2Y);
    doc.setFont("helvetica", "normal");
    const descText = String(data.source_description || '-');
    doc.text(descText.length > 40 ? descText.slice(0, 38) + '...' : descText, c1 + 25, row2Y);

    doc.setFont("helvetica", "bold");
    doc.text("Mother Weight:", c2, row2Y);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
    doc.text(`${Number(data.source_weight || 0).toFixed(2)} ${data.source_uom || 'Kg'}`, c2 + 25, row2Y);
    doc.setTextColor(darkSlate[0], darkSlate[1], darkSlate[2]);

    doc.setFont("helvetica", "bold");
    doc.text("Lot / Batch:", c3, row2Y);
    doc.setFont("helvetica", "normal");
    doc.text(String(data.source_lot_number || '-'), c3 + 22, row2Y);

    // Row 3: Serial Numbers & Transformation
    doc.setFont("helvetica", "bold");
    doc.text("Original S/N:", c1, row3Y);
    doc.setFont("courier", "bold");
    doc.setFontSize(8.5);
    doc.text(String(data.source_original_serial || '-'), c1 + 25, row3Y);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text("Transformed S/N:", c2, row3Y);
    doc.setFont("courier", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(16, 185, 129); // green
    doc.text(String(data.source_transformed_serial || '-'), c2 + 27, row3Y);
    doc.setTextColor(darkSlate[0], darkSlate[1], darkSlate[2]);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.text("Slits Count:", c3, row3Y);
    doc.setFont("helvetica", "bold");
    doc.text(`${data.items?.length || data.split_count || 4} Output Units`, c3 + 22, row3Y);

    // 3. Converted Stocks Table
    curY += 41;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
    doc.text("2. CONVERTED / SLITTED STOCKS SPECIFICATION (OUTPUT PRODUCTION STOCKS)", margin + 1, curY);

    curY += 2;

    const tableBody = (data.items || []).map((item, idx) => [
        String(item.item_index || idx + 1),
        item.stock_number,
        item.description,
        item.uom || data.source_uom || 'Kg',
        Number(item.weight || 0).toFixed(2),
        item.serial_number || '-',
        item.jst_number || item.serial_number || '-',
        "Ready for IID"
    ]);

    autoTable(doc, {
        startY: curY,
        margin: { left: margin, right: margin },
        head: [['#', 'Extended Stock No', 'Description', 'UOM', 'Weight', 'Extended S/N', 'Converted JST No', 'Status']],
        body: tableBody,
        theme: 'grid',
        headStyles: {
            fillColor: [29, 78, 216],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 7,
            halign: 'center'
        },
        bodyStyles: {
            fontSize: 6.8,
            textColor: [30, 41, 59]
        },
        columnStyles: {
            0: { halign: 'center', cellWidth: 8 },
            1: { fontStyle: 'bold', cellWidth: 28 },
            2: { cellWidth: 44 },
            3: { halign: 'center', cellWidth: 12 },
            4: { halign: 'right', fontStyle: 'bold', cellWidth: 18 },
            5: { font: 'courier', cellWidth: 28 },
            6: { font: 'courier', fontStyle: 'bold', cellWidth: 30 },
            7: { halign: 'center', cellWidth: 18 }
        }
    });

    const finalY = (doc as any).lastAutoTable.finalY + 4;

    // 4. Weight Reconciliation Summary Bar
    const motherWt = Number(data.source_weight || 0);
    const outputWt = Number(data.total_output_weight || data.items?.reduce((s, i) => s + Number(i.weight || 0), 0) || 0);
    const scrapWt = Number(data.scrap_weight || Math.max(0, motherWt - outputWt));

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.rect(margin, finalY, contentWidth, 14, 'FD');

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(darkSlate[0], darkSlate[1], darkSlate[2]);

    doc.text(`Mother Coil Weight:`, margin + 4, finalY + 8);
    doc.setFont("helvetica", "bold");
    doc.text(`${motherWt.toFixed(2)} ${data.source_uom || 'Kg'}`, margin + 35, finalY + 8);

    doc.setFont("helvetica", "bold");
    doc.text(`Total Output Weight:`, margin + 65, finalY + 8);
    doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
    doc.text(`${outputWt.toFixed(2)} ${data.source_uom || 'Kg'}`, margin + 98, finalY + 8);
    doc.setTextColor(darkSlate[0], darkSlate[1], darkSlate[2]);

    doc.setFont("helvetica", "bold");
    doc.text(`Scrap / Trim Loss:`, margin + 130, finalY + 8);
    doc.setTextColor(scrapWt > 0 ? 220 : 100, scrapWt > 0 ? 38 : 116, scrapWt > 0 ? 38 : 139);
    doc.text(`${scrapWt.toFixed(2)} ${data.source_uom || 'Kg'}`, margin + 160, finalY + 8);

    // 5. Remarks note
    const remarksY = finalY + 18;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Remarks: ${data.remarks || 'Stock successfully converted and ready to be issued to Production floor via IID (Internal Issue Document).' }`, margin + 2, remarksY);

    // 6. Signature Blocks (Operator, Quality Inspector, Production In-Charge, Storekeeper)
    const sigY = pageHeight - 38;
    const colW = contentWidth / 4;

    doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
    doc.setLineWidth(0.3);
    doc.line(margin, sigY, margin + contentWidth, sigY);

    const sigs = [
        { title: "SLITTING MACHINE OPERATOR", subtitle: "Name & Signature" },
        { title: "QUALITY ASSURANCE (QA)", subtitle: "Inspection Passed" },
        { title: "PRODUCTION IN-CHARGE", subtitle: "Authorized Conversion" },
        { title: "STOREKEEPER / IID DISPATCH", subtitle: "Ready for Transfer" }
    ];

    sigs.forEach((sig, sIdx) => {
        const sx = margin + (sIdx * colW);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.5);
        doc.setTextColor(darkSlate[0], darkSlate[1], darkSlate[2]);
        doc.text(sig.title, sx + colW / 2, sigY + 5, { align: 'center' });

        // Signature dotted line
        doc.setLineWidth(0.2);
        doc.line(sx + 3, sigY + 18, sx + colW - 3, sigY + 18);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(6);
        doc.setTextColor(100, 116, 139);
        doc.text(sig.subtitle, sx + colW / 2, sigY + 22, { align: 'center' });
    });

    // Page footer
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(148, 163, 184);
    doc.text(`Stock Conversion Document #${data.conversion_number} | Next Step: Internal Issue Document (IID) to Production Floor`, margin, pageHeight - 6);
    doc.text(`Page 1 of 1`, pageWidth - margin, pageHeight - 6, { align: 'right' });

    if (shouldSave) {
        doc.save(`Stock_Conversion_${data.conversion_number || 'Doc'}.pdf`);
    }

    return doc;
};
