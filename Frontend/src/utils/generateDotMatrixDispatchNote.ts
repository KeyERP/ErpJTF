import jsPDF from "jspdf";
import { drawText } from "./pdfDraw";

const DEFAULT_COMPANY = {
    name: 'VIS ERP SYSTEM',
    address: 'Main Street, Colombo, Sri Lanka',
    tel: '011 2345678',
};

export async function generateDotMatrixDispatchNote(data: any): Promise<jsPDF> {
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
    doc.text("DISPATCH NOTE", 105, 23, { align: "center" });

    // Boundary line below company header
    doc.line(10, 26, 200, 26);

    // 2. M/s & DN Metadata row box
    doc.setFont("courier", "normal");
    doc.setFontSize(9);
    
    // Left side: M/s Customer info
    doc.text("M/s :", 12, 32);
    doc.setFont("courier", "bold");
    drawText(doc, data.customer_name || "N/A", 22, 32);
    doc.setFont("courier", "normal");
    drawText(doc, data.customer_tel || data.customer_phone || data.customer_tin || "", 22, 37);

    // Right side: Box for DN details
    doc.rect(130, 29, 70, 16);
    doc.line(130, 37, 200, 37);
    doc.line(162, 29, 162, 45);

    doc.setFont("courier", "bold");
    doc.text("DN No.", 132, 33);
    doc.text("DN Date", 132, 41);

    doc.setFont("courier", "normal");
    drawText(doc, data.dn_number || "AUTO-GEN", 164, 33);
    const dnDateStr = data.dn_date ? new Date(data.dn_date).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB');
    drawText(doc, dnDateStr, 164, 41);

    // 3. Table Headers
    doc.setFont("courier", "bold");
    doc.line(10, 48, 200, 48);
    doc.text("I/No", 12, 52);
    doc.text("Stock No", 25, 52);
    doc.text("Description", 55, 52);
    doc.text("U/M", 140, 52);
    doc.text("Order Qty", 168, 52, { align: "right" });
    doc.text("Loc", 188, 52);
    doc.line(10, 55, 200, 55);

    // 4. Table Items
    doc.setFont("courier", "normal");
    let y = 60;
    const items = data.items || [];

    items.forEach((item: any, idx: number) => {
        if (y > 220) {
            // New page if overflowing
            doc.addPage();
            doc.setFont("courier");
            doc.setFontSize(9);
            // Repeat Table Headers
            doc.line(10, 15, 200, 15);
            doc.text("I/No", 12, 19);
            doc.text("Stock No", 25, 19);
            doc.text("Description", 55, 19);
            doc.text("U/M", 140, 19);
            doc.text("Order Qty", 168, 19, { align: "right" });
            doc.text("Loc", 188, 19);
            doc.line(10, 22, 200, 22);
            y = 27;
        }

        drawText(doc, String(idx + 1), 12, y);
        drawText(doc, String(item.stock_number || item.item_id || "-"), 25, y);

        const desc = String(item.item_name || item.description || "");
        const truncatedDesc = desc.length > 45 ? desc.substring(0, 42) + "..." : desc;
        drawText(doc, truncatedDesc, 55, y);

        drawText(doc, String(item.uom || "Pcs"), 140, y);
        
        const qtyVal = Number(item.quantity || 0);
        drawText(doc, qtyVal.toFixed(0), 168, y, { align: "right" });
        
        drawText(doc, String(data.warehouse_code || data.warehouse_name || "-"), 188, y);

        y += 7;
    });

    // 5. Footer and Certification
    const footerStartY = Math.max(y + 10, 220); // Push to bottom of page
    
    // Draw boundary line before footer
    doc.line(10, footerStartY, 200, footerStartY);
    
    doc.setFont("courier", "normal");
    doc.setFontSize(8);
    const certLine1 = "This is to certify that the above items have been received in good condition, with a total value of Items";
    const certLine2 = "I take full responsibility for the above items from the point of receipt onward. Any future returns or discrepancies will be handled by me and balanced against the original dispatch note, accompanied by the necessary return note.";
    
    doc.text(certLine1, 12, footerStartY + 5);
    const splitCert = doc.splitTextToSize(certLine2, 180);
    doc.text(splitCert, 12, footerStartY + 9);

    // Signatures
    const sigY = footerStartY + 25;
    doc.line(12, sigY, 52, sigY);
    doc.line(60, sigY, 100, sigY);
    doc.line(108, sigY, 148, sigY);
    doc.line(156, sigY, 196, sigY);

    doc.setFont("courier", "bold");
    doc.text("Received by", 12, sigY + 4);
    doc.text("Checked by", 60, sigY + 4);
    doc.text("Verified by", 108, sigY + 4);
    doc.text("Location-in-charge", 156, sigY + 4);

    return doc;
}
