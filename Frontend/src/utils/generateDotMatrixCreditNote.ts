import jsPDF from "jspdf";
import { PREPRINTED_CN_LAYOUT } from "./prePrintedCreditNoteLayout";
import { drawText } from "./pdfDraw";

const DEFAULT_COMPANY = {
    name: 'VIS ERP SYSTEM',
    address: 'Main Street, Colombo, Sri Lanka',
    tel: '011 2345678',
};

export async function generateDotMatrixCreditNote(data: any): Promise<jsPDF> {
    const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: [217, 139]
    });

    doc.setFont("courier");
    doc.setFontSize(10);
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
    doc.text("CREDIT NOTE", 108.5, 16, { align: "center" });

    // Header divider line
    doc.line(5.5, 18, 211.5, 18);

    // 2. Client Details & Credit Note Metadata
    doc.setFont("courier", "normal");
    doc.setFontSize(9);

    // MS Customer Name
    doc.text("M/S :", 8, 23);
    drawText(doc, data.customer_name || "", PREPRINTED_CN_LAYOUT.customerName.x, 23);

    // VAT Reg No & SVAT No
    doc.text("VAT Reg No:", 8, 29);
    drawText(doc, data.customer_tin || data.purchaser_tin || "", PREPRINTED_CN_LAYOUT.vatRegNo.x, 29);

    doc.text("SVAT No:", 80, 29);
    drawText(doc, data.customer_svat || "", PREPRINTED_CN_LAYOUT.svatNo.x, 29);

    // Invoice Date & Invoice No
    const invDate = data.linked_invoice_date
        ? new Date(data.linked_invoice_date).toLocaleDateString('en-GB')
        : (data.invoice_date ? new Date(data.invoice_date).toLocaleDateString('en-GB') : "");
    doc.text("Invoice Date:", 8, 35);
    drawText(doc, invDate, PREPRINTED_CN_LAYOUT.invoiceDate.x, 35);

    doc.text("Invoice No:", 80, 35);
    drawText(doc, data.linked_invoice_number || data.invoice_no || "", PREPRINTED_CN_LAYOUT.invoiceNo.x, 35);

    // Credit Note No, CN Date, Hand Chit Date, Less Invoice No
    doc.text("CN No:", 142, 23);
    drawText(doc, data.credit_note_no || "", PREPRINTED_CN_LAYOUT.creditNoteNo.x, 23);

    doc.text("CN Date:", 142, 29);
    const cnDate = data.credit_note_date
        ? new Date(data.credit_note_date).toLocaleDateString('en-GB')
        : new Date().toLocaleDateString('en-GB');
    drawText(doc, cnDate, PREPRINTED_CN_LAYOUT.creditNoteDate.x, 29);

    doc.text("H/Chit Date:", 142, 35);
    const hcDate = data.hand_chit_date ? new Date(data.hand_chit_date).toLocaleDateString('en-GB') : "";
    drawText(doc, hcDate, PREPRINTED_CN_LAYOUT.handChitDate.x, 35);

    doc.text("Less Inv No:", 142, 41);
    drawText(doc, data.less_invoice_no || "", PREPRINTED_CN_LAYOUT.lessInvoiceNo.x, 41);

    // 3. Table Headers
    doc.setFont("courier", "bold");
    doc.line(5.5, 45, 211.5, 45);
    doc.text("No.", PREPRINTED_CN_LAYOUT.table.lineNoX, 49, { align: "center" });
    doc.text("Ref Doc", PREPRINTED_CN_LAYOUT.table.refDocNoX, 49);
    doc.text("Qty", PREPRINTED_CN_LAYOUT.table.qtyX, 49, { align: "right" });
    doc.text("Item Description", PREPRINTED_CN_LAYOUT.table.itemX, 49);
    doc.text("U/Rate", PREPRINTED_CN_LAYOUT.table.unitRateX, 49, { align: "right" });
    doc.text("Sales Val", PREPRINTED_CN_LAYOUT.table.salesValueX, 49, { align: "right" });
    doc.text("VAT/SVAT", PREPRINTED_CN_LAYOUT.table.vatX, 49, { align: "right" });
    doc.text("Total", PREPRINTED_CN_LAYOUT.table.totalSalesX, 49, { align: "right" });
    doc.line(5.5, 51, 211.5, 51);

    // 4. Table Items
    doc.setFont("courier", "normal");
    let y = 56;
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
        const truncatedItemName = itemName.length > 35 ? itemName.substring(0, 32) + "..." : itemName;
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

    // Separator above footer
    doc.line(5.5, 104, 211.5, 104);

    // 5. Grand Total Row
    doc.setFont("courier", "bold");
    doc.text("Grand Total:", 152, 108, { align: "right" });
    const grandTotalVal = Number(data.grand_total || 0);
    drawText(
        doc,
        grandTotalVal.toFixed(2),
        PREPRINTED_CN_LAYOUT.footer.grandTotalX,
        108,
        { align: "right" }
    );

    // 6. Signatures & Prepared By
    doc.line(5.5, 112, 211.5, 112);

    doc.setFont("courier", "bold");
    doc.text("Checked By:", 8, 128);
    doc.text("Approved By:", 68, 128);
    doc.text("Prepared By:", 128, 128);
    doc.text("Time:", 185, 128);

    doc.setFont("courier", "normal");
    if (data.approved_by) {
        drawText(
            doc,
            String(data.approved_by),
            PREPRINTED_CN_LAYOUT.footer.approvedByX,
            120,
            { align: "center" }
        );
    }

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

    // signature lines
    doc.line(8, 122, 50, 122);
    doc.line(68, 122, 110, 122);

    return doc;
}
