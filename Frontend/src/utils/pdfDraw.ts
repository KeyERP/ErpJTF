// src/utils/pdfDraw.ts

import jsPDF from "jspdf";
import { PRINT_OFFSET } from "./prePrintedInvoiceLayout";

export function drawText(
    doc: jsPDF,
    text: string,
    x: number,
    y: number,
    options?: any
) {
    doc.text(
        String(text ?? ""),
        x + PRINT_OFFSET.x,
        y + PRINT_OFFSET.y,
        options
    );
}