const ReportsService = require('./reports.service');
const mailService = require('../../utils/mail.service');

const ReportsController = {
    emailReport: async (req, res) => {
        try {
            const { to, domain, reportType, filters, format } = req.body;
            if (!to) {
                return res.status(400).json({ success: false, message: "Recipient email is required" });
            }

            console.log(`[Reports] Emailing ${domain}/${reportType} in format ${format} to ${to}`);

            // 1. Fetch raw data
            const data = await ReportsService.getData(domain, reportType, filters);

            // 2. Generate attachment buffer
            let buffer;
            let filename;
            let contentType;

            if (format === 'excel') {
                buffer = await ReportsService.generateExcel(data, domain, reportType, filters);
                filename = `${domain}_${reportType}_${Date.now()}.xlsx`;
                contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
            } else {
                // PDF generation as Buffer
                buffer = await new Promise(async (resolve, reject) => {
                    try {
                        const chunks = [];
                        const { Writable } = require('stream');
                        const bufferStream = new Writable({
                            write(chunk, encoding, callback) {
                                chunks.push(chunk);
                                callback();
                            }
                        });
                        bufferStream.on('finish', () => {
                            resolve(Buffer.concat(chunks));
                        });
                        bufferStream.on('error', (err) => {
                            reject(err);
                        });
                        await ReportsService.generatePDF(data, domain, reportType, filters, bufferStream);
                    } catch (err) {
                        reject(err);
                    }
                });
                filename = `${domain}_${reportType}_${Date.now()}.pdf`;
                contentType = 'application/pdf';
            }

            // 3. Send email using mailService
            const friendlyDomain = domain.toUpperCase();
            const friendlyReportType = reportType.replace(/_/g, ' ').toUpperCase();
            
            const html = `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 12px; background-color: #ffffff;">
                    <div style="text-align: center; margin-bottom: 20px;">
                        <div style="display: inline-block; background: linear-gradient(135deg, #2563eb, #4f46e5); color: white; padding: 15px; border-radius: 50%; width: 40px; height: 40px; line-height: 40px; font-weight: bold; font-size: 20px;">
                            V
                        </div>
                    </div>
                    <h2 style="color: #1e3a8a; text-align: center; margin-bottom: 30px;">Requested Report Export</h2>
                    <p style="color: #475569; font-size: 16px; line-height: 1.6;">Hello,</p>
                    <p style="color: #475569; font-size: 16px; line-height: 1.6;">Please find attached the exported <strong>${friendlyDomain} (${friendlyReportType})</strong> report from your VIS ERP System.</p>
                    <div style="background: #f8fafc; border-left: 4px solid #2563eb; padding: 15px; margin: 20px 0; border-radius: 0 8px 8px 0;">
                        <p style="margin: 0; color: #1e293b; font-weight: bold; font-size: 14px;">Report Metadata:</p>
                        <ul style="margin: 5px 0 0 0; padding-left: 20px; color: #475569; font-size: 13px; line-height: 1.5;">
                            <li><strong>Domain:</strong> ${friendlyDomain}</li>
                            <li><strong>Type:</strong> ${friendlyReportType}</li>
                            <li><strong>Date Generated:</strong> ${new Date().toLocaleString()}</li>
                            <li><strong>Format:</strong> ${format.toUpperCase()}</li>
                        </ul>
                    </div>
                    <p style="color: #475569; font-size: 14px; line-height: 1.6;">If you have any questions or require support, please contact the VIS ERP System administrator.</p>
                    <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #f1f5f9; text-align: center;">
                        <p style="font-size: 12px; color: #94a3b8; margin: 0;">VIS ERP System &bull; Intelligent Enterprise Solutions</p>
                        <p style="font-size: 12px; color: #94a3b8; margin: 5px 0;">&copy; ${new Date().getFullYear()} VIS ERP. All rights reserved.</p>
                    </div>
                </div>
            `;

            const success = await mailService.sendEmail({
                to,
                subject: `VIS ERP Report: ${friendlyDomain} - ${friendlyReportType}`,
                html,
                attachments: [
                    {
                        filename,
                        content: buffer,
                        contentType
                    }
                ]
            });

            if (success) {
                return res.json({ success: true, message: `Report sent successfully to ${to}` });
            } else {
                return res.status(500).json({ success: false, message: "Failed to send email. Check server configuration." });
            }
        } catch (err) {
            console.error("EMAIL REPORT ERROR:", err);
            res.status(500).json({
                success: false,
                message: err.message || "Failed to email report",
                code: err.code
            });
        }
    },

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
                await ReportsService.generatePDF(data, domain, reportType, filters, res);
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
