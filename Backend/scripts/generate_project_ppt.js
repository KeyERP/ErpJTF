const pptxgen = require('pptxgenjs');
const path = require('path');

const pres = new pptxgen();

// Set global properties
pres.layout = 'LAYOUT_16x9';

// Define styles
const TITLE_OPTS = { x: 0.5, y: 1.0, w: '90%', h: 1.5, align: 'center', fontSize: 44, color: '2c3e50', bold: true };
const SUBTITLE_OPTS = { x: 0.5, y: 3.0, w: '90%', h: 0.5, align: 'center', fontSize: 18, color: '7f8c8d' };
const HEADER_OPTS = { x: 0.5, y: 0.2, w: '90%', h: 0.8, fontSize: 32, color: '2c3e50', bold: true, border: { type: 'none', pt: 1, color: 'ecf0f1' } };
const CONTENT_OPTS = { x: 0.5, y: 1.2, w: '90%', h: 4.0, fontSize: 18, color: '34495e', bullet: { indent: 20 } };

// Slide 1: Title Slide
let slide1 = pres.addSlide();
slide1.addText('ERP Project Technical Overview', TITLE_OPTS);
slide1.addText(`A Detailed Presentation of System Architecture and Capabilities\nGenerated on: ${new Date().toLocaleDateString()}`, SUBTITLE_OPTS);

// Slide 2: Technology Stack
let slide2 = pres.addSlide();
slide2.addText('Technology Stack', HEADER_OPTS);
slide2.addText([
    { text: 'Frontend:', options: { bold: true, breakLine: true } },
    { text: 'React 19, Vite, TypeScript, Material UI (MUI), Tailwind CSS', options: { breakLine: true } },
    { text: 'Backend:', options: { bold: true, breakLine: true } },
    { text: 'Node.js, Express.js (v5), MySQL (mysql2), JSON Web Tokens (JWT)', options: { breakLine: true } },
    { text: 'Utilities:', options: { bold: true, breakLine: true } },
    { text: 'pdfkit (Reports), pptxgenjs (Presentations), exceljs (Data Export)', options: { breakLine: true } },
    { text: 'Environment:', options: { bold: true, breakLine: true } },
    { text: 'Docker, Docker Compose, Nginx', options: { breakLine: true } }
], CONTENT_OPTS);

// Slide 3: System Architecture
let slide3 = pres.addSlide();
slide3.addText('System Architecture', HEADER_OPTS);
slide3.addText([
    { text: '3-Tier Decoupled Monolith Architecture:', options: { bold: true, breakLine: true } },
    { text: 'Presentation Layer: React-based SPA providing a dynamic user interface.', options: { breakLine: true } },
    { text: 'Application Layer: Node.js Express API managing domain logic and security.', options: { breakLine: true } },
    { text: 'Data Layer: MySQL Relational database ensuring data persistence and integrity.', options: { breakLine: true } },
    { text: 'Communication:', options: { bold: true, breakLine: true } },
    { text: 'Secured REST API endpoints using Middleware for Auth/Logging.', options: { breakLine: true } }
], CONTENT_OPTS);

// Slide 4: Module - Inventory Management
let slide4 = pres.addSlide();
slide4.addText('Module: Inventory Management', HEADER_OPTS);
slide4.addText([
    { text: 'Description:', options: { bold: true, breakLine: true } },
    { text: 'Central hub for tracking item quantities, costs, and movements across multiple warehouses.', options: { breakLine: true } },
    { text: 'Key Functions:', options: { bold: true, breakLine: true } },
    { text: 'Goods Received Notes (GRN): Record incoming stock from suppliers.', options: { breakLine: true } },
    { text: 'Stock Adjustments: Correct stock levels due to damage or audits.', options: { breakLine: true } },
    { text: 'Stock Transfers: Manage inventory relocation between branches.', options: { breakLine: true } },
    { text: 'Valuation: Real-time calculation of inventory value using FIFO/Average methods.', options: { breakLine: true } }
], CONTENT_OPTS);

// Slide 5: Module - Sales & Invoicing
let slide5 = pres.addSlide();
slide5.addText('Module: Sales & Invoicing', HEADER_OPTS);
slide5.addText([
    { text: 'Description:', options: { bold: true, breakLine: true } },
    { text: 'End-to-end management of the sales cycle from quotations to tax-compliant invoicing.', options: { breakLine: true } },
    { text: 'Key Functions:', options: { bold: true, breakLine: true } },
    { text: 'Invoicing: Support for Tax and Non-Tax invoices with automated numbering.', options: { breakLine: true } },
    { text: 'Quotations: Generate and track customer offers.', options: { breakLine: true } },
    { text: 'VAT Handling: Dynamic tax application based on regional rules.', options: { breakLine: true } },
    { text: 'Payment Status: Track Paid, Partial, and Outstanding balances.', options: { breakLine: true } }
], CONTENT_OPTS);

// Slide 6: Module - CRM
let slide6 = pres.addSlide();
slide6.addText('Module: CRM', HEADER_OPTS);
slide6.addText([
    { text: 'Description:', options: { bold: true, breakLine: true } },
    { text: 'Comprehensive management of customer data and relationship activities.', options: { breakLine: true } },
    { text: 'Key Functions:', options: { bold: true, breakLine: true } },
    { text: 'Customer Profiles: Detailed storage of contact and business info.', options: { breakLine: true } },
    { text: 'Price Rules: Set customer-specific pricing and discount logic.', options: { breakLine: true } },
    { text: 'Activity Tracking: History of interactions and purchases.', options: { breakLine: true } },
    { text: 'Follow-ups: Manage leads and customer inquiries.', options: { breakLine: true } }
], CONTENT_OPTS);

// Slide 7: Module - Master Data
let slide7 = pres.addSlide();
slide7.addText('Module: Master Data', HEADER_OPTS);
slide7.addText([
    { text: 'Description:', options: { bold: true, breakLine: true } },
    { text: 'Underlying directory for all system configurations and basic entities.', options: { breakLine: true } },
    { text: 'Key Components:', options: { bold: true, breakLine: true } },
    { text: 'Stock Items: Centralized catalog of products and services.', options: { breakLine: true } },
    { text: 'Suppliers: Management of vendor relationships and terms.', options: { breakLine: true } },
    { text: 'User Management: Role-based access control (RBAC) and profiles.', options: { breakLine: true } },
    { text: 'Organization: Setup of Branches, Warehouses, and Departments.', options: { breakLine: true } }
], CONTENT_OPTS);

// Slide 8: Module - Reports & Analysis
let slide8 = pres.addSlide();
slide8.addText('Module: Reports & Analysis', HEADER_OPTS);
slide8.addText([
    { text: 'Description:', options: { bold: true, breakLine: true } },
    { text: 'Data visualization and export tools for informed decision making.', options: { breakLine: true } },
    { text: 'Key Functions:', options: { bold: true, breakLine: true } },
    { text: 'Sales Summary: Aggregated revenue and tax reports.', options: { breakLine: true } },
    { text: 'Stock Valuation: Inventory health and value analysis.', options: { breakLine: true } },
    { text: 'Customer Activity: Analysis of top-performing clients.', options: { breakLine: true } },
    { text: 'Multi-Format: Export capabilities to PDF and Excel.', options: { breakLine: true } }
], CONTENT_OPTS);

// Slide 9: Conclusion
let slide9 = pres.addSlide();
slide9.addText('Conclusion', HEADER_OPTS);
slide9.addText([
    { text: 'The ERP system is a robust, scalable platform designed for modern business operations.', options: { breakLine: true } },
    { text: 'With its clean architecture and modular design, it provides:', options: { breakLine: true } },
    { text: '1. High operational efficiency.', options: { breakLine: true } },
    { text: '2. Real-time data visibility across departments.', options: { breakLine: true } },
    { text: '3. Compliance with tax regulations and business standards.', options: { breakLine: true } }
], CONTENT_OPTS);

// Save the Presentation
const exportPath = path.join(__dirname, '..', '..', 'ERP_Project_Presentation.pptx');
pres.writeFile({ fileName: exportPath }).then(fileName => {
    console.log('Presentation saved successfully at: ' + fileName);
}).catch(err => {
    console.error('Error saving presentation:', err);
});
