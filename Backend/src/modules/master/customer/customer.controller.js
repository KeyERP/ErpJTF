const { makeBaseController } = require("../_shared/base.controller");
const model = require("./customer.model");
module.exports = makeBaseController(model);
