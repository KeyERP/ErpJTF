import jsPDF from "jspdf";
import { drawText } from "./pdfDraw";

const DEFAULT_COMPANY = {
    name: 'VIS ERP SYSTEM',
    address: 'Main Street, Colombo, Sri Lanka',
    tel: '011 2345678',
};

export async function generateDotMatrixReturnNote(data: any): Promise<jsPDF> {
    const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
    });

    doc.setFont("courier");
    doc.setTextColor(0, 0, 0);
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.2);

    // 1. Company Header
    doc.setFont("courier", "bold");
    doc.setFontSize(14);
    doc.text(DEFAULT_COMPANY.name, 105, 12, { align: "center" });

    doc.setFont("courier", "normal");
    doc.setFontSize(9);
    doc.text(`${DEFAULT_COMPANY.address} | Tel: ${DEFAULT_COMPANY.tel}`, 105, 17, { align: "center" });

    doc.setFont("courier", "bold");
    doc.setFontSize(12);
    doc.text("RETURN NOTE", 105, 23, { align: "center" });

    // Boundary line below company header
    doc.line(10, 26, 200, 26);

    // 2. Metadata Box
    doc.setFont("courier", "normal");
    doc.setFontSize(9);

    // M/s line
    doc.text("M/s :", 12, 32);
    doc.setFont("courier", "bold");
    drawText(doc, data.customer_name || "N/A", 22, 32);
    doc.setFont("courier", "normal");

    // Table detail box for return info
    doc.rect(10, 36, 190, 16);
    doc.line(10, 44, 200, 44);
    doc.line(105, 36, 105, 52); // Vertical split

    // Left info: Return Date & Dispatch No
    doc.text("Return Date :", 12, 41);
    const retDateStr = data.rn_date ? new Date(data.rn_date).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB');
    drawText(doc, retDateStr, 40, 41);

    doc.text("Dispatch No :", 12, 49);
    drawText(doc, data.dispatch_note_number || data.dn_number || "N/A", 40, 49);

    // Right info: RN No & Loc
    doc.text("RN No :", 107, 41);
    doc.setFont("courier", "bold");
    drawText(doc, data.rn_number || "AUTO-GEN", 125, 41);
    doc.setFont("courier", "normal");

    doc.text("Loc   :", 107, 49);
    drawText(doc, data.warehouse_code || data.warehouse_name || "N/A", 125, 49);

    // 3. Table Headers
    doc.setFont("courier", "bold");
    doc.line(10, 56, 200, 56);
    doc.text("Stock No", 12, 60);
    doc.text("Description", 45, 60);
    doc.text("U/M", 130, 60);
    doc.text("Dispatched Qty", 165, 60, { align: "right" });
    doc.text("Returned Qty", 195, 60, { align: "right" });
    doc.line(10, 63, 200, 63);

    // 4. Table Items
    doc.setFont("courier", "normal");
    let y = 68;
    const items = data.items || [];

    items.forEach((item: any, idx: number) => {
        if (y > 220) {
            // New page if overflowing
            doc.addPage();
            doc.setFont("courier");
            doc.setFontSize(9);
            // Repeat Table Headers
            doc.line(10, 15, 200, 15);
            doc.text("Stock No", 12, 19);
            doc.text("Description", 45, 19);
            doc.text("U/M", 130, 19);
            doc.text("Dispatched Qty", 165, 19, { align: "right" });
            doc.text("Returned Qty", 195, 19, { align: "right" });
            doc.line(10, 22, 200, 22);
            y = 27;
        }

        drawText(doc, String(item.stock_number || item.item_id || "-"), 12, y);

        const desc = String(item.item_name || item.description || "");
        const truncatedDesc = desc.length > 40 ? desc.substring(0, 37) + "..." : desc;
        drawText(doc, truncatedDesc, 45, y);

        drawText(doc, String(item.uom || "Pcs"), 130, y);

        const dispQtyVal = Number(item.dispatched_qty || item.quantity || 0);
        drawText(doc, dispQtyVal.toFixed(0), 162, y, { align: "right" });

        const retQtyVal = Number(item.quantity || 0);
        drawText(doc, retQtyVal.toFixed(0), 195, y, { align: "right" });

        y += 7;
    });

    // 5. Footer and Signatures
    const footerStartY = Math.max(y + 10, 225); // Push to bottom of page

    // Draw boundary line before footer
    doc.line(10, footerStartY, 200, footerStartY);

    // Signatures
    const sigY = footerStartY + 25;
    doc.line(12, sigY, 52, sigY);
    doc.line(60, sigY, 100, sigY);
    doc.line(108, sigY, 148, sigY);
    doc.line(156, sigY, 196, sigY);

    doc.setFont("courier", "bold");
    doc.text("Returned by", 12, sigY + 4);
    doc.text("Received by", 60, sigY + 4);
    doc.text("Verified by", 108, sigY + 4);
    doc.text("Location-in-charge", 156, sigY + 4);

    return doc;
}
