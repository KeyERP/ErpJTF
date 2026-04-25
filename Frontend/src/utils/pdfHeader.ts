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
export const addStandardHeader = async (doc: jsPDF, data: HeaderData, isDark: boolean = false) => {
    const pageWidth = doc.internal.pageSize.getWidth();

    // 1. Add Logo
    try {
        const logoUrl = data.docType === 'Credit Note' ? '/credit_note_logo.png' : '/IT_logo.png';
        const img = new Image();
        img.src = logoUrl;
        await new Promise((resolve) => {
            img.onload = resolve;
            img.onerror = resolve; // Continue even if logo fails
        });
        if (img.complete && img.naturalWidth > 0) {
            // Apply a slight light filter or background if dark mode to make logo pop
            if (isDark) {
                doc.setFillColor(255, 255, 255, 0.1);
                doc.roundedRect(12, 8, 24, 24, 3, 3, 'F');
            }
            doc.addImage(img, 'PNG', 14, 10, 24, 24); // Slightly larger logo
        }
    } catch (e) {
        console.error("Failed to load logo", e);
    }

    // 2. Add Company Name
    doc.setFontSize(26); // Increased from 22
    doc.setFont("helvetica", "bold");
    doc.setTextColor(isDark ? 96 : 29, isDark ? 165 : 78, isDark ? 250 : 216); // More robust blue
    doc.text("VIS ERP SYSTEM", 44, 23); // Slightly shifted for larger logo

    // 3. Add Document Subtitle
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(isDark ? 200 : 100, isDark ? 200 : 100, isDark ? 200 : 100);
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
    doc.setDrawColor(isDark ? 60 : 200, isDark ? 60 : 200, isDark ? 60 : 200);
    doc.line(14, 38, pageWidth - 14, 38);

    return 45; // Recommended startY for the next content
};
