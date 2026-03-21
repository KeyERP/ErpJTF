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
import { addStandardHeader } from '../../../utils/pdfHeader';

interface PDFExportModalProps {
    isOpen: boolean;
    onClose: () => void;
    columns: { field: string; headerName: string }[];
    data: any[];
}

const PDFExportModal: React.FC<PDFExportModalProps> = ({
    isOpen,
    onClose,
    columns,
    data,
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

    const handlePrint = async () => {
        const orientation = selectedColumns.length > 4 ? 'landscape' : 'portrait';
        const doc = new jsPDF({ orientation });

        const now = new Date();
        const dateStr = now.toLocaleDateString();
        const timeStr = now.toLocaleTimeString();

        if (isDark) {
            doc.setFillColor(15, 23, 42); // slate-900 like background
            doc.rect(0, 0, doc.internal.pageSize.getWidth(), doc.internal.pageSize.getHeight(), 'F');
            doc.setTextColor(255, 255, 255);
        }

        // Standardized Header with QR
        const startY = await addStandardHeader(doc, {
            docType: 'Data Export',
            docNumber: `EXP-${now.getTime()}`,
            date: `${dateStr} ${timeStr}`,
            customerName: 'Internal System Export',
            itemsCount: data.length
        }, isDark);

        // Table Generation
        const tableColumns = columns.filter(col => selectedColumns.includes(col.field));
        const tableHeaders = tableColumns.map(col => col.headerName);
        const tableData = data.map(row => tableColumns.map(col => row[col.field]));

        autoTable(doc, {
            head: [tableHeaders],
            body: tableData,
            startY: startY,
            theme: 'grid',
            headStyles: {
                fillColor: isDark ? [30, 41, 59] : [33, 150, 243], // slate-800 or brand blue
                textColor: [255, 255, 255],
                fontSize: 10,
                fontStyle: 'bold'
            },
            styles: {
                fontSize: 9,
                cellPadding: 3,
                textColor: isDark ? [226, 232, 240] : [30, 41, 59], // slate-200 or slate-800
                fillColor: isDark ? [15, 23, 42] : [255, 255, 255], // slate-900 or white
                lineColor: isDark ? [51, 65, 85] : [200, 200, 200], // slate-700 or light gray
            },
            alternateRowStyles: {
                fillColor: isDark ? [30, 41, 59] : [245, 245, 245] // slate-800 or very light gray
            }
        });

        // Save/Open
        doc.save(`export_${now.getTime()}.pdf`);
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
            <DialogTitle sx={{ color: colors.grey[100] }}>
                Select Columns to Print
            </DialogTitle>
            <DialogContent className="custom-scrollbar" sx={{ overflowY: 'auto', maxHeight: '400px' }}>
                <Box display="flex" flexDirection="column" gap={1} mt={1}>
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
