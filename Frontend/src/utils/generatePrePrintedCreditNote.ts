import jsPDF from "jspdf";
import { PREPRINTED_CN_LAYOUT } from "./prePrintedCreditNoteLayout";
import { drawText } from "./pdfDraw";

export async function generatePrePrintedCreditNote(data: any): Promise<jsPDF> {
    // Custom page size: width 217mm, height 139mm
    const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: [217, 139]
    });

    doc.setFont("courier");
    doc.setFontSize(10);

    // M/S . (Customer Name)
    drawText(
        doc,
        data.customer_name || "",
        PREPRINTED_CN_LAYOUT.customerName.x,
        PREPRINTED_CN_LAYOUT.customerName.y
    );

    // VAT Reg No & SVAT No
    drawText(
        doc,
        data.customer_tin || data.purchaser_tin || "",
        PREPRINTED_CN_LAYOUT.vatRegNo.x,
        PREPRINTED_CN_LAYOUT.vatRegNo.y
    );

    drawText(
        doc,
        data.customer_svat || "",
        PREPRINTED_CN_LAYOUT.svatNo.x,
        PREPRINTED_CN_LAYOUT.svatNo.y
    );

    // Invoice Date & Invoice No
    const invDate = data.linked_invoice_date
        ? new Date(data.linked_invoice_date).toLocaleDateString('en-GB')
        : (data.invoice_date ? new Date(data.invoice_date).toLocaleDateString('en-GB') : "");

    drawText(
        doc,
        invDate,
        PREPRINTED_CN_LAYOUT.invoiceDate.x,
        PREPRINTED_CN_LAYOUT.invoiceDate.y
    );

    drawText(
        doc,
        data.linked_invoice_number || data.invoice_no || "",
        PREPRINTED_CN_LAYOUT.invoiceNo.x,
        PREPRINTED_CN_LAYOUT.invoiceNo.y
    );

    // Credit Note No & Credit Note Date
    drawText(
        doc,
        data.credit_note_no || "",
        PREPRINTED_CN_LAYOUT.creditNoteNo.x,
        PREPRINTED_CN_LAYOUT.creditNoteNo.y
    );

    const cnDate = data.credit_note_date
        ? new Date(data.credit_note_date).toLocaleDateString('en-GB')
        : new Date().toLocaleDateString('en-GB');

    drawText(
        doc,
        cnDate,
        PREPRINTED_CN_LAYOUT.creditNoteDate.x,
        PREPRINTED_CN_LAYOUT.creditNoteDate.y
    );

    // Hand Chit Date
    const hcDate = data.hand_chit_date
        ? new Date(data.hand_chit_date).toLocaleDateString('en-GB')
        : "";

    drawText(
        doc,
        hcDate,
        PREPRINTED_CN_LAYOUT.handChitDate.x,
        PREPRINTED_CN_LAYOUT.handChitDate.y
    );

    // Less Invoice No
    drawText(
        doc,
        data.less_invoice_no || "",
        PREPRINTED_CN_LAYOUT.lessInvoiceNo.x,
        PREPRINTED_CN_LAYOUT.lessInvoiceNo.y
    );

    // Table Items
    let y = PREPRINTED_CN_LAYOUT.table.startY;
    const items = data.items || [];

    // Max 7 rows to prevent overflow on half-sheet form
    items.slice(0, 7).forEach((item: any, idx: number) => {
        // Line No.
        drawText(doc, String(idx + 1), PREPRINTED_CN_LAYOUT.table.lineNoX, y, { align: "center" });

        // Ref Doc No.
        drawText(doc, String(data.reference_no || "-"), PREPRINTED_CN_LAYOUT.table.refDocNoX, y);

        // Qty
        const qtyVal = Number(item.quantity || 0);
        drawText(doc, qtyVal.toFixed(2), PREPRINTED_CN_LAYOUT.table.qtyX, y, { align: "right" });

        // Item Name
        const itemName = String(item.item_name || item.item_id || "");
        const truncatedItemName = itemName.length > 55 ? itemName.substring(0, 52) + "..." : itemName;
        drawText(doc, truncatedItemName, PREPRINTED_CN_LAYOUT.table.itemX, y);

        // U/Rate (Rs.)
        const rateVal = Number(item.price || item.unit_price || 0);
        drawText(doc, rateVal.toFixed(2), PREPRINTED_CN_LAYOUT.table.unitRateX, y, { align: "right" });

        // Sales Value (Rs.)
        const salesVal = Number(item.sales_value || (qtyVal * rateVal) || 0);
        drawText(doc, salesVal.toFixed(2), PREPRINTED_CN_LAYOUT.table.salesValueX, y, { align: "right" });

        // VAT/SVAT (Rs.)
        const vatVal = Number(item.vat || 0);
        drawText(doc, vatVal.toFixed(2), PREPRINTED_CN_LAYOUT.table.vatX, y, { align: "right" });

        // Total Sales (Rs.)
        const totalVal = Number(item.total || (salesVal + vatVal) || 0);
        drawText(doc, totalVal.toFixed(2), PREPRINTED_CN_LAYOUT.table.totalSalesX, y, { align: "right" });

        y += PREPRINTED_CN_LAYOUT.table.rowHeight;
    });

    // Grand Totals (Sales Value, VAT, Total Sales)
    let totalSalesVal = 0;
    let totalVatVal = 0;
    items.slice(0, 7).forEach((item: any) => {
        const qtyVal = Number(item.quantity || 0);
        const rateVal = Number(item.price || item.unit_price || 0);
        const salesVal = Number(item.sales_value || (qtyVal * rateVal) || 0);
        const vatVal = Number(item.vat || 0);
        totalSalesVal += salesVal;
        totalVatVal += vatVal;
    });
    const grandTotalVal = Number(data.grand_total || (totalSalesVal + totalVatVal));

    drawText(
        doc,
        totalSalesVal.toFixed(2),
        PREPRINTED_CN_LAYOUT.table.salesValueX,
        PREPRINTED_CN_LAYOUT.footer.grandTotalY,
        { align: "right" }
    );
    drawText(
        doc,
        totalVatVal.toFixed(2),
        PREPRINTED_CN_LAYOUT.table.vatX,
        PREPRINTED_CN_LAYOUT.footer.grandTotalY,
        { align: "right" }
    );
    drawText(
        doc,
        grandTotalVal.toFixed(2),
        PREPRINTED_CN_LAYOUT.footer.grandTotalX,
        PREPRINTED_CN_LAYOUT.footer.grandTotalY,
        { align: "right" }
    );

    // Signatures / Footers: Approved By name if available
    if (data.approved_by) {
        drawText(
            doc,
            String(data.approved_by),
            PREPRINTED_CN_LAYOUT.footer.approvedByX,
            PREPRINTED_CN_LAYOUT.footer.y - 5,
            { align: "center" }
        );
    }

    // User ID & Time
    drawText(
        doc,
        String(data.creator_name || data.created_by || "N/A"),
        PREPRINTED_CN_LAYOUT.footer.userIdX,
        PREPRINTED_CN_LAYOUT.footer.y
    );

    const timeStr = data.time
        ? new Date(data.time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
        : new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

    drawText(
        doc,
        timeStr,
        PREPRINTED_CN_LAYOUT.footer.timeX,
        PREPRINTED_CN_LAYOUT.footer.y
    );

    return doc;
}
