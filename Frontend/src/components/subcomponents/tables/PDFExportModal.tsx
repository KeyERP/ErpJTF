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
import { useTheme } from '@mui/material/styles';
import { tokens } from '../../../theme';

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
    const theme = useTheme();
    const colors = tokens(theme.palette.mode);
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

        // 1. Load Logo
        const logoUrl = '/IT_logo.png';
        try {
            const img = new Image();
            img.src = logoUrl;
            await new Promise((resolve, reject) => {
                img.onload = resolve;
                img.onerror = reject;
            });

            // Add Logo
            doc.addImage(img, 'PNG', 14, 10, 20, 20); // Adjust position/size as needed
        } catch (e) {
            console.error("Failed to load logo", e);
            // Fallback or continue without logo
        }

        // 2. Header Text: VIS ERP SYSTEM
        doc.setFontSize(18);
        doc.setTextColor(40, 40, 40);
        doc.text("VIS ERP SYSTEM", 40, 22);

        // 3. Date & Time
        const now = new Date();
        const dateStr = now.toLocaleDateString();
        const timeStr = now.toLocaleTimeString();
        doc.setFontSize(10);
        doc.setTextColor(100, 100, 100);

        // Adjust right-aligned text position based on orientation
        const pageWidth = doc.internal.pageSize.getWidth();
        doc.text(`Printed on: ${dateStr} ${timeStr}`, pageWidth - 14, 22, { align: 'right' });

        // 4. Table Generation
        const tableColumns = columns.filter(col => selectedColumns.includes(col.field));
        const tableHeaders = tableColumns.map(col => col.headerName);
        const tableData = data.map(row => tableColumns.map(col => row[col.field]));

        autoTable(doc, {
            head: [tableHeaders],
            body: tableData,
            startY: 35,
            theme: 'grid',
            headStyles: {
                fillColor: [60, 60, 60], // Dark gray header
                textColor: [255, 255, 255],
                fontSize: 10,
                fontStyle: 'bold'
            },
            styles: {
                fontSize: 9,
                cellPadding: 3,
            },
            alternateRowStyles: {
                fillColor: [245, 245, 245]
            }
        });

        // 5. Save/Open
        doc.save('export_data.pdf');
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
                    minWidth: '400px'
                }
            }}
        >
            <DialogTitle sx={{ color: colors.grey[100] }}>
                Select Columns to Print
            </DialogTitle>
            <DialogContent>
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
