const { makeBaseController } = require('../../master/_shared/base.controller');
const PaymentLinesModel = require('./payment_lines.model');

module.exports = makeBaseController(PaymentLinesModel);
