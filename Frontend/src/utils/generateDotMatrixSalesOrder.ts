import jsPDF from "jspdf";
import { drawText } from "./pdfDraw";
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

export async function generateDotMatrixSalesOrder(data: any): Promise<jsPDF> {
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

    // 2. Document Title
    doc.setFont("courier", "bold");
    doc.setFontSize(12);
    doc.text("SALES ORDER", 108, 35, { align: 'center' });

    // 3. Date & Sales Order No labels + data
    doc.setFont("courier", "normal");
    doc.setFontSize(9);
    doc.text("SO DATE:", 6, 42);
    drawText(doc, fmtDate(data.created_at || data.so_date || new Date().toISOString()), 26, 42);

    doc.text("SALES ORDER NO:", 120, 42);
    drawText(doc, data.sales_order_number || "AUTO-GEN", 155, 42);

    // 4. Reference Invoice & Customer Details Box
    doc.rect(5.5, 46, 102.5, 45); // Invoice Reference & Delivery details
    doc.rect(108, 46, 102.5, 45); // Customer Info Box

    doc.setFont("courier", "bold");
    doc.text("Delivery Information:", 7, 50);
    doc.text("Customer Information:", 110, 50);

    doc.setFont("courier", "normal");
    // Delivery Info
    doc.text("Ref Invoice:", 7, 54);
    drawText(doc, data.invoice_number || "N/A", 32, 54);
    
    doc.text("Warehouse  :", 7, 59);
    drawText(doc, data.warehouse_name || data.warehouse_code || "N/A", 32, 59);

    doc.text("Receiver   :", 7, 64);
    drawText(doc, data.receiver_name || "N/A", 32, 64);

    doc.text("Place      :", 7, 69);
    drawText(doc, data.delivery_place || "N/A", 32, 69);

    doc.text("Address    :", 7, 74);
    const delivAddressLines = doc.splitTextToSize(data.delivery_address || "N/A", 70);
    doc.text(delivAddressLines, 32, 74);

    doc.text("Date       :", 7, 85);
    drawText(doc, fmtDate(data.delivery_date), 32, 85);

    // Customer Information
    doc.text("Name   :", 110, 55);
    drawText(doc, data.customer_name || "N/A", 129, 55);

    doc.text("Address:", 110, 60);
    const customerAddressLines = doc.splitTextToSize(data.customer_address || "N/A", 75);
    doc.text(customerAddressLines, 129, 60);

    doc.text("Email  :", 110, 75);
    drawText(doc, data.customer_email || "N/A", 129, 75);

    doc.text("Tel No :", 110, 80);
    drawText(doc, data.customer_tel || data.customer_phone || "N/A", 129, 80);

    // Remarks box
    doc.rect(5.5, 93, 205, 10);
    doc.setFont("courier", "bold");
    doc.text("Remarks:", 7, 97);
    doc.setFont("courier", "normal");
    drawText(doc, data.remarks || "No remarks.", 26, 97);

    // 5. Table of Items Headers
    doc.line(5.5, 106, 210.5, 106);
    doc.setFont("courier", "bold");
    doc.text("No.", 7, 110);
    doc.text("Stock Number", 18, 110);
    doc.text("Item Description", 48, 110);
    doc.text("UOM", 122, 110);
    doc.text("Order Qty", 162, 110, { align: "right" });
    doc.text("Location", 168, 110);
    doc.line(5.5, 112, 210.5, 112);

    // 6. Table Items
    doc.setFont("courier", "normal");
    let y = 117;
    const items = data.items || [];

    items.forEach((item: any, idx: number) => {
        if (y > 240) {
            doc.addPage();
            doc.setFont("courier");
            doc.setFontSize(9);
            // Redraw header line on new page
            doc.line(5.5, 15, 210.5, 15);
            doc.setFont("courier", "bold");
            doc.text("No.", 7, 19);
            doc.text("Stock Number", 18, 19);
            doc.text("Item Description", 48, 19);
            doc.text("UOM", 122, 19);
            doc.text("Order Qty", 162, 19, { align: "right" });
            doc.text("Location", 168, 19);
            doc.line(5.5, 21, 210.5, 21);
            y = 26;
        }

        doc.setFont("courier", "normal");
        drawText(doc, String(idx + 1), 7, y);

        const stockNo = String(item.stock_number || item.stock_no || item.stock_code || item.item_code || "-");
        const truncatedStock = stockNo.length > 15 ? stockNo.substring(0, 13) + ".." : stockNo;
        drawText(doc, truncatedStock, 18, y);
        
        const desc = String(item.item_name || item.description || item.item_id || "");
        const truncatedDesc = desc.length > 37 ? desc.substring(0, 34) + "..." : desc;
        drawText(doc, truncatedDesc, 48, y);

        let uom = String(item.uom || item.unit || "").trim();
        drawText(doc, uom || "Pcs", 122, y);

        const qty = Number(item.quantity ?? item.ordered_qty ?? 0);
        drawText(doc, qty.toFixed(2), 162, y, { align: "right" });

        const location = String(
            item.warehouse_name || 
            item.wh_name || 
            item.location_name || 
            item.location || 
            item.warehouse_code || 
            item.wh_code || 
            data.warehouse_name || 
            data.warehouse_code || 
            "-"
        );
        const truncatedLoc = location.length > 22 ? location.substring(0, 20) + ".." : location;
        drawText(doc, truncatedLoc, 168, y);

        y += 6;
    });

    // 7. Footer lines
    const footerStartY = Math.max(y + 10, 240);
    doc.line(5.5, footerStartY, 210.5, footerStartY);

    doc.setFont("courier", "bold");
    doc.text("Prepared By:", 8, footerStartY + 5);
    doc.text("Receiver Signature:", 120, footerStartY + 5);

    doc.setFont("courier", "normal");
    drawText(doc, String(data.creator_name || data.created_by_name || "ADMIN"), 35, footerStartY + 5);

    // Signature lines
    doc.line(35, footerStartY + 6, 95, footerStartY + 6);
    doc.line(165, footerStartY + 6, 205, footerStartY + 6);

    return doc;
}
