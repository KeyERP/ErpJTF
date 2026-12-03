const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

const doc = new PDFDocument({
  size: "A4",
  margins: { top: 50, bottom: 50, left: 50, right: 50 }
});

const outputPath = "c:/ERP_Project/load_test_results.pdf";
doc.pipe(fs.createWriteStream(outputPath));

// Branding / Theme Colors
const PRIMARY_COLOR = "#1e3a8a"; // Deep Blue
const SECONDARY_COLOR = "#3b82f6"; // Bright Blue
const TEXT_DARK = "#1f2937"; // Charcoal
const TEXT_LIGHT = "#6b7280"; // Muted Gray
const BG_LIGHT = "#f3f4f6"; // Light Gray
const SUCCESS_GREEN = "#10b981";
const FAILED_RED = "#ef4444";

// --- Header Section ---
doc
  .rect(0, 0, 595.28, 120)
  .fill(PRIMARY_COLOR);

doc
  .fillColor("#ffffff")
  .fontSize(22)
  .font("Helvetica-Bold")
  .text("VIS ERP SYSTEM", 50, 40)
  .fontSize(14)
  .font("Helvetica")
  .text("Performance & Load Testing Report", 50, 70);

// --- Metadata Panel ---
doc
  .fillColor(TEXT_DARK)
  .fontSize(10)
  .font("Helvetica-Bold")
  .text("Date Generated:", 50, 140)
  .font("Helvetica")
  .text(new Date().toLocaleString(), 150, 140)
  .font("Helvetica-Bold")
  .text("Target URL:", 50, 155)
  .font("Helvetica")
  .text("http://localhost:8000", 150, 155)
  .font("Helvetica-Bold")
  .text("Max Load:", 50, 170)
  .font("Helvetica")
  .text("300 Concurrent Users (VUs)", 150, 170);

// Draw separator line
doc
  .moveTo(50, 190)
  .lineTo(545.28, 190)
  .strokeColor("#e5e7eb")
  .lineWidth(1)
  .stroke();

// --- Section: Executive Summary ---
doc
  .fillColor(PRIMARY_COLOR)
  .fontSize(14)
  .font("Helvetica-Bold")
  .text("1. Executive Summary", 50, 205);

doc
  .fillColor(TEXT_DARK)
  .fontSize(10)
  .font("Helvetica")
  .text(
    "A ramping load test was executed on the local ERP backend server to identify performance thresholds and determine the maximum concurrent users the system can handle without unacceptable slowdowns or HTTP failures. Under light load, the system performed optimally (<155ms response times). However, under peak concurrent user load (above 75 VUs), response latency degraded exponentially due to CPU-bound cryptography operations and database connection limits.",
    50,
    225,
    { width: 495, align: "justify", lineGap: 4 }
  );

// --- Section: Core Metrics ---
doc
  .fillColor(PRIMARY_COLOR)
  .fontSize(14)
  .font("Helvetica-Bold")
  .text("2. Key Performance Metrics", 50, 300);

// Table Header
const tableY = 325;
doc
  .rect(50, tableY, 495, 25)
  .fill(SECONDARY_COLOR);

doc
  .fillColor("#ffffff")
  .fontSize(10)
  .font("Helvetica-Bold")
  .text("Metric", 60, tableY + 7)
  .text("Target", 220, tableY + 7)
  .text("Actual", 340, tableY + 7)
  .text("Status", 460, tableY + 7);

// Table Rows Helper
function drawRow(y, label, target, actual, status, isError = false) {
  doc
    .rect(50, y, 495, 25)
    .fill(y % 50 === 0 ? "#ffffff" : BG_LIGHT);
  
  doc
    .fillColor(TEXT_DARK)
    .font("Helvetica")
    .text(label, 60, y + 7)
    .text(target, 220, y + 7)
    .text(actual, 340, y + 7)
    .fillColor(isError ? FAILED_RED : SUCCESS_GREEN)
    .font("Helvetica-Bold")
    .text(status, 460, y + 7);
}

drawRow(tableY + 25, "HTTP Error Rate", "< 1.00%", "0.57% (41/7132)", "PASSED");
drawRow(tableY + 50, "p(95) Response Time", "< 2,000ms", "17,730ms (17.73s)", "FAILED", true);
drawRow(tableY + 75, "Max Response Time", "N/A", "36,500ms (36.50s)", "INFO");
drawRow(tableY + 100, "Request Throughput", "N/A", "29.89 req/sec", "INFO");
drawRow(tableY + 125, "Peak Concurrency", "N/A", "300 VUs", "INFO");

// --- Section: Bottlenecks ---
doc
  .fillColor(PRIMARY_COLOR)
  .fontSize(14)
  .font("Helvetica-Bold")
  .text("3. Bottleneck Analysis", 50, 495);

// Bcrypt
doc
  .fillColor(TEXT_DARK)
  .fontSize(11)
  .font("Helvetica-Bold")
  .text("A. Bcrypt Password Hashing CPU Saturation (Primary)", 50, 515)
  .font("Helvetica")
  .fontSize(9)
  .text(
    "Because each VU logs in on every iteration, Node.js executed bcrypt.compare synchronous hashing tasks concurrently. Pure JS bcrypt (bcryptjs) blocked the single-threaded Node event loop, causing CPU utilization to peak at 185.5% and creating immense request queuing delays.",
    50,
    530,
    { width: 495, align: "justify", lineGap: 3 }
  );

// DB Limit
doc
  .fillColor(TEXT_DARK)
  .fontSize(11)
  .font("Helvetica-Bold")
  .text("B. Database Connection Pool Exhaustion", 50, 575)
  .font("Helvetica")
  .fontSize(9)
  .text(
    "The connectionLimit in db.js is set to 10. Under 300 VUs, requests were forced to wait in Node.js queue memory for a connection to release, adding substantial database connection wait times.",
    50,
    590,
    { width: 495, align: "justify", lineGap: 3 }
  );

// PDF Gen
doc
  .fillColor(TEXT_DARK)
  .fontSize(11)
  .font("Helvetica-Bold")
  .text("C. PDF kit Report Generation", 50, 635)
  .font("Helvetica")
  .fontSize(9)
  .text(
    "Building dynamic PDF report exports on-the-fly inside the Javascript event loop added heavy, blocking synchronous memory workloads.",
    50,
    650,
    { width: 495, align: "justify", lineGap: 3 }
  );

// Draw separator line for page footer
doc
  .moveTo(50, 780)
  .lineTo(545.28, 780)
  .strokeColor("#e5e7eb")
  .stroke();

doc
  .fillColor(TEXT_LIGHT)
  .fontSize(8)
  .text("VIS ERP System • Confidential Performance & Infrastructure Review", 50, 790);

doc.end();
console.log("PDF Report generated successfully at: " + outputPath);
