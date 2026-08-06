import React, { useState } from 'react';
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    Button,
    FormControlLabel,
    Checkbox,
    Box,
    Typography,
} from '@mui/material';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useTheme } from '@/contexts/ThemeContext';
import { tokens } from '../../../theme';

interface PDFExportModalProps {
    isOpen: boolean;
    onClose: () => void;
    columns: { field: string; headerName: string }[];
    data: any[];
    title?: string;
}

const PDFExportModal: React.FC<PDFExportModalProps> = ({
    isOpen,
    onClose,
    columns,
    data,
    title = 'Data Export'
}) => {
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'theme_dark_pro';
    const colors = tokens(isDark ? 'dark' : 'light');

    const [selectedColumns, setSelectedColumns] = useState<string[]>(
        columns.map((col) => col.field)
    );

    const handleColumnToggle = (field: string) => {
        setSelectedColumns((prev) =>
            prev.includes(field)
                ? prev.filter((f) => f !== field)
                : [...prev, field]
        );
    };

    const handleSelectAll = () => {
        setSelectedColumns(columns.map((col) => col.field));
    };

    const handleDeselectAll = () => {
        setSelectedColumns([]);
    };

    const handlePrint = async () => {
        const orientation = selectedColumns.length > 5 ? 'landscape' : 'portrait';
        const doc = new jsPDF({ orientation, format: 'a4' });
        const pageWidth = doc.internal.pageSize.getWidth();
        const pageHeight = doc.internal.pageSize.getHeight();
        const startX = 14;
        let currentY = 15;

        // Colors
        const primaryRed: [number, number, number] = [190, 18, 60]; // rose-700
        const headerYellow: [number, number, number] = [254, 240, 138]; // yellow-200

        // 1. Draw Red Header Border
        doc.setDrawColor(primaryRed[0], primaryRed[1], primaryRed[2]);
        doc.setLineWidth(1.5);
        doc.line(startX, currentY, pageWidth - 14, currentY); // Top line
        
        currentY += 5;

        // 2. Add Logo and Header Info
        try {
            doc.addImage('/IT_logo.png', 'PNG', startX, currentY, 20, 20);
        } catch (e) {
            console.warn("Logo not found at /IT_logo.png");
        }

        doc.setFontSize(22);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(primaryRed[0], primaryRed[1], primaryRed[2]);
        doc.text("VIS ERP SYSTEM", startX + 25, currentY + 10);
        
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(100);
        doc.text("PREMIUM INVENTORY & SALES MANAGEMENT", startX + 25, currentY + 16);

        // Document Info (Right side)
        const now = new Date();
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(0);
        doc.text(`REPORT: ${title.toUpperCase()}`, pageWidth - 15, currentY + 5, { align: 'right' });
        doc.setFont("helvetica", "normal");
        doc.text(`Date: ${now.toLocaleDateString()}`, pageWidth - 15, currentY + 10, { align: 'right' });
        doc.text(`Time: ${now.toLocaleTimeString()}`, pageWidth - 15, currentY + 15, { align: 'right' });

        currentY += 25;

        // 3. Document Number Row
        doc.setDrawColor(primaryRed[0], primaryRed[1], primaryRed[2]);
        doc.setLineWidth(0.3);
        doc.rect(startX, currentY, pageWidth - 28, 8);
        doc.setFontSize(9);
        doc.setFont("helvetica", "bold");
        doc.text(`EXPORT TYPE: ${title}`, startX + 2, currentY + 5.5);
        doc.text(`TOTAL RECORDS: ${data.length}`, pageWidth / 2 + 2, currentY + 5.5);
        doc.line(pageWidth / 2, currentY, pageWidth / 2, currentY + 8);

        currentY += 15;

        // 4. Table Generation
        const tableColumns = columns.filter(col => selectedColumns.includes(col.field));
        const tableHeaders = tableColumns.map(col => col.headerName.toUpperCase());
        const tableData = data.map(row => tableColumns.map(col => {
            const field = col.field.toLowerCase();
            const val = row[col.field];

            if (field.endsWith('status') || field.includes('active') || field === 'status' || field === 'is_active') {
                if (val === null || val === undefined) return 'Active';
                const isInactive = val === 0 || val === '0' || val === false || String(val).toLowerCase() === 'inactive' || String(val).toLowerCase() === 'cancelled';
                return isInactive ? 'Inactive' : 'Active';
            }

            if (field === 'created_by' || field === 'created_by_name' || field === 'creator_name') {
                return row.created_by_name || row.creator_name || row.created_by_username || (val && val !== 0 ? `User #${val}` : 'System');
            }

            if (val === null || val === undefined) return '-';
            if (typeof val === 'boolean') return val ? 'Active' : 'Inactive';
            if (typeof val === 'string' && val.includes('T') && val.includes('Z')) return val.split('T')[0];
            return String(val);
        }));

        const colCount = selectedColumns.length;
        const dynamicFontSize = colCount > 20 ? 4 : colCount > 15 ? 5 : colCount > 10 ? 6 : 8;

        autoTable(doc, {
            head: [tableHeaders],
            body: tableData,
            startY: currentY,
            theme: 'grid',
            headStyles: {
                fillColor: headerYellow,
                textColor: [0, 0, 0],
                fontSize: dynamicFontSize,
                fontStyle: 'bold',
                halign: 'center',
                lineColor: [200, 200, 200],
                lineWidth: 0.1
            },
            styles: {
                fontSize: dynamicFontSize,
                cellPadding: 2,
                textColor: [30, 41, 59],
                valign: 'middle',
                lineColor: [230, 230, 230],
                lineWidth: 0.1
            },
            alternateRowStyles: {
                fillColor: [252, 252, 252]
            },
            margin: { left: 14, right: 14 },
            didDrawPage: (dataArg) => {
                const footerY = pageHeight - 15;
                doc.setDrawColor(primaryRed[0], primaryRed[1], primaryRed[2]);
                doc.setLineWidth(0.5);
                doc.line(14, footerY, pageWidth - 14, footerY);
                
                doc.setFontSize(8);
                doc.setFont("helvetica", "italic");
                doc.setTextColor(150);
                doc.text("VIS ERP System - Professional Master Data Export", 14, footerY + 5);
                doc.text(`Page ${dataArg.pageNumber}`, pageWidth - 14, footerY + 5, { align: 'right' });
            }
        });

        doc.save(`${title.replace(/\s+/g, '_').toLowerCase()}_${now.getTime()}.pdf`);
        onClose();
    };

    return (
        <Dialog
            open={isOpen}
            onClose={onClose}
            PaperProps={{
                style: {
                    backgroundColor: colors.primary[400],
                    backgroundImage: 'none',
                    minWidth: '400px',
                    maxHeight: '80vh',
                    display: 'flex',
                    flexDirection: 'column'
                }
            }}
        >
            <DialogTitle component="div" sx={{ color: colors.grey[100], display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6">Select Columns to Print</Typography>
            </DialogTitle>
            <DialogContent className="custom-scrollbar" sx={{ overflowY: 'auto', maxHeight: '400px' }}>
                <Box display="flex" justifyContent="space-between" mb={2} mt={1}>
                    <Button 
                        size="small" 
                        onClick={handleSelectAll}
                        sx={{ 
                            color: colors.greenAccent[400],
                            '&:hover': { backgroundColor: 'rgba(76, 175, 80, 0.1)' }
                        }}
                    >
                        Select All
                    </Button>
                    <Button 
                        size="small" 
                        onClick={handleDeselectAll}
                        sx={{ 
                            color: colors.redAccent[400],
                            '&:hover': { backgroundColor: 'rgba(244, 67, 54, 0.1)' }
                        }}
                    >
                        Deselect All
                    </Button>
                </Box>
                <Box display="flex" flexDirection="column" gap={1}>
                    {columns.map((col) => (
                        <FormControlLabel
                            key={col.field}
                            control={
                                <Checkbox
                                    checked={selectedColumns.includes(col.field)}
                                    onChange={() => handleColumnToggle(col.field)}
                                    sx={{
                                        color: colors.greenAccent[600],
                                        '&.Mui-checked': {
                                            color: colors.greenAccent[500],
                                        },
                                    }}
                                />
                            }
                            label={
                                <Typography color={colors.grey[100]}>
                                    {col.headerName}
                                </Typography>
                            }
                        />
                    ))}
                </Box>
            </DialogContent>
            <DialogActions sx={{ padding: '20px' }}>
                <Button
                    onClick={onClose}
                    sx={{ color: colors.grey[100] }}
                >
                    Cancel
                </Button>
                <Button
                    onClick={handlePrint}
                    variant="contained"
                    sx={{
                        backgroundColor: colors.greenAccent[600],
                        '&:hover': {
                            backgroundColor: colors.greenAccent[700],
                        }
                    }}
                >
                    Print PDF
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default PDFExportModal;

