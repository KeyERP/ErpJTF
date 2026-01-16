const { makeBaseController } = require("../../master/_shared/base.controller");
const CreditLimitsModel = require("./credit_limits.model");

module.exports = makeBaseController(CreditLimitsModel);
