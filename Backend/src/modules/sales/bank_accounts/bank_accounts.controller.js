const { makeBaseController } = require('../../master/_shared/base.controller');
const BankAccountsModel = require('./bank_accounts.model');

module.exports = makeBaseController(BankAccountsModel);
