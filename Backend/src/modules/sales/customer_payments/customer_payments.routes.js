const express = require('express');
const router = express.Router();
const controller = require('./customer_payments.controller');

// ── New custom endpoints (must be before /:id routes) ────────────────────────

// Record a payment with invoice line allocation
router.post('/record', controller.createPayment);

// Outstanding report – all customers
router.get('/outstanding', controller.getOutstandingSummary);

// Outstanding detail – per customer (invoices breakdown)
router.get('/outstanding/:customerId', controller.getOutstandingDetail);

// Unpaid/partial invoices for a customer (for the payment form dropdown)
router.get('/invoices/:customerId', controller.getInvoicesByCustomer);

// ── Base CRUD (existing) ─────────────────────────────────────────────────────
router.get('/', controller.list);
router.get('/:id', controller.getById);
router.post('/', controller.create);
router.put('/:id', controller.update);
router.delete('/:id', controller.remove);

module.exports = router;
