import React, { useState, useEffect } from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { FiX, FiMail, FiDownload } from 'react-icons/fi';
import { authenticatedFetch } from '../utils/api';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import { addStandardHeader } from '../utils/pdfHeader';
import { generateInvoicePDF, type InvoicePDFData } from '../utils/generateInvoicePDF';
import { generatePrePrintedInvoice } from '../utils/generatePrePrintedInvoice';
import { generatePrePrintedDeliveryOrder } from '../utils/generatePrePrintedDeliveryOrder';
import { generatePrePrintedCreditNote } from '../utils/generatePrePrintedCreditNote';
import { generateDotMatrixInvoice } from '../utils/generateDotMatrixInvoice';
import { generateDotMatrixDeliveryOrder } from '../utils/generateDotMatrixDeliveryOrder';
import { generateDotMatrixCreditNote } from '../utils/generateDotMatrixCreditNote';
import { generateDotMatrixSalesOrder } from '../utils/generateDotMatrixSalesOrder';
import { generateDotMatrixDispatchNote } from '../utils/generateDotMatrixDispatchNote';
import { generateDotMatrixReturnNote } from '../utils/generateDotMatrixReturnNote';

interface DocumentViewerModalProps {
    isOpen: boolean;
    onClose: () => void;
    docType: 'Invoice' | 'Delivery Order' | 'Balance Order' | 'Material Return' | 'Return Note' | 'Credit Note' | 'Dispatch Note' | 'GRN' | 'Stock Adjustment' | 'Stock Transfer' | 'Sales Order';
    docId: number | string;
}

export default function DocumentViewerModal({ isOpen, onClose, docType, docId }: DocumentViewerModalProps) {
    const { theme, currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [sendingEmail, setSendingEmail] = useState(false);
    const [printFormat, setPrintFormat] = useState<'design' | 'preprinted' | 'dotmatrix'>('design');

    useEffect(() => {
        if (isOpen && docId) {
            fetchDocument();
            if (docType === 'Dispatch Note' || docType === 'Return Note' || docType === 'Sales Order') {
                setPrintFormat('dotmatrix');
            } else {
                setPrintFormat('design');
            }
        }
    }, [isOpen, docId, docType]);

    const fetchDocument = async () => {
        setLoading(true);
        try {
            let endpoint = '';
            switch (docType) {
                case 'Invoice': endpoint = `/api/sales/invoices/${docId}`; break;
                case 'Delivery Order': endpoint = `/api/sales/delivery-orders/${docId}`; break;
                case 'Balance Order': endpoint = `/api/sales/balance-orders/${docId}`; break;
                case 'Material Return': endpoint = `/api/sales/material-returns/${docId}`; break;
                case 'Credit Note': endpoint = `/api/sales/credit-notes/${docId}`; break;
                case 'Dispatch Note': endpoint = `/api/sales/dispatch-notes/${docId}`; break;
                case 'Return Note': endpoint = `/api/sales/return-notes/${docId}`; break;
                case 'GRN': endpoint = `/api/inventory/grn/${docId}`; break;
                case 'Stock Adjustment': endpoint = `/api/inventory/adjustment/${docId}`; break;
                case 'Stock Transfer': endpoint = `/api/inventory/transfer/${docId}`; break;
                case 'Sales Order': endpoint = `/api/sales/sales-orders/${docId}`; break;
            }

            const res = await authenticatedFetch(endpoint);
            if (!res.ok) throw new Error("Document not found");
            const result = await res.json();
            setData(result.data || result);
        } catch (err: any) {
            toast.error(err.message);
            onClose();
        } finally {
            setLoading(false);
        }
    };

    const mapToInvoicePDFData = (raw: any): InvoicePDFData => ({
        invoice_number: raw.invoice_number,
        invoice_date: raw.invoice_date,
        invoice_type: raw.invoice_type === 'Tax Invoice' ? 'Tax Invoice' : 'Non-Tax Invoice',
        date_of_delivery: raw.date_of_delivery,
        place_of_supply: raw.place_of_supply,
        customer: {
            name: raw.customer_name || 'N/A',
            address: raw.customer_address,
            email: raw.customer_email,
            tel: raw.customer_tel,
            tin: raw.purchaser_tin || raw.customer_tin,
        },
        supplier: raw.supplier_tin ? { tin: raw.supplier_tin } : undefined,
        items: (raw.items || []).map((item: any) => ({
            item_name: item.item_name || item.item_id,
            stock_number: item.stock_number,
            uom: item.uom,
            quantity: Number(item.quantity) || 0,
            unit_price: Number(item.unit_price ?? item.price) || 0,
            discount_percentage: Number(item.discount_percentage) || 0,
            total: Number(item.total_price ?? item.total) || 0,
        })),
        subTotal: Number(raw.sub_total) || 0,
        discountAmount: Number(raw.discount) || 0,
        includeVat: raw.include_vat !== 0 && raw.include_vat !== false,
        vatAmount: Number(raw.vat_amount) || 0,
        appliedTaxes: (raw.applied_taxes || []).map((t: any) => ({
            tax_name: t.tax_name,
            tax_rate: Number(t.tax_rate) || 0,
            tax_amount: Number(t.tax_amount) || 0,
        })),
        grandTotal: Number(raw.grand_total) || 0,
        paymentMode: raw.payment_mode,
        salesCode: raw.sales_code || 'N/A',
        salesmanCode: raw.salesman_code || 'N/A',
        preparedBy: raw.created_by_name || raw.creator_name || raw.created_by_username || (raw.created_by && raw.created_by !== 0 ? `User #${raw.created_by}` : 'System'),
        preparedAt: new Date().toLocaleString(),
    });

    const generatePDF = async (shouldSave = true) => {
        if (!data) return null;

        if (docType === 'Dispatch Note') {
            if (printFormat === 'dotmatrix') {
                const doc = await generateDotMatrixDispatchNote(data);
                if (shouldSave) doc.save(`DispatchNote_${docId}.pdf`);
                return doc;
            } else {
                const doc = new jsPDF('p', 'mm', 'a4');
                await generateModernFormat(doc, data, false);
                if (shouldSave) doc.save(`DispatchNote_${docId}.pdf`);
                return doc;
            }
        }

        if (docType === 'Return Note') {
            if (printFormat === 'dotmatrix') {
                const doc = await generateDotMatrixReturnNote(data);
                if (shouldSave) doc.save(`ReturnNote_${docId}.pdf`);
                return doc;
            } else {
                const doc = new jsPDF('p', 'mm', 'a4');
                await generateModernFormat(doc, data, false);
                if (shouldSave) doc.save(`ReturnNote_${docId}.pdf`);
                return doc;
            }
        }

        if (docType === 'Invoice') {
            const pdfData = mapToInvoicePDFData(data);
            const doc = printFormat === 'preprinted' 
                ? await generatePrePrintedInvoice(pdfData) 
                : printFormat === 'dotmatrix'
                ? await generateDotMatrixInvoice(pdfData)
                : await generateInvoicePDF(pdfData);
            if (shouldSave) doc.save(`Invoice_${docId}.pdf`);
            return doc;
        }

        if (docType === 'Delivery Order' && printFormat === 'preprinted') {
            const doc = await generatePrePrintedDeliveryOrder(data);
            if (shouldSave) doc.save(`DeliveryOrder_${docId}.pdf`);
            return doc;
        }

        if (docType === 'Delivery Order' && printFormat === 'dotmatrix') {
            const doc = await generateDotMatrixDeliveryOrder(data);
            if (shouldSave) doc.save(`DeliveryOrder_${docId}.pdf`);
            return doc;
        }

        if (docType === 'Credit Note' && printFormat === 'preprinted') {
            const doc = await generatePrePrintedCreditNote(data);
            if (shouldSave) doc.save(`CreditNote_${docId}.pdf`);
            return doc;
        }

        if (docType === 'Credit Note' && printFormat === 'dotmatrix') {
            const doc = await generateDotMatrixCreditNote(data);
            if (shouldSave) doc.save(`CreditNote_${docId}.pdf`);
            return doc;
        }

        if (docType === 'Sales Order') {
            const doc = await generateDotMatrixSalesOrder(data);
            if (shouldSave) doc.save(`SalesOrder_${docId}.pdf`);
            return doc;
        }

        const doc = new jsPDF('p', 'mm', 'a4');

        // Use the modern "Janatha Style" format for all documents except Balance Orders
        // isDark is ignored for PDF generation to ensure print-friendly output
        if (docType === 'Balance Order') {
            await generateBalanceOrderFormat(doc, data);
        } else if (docType === 'Delivery Order') {
            await generateDeliveryOrderFormat(doc, data);
        } else if (docType === 'Credit Note') {
            await generateCreditNoteFormat(doc, data);
        } else {
            await generateModernFormat(doc, data, false);
        }


        if (shouldSave) {
            doc.save(`${docType}_${docId}.pdf`);
        }
        return doc;
    };

    const qtyToWords = (num: number): string => {
        const single = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
        const double = ["ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
        const tens = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
        
        const n = Math.floor(Math.abs(num));
        if (n === 0) return "zero";
        if (n < 10) return single[n];
        if (n < 20) return double[n - 10];
        if (n < 100) {
            return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? "-" + single[n % 10] : "");
        }
        return String(n); // fallback
    };

    const generateBalanceOrderFormat = async (doc: jsPDF, data: any) => {
        const pageWidth = doc.internal.pageSize.getWidth();
        const startX = 30; // Center the card
        const startY = 20;
        const cardWidth = 150;
        const cardHeight = 250;

        // Draw dotted line utility
        const drawDottedLine = (doc: jsPDF, x1: number, y1: number, x2: number) => {
            doc.saveGraphicsState();
            try {
                doc.setLineDashPattern([1, 1], 0);
                doc.setLineWidth(0.2);
                doc.line(x1, y1, x2, y1);
            } catch (e) {
                doc.setLineWidth(0.1);
                doc.line(x1, y1, x2, y1);
            }
            doc.restoreGraphicsState();
        };

        // 1. Draw outer boundary box
        // Define Invoice blue theme colors
        const primaryBlue = [29, 78, 216]; // Invoice blue
        // Draw outer boundary box
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.3);
        doc.rect(startX, startY, cardWidth, cardHeight);

        // Title "Balance Order"
        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("Balance Order", startX + cardWidth / 2, startY - 6, { align: 'center' });

        // Header inside card - use invoice logo
        try {
            const logoUrl = '/IT_logo.png';
            const img = new Image();
            img.src = logoUrl;
            await new Promise((resolve) => {
                img.onload = resolve;
                img.onerror = resolve;
            });
            if (img.complete && img.naturalWidth > 0) {
                doc.addImage(img, 'PNG', startX + 10, startY + 5, 12, 12);
            }
        } catch (e) { }
        // Company title
        doc.setFont("helvetica", "bold");
        doc.setFontSize(13);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("VIS ERP SYSTEM", startX + 25, startY + 13);

        // Location Box on the right
        const locX = startX + cardWidth - 30;
        const locY = startY;
        doc.rect(locX, locY, 30, 13);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text("Location", locX + 15, locY + 4, { align: 'center' });
        doc.line(locX, locY + 6, locX + 30, locY + 6);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text(String(data.warehouse_code || '14'), locX + 15, locY + 11, { align: 'center' });

        // Date in the middle right
        const boDate = data.bo_date ? new Date(data.bo_date) : new Date();
        const dateStr = `${String(boDate.getDate()).padStart(2, '0')}.${String(boDate.getMonth() + 1).padStart(2, '0')}.${String(boDate.getFullYear()).slice(-2)}`;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(30, 41, 59);
        doc.text("Date:", locX - 25, startY + 11);
        doc.setFont("helvetica", "normal");
        doc.text(dateStr, locX - 15, startY + 11);
        drawDottedLine(doc, locX - 16, startY + 12, locX - 3);

        // Horizontal line under header
        doc.line(startX, startY + 17, startX + cardWidth, startY + 17);

        // 4. M/s (Customer name) Row
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.text("M/s:", startX + 5, startY + 23);
        doc.setFont("helvetica", "normal");
        doc.text(String(data.customer_name || 'N/A'), startX + 15, startY + 23);
        drawDottedLine(doc, startX + 14, startY + 24, startX + cardWidth - 5);

        // Horizontal line under Customer Row
        doc.line(startX, startY + 28, startX + cardWidth, startY + 28);

        // 5. B.No and O/No Row
        doc.setFont("helvetica", "bold");
        doc.text("B.No.", startX + 5, startY + 34);
        doc.setFont("helvetica", "normal");
        doc.text(String(data.invoice_number || 'N/A'), startX + 16, startY + 34);
        drawDottedLine(doc, startX + 15, startY + 35, startX + 70);

        doc.setFont("helvetica", "bold");
        doc.text("O/No.", startX + 75, startY + 34);
        doc.setFont("helvetica", "normal");
        doc.text(String(data.bo_number || 'N/A'), startX + 86, startY + 34);
        drawDottedLine(doc, startX + 85, startY + 35, startX + cardWidth - 5);

        // Horizontal line under B.No & O/No
        doc.line(startX, startY + 39, startX + cardWidth, startY + 39);

        // 6. Grid Table
        // Column Boundaries
        const colNoWidth = 12;
        const colQtyWidth = 33;
        const colDescWidth = cardWidth - colNoWidth - colQtyWidth;

        const col1X = startX;
        const col2X = startX + colNoWidth;
        const col3X = startX + colNoWidth + colDescWidth;

        // Draw Table Header
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.text("No.", col1X + colNoWidth / 2, startY + 43.5, { align: 'center' });
        doc.text("Description", col2X + colDescWidth / 2, startY + 43.5, { align: 'center' });
        doc.text("Qty.", col3X + colQtyWidth / 2, startY + 43.5, { align: 'center' });

        // Line under table header
        doc.line(startX, startY + 45, startX + cardWidth, startY + 45);

        // Draw vertical columns lines
        // We draw them down to the table bottom (startY + 155)
        const tableBottomY = startY + 155;
        doc.line(col2X, startY + 39, col2X, tableBottomY);
        doc.line(col3X, startY + 39, col3X, tableBottomY);

        // Draw Watermark inside description table
        doc.saveGraphicsState();
        try {
            doc.setGState(new (doc as any).GState({ opacity: 0.04 }));
            doc.setFontSize(75);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(30, 41, 59);
            doc.text("VIS", col2X + colDescWidth / 2, startY + 100, { align: 'center', angle: 25 });
        } catch (e) {}
        doc.restoreGraphicsState();

        // Table Rows (height 7.5mm each, total 15 rows)
        const rowHeight = 7.5;
        const numRows = 15;
        for (let i = 1; i <= numRows; i++) {
            const currentLineY = startY + 45 + (i * rowHeight);
            doc.line(startX, currentLineY, startX + cardWidth, currentLineY);
        }

        // Draw items
        let currentRowIdx = 0;
        const items = data.items || [];
        items.forEach((item: any, idx: number) => {
            if (currentRowIdx >= numRows - 2) return; // avoid table overflow

            const y1 = startY + 45 + (currentRowIdx * rowHeight) + 5.5;
            const y2 = y1 + rowHeight;
            const y3 = y2 + rowHeight;

            // Row 1: Item Index and Description (Word representation of quantity)
            doc.setFont("helvetica", "bold");
            doc.setFontSize(9);
            doc.text(String(idx + 1).padStart(2, '0'), col1X + colNoWidth / 2, y1, { align: 'center' });

            const qtyWord = qtyToWords(item.quantity);
            doc.setFont("helvetica", "normal");
            doc.text(`(${qtyWord}) ${item.item_name || item.item_id}`, col2X + 3, y1);

            // Row 2: Qty display details e.g. 03 x 38000
            const formattedQty = String(Math.round(item.quantity)).padStart(2, '0');
            const formattedPrice = Number(item.price || 0).toFixed(2);
            doc.setFont("helvetica", "normal");
            doc.text(`${formattedQty} x ${formattedPrice}`, col3X + colQtyWidth - 3, y2, { align: 'right' });
            if (item.uom) {
                doc.setFontSize(8.5);
                doc.setTextColor(100, 116, 139);
                doc.text(`UOM: ${item.uom}`, col2X + 6, y2);
                doc.setTextColor(30, 41, 59);
                doc.setFontSize(9);
            }

            // Row 3: Total display details e.g. SR= 114000/=
            const formattedTotal = Number(item.total || 0).toFixed(2);
            doc.setFont("helvetica", "bold");
            doc.text(`SR= ${formattedTotal}/=`, col3X + colQtyWidth - 3, y3, { align: 'right' });

            currentRowIdx += 3;
        });

        // Draw retro diagonal line for remaining empty space
        if (currentRowIdx < numRows) {
            const startSlashY = startY + 45 + (currentRowIdx * rowHeight) + 3;
            const endSlashY = tableBottomY - 3;
            
        }

        // 7. Reason Row
        const reasonY = tableBottomY + 6;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.text("Reason:", startX + 5, reasonY);
        doc.setFont("helvetica", "normal");
        doc.text('', startX + 21, reasonY);
        drawDottedLine(doc, startX + 20, reasonY + 1, startX + cardWidth - 5);

        // Horizontal line under Reason
        doc.line(startX, tableBottomY + 12, startX + cardWidth, tableBottomY + 12);

        // 8. Order Valid 10 Days Bar
        const barY = tableBottomY + 12;
        doc.setFillColor(30, 41, 59);
        doc.rect(startX, barY, cardWidth, 7, 'F');
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(255, 255, 255);
        doc.text("Order Valid 10 Days", startX + cardWidth / 2, barY + 4.8, { align: 'center' });

        // 9. Signatures Row
        const sigLineY = barY + 23;
        const sigTextY = sigLineY + 4;
        doc.setTextColor(30, 41, 59);

        // Issued By
        drawDottedLine(doc, startX + 5, sigLineY, startX + 45);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.text("Issued by", startX + 25, sigTextY, { align: 'center' });

        // Approved By
        drawDottedLine(doc, startX + 55, sigLineY, startX + 95);
        doc.text("Approved by", startX + 75, sigTextY, { align: 'center' });

        // Received By Box
        doc.text("Received by", startX + 125, sigLineY - 9, { align: 'center' });
        const recBoxX = startX + 105;
        const recBoxY = sigLineY - 7;
        doc.rect(recBoxX, recBoxY, 40, 10);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.text(`No. ${String(data.id || 'N/A').padStart(4, '0')}`, recBoxX + 20, recBoxY + 6.8, { align: 'center' });

        // 10. Office use only section
        // separator double lines
        const sepY = sigTextY + 5;
        doc.setLineWidth(0.4);
        

        // Badge: Office Use Only
        doc.setFillColor(30, 41, 59);
        const badgeY = sepY + 3;
        doc.rect(startX + 5, badgeY, 25, 4.5, 'F');
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);
        doc.setTextColor(255, 255, 255);
        doc.text("Office use only :", startX + 17.5, badgeY + 3.2, { align: 'center' });

        // Date in office use
        doc.setTextColor(30, 41, 59);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.text("Date :", startX + cardWidth - 45, badgeY + 3.5);
        drawDottedLine(doc, startX + cardWidth - 35, badgeY + 4, startX + cardWidth - 5);

        // Credit Note No or Second D.O No
        const officeDetailsY = badgeY + 10;
        doc.text("Credit Note No:", startX + 5, officeDetailsY);
        doc.rect(startX + 30, officeDetailsY - 3.5, 22, 5);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.text(String(data.credit_note_no || ''), startX + 41, officeDetailsY, { align: 'center' });

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.text("or Second D.O.No:", startX + 56, officeDetailsY);
        doc.rect(startX + 88, officeDetailsY - 3.5, 22, 5);

        // Bottom signatures
        const bottomSigLineY = officeDetailsY + 11;
        const bottomSigTextY = bottomSigLineY + 3.5;

        drawDottedLine(doc, startX + 5, bottomSigLineY, startX + 45);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.text("Prepared by", startX + 25, bottomSigTextY, { align: 'center' });

        drawDottedLine(doc, startX + 55, bottomSigLineY, startX + 95);
        doc.text("Checked by", startX + 75, bottomSigTextY, { align: 'center' });

        drawDottedLine(doc, startX + 105, bottomSigLineY, startX + 145);
        doc.text("Approved by", startX + 125, bottomSigTextY, { align: 'center' });
    };

    const generateDeliveryOrderFormat = async (doc: jsPDF, data: any) => {
        const pageWidth = doc.internal.pageSize.getWidth();  // 210mm
        const primaryBlue = [29, 78, 216];
        const headerLightBlue = [219, 234, 254];
        const marginL = 10;
        const marginR = 10;
        const contentW = pageWidth - marginL - marginR;

        // ── HEADER ────────────────────────────────────────────────────────────
        // Logo
        try {
            const img = new Image();
            img.src = '/IT_logo.png';
            await new Promise(r => { img.onload = r; img.onerror = r; });
            if (img.complete && img.naturalWidth > 0) {
                doc.addImage(img, 'PNG', marginL, 8, 18, 18);
            }
        } catch (_) {}

        // Company name & subtitle
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(18);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('VIS ERP SYSTEM', marginL + 22, 15);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(80, 80, 80);
        doc.text('ENTERPRISE RESOURCE PLANNING SYSTEM', marginL + 22, 20);
        doc.text('Pallegodawatta Industrial Village, Meegama Road, Mathugama, Sri Lanka', marginL + 22, 24.5);
        doc.text('Tel: +94-773732310   E-mail: sales@vis-erp.lk   VAT NO: 174022291-7000', marginL + 22, 29);

        // "DELIVERY ORDER" badge top-right
        const badgeW = 42;
        const badgeH = 10;
        const badgeX = pageWidth - marginR - badgeW;
        doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.roundedRect(badgeX, 8, badgeW, badgeH, 2, 2, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(255, 255, 255);
        doc.text('DELIVERY ORDER', badgeX + badgeW / 2, 14.5, { align: 'center' });

        // Thin blue separator under header
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.5);
        doc.line(marginL, 33, pageWidth - marginR, 33);

        // ── CARD BODY ─────────────────────────────────────────────────────────
        const cardX = marginL;
        const cardY = 36;
        const cardW = contentW;
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.3);

        // ── ROW 1: M/S ────────────────────────────────────────────────────────
        const row1H = 9;
        doc.rect(cardX, cardY, cardW, row1H);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('M/S.', cardX + 3, cardY + 6);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.customer_name || ''), cardX + 14, cardY + 6);

        // ── ROW 2: Invoice Date | Invoice No | D.O. No | Location ────────────
        const row2Y = cardY + row1H;
        const row2H = 8;
        doc.rect(cardX, row2Y, cardW, row2H);

        // Column positions (proportional)
        const col2aW = 45, col2bW = 50, col2cW = 45;
        const col2bX = cardX + col2aW;
        const col2cX = col2bX + col2bW;
        const col2dX = col2cX + col2cW;

        doc.line(col2bX, row2Y, col2bX, row2Y + row2H);
        doc.line(col2cX, row2Y, col2cX, row2Y + row2H);
        doc.line(col2dX, row2Y, col2dX, row2Y + row2H);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('Invoice Date :', cardX + 2, row2Y + 5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        const invDate = data.do_date ? new Date(data.do_date).toLocaleDateString('en-GB') : '';
        doc.text(invDate, cardX + 26, row2Y + 5);

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('Invoice No. :', col2bX + 2, row2Y + 5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.invoice_number || ''), col2bX + 25, row2Y + 5);

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('D.O. No. :', col2cX + 2, row2Y + 5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.do_number || ''), col2cX + 20, row2Y + 5);

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('Location :', col2dX + 2, row2Y + 5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.warehouse_code || data.warehouse_id || ''), col2dX + 20, row2Y + 5);

        // ── TABLE HEADER ROW ──────────────────────────────────────────────────
        const tblHeaderY = row2Y + row2H;
        const tblHeaderH = 10;

        // Column widths
        const cStockW = 18, cDescW = 72, cUMW = 14, cOrderedW = 19, cIssuedW = 19, cBalanceW = 19;
        // Ensure total = cardW (190)
        const cStockX = cardX;
        const cDescX  = cStockX + cStockW;
        const cUMX    = cDescX  + cDescW;
        const cOrdX   = cUMX    + cUMW;
        const cIssX   = cOrdX   + cOrderedW;
        const cBalX   = cIssX   + cIssuedW;

        // Header fill
        doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.rect(cardX, tblHeaderY, cardW, tblHeaderH, 'F');

        // Vertical dividers in header
        doc.setDrawColor(255, 255, 255);
        doc.setLineWidth(0.2);
        [cDescX, cUMX, cOrdX, cIssX, cBalX].forEach(x => {
            doc.line(x, tblHeaderY, x, tblHeaderY + tblHeaderH);
        });

        // Header text
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(255, 255, 255);
        const hMid = tblHeaderY + tblHeaderH / 2 + 1.5;
        doc.text('Stock\nNo.', cStockX + cStockW / 2, tblHeaderY + 3.5, { align: 'center' });
        doc.text('Description', cDescX + cDescW / 2, hMid, { align: 'center' });
        doc.text('U/M', cUMX + cUMW / 2, hMid, { align: 'center' });
        doc.text('Ordered\nQty.', cOrdX + cOrderedW / 2, tblHeaderY + 3.5, { align: 'center' });
        doc.text('Issued\nQty.', cIssX + cIssuedW / 2, tblHeaderY + 3.5, { align: 'center' });
        doc.text('Balance\nQty.', cBalX + cBalanceW / 2, tblHeaderY + 3.5, { align: 'center' });

        // ── TABLE BODY ────────────────────────────────────────────────────────
        const numRows = 15;
        const rowH = 7;
        const tblBodyY = tblHeaderY + tblHeaderH;

        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.15);

        // Outer rect for whole body
        doc.rect(cardX, tblBodyY, cardW, numRows * rowH);

        // Vertical column lines through body
        [cDescX, cUMX, cOrdX, cIssX, cBalX].forEach(x => {
            doc.line(x, tblBodyY, x, tblBodyY + numRows * rowH);
        });

        // Watermark
        doc.saveGraphicsState();
        try {
            doc.setGState(new (doc as any).GState({ opacity: 0.04 }));
            doc.setFontSize(60);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.text('VIS', cardX + cardW / 2, tblBodyY + (numRows * rowH) / 2, { align: 'center', angle: 20 });
        } catch (_) {}
        doc.restoreGraphicsState();

        // Row horizontal lines
        for (let i = 1; i <= numRows; i++) {
            doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
            doc.setLineWidth(0.1);
            doc.line(cardX, tblBodyY + i * rowH, cardX + cardW, tblBodyY + i * rowH);
        }

        // Items
        const items = data.items || [];
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(30, 41, 59);
        items.slice(0, numRows).forEach((item: any, idx: number) => {
            const ry = tblBodyY + idx * rowH + rowH - 2;
            const orderedQty = Number(item.ordered_qty || item.quantity || 0);
            const issuedQty  = Number(item.issued_qty  || item.quantity || 0);
            const balanceQty = Math.max(0, orderedQty - issuedQty);

            doc.text(String(item.stock_number || ''), cStockX + cStockW / 2, ry, { align: 'center' });
            const descLines = doc.splitTextToSize(String(item.item_name || item.item_id || ''), cDescW - 4);
            doc.text(descLines[0], cDescX + 2, ry);
            doc.text(String(item.uom || ''), cUMX + cUMW / 2, ry, { align: 'center' });
            doc.text(String(orderedQty), cOrdX + cOrderedW - 2, ry, { align: 'right' });
            doc.text(String(issuedQty),  cIssX + cIssuedW - 2,  ry, { align: 'right' });
            doc.text(String(balanceQty), cBalX + cBalanceW - 2, ry, { align: 'right' });
        });

        // ── FOOTER ROW 1: ORDER VALID | Bo.No | Vehicle ───────────────────────
        const foot1Y = tblBodyY + numRows * rowH;
        const foot1H = 8;
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.3);
        doc.rect(cardX, foot1Y, cardW, foot1H);

        // "ORDER VALID 10 DAYS" badge
        doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.rect(cardX, foot1Y, 42, foot1H, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(255, 255, 255);
        doc.text('ORDER VALID 10 DAYS', cardX + 21, foot1Y + 5, { align: 'center' });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('Bo. No. :', cardX + 47, foot1Y + 5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.bo_number || ''), cardX + 65, foot1Y + 5);

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('Vehicle No. :', cardX + 115, foot1Y + 5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.vehicle_number || ''), cardX + 138, foot1Y + 5);

        // ── FOOTER ROW 2: Signatures ──────────────────────────────────────────
        const foot2Y = foot1Y + foot1H;
        const foot2H = 16;

        const sigLabels = ['Prepared by', 'Approved by', 'Issued by', 'Received by'];
        const sigCount = sigLabels.length;
        const sigSlotW = cardW / (sigCount + 1); // +1 for User ID / Time slot
        const sigLineY = foot2Y + 8;
        const sigTextY = sigLineY + 4;

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.3);

        sigLabels.forEach((label, i) => {
            const slotStartX = cardX + i * sigSlotW;
            doc.line(slotStartX + 4, sigLineY, slotStartX + sigSlotW - 4, sigLineY);
            doc.text(label, slotStartX + sigSlotW / 2, sigTextY, { align: 'center' });
        });

        // User ID & Time slot
        const lastSlotX = cardX + sigCount * sigSlotW;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.text('User ID :', lastSlotX + 2, foot2Y + 5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.created_by || ''), lastSlotX + 16, foot2Y + 5);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text('Time :', lastSlotX + 2, foot2Y + 11);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(30, 41, 59);
        doc.text(new Date().toLocaleTimeString(), lastSlotX + 14, foot2Y + 11);

        // Bottom blue bar
        const bottomBarY = foot2Y + foot2H;
        doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.rect(cardX, bottomBarY, cardW, 6, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7);
        doc.setTextColor(255, 255, 255);
        doc.text('+94-773732310   |   sales@vis-erp.lk   |   vis-erp.lk', cardX + cardW / 2, bottomBarY + 4, { align: 'center' });
    };

    const generateCreditNoteFormat = async (doc: jsPDF, data: any) => {
        const pageWidth = doc.internal.pageSize.getWidth();
        const margin = 14;
        let currentY = 15;

        const primaryBlue: [number, number, number] = [29, 78, 216];
        const headerLightBlue: [number, number, number] = [219, 234, 254];

        // Header Title
        doc.setFontSize(22);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("CREDIT NOTE", pageWidth / 2, currentY, { align: "center" });

        currentY += 8;

        // Draw boundaries for Header details
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.3);
        doc.rect(margin, currentY, pageWidth - margin * 2, 42);
        doc.line(pageWidth / 2, currentY, pageWidth / 2, currentY + 42);

        // Left Side: Partner details
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("M/s :", margin + 4, currentY + 7);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.customer_name || 'N/A'), margin + 35, currentY + 7);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("VAT Reg No :", margin + 4, currentY + 15);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.customer_tin || '-'), margin + 35, currentY + 15);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("SVAT NO :", margin + 4, currentY + 23);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.customer_svat || '-'), margin + 35, currentY + 23);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("Invoice Date :", margin + 4, currentY + 31);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(30, 41, 59);
        const invDateStr = data.linked_invoice_date ? new Date(data.linked_invoice_date).toLocaleDateString('en-GB') : (data.invoice_date ? new Date(data.invoice_date).toLocaleDateString('en-GB') : '-');
        doc.text(invDateStr, margin + 35, currentY + 31);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("Invoice number :", margin + 4, currentY + 39);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.linked_invoice_number || data.invoice_no || 'N/A'), margin + 35, currentY + 39);

        // Right Side: Credit Note details
        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("Credit note number :", pageWidth / 2 + 4, currentY + 7);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.credit_note_no || 'N/A'), pageWidth / 2 + 45, currentY + 7);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("Credit note Date :", pageWidth / 2 + 4, currentY + 15);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(30, 41, 59);
        const cnDateStr = data.credit_note_date ? new Date(data.credit_note_date).toLocaleDateString('en-GB') : '-';
        doc.text(cnDateStr, pageWidth / 2 + 45, currentY + 15);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("Hand chit date :", pageWidth / 2 + 4, currentY + 23);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(30, 41, 59);
        const hcDateStr = data.hand_chit_date ? new Date(data.hand_chit_date).toLocaleDateString('en-GB') : '-';
        doc.text(hcDateStr, pageWidth / 2 + 45, currentY + 23);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("Less Invoice NO :", pageWidth / 2 + 4, currentY + 31);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.less_invoice_no || '-'), pageWidth / 2 + 45, currentY + 31);

        currentY += 46;

        // Table
        const tableColumn = ["No.", "Ref Doc No. (DO/MRS/BO)", "Quantity", "Items", "Unit Rate", "Sales value", "VAT(18%)", "Total sales"];
        const tableRows = (data.items || []).map((item: any, idx: number) => [
            String(idx + 1),
            String(data.reference_no || '-'),
            String(item.quantity || '0'),
            String(item.item_name || item.item_id || '-'),
            Number(item.price || 0).toFixed(2),
            Number(item.sales_value || 0).toFixed(2),
            Number(item.vat || 0).toFixed(2),
            Number(item.total || 0).toFixed(2)
        ]);

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: currentY,
            theme: 'grid',
            headStyles: {
                fillColor: headerLightBlue,
                textColor: primaryBlue,
                fontStyle: 'bold',
                lineColor: primaryBlue,
                lineWidth: 0.1,
                halign: 'center'
            },
            styles: {
                fontSize: 8,
                cellPadding: 2.5,
                textColor: [30, 41, 59],
                fillColor: [255, 255, 255],
                lineColor: primaryBlue,
                lineWidth: 0.1
            },
            columnStyles: {
                0: { cellWidth: 10, halign: 'center' },
                1: { cellWidth: 45, halign: 'left' },
                2: { cellWidth: 15, halign: 'right' },
                3: { cellWidth: 'auto', halign: 'left' },
                4: { cellWidth: 20, halign: 'right' },
                5: { cellWidth: 22, halign: 'right' },
                6: { cellWidth: 20, halign: 'right' },
                7: { cellWidth: 22, halign: 'right' }
            },
            margin: { left: margin, right: margin }
        });

        currentY = (doc as any).lastAutoTable.finalY + 6;

        // Grand Total Box at bottom of table
        doc.setFontSize(10);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        const gtText = `Grand Total: LKR ${Number(data.grand_total || 0).toFixed(2)}`;
        doc.text(gtText, pageWidth - margin, currentY, { align: "right" });

        currentY += 15;

        // Bottom Signatures & Details: checked by, approved by, User id, time
        const footerY = Math.max(currentY, doc.internal.pageSize.getHeight() - 40);
        
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.2);
        
        // Checked By
        doc.line(margin, footerY, margin + 40, footerY);
        doc.setFontSize(8.5);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(30, 41, 59);
        doc.text("checked by", margin + 20, footerY + 4, { align: 'center' });

        // Approved By
        doc.line(margin + 50, footerY, margin + 90, footerY);
        doc.text("approved by", margin + 70, footerY + 4, { align: 'center' });
        if (data.approved_by) {
            doc.setFont("helvetica", "normal");
            doc.text(String(data.approved_by), margin + 70, footerY - 2, { align: 'center' });
        }

        // User ID & Time (Right side)
        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("User id :", pageWidth - margin - 45, footerY - 5);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(30, 41, 59);
        doc.text(String(data.creator_name || data.created_by_name || data.created_by_username || (data.created_by && data.created_by !== 0 ? `User #${data.created_by}` : 'System')), pageWidth - margin - 30, footerY - 5);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("time :", pageWidth - margin - 45, footerY + 2);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(30, 41, 59);
        const timeStr = data.time ? new Date(data.time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }) : new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
        doc.text(timeStr, pageWidth - margin - 34, footerY + 2);
    };

    const generateModernFormat = async (doc: jsPDF, data: any, isDark: boolean) => {

        const pageWidth = doc.internal.pageSize.getWidth();
        const startX = 14;
        let currentY = 15;

        // Colors
        const primaryBlue: [number, number, number] = [29, 78, 216];
        const headerLightBlue: [number, number, number] = [219, 234, 254];

        // Logo & Company Header
        try {
            const logoUrl = '/IT_logo.png';
            const img = new Image();
            img.src = logoUrl;
            await new Promise((resolve) => {
                img.onload = resolve;
                img.onerror = resolve;
            });
            if (img.complete && img.naturalWidth > 0) {
                doc.addImage(img, 'PNG', startX, 10, 24, 24);
            }
        } catch (e) { }

        // Company Details (Center)
        doc.setFontSize(24);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("VIS ERP SYSTEM", pageWidth / 2, 20, { align: 'center' });

        const showQr = docType !== 'Invoice';
        const isoVatX = showQr ? pageWidth - 42 : pageWidth - 14;

        // ISO & VAT (Top right)
        doc.setFontSize(8);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("ISO 9001: 2015", isoVatX, 16, { align: "right" });
        doc.text("VAT NO: 174022291 - 7000", isoVatX, 21, { align: "right" });

        // DATE and DOCUMENT NO Row values resolved early for QR
        const docNum = data.grn_number || data.invoice_number || data.do_number || data.bo_number || data.return_number || data.rn_number || data.credit_note_no || data.dn_number || data.adjustment_number || data.transfer_number || data.sales_order_number || 'N/A';
        const docDate = data.grn_date || data.invoice_date || data.do_date || data.bo_date || data.return_date || data.rn_date || data.credit_note_date || data.dn_date || data.date || data.transfer_date || data.so_date || data.created_at || 'N/A';
        const purchaserName = data.customer_name || 'N/A';
        const displayGrandTotal = Number(data.grand_total || 0) > 0 ? Number(data.grand_total) : (data.items || []).reduce((s: number, i: any) => s + Number(i.total || i.total_price || 0), 0);

        // Generate and Add QR Code for non-invoice documents
        if (showQr) {
            try {
                let qrText = `DOCUMENT: ${docType}\n`;
                qrText += `NUMBER: ${docNum}\n`;
                qrText += `DATE: ${docDate}\n`;
                if (purchaserName) qrText += `CUSTOMER: ${purchaserName}\n`;
                if (displayGrandTotal !== undefined) qrText += `TOTAL: ${displayGrandTotal.toFixed(2)}\n`;
                qrText += `SYSTEM: VIS ERP SYSTEM`;

                const qrDataUrl = await QRCode.toDataURL(qrText, {
                    width: 200,
                    margin: 1,
                    color: {
                        dark: '#000000',
                        light: '#ffffff'
                    }
                });

                doc.addImage(qrDataUrl, 'PNG', pageWidth - 38, 8, 24, 24);
            } catch (e) {
                console.error("QR Generation Error", e);
            }
        }

        // Watermark
        doc.saveGraphicsState();
        doc.setGState(new (doc as any).GState({ opacity: 0.1 }));
        doc.setFontSize(60);
        doc.setTextColor(200, 200, 200);
        doc.text("VIS ERP", pageWidth / 2, doc.internal.pageSize.getHeight() / 2, { align: 'center', angle: 45 });
        doc.restoreGraphicsState();

        currentY = 35;

        // DATE and DOCUMENT NO Row
        const docNumLabel = {
            'GRN': 'GRN NO',
            'Invoice': 'INVOICE NO',
            'Delivery Order': 'DO NO',
            'Balance Order': 'BO NO',
            'Material Return': 'RETURN NO',
            'Return Note': 'RETURN NOTE NO',
            'Credit Note': 'CREDIT NOTE NO',
            'Dispatch Note': 'DN NO',
            'Stock Adjustment': 'ADJUSTMENT NO',
            'Stock Transfer': 'TRANSFER NO',
            'Sales Order': 'SO NO'
        }[docType] || 'DOCUMENT NO';

        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.3);
        doc.rect(startX, currentY, pageWidth - 28, 10);
        doc.line(pageWidth / 2, currentY, pageWidth / 2, currentY + 10);

        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.text(`DATE : ${docDate}`, startX + 2, currentY + 6);
        doc.text(`${docNumLabel} : ${docNum}`, pageWidth / 2 + 2, currentY + 6);

        currentY += 10;

        // Details Boxes (Supplier and Purchaser)
        const detailsHeight = 40;
        doc.rect(startX, currentY, pageWidth - 28, detailsHeight);
        doc.line(pageWidth / 2, currentY, pageWidth / 2, currentY + detailsHeight);

        // Determine Left and Right details based on docType
        let leftDetails: any = {};
        let rightDetails: any = {};
        let leftTitle = "";
        let rightTitle = "";

        // Default Company Info
        const companyInfo = {
            tin: "174022291",
            name: "VIS ERP SYSTEM",
            address: "Main Street, Colombo, Sri Lanka",
            email: "info@vis-erp.lk",
            tel: "011 2345678"
        };

        if (docType === 'GRN' || docType === 'Stock Transfer' || docType === 'Stock Adjustment') {
            leftTitle = docType === 'GRN' ? "Supplier's Details" : "Source Details";
            leftDetails = {
                tin: data.supplier_tin || data.from_warehouse_tin || '174022291',
                name: data.supplier_name || data.from_warehouse_name || data.warehouse_name || 'N/A',
                address: data.supplier_address || data.from_warehouse_location || data.warehouse_location || 'Pallegodawatta Industrial Village, Meegama Road, Mathugama.',
                email: data.supplier_email || data.from_warehouse_email || 'sales@vis-erp.lk',
                tel: data.supplier_tel || data.from_warehouse_tel || data.warehouse_tel || '034 2293569'
            };
            rightTitle = docType === 'GRN' ? "Purchaser's Details" : "Destination Details";
            rightDetails = docType === 'Stock Transfer' ? {
                tin: data.to_warehouse_tin || '174022291',
                name: data.to_warehouse_name || 'N/A',
                address: data.to_warehouse_location || 'N/A',
                email: data.to_warehouse_email || 'N/A',
                tel: data.to_warehouse_tel || 'N/A'
            } : companyInfo;
        } else {
            // Sales Docs (Invoice, DO, BO, Return, Credit Note, Dispatch Note)
            leftTitle = "Supplier's Details";
            leftDetails = { ...companyInfo, tin: data.supplier_tin || companyInfo.tin };
            rightTitle = "Purchaser's Details";
            rightDetails = {
                tin: data.purchaser_tin || data.customer_tin || '',
                name: data.customer_name || 'N/A',
                address: data.customer_address || 'N/A',
                email: data.customer_email || 'N/A',
                tel: data.customer_tel || 'N/A'
            };
        }

        const drawDetailSection = (title: string, details: any, x: number, y: number) => {
            doc.setFontSize(8);
            doc.setFont("helvetica", "bold");
            doc.text(title, x + (pageWidth / 2 - startX) / 2, y + 4, { align: "center" });

            const subY = y + 9;
            const drawRow = (label: string, value: string, rowY: number) => {
                doc.setFont("helvetica", "bold");
                doc.text(label, x + 2, rowY);
                doc.setFont("helvetica", "normal");
                const valLines = doc.splitTextToSize(`: ${value || ''}`, (pageWidth / 2 - startX) - 16);
                doc.text(valLines, x + 15, rowY);
                return rowY + (valLines.length * 4);
            };

            let nextY = subY;
            nextY = drawRow("TIN", details.tin, nextY);
            nextY = drawRow("Name", details.name, nextY);
            nextY = drawRow("Address", details.address, nextY);

            const emailTelY = y + 30;
            drawRow("Email", details.email, emailTelY);
            drawRow("Tel No", details.tel, emailTelY + 5);
        };

        drawDetailSection(leftTitle, leftDetails, startX, currentY);
        drawDetailSection(rightTitle, rightDetails, pageWidth / 2, currentY);

        currentY += detailsHeight;

        // Delivery Info Row
        doc.rect(startX, currentY, pageWidth - 28, 8);
        doc.line(pageWidth / 2, currentY, pageWidth / 2, currentY + 8);
        doc.setFont("helvetica", "bold");
        doc.text(`Date of Delivery : ${data.date_of_delivery || data.delivery_date || data.grn_date || data.invoice_date || ''}`, startX + 2, currentY + 5);
        doc.text(`Place of Supply : ${data.place_of_supply || 'N/A'}`, pageWidth / 2 + 2, currentY + 5);

        currentY += 8;

        // Additional Information
        doc.rect(startX, currentY, pageWidth - 28, 8);
        doc.text(`Additional Information if any : ${data.remarks || ''}`, startX + 2, currentY + 5);

        currentY += 10;

        // Table
        const tableColumn = ["Ref.", "Description of Goods", "U/M", "Order Qty", "Unit Rate", "Item Amount", "Item Dis.%", "Amount"];
        const tableRows = data.items?.map((item: any) => [
            item.stock_number || '-',
            item.item_name || item.item_id,
            item.uom || '-',
            item.quantity || '0',
            (item.unit_price || item.price) ? Number(item.unit_price || item.price).toFixed(2) : '-',
            (item.total_price || item.total) ? Number(item.total_price || item.total).toFixed(2) : '-',
            item.discount_percentage ? Number(item.discount_percentage).toFixed(2) : '0.00',
            (item.total_price || item.total) ? Number(item.total_price || item.total).toFixed(2) : '-'
        ]) || [];

        autoTable(doc, {
            head: [tableColumn],
            body: tableRows,
            startY: currentY,
            theme: 'grid',
            headStyles: {
                fillColor: headerLightBlue,
                textColor: primaryBlue,
                fontStyle: 'bold',
                lineColor: primaryBlue,
                lineWidth: 0.1,
                halign: 'center'
            },
            styles: {
                fontSize: 8,
                cellPadding: 2,
                textColor: [30, 41, 59],
                fillColor: [255, 255, 255],
                lineColor: primaryBlue,
                lineWidth: 0.1
            },
            columnStyles: {
                0: { cellWidth: 15 },
                1: { cellWidth: 'auto' },
                2: { cellWidth: 15, halign: 'center' },
                3: { cellWidth: 15, halign: 'right' },
                4: { cellWidth: 20, halign: 'right' },
                5: { cellWidth: 22, halign: 'right' },
                6: { cellWidth: 18, halign: 'right' },
                7: { cellWidth: 22, halign: 'right' }
            },
            margin: { left: startX, right: 14 }
        });

        currentY = (doc as any).lastAutoTable.finalY;

        // ── FOOTER SECTION ──────────────────────────────────────────────────
        // Calculate grand total from data (use saved value or compute from items)
        const savedGrandTotal = Number(data.grand_total || 0);
        const computedSubTotal = (data.items || []).reduce((s: number, i: any) => s + Number(i.total || i.total_price || 0), 0);
        const footerGrandTotal = savedGrandTotal > 0 ? savedGrandTotal : computedSubTotal;

        const footerStartY = Math.max(currentY + 5, doc.internal.pageSize.getHeight() - 65);
        const footerWidth = pageWidth - 28;

        // Outer footer box
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(0.3);
        doc.rect(startX, footerStartY, footerWidth, 40);

        // ── ROW 1 : Cheques notice ──────────────────────────────────────────
        doc.setFontSize(7);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(150, 150, 0);
        doc.text(
            `CHEQUES TO BE DRAWN IN FAVOUR OF "VIS ERP SYSTEM" AND CROSSED "A/C PAYEE" ONLY.`,
            startX + 2, footerStartY + 5
        );

        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.line(startX, footerStartY + 7, pageWidth - 14, footerStartY + 7);

        // ── ROW 2 : Amount in Words (left) + Grand Total box (right) ────────
        // Grand Total box dimensions (right side, like Janatha sample)
        const gtBoxW = 72;
        const gtBoxH = 10;
        const gtBoxX = startX + footerWidth - gtBoxW;
        const gtBoxY = footerStartY + 8;

        // Grand Total label cell (blue background)
        const gtLabelW = 40;
        doc.setFillColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.rect(gtBoxX, gtBoxY, gtLabelW, gtBoxH, 'F');
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(255, 255, 255);
        doc.text("Grand Total (Rs.)", gtBoxX + gtLabelW / 2, gtBoxY + 6.5, { align: 'center' });

        // Grand Total value cell (white background, blue border)
        const gtValueW = gtBoxW - gtLabelW;
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.rect(gtBoxX + gtLabelW, gtBoxY, gtValueW, gtBoxH, 'FD');
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text(
            footerGrandTotal.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
            gtBoxX + gtLabelW + gtValueW - 2,
            gtBoxY + 6.5,
            { align: 'right' }
        );

        // Amount in words (left of grand total row)
        doc.setFontSize(7.5);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(50, 50, 50);
        const amtWords = data.amount_in_words || '';
        const amtLines = doc.splitTextToSize(`AMOUNT IN WORDS: ${amtWords}`, gtBoxX - startX - 4);
        doc.text(amtLines, startX + 2, footerStartY + 13);

        // ── ROW 3 : Mode of Payment (left) ──────────────────────────────────
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(50, 50, 50);
        doc.text(`MODE OF PAYMENT: ${data.payment_mode || 'Credit'}`, startX + 2, footerStartY + 22);

        // Horizontal separator before bottom strip
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.line(startX, footerStartY + 28, pageWidth - 14, footerStartY + 28);

        // ── ROW 4 : User/Time | Sales Code | Approved By ────────────────────
        doc.setFontSize(6.5);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(50, 50, 50);
        doc.text(
            `USER ID & TIME: ${data.creator_name || data.created_by_name || data.created_by_username || (data.created_by && data.created_by !== 0 ? `User #${data.created_by}` : 'System')} ${new Date().toLocaleString()}`,
            startX + 2, footerStartY + 33
        );
        doc.text(`SALES CODE: ${data.sales_code || 'SC-001'}`, startX + 72, footerStartY + 33);

        // Approved By signature (right-aligned)
        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(40, 40, 40);
        doc.text("Approved by", pageWidth - 18, footerStartY + 38, { align: "right" });
        doc.setDrawColor(100, 100, 100);
        doc.setLineWidth(0.3);
        doc.line(pageWidth - 44, footerStartY + 35, pageWidth - 16, footerStartY + 35);

        // Bottom contact bar
        const bottomY = doc.internal.pageSize.getHeight() - 10;
        doc.setDrawColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.setLineWidth(1.5);
        doc.line(startX, bottomY - 5, pageWidth - 14, bottomY - 5);

        doc.setFontSize(8);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryBlue[0], primaryBlue[1], primaryBlue[2]);
        doc.text("+94-773732310", 40, bottomY);
        doc.text("+94-773732310", 110, bottomY);
        doc.text("sales@vis-erp.lk", 170, bottomY);
    };

    const handleEmail = async () => {
        setSendingEmail(true);
        try {
            const doc = await generatePDF(false);
            if (!doc) return;
            const pdfBase64 = doc.output('datauristring');

            let emailEndpoint = '';
            if (docType === 'Invoice') emailEndpoint = `/api/sales/invoices/${docId}/email`;
            else if (docType === 'Sales Order') emailEndpoint = `/api/sales/sales-orders/${docId}/email`;

            if (!emailEndpoint) {
                toast.error("Email not yet implemented for this document type");
                return;
            }

            const res = await authenticatedFetch(emailEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ pdfBase64 })
            });

            const result = await res.json().catch(() => ({}));
            if (res.ok && (result.ok !== false && result.success !== false)) {
                toast.success(result.message || "Email sent successfully!");
            } else {
                throw new Error(result.message || "Failed to send email");
            }
        } catch (err: any) {
            toast.error(err.message || "Error sending email");
        } finally {
            setSendingEmail(false);
        }
    };

    if (!isOpen) return null;

    const getStatusDisplay = (type: string, statusVal: any) => {
        let text = 'UNKNOWN';
        let colorClass = 'bg-gray-500/10 text-gray-500';

        if (type === 'GRN') {
            const normalized = String(statusVal).toLowerCase();
            if (statusVal === 1 || normalized === '1' || normalized === 'pending' || normalized === 'draft') {
                text = 'PENDING';
                colorClass = 'bg-yellow-500/10 text-yellow-500';
            } else if (statusVal === 2 || normalized === '2' || normalized === 'partial delivered' || normalized === 'partial_delivered') {
                text = 'PARTIAL DELIVERED';
                colorClass = 'bg-blue-500/10 text-blue-500';
            } else if (statusVal === 3 || normalized === '3' || normalized === 'delivered' || normalized === 'approved') {
                text = 'DELIVERED';
                colorClass = 'bg-green-500/10 text-green-500';
            } else {
                text = String(statusVal).toUpperCase();
            }
        } else {
            // Default for others
            if (statusVal === 1) {
                text = 'ACTIVE';
                colorClass = 'bg-green-500/10 text-green-500';
            } else {
                text = 'PENDING';
                colorClass = 'bg-yellow-500/10 text-yellow-500';
            }
        }

        return { text, colorClass };
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className={`w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl shadow-2xl flex flex-col ${isDark ? 'bg-gray-900 border border-gray-800' : 'bg-white'}`}>
                {/* Header */}
                <div className={`flex justify-between items-center p-6 border-b ${isDark ? 'border-gray-800' : 'border-gray-100'}`}>
                    <div>
                        <h2 className={`text-xl font-bold ${theme.headingText}`}>{docType} Viewer</h2>
                        <p className={`text-sm ${theme.textSecondary}`}>View, Download, or Email this document.</p>
                    </div>
                    <button onClick={onClose} className={`p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors`}>
                        <FiX size={24} className={theme.textPrimary} />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-auto p-8 custom-scrollbar">
                    {loading ? (
                        <div className="flex items-center justify-center h-64">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                        </div>
                    ) : data ? (
                        <div className={`space-y-8 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                            {/* Document Header */}
                            <div className="flex justify-between items-start">
                                <div className="space-y-1">
                                    <h1 className="text-3xl font-black text-blue-600">VIS ERP</h1>
                                    <p className="text-sm font-bold">Document Sequence Module</p>
                                </div>
                                <div className="text-right">
                                    <h2 className="text-xl font-bold uppercase">{docType}</h2>
                                    <p className="text-sm"># {data.sales_order_number || data.invoice_number || data.do_number || data.bo_number || data.return_number || data.credit_note_no || data.dn_number || data.grn_number || data.adjustment_number || data.transfer_number}</p>
                                    <p className="text-sm">Date: {data.so_date ? new Date(data.so_date).toLocaleDateString('en-GB') : (data.invoice_date || data.do_date || data.bo_date || data.return_date || data.credit_note_date || data.dn_date || data.grn_date || data.date || data.transfer_date)}</p>
                                </div>
                            </div>

                            <hr className={isDark ? 'border-gray-800' : 'border-gray-100'} />

                            {/* Main Details */}
                            <div className="grid grid-cols-2 gap-8">
                                <div>
                                    <p className="text-[10px] uppercase font-bold text-gray-400 mb-1">Customer / Partner Details</p>
                                    <p className="text-lg font-bold text-blue-500">{data.customer_name || data.customer_id || data.supplier_id || data.warehouse_id || 'System Document'}</p>
                                    {data.customer_address && <p className="text-sm">Address: {data.customer_address}</p>}
                                    {data.customer_email && <p className="text-sm">Email: {data.customer_email}</p>}
                                    {data.customer_tel && <p className="text-sm">Tel: {data.customer_tel}</p>}
                                    {data.remarks && <p className="text-sm">Remarks: {data.remarks}</p>}
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] uppercase font-bold text-gray-400 mb-1">Status / Delivery Details</p>
                                    {(() => {
                                        const { text, colorClass } = getStatusDisplay(docType, data.status);
                                        return (
                                            <span className={`px-3 py-1 rounded-full text-xs font-bold ${colorClass}`}>
                                                {text}
                                            </span>
                                        );
                                    })()}
                                    {data.invoice_number && docType === 'Sales Order' && <p className="text-sm mt-2 font-medium">Ref Invoice: <strong>{data.invoice_number}</strong></p>}
                                    {data.receiver_name && <p className="text-sm">Receiver: {data.receiver_name}</p>}
                                    {data.delivery_place && <p className="text-sm">Place of Delivery: {data.delivery_place}</p>}
                                    {data.delivery_address && <p className="text-sm">Delivery Address: {data.delivery_address}</p>}
                                    {data.delivery_date && <p className="text-sm">Delivery Date: {new Date(data.delivery_date).toLocaleDateString('en-GB')}</p>}
                                </div>
                            </div>

                            {/* Items Table */}
                            <div className="overflow-hidden rounded-xl border border-gray-100 dark:border-gray-800">
                                <table className="w-full text-left">
                                    <thead className={isDark ? 'bg-gray-800' : 'bg-gray-50'}>
                                        <tr>
                                            <th className="px-4 py-3 text-xs font-bold uppercase">Item Name</th>
                                            <th className="px-4 py-3 text-xs font-bold uppercase">Stock No</th>
                                            <th className="px-4 py-3 text-xs font-bold uppercase text-right">Rcv Qty</th>
                                            <th className="px-4 py-3 text-xs font-bold uppercase text-right">Unit</th>
                                            {data.items?.[0]?.price !== undefined && <th className="px-4 py-3 text-xs font-bold uppercase text-right">Price</th>}
                                            {data.items?.[0]?.total !== undefined && <th className="px-4 py-3 text-xs font-bold uppercase text-right">Total</th>}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y dark:divide-gray-800">
                                        {data.items?.map((item: any, idx: number) => (
                                            <tr key={idx}>
                                                <td className="px-4 py-3 text-sm font-medium">{item.item_name || item.item_id}</td>
                                                <td className="px-4 py-3 text-sm text-gray-500">{item.stock_number || '-'}</td>
                                                <td className="px-4 py-3 text-sm text-right font-bold text-blue-600">{item.quantity}</td>
                                                <td className="px-4 py-3 text-sm text-right">{item.uom}</td>
                                                {item.price !== undefined && <td className="px-4 py-3 text-sm text-right">{Number(item.price).toFixed(2)}</td>}
                                                {item.total !== undefined && <td className="px-4 py-3 text-sm text-right font-bold">{Number(item.total).toFixed(2)}</td>}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Totals */}
                            {(data.grand_total || data.sub_total) && (
                                <div className="flex justify-end pt-4">
                                    <div className="w-72 space-y-2">
                                        {data.sub_total && (
                                            <div className="flex justify-between text-sm">
                                                <span>Subtotal:</span>
                                                <span className="font-medium">{Number(data.sub_total).toFixed(2)}</span>
                                            </div>
                                        )}
                                        {data.discount > 0 && (
                                            <div className="flex justify-between text-sm text-red-500">
                                                <span>Discount:</span>
                                                <span>-{Number(data.discount).toFixed(2)}</span>
                                            </div>
                                        )}
                                        {data.include_vat !== 0 && (
                                            <div className="flex justify-between text-sm">
                                                <span>VAT (18%):</span>
                                                <span className="font-medium">{Number(data.vat_amount || 0).toFixed(2)}</span>
                                            </div>
                                        )}
                                        {data.applied_taxes?.map((tax: any, idx: number) => (
                                            <div key={idx} className="flex justify-between text-sm">
                                                <span>{tax.tax_name} ({tax.tax_rate}%):</span>
                                                <span className="font-medium">{Number(tax.tax_amount).toFixed(2)}</span>
                                            </div>
                                        ))}
                                        {data.grand_total && (
                                            <div className="flex justify-between text-xl font-black text-blue-600 border-t pt-2">
                                                <span>GRAND TOTAL</span>
                                                <span>{Number(data.grand_total).toFixed(2)}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="text-center py-12 text-gray-500">Document data unavailable.</div>
                    )}
                </div>

                {/* Footer Actions */}
                <div className={`p-6 border-t flex items-center justify-end gap-3 ${isDark ? 'border-gray-800 bg-gray-900/50' : 'bg-gray-50'}`}>
                    {(docType === 'Invoice' || docType === 'Delivery Order' || docType === 'Credit Note' || docType === 'Sales Order' || docType === 'Dispatch Note' || docType === 'Return Note') && (
                        <select
                            value={printFormat}
                            onChange={(e) => setPrintFormat(e.target.value as 'design' | 'preprinted' | 'dotmatrix')}
                            className={`px-4 py-2.5 rounded-xl border text-sm font-medium outline-none transition-colors ${isDark ? 'bg-gray-800 border-gray-700 text-gray-200' : 'bg-white border-gray-300 text-gray-700'}`}
                        >
                            {docType === 'Dispatch Note' ? (
                                <>
                                    <option value="dotmatrix">Dot-Matrix Dispatch Note (Plain Portrait)</option>
                                    <option value="design">Design Dispatch Note (A4)</option>
                                </>
                            ) : docType === 'Return Note' ? (
                                <>
                                    <option value="dotmatrix">Dot-Matrix Return Note (Plain Portrait)</option>
                                    <option value="design">Design Return Note (A4)</option>
                                </>
                            ) : docType !== 'Sales Order' ? (
                                <>
                                    <option value="design">
                                        {docType === 'Invoice' ? 'Design Invoice (A4)' : docType === 'Delivery Order' ? 'Design DO (A4)' : 'Design Credit Note (A4)'}
                                    </option>
                                    <option value="preprinted">
                                        {docType === 'Invoice' ? 'Pre-printed Invoice (Letter)' : docType === 'Delivery Order' ? 'Pre-printed DO (Custom)' : 'Pre-printed Credit Note (Custom)'}
                                    </option>
                                    <option value="dotmatrix">
                                        {docType === 'Invoice' ? 'Dot-Matrix Invoice (Letter Plain)' : docType === 'Delivery Order' ? 'Dot-Matrix DO (Custom Plain)' : 'Dot-Matrix Credit Note (Custom Plain)'}
                                    </option>
                                </>
                            ) : (
                                <option value="dotmatrix">Dot-Matrix Sales Order (Plain Letter)</option>
                            )}
                        </select>
                    )}
                    <button
                        onClick={() => generatePDF()}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-600 text-white text-sm font-bold hover:bg-green-700 transition-all shadow-lg shadow-green-500/20 active:scale-95"
                    >
                        <FiDownload /> Download PDF
                    </button>
                    <button
                        onClick={handleEmail}
                        disabled={sendingEmail}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/20 active:scale-95 disabled:opacity-50"
                    >
                        <FiMail /> {sendingEmail ? 'Sending...' : 'Email to Customer'}
                    </button>
                </div>
            </div>

            <style>{`
                .custom-scrollbar::-webkit-scrollbar { width: 6px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { 
                    background: ${isDark ? '#334155' : '#e2e8f0'}; 
                    border-radius: 10px; 
                }
            `}</style>
        </div>
    );
}

