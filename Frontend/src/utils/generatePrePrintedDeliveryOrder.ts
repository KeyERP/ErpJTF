import jsPDF from "jspdf";
import { PREPRINTED_DO_LAYOUT } from "./prePrintedDeliveryOrderLayout";
import { drawText } from "./pdfDraw";
import { formatDate } from "./dateUtils";

export async function generatePrePrintedDeliveryOrder(data: any): Promise<jsPDF> {
    // Custom page size: width 217mm, height 139mm
    // Format is passed as [width, height] in mm
    const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: [217, 139]
    });

    doc.setFont("courier");
    doc.setFontSize(10);

    // M/S. (Customer Name)
    drawText(
        doc,
        data.customer_name || "",
        PREPRINTED_DO_LAYOUT.customerName.x,
        PREPRINTED_DO_LAYOUT.customerName.y
    );

    // Metadata Row: Invoice Date | Invoice No | D.O. No | Location
    const invDate = formatDate(data.invoice_date || data.do_date);

    drawText(doc, invDate, PREPRINTED_DO_LAYOUT.metadata.invoiceDateX, PREPRINTED_DO_LAYOUT.metadata.y);
    drawText(doc, data.invoice_number || "", PREPRINTED_DO_LAYOUT.metadata.invoiceNoX, PREPRINTED_DO_LAYOUT.metadata.y);
    drawText(doc, data.do_number || "", PREPRINTED_DO_LAYOUT.metadata.doNoX, PREPRINTED_DO_LAYOUT.metadata.y);
    const doLocName = data.warehouse_name || data.location_name || data.warehouse_code || data.warehouse_id || "";
    drawText(doc, String(doLocName), PREPRINTED_DO_LAYOUT.metadata.locationX, PREPRINTED_DO_LAYOUT.metadata.y);

    // Table Items
    let y = PREPRINTED_DO_LAYOUT.table.startY;
    const items = data.items || [];

    // Max 10 rows on this half-sheet form to prevent overflow
    items.slice(0, 10).forEach((item: any, idx: number) => {
        const orderedQty = Number(item.ordered_qty || item.quantity || 0);
        const issuedQty = Number(item.issued_qty || item.quantity || 0);
        const balanceQty = Math.max(0, orderedQty - issuedQty);

        // Line No. (No.)
        drawText(doc, String(idx + 1), PREPRINTED_DO_LAYOUT.table.lineNoX || 9, y);





        // Stock No.
        drawText(doc, String(item.stock_number || ""), PREPRINTED_DO_LAYOUT.table.stockNoX, y);



        // Description
        const desc = String(item.item_name || item.description || item.item_id || "");
        // Truncate description if too long to fit
        const truncatedDesc = desc.length > 55 ? desc.substring(0, 52) + "..." : desc;
        drawText(doc, truncatedDesc, PREPRINTED_DO_LAYOUT.table.descriptionX, y);

        // UOM
        let uom = String(item.uom || "").trim();
        const uomLower = uom.toLowerCase();
        if (uomLower === 'each') {
            uom = 'EA';
        } else if (uomLower === 'liter' || uomLower === 'liters' || uomLower === 'ltr') {
            uom = 'Ltr';
        }
        drawText(doc, uom, PREPRINTED_DO_LAYOUT.table.uomX, y);


        // Ordered Qty
        drawText(doc, Math.round(orderedQty).toString(), PREPRINTED_DO_LAYOUT.table.orderedQtyX, y, { align: "right" });

        // Issued Qty
        drawText(doc, Math.round(issuedQty).toString(), PREPRINTED_DO_LAYOUT.table.issuedQtyX, y, { align: "right" });

        // Balance Qty
        drawText(doc, Math.round(balanceQty).toString(), PREPRINTED_DO_LAYOUT.table.balanceQtyX, y, { align: "right" });

        y += PREPRINTED_DO_LAYOUT.table.rowHeight;
    });

    // Footer Row 1: B.O No. | Name | N.I.C No.
    drawText(doc, data.bo_number || "", PREPRINTED_DO_LAYOUT.footer.boNoX, PREPRINTED_DO_LAYOUT.footer.y1);
    drawText(doc, data.receiver_name || "", PREPRINTED_DO_LAYOUT.footer.receiverNameX, PREPRINTED_DO_LAYOUT.footer.y1);
    drawText(doc, data.nic_no || "", PREPRINTED_DO_LAYOUT.footer.nicNoX, PREPRINTED_DO_LAYOUT.footer.y1);

    // Footer Row 2: Vehicle No. | User ID | Time
    drawText(doc, data.vehicle_number || "", PREPRINTED_DO_LAYOUT.footer.vehicleNoX, PREPRINTED_DO_LAYOUT.footer.y2);
    drawText(doc, String(data.creator_name || data.created_by || data.user_id || "N/A"), PREPRINTED_DO_LAYOUT.footer.userIdX, PREPRINTED_DO_LAYOUT.footer.y2);

    // Time formatted nicely
    const timeStr = data.created_at
        ? new Date(data.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
        : new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    drawText(doc, timeStr, PREPRINTED_DO_LAYOUT.footer.timeX, PREPRINTED_DO_LAYOUT.footer.y2);

    return doc;
}
