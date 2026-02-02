const express = require("express");
const router = express.Router();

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

module.exports = router;
