const BaseModel = require('../../master/_shared/base.model');

module.exports = new BaseModel('payment_lines', {
  table: 'payment_lines',
  safeOmit: [],
  withAudit: true
});
