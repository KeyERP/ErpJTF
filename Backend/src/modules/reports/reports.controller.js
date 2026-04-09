const ReportsService = require('./reports.service');

const ReportsController = {
    getReport: async (req, res) => {
        try {
            const { domain, reportType } = req.params;
            const filters = req.query; // e.g. { startDate, endDate, format: 'json'|'excel'|'pdf' }

            console.log(`[Reports] Generating ${domain}/${reportType} with filters:`, filters);

            // 1. Fetch raw data
            const data = await ReportsService.getData(domain, reportType, filters);

            // 2. Handle Export Format
            if (filters.format === 'excel') {
                const buffer = await ReportsService.generateExcel(data, domain, reportType, filters);
                res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
                res.setHeader('Content-Disposition', `attachment; filename=${domain}_${reportType}_${Date.now()}.xlsx`);
                return res.send(buffer);
            }

            if (filters.format === 'pdf') {
                // PDF generation (Stream)
                res.setHeader('Content-Type', 'application/pdf');
                res.setHeader('Content-Disposition', `attachment; filename=${domain}_${reportType}_${Date.now()}.pdf`);
                const doc = await ReportsService.generatePDF(data, domain, reportType, filters, res);
                // PDFKit pipes directly to res, so we don't return anything here usually if handled in service
                // But for structure, let's assume service returns the doc or promise
                doc.end();
                return;
            }

            // Default: JSON response for Frontend Charts/Tables
            const responseData = (data && data.data) ? data.data : data;
            const total = (data && data.total !== undefined) ? data.total : (Array.isArray(data) ? data.length : 0);

            res.json({
                success: true,
                data: responseData,
                meta: {
                    domain,
                    reportType,
                    filters,
                    total
                }
            });

        } catch (err) {
            console.error("GET REPORT ERROR:", err);
            res.status(500).json({
                success: false,
                message: err.message || "Failed to generate report",
                code: err.code
            });
        }
    }
};

module.exports = ReportsController;
