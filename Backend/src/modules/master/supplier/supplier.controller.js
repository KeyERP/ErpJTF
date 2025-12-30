const { makeBaseController } = require("../_shared/base.controller");
const model = require("./supplier.model");
module.exports = makeBaseController(model);
