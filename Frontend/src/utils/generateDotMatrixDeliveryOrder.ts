import jsPDF from "jspdf";
import { PREPRINTED_DO_LAYOUT } from "./prePrintedDeliveryOrderLayout";
import { drawText } from "./pdfDraw";
import { formatDate } from "./dateUtils";

const DEFAULT_COMPANY = {
    name: 'VIS ERP SYSTEM',
    address: 'Main Street, Colombo, Sri Lanka',
    tel: '011 2345678',
};

export async function generateDotMatrixDeliveryOrder(data: any): Promise<jsPDF> {
    const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: [217, 139]
    });

    doc.setFont("courier");
    doc.setTextColor(0, 0, 0);
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.2);

    // 1. Company Header
    doc.setFont("courier", "bold");
    doc.setFontSize(12);
    doc.text(DEFAULT_COMPANY.name, 108.5, 7, { align: "center" });

    doc.setFont("courier", "normal");
    doc.setFontSize(8);
    doc.text(`${DEFAULT_COMPANY.address} | Tel: ${DEFAULT_COMPANY.tel}`, 108.5, 11, { align: "center" });

    doc.setFont("courier", "bold");
    doc.setFontSize(11);
    doc.text("DELIVERY ORDER", 108.5, 16, { align: "center" });

    // Boundary line below header
    doc.line(5.5, 18, 211.5, 18);

    // 2. Customer
    doc.setFont("courier", "normal");
    doc.setFontSize(9);
    doc.text("M/S :", 8, 23);
    drawText(
        doc,
        data.customer_name || "",
        PREPRINTED_DO_LAYOUT.customerName.x,
        PREPRINTED_DO_LAYOUT.customerName.y + 6 // Shifted slightly down for header space
    );

    // 3. Metadata Row Box & Labels
    doc.rect(5.5, 27, 206, 12);
    doc.setFont("courier", "bold");
    doc.text("Inv. Date", PREPRINTED_DO_LAYOUT.metadata.invoiceDateX, 31, { align: "center" });
    doc.text("Invoice No", PREPRINTED_DO_LAYOUT.metadata.invoiceNoX, 31, { align: "center" });
    doc.text("D.O. No", PREPRINTED_DO_LAYOUT.metadata.doNoX, 31, { align: "center" });
    doc.text("Location", PREPRINTED_DO_LAYOUT.metadata.locationX, 31, { align: "center" });

    doc.setFont("courier", "normal");
    const invDate = formatDate(data.invoice_date || data.do_date);

    doc.text(invDate, PREPRINTED_DO_LAYOUT.metadata.invoiceDateX, 36, { align: "center" });
    doc.text(data.invoice_number || "", PREPRINTED_DO_LAYOUT.metadata.invoiceNoX, 36, { align: "center" });
    doc.text(data.do_number || "", PREPRINTED_DO_LAYOUT.metadata.doNoX, 36, { align: "center" });
    const doLocName = data.warehouse_name || data.location_name || data.warehouse_code || data.warehouse_id || "";
    doc.text(String(doLocName), PREPRINTED_DO_LAYOUT.metadata.locationX, 36, { align: "center" });

    // 4. Table Headers
    doc.setFont("courier", "bold");
    doc.line(5.5, 41, 211.5, 41);
    doc.text("No.", PREPRINTED_DO_LAYOUT.table.lineNoX, 45);
    doc.text("Stock No.", PREPRINTED_DO_LAYOUT.table.stockNoX, 45);
    doc.text("Description", PREPRINTED_DO_LAYOUT.table.descriptionX, 45);
    doc.text("UOM", PREPRINTED_DO_LAYOUT.table.uomX, 45);
    doc.text("Ordered Qty", PREPRINTED_DO_LAYOUT.table.orderedQtyX, 45, { align: "right" });
    doc.text("Issued Qty", PREPRINTED_DO_LAYOUT.table.issuedQtyX, 45, { align: "right" });
    doc.text("Balance Qty", PREPRINTED_DO_LAYOUT.table.balanceQtyX, 45, { align: "right" });
    doc.line(5.5, 47, 211.5, 47);

    // 5. Table Items
    doc.setFont("courier", "normal");
    let y = 52;
    const items = data.items || [];

    items.slice(0, 9).forEach((item: any, idx: number) => {
        const orderedQty = Number(item.ordered_qty || item.quantity || 0);
        const issuedQty = Number(item.issued_qty || item.quantity || 0);
        const balanceQty = Math.max(0, orderedQty - issuedQty);

        drawText(doc, String(idx + 1), PREPRINTED_DO_LAYOUT.table.lineNoX, y);
        drawText(doc, String(item.stock_number || ""), PREPRINTED_DO_LAYOUT.table.stockNoX, y);

        const desc = String(item.item_name || item.description || item.item_id || "");
        const truncatedDesc = desc.length > 45 ? desc.substring(0, 42) + "..." : desc;
        drawText(doc, truncatedDesc, PREPRINTED_DO_LAYOUT.table.descriptionX, y);

        let uom = String(item.uom || "").trim();
        const uomLower = uom.toLowerCase();
        if (uomLower === 'each') {
            uom = 'EA';
        } else if (uomLower === 'liter' || uomLower === 'liters' || uomLower === 'ltr') {
            uom = 'Ltr';
        }
        drawText(doc, uom, PREPRINTED_DO_LAYOUT.table.uomX, y);

        drawText(doc, Math.round(orderedQty).toString(), PREPRINTED_DO_LAYOUT.table.orderedQtyX, y, { align: "right" });
        drawText(doc, Math.round(issuedQty).toString(), PREPRINTED_DO_LAYOUT.table.issuedQtyX, y, { align: "right" });
        drawText(doc, Math.round(balanceQty).toString(), PREPRINTED_DO_LAYOUT.table.balanceQtyX, y, { align: "right" });

        y += PREPRINTED_DO_LAYOUT.table.rowHeight;
    });

    // 6. Footer Border & Details
    doc.line(5.5, 108, 211.5, 108);

    doc.setFont("courier", "bold");
    // Row 1
    doc.text("B.O. No:", 8, 114);
    doc.text("Receiver Name:", 70, 114);
    doc.text("N.I.C. No:", 150, 114);

    // Row 2
    doc.text("Vehicle No:", 8, 124);
    doc.text("Prepared By:", 70, 124);
    doc.text("Time:", 150, 124);

    // Footer Values
    doc.setFont("courier", "normal");
    drawText(doc, data.bo_number || "N/A", 28, 114);
    drawText(doc, data.receiver_name || "", 105, 114);
    drawText(doc, data.nic_no || "", 175, 114);

    drawText(doc, data.vehicle_number || "N/A", 32, 124);
    drawText(doc, String(data.creator_name || data.created_by || data.user_id || "N/A"), 100, 124);

    const timeStr = data.created_at
        ? new Date(data.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
        : new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    drawText(doc, timeStr, 165, 124);

    // Receiver signatures lines
    doc.line(105, 116, 145, 116); // receiver name sign line
    doc.line(175, 116, 210, 116); // nic sign line

    return doc;
}
