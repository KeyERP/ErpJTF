const { makeBaseController } = require('../../master/_shared/base.controller');
const PaymentDepositsModel = require('./payment_deposits.model');

module.exports = makeBaseController(PaymentDepositsModel);
