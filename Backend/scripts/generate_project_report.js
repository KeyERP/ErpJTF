const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

// Create a document
const doc = new PDFDocument({ margin: 50 });

// Pipe its output somewhere, like to a file or HTTP response
// See below for browser usage
const reportPath = path.join(__dirname, '..', '..', 'ERP_Project_Report.pdf');
doc.pipe(fs.createWriteStream(reportPath));

// --- Header ---
doc.fontSize(25).text('ERP Project Technical Report', { align: 'center' });
doc.moveDown();
doc.fontSize(12).text(`Generated on: ${new Date().toLocaleString()}`, { align: 'center' });
doc.moveDown(2);

// --- 1. Technologies Used ---
doc.fontSize(18).fillColor('#2c3e50').text('1. Technologies Used');
doc.moveDown(0.5);
doc.fontSize(12).fillColor('black');

const techStack = [
    { category: 'Frontend', tech: 'React 19, Vite, TypeScript, Material UI (MUI), Tailwind CSS, Framer Motion, Recharts' },
    { category: 'Backend', tech: 'Node.js, Express.js (v5), MySQL (mysql2), JSON Web Tokens (JWT), BcryptJS' },
    { category: 'Utilities', tech: 'PDFKit (Reporting), ExcelJS (Exports), Nodemailer (Emails), UUID' },
    { category: 'Deployment', tech: 'Docker, Docker Compose, Nginx' }
];

techStack.forEach(item => {
    doc.font('Helvetica-Bold').text(`${item.category}: `, { continued: true })
        .font('Helvetica').text(item.tech);
    doc.moveDown(0.3);
});
doc.moveDown();

// --- 2. Project Structure and Workflow ---
doc.fontSize(18).fillColor('#2c3e50').text('2. Project Structure and Workflow');
doc.moveDown(0.5);
doc.fontSize(12).fillColor('black');

doc.text('The project follows a decoupled Monolith architecture with clear separation between Frontend and Backend.');
doc.moveDown(0.5);

doc.font('Helvetica-Bold').text('Frontend Structure:');
doc.font('Helvetica').text('  - src/pages: Contains domain-specific views (Sales, CRM, Inventory).');
doc.text('  - src/components: Reusable UI elements.');
doc.text('  - src/services: API integration layer.');
doc.text('  - src/contexts: Global state management (Auth, Theme).');
doc.moveDown(0.5);

doc.font('Helvetica-Bold').text('Backend Structure:');
doc.font('Helvetica').text('  - src/modules: Domain-driven logic (Controller-Service-Route pattern).');
doc.text('  - src/config: Database and environment configurations.');
doc.text('  - src/middlewares: Auth guards and request logging.');
doc.moveDown(0.5);

doc.font('Helvetica-Bold').text('Workflow:');
doc.font('Helvetica').text('The system utilizes a RESTful communication pattern. The Frontend (SPA) interacts with the Backend API. Data persistence is managed via MySQL with domain logic encapsulated in dedicated services.');
doc.moveDown();

// --- 3. System Architecture ---
doc.fontSize(18).fillColor('#2c3e50').text('3. System Architecture');
doc.moveDown(0.5);
doc.fontSize(12).fillColor('black');

doc.text('The system is built on a 3-Tier Architecture:');
doc.list([
    'Presentation Layer: React-based Single Page Application (SPA).',
    'Application Layer: Node.js/Express API handling business logic and security.',
    'Data Layer: MySQL Relational Database for persistent storage.'
], { bulletRadius: 2 });
doc.moveDown(0.5);

doc.text('Key architectural patterns include Domain-Driven Design (DDD) for modules and a robust Middleware system for authentication and authorization.');
doc.moveDown();

// --- 4. Components and Functions ---
doc.fontSize(18).fillColor('#2c3e50').text('4. Components and Functions');
doc.moveDown(0.5);
doc.fontSize(12).fillColor('black');

const modules = [
    { name: 'Inventory Management', desc: 'Handles Goods Received Notes (GRN), Stock Adjustments, Transfers, and Valuation.' },
    { name: 'Sales & Invoicing', desc: 'Manages Tax/Non-Tax Invoices, Quotations, and Revenue tracking.' },
    { name: 'CRM (Customer Relationship)', desc: 'Customer profiles, activity tracking, and price rule management.' },
    { name: 'Reporting System', desc: 'Generates real-time PDF and Excel reports for Sales, Inventory, and Supply Chain.' },
    { name: 'Master Data', desc: 'Centralized management of Users, Branches, Items, and Settings.' }
];

modules.forEach(mod => {
    doc.font('Helvetica-Bold').text(`${mod.name}: `, { continued: true })
        .font('Helvetica').text(mod.desc);
    doc.moveDown(0.3);
});

// Finalize PDF file
doc.end();

console.log('Report generated successfully at: ' + reportPath);
