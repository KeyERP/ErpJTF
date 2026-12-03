const BaseModel = require('../../master/_shared/base.model');

module.exports = new BaseModel('bank_accounts', {
  table: 'bank_accounts',
  safeOmit: [],
  withAudit: true
});
