const express = require("express");
const router = express.Router();
const verifyToken = require("../../middlewares/auth.middleware");

// Protect all sales routes and populate req.user for scoped access control
router.use(verifyToken);

const billTypesRoutes = require("./bill_types/bill_types.routes");
const customerPaymentsRoutes = require("./customer_payments/customer_payments.routes");
const creditNotesRoutes = require("./credit_notes/credit_notes.routes");
const creditLimitsRoutes = require("./credit_limits/credit_limits.routes");
const invoiceRoutes = require("./invoice/invoice.routes");
const deliveryOrderRoutes = require("./delivery_order/delivery_order.routes");
const materialReturnRoutes = require("./material_return/material_return.routes");
const balanceOrderRoutes = require("./balance_order/balance_order.routes");
const specialDiscountRoutes = require("./special_discount/special_discount.routes");
const dispatchNoteRoutes = require("./dispatch_note/dispatch_note.routes");
const salesOrderRoutes = require("./sales_order/sales_order.routes");
const returnNoteRoutes = require("./return_note/return_note.routes");
const proformaInvoiceRoutes = require("./proforma_invoice/proforma_invoice.routes");

router.use("/bill-types", billTypesRoutes);
router.use("/customer-payments", customerPaymentsRoutes);
router.use("/credit-notes", creditNotesRoutes);
router.use("/credit-limits", creditLimitsRoutes);
router.use("/invoices", invoiceRoutes);
router.use("/delivery-orders", deliveryOrderRoutes);
router.use("/material-returns", materialReturnRoutes);
router.use("/balance-orders", balanceOrderRoutes);
router.use("/special-discounts", specialDiscountRoutes);
router.use("/dispatch-notes", dispatchNoteRoutes);
router.use("/sales-orders", salesOrderRoutes);
router.use("/return-notes", returnNoteRoutes);
router.use("/proforma-invoices", proformaInvoiceRoutes);
const bankAccountsRoutes = require("./bank_accounts/bank_accounts.routes");
const paymentDepositsRoutes = require("./payment_deposits/payment_deposits.routes");
const paymentLinesRoutes = require("./payment_lines/payment_lines.routes");

router.use("/bank-accounts", bankAccountsRoutes);
router.use("/payment-deposits", paymentDepositsRoutes);
router.use("/payment-lines", paymentLinesRoutes);

module.exports = router;
