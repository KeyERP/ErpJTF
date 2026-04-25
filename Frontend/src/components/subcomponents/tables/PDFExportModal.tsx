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
        const doc = new jsPDF({ orientation });

        const now = new Date();
        const dateStr = now.toLocaleDateString();
        const timeStr = now.toLocaleTimeString();

        // Standardized Header with QR - Always use light mode for printing
        const startY = await addStandardHeader(doc, {
            docType: title,
            docNumber: `MSR-${now.getTime()}`,
            date: `${dateStr} ${timeStr}`,
            itemsCount: data.length
        }, false); // Force light mode branding

        // Table Generation
        const tableColumns = columns.filter(col => selectedColumns.includes(col.field));
        const tableHeaders = tableColumns.map(col => col.headerName.toUpperCase());
        const tableData = data.map(row => tableColumns.map(col => {
            const val = row[col.field];
            if (val === null || val === undefined) return '-';
            if (typeof val === 'string' && val.includes('T') && val.includes('Z')) return val.split('T')[0];
            return String(val);
        }));

        // Aggressive Font Scaling for high-column counts
        const colCount = selectedColumns.length;
        const dynamicFontSize = colCount > 20 ? 4 : colCount > 15 ? 5 : colCount > 10 ? 6 : 8;
        const dynamicPadding = colCount > 15 ? 0.5 : 1.5;

        autoTable(doc, {
            head: [tableHeaders],
            body: tableData,
            startY: startY,
            theme: 'grid',
            headStyles: {
                fillColor: [59, 130, 246], // blue-600
                textColor: [255, 255, 255],
                fontSize: dynamicFontSize,
                fontStyle: 'bold',
                halign: 'center'
            },
            styles: {
                fontSize: dynamicFontSize,
                cellPadding: dynamicPadding,
                textColor: [30, 41, 59], // Slate-800
                valign: 'middle',
                overflow: 'linebreak'
            },
            alternateRowStyles: {
                fillColor: [249, 250, 251]
            },
            margin: { left: 10, right: 10 } // Slightly smaller margins to gain space
        });

        // Save/Open
        doc.save(`master_data_${now.getTime()}.pdf`);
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
            <DialogTitle sx={{ color: colors.grey[100], display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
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
