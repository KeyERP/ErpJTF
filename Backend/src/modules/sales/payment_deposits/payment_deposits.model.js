const BaseModel = require('../../master/_shared/base.model');

module.exports = new BaseModel('payment_deposits', {
  table: 'payment_deposits',
  safeOmit: [],
  autoGen: { field: 'deposit_code', prefix: 'DEP-', padding: 5 },
  withAudit: true
});
