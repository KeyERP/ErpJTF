import jsPDF from 'jspdf';
import QRCode from 'qrcode';

export interface HeaderData {
    docType: string;
    docNumber: string;
    date: string;
    customerName?: string;
    grandTotal?: string | number;
    itemsCount?: number;
}

/**
 * Adds a standardized header with Logo, Company Name, and QR Code to a jsPDF document.
 */
export const addStandardHeader = async (doc: jsPDF, data: HeaderData) => {
    const pageWidth = doc.internal.pageSize.getWidth();

    // 1. Add Logo
    try {
        const logoUrl = '/IT_logo.png';
        const img = new Image();
        img.src = logoUrl;
        await new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve; // Continue even if logo fails
        });
        if (img.complete && img.naturalWidth > 0) {
            doc.addImage(img, 'PNG', 14, 10, 20, 20);
        }
    } catch (e) {
        console.error("Failed to load logo", e);
    }

    // 2. Add Company Name
    doc.setFontSize(22);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(33, 150, 243); // Blue-ish color
    doc.text("VIS ERP SYSTEM", 40, 22);

    // 3. Add Document Subtitle
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 100, 100);
    const title = data.docType.toUpperCase().includes('INVOICE') ? data.docType.toUpperCase() : `${data.docType} Document`;
    doc.text(title, 40, 28);

    // 4. Generate and Add QR Code
    try {
        let qrText = `DOCUMENT: ${data.docType}\n`;
        qrText += `NUMBER: ${data.docNumber}\n`;
        qrText += `DATE: ${data.date}\n`;
        if (data.customerName) qrText += `CUSTOMER: ${data.customerName}\n`;
        if (data.grandTotal !== undefined) qrText += `TOTAL: ${data.grandTotal}\n`;
        qrText += `SYSTEM: VIS ERP SYSTEM`;

        const qrDataUrl = await QRCode.toDataURL(qrText, {
            width: 200,
            margin: 1,
            color: {
                dark: '#000000',
                light: '#ffffff'
            }
        });

        // Position QR code on the top right
        doc.addImage(qrDataUrl, 'PNG', pageWidth - 45, 8, 32, 32);
    } catch (e) {
        console.error("QR Generation Error", e);
    }

    // 5. Add Horizontal Line
    doc.setDrawColor(200, 200, 200);
    doc.line(14, 38, pageWidth - 14, 38);

    return 45; // Recommended startY for the next content
};
