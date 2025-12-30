const { makeBaseController } = require("../_shared/base.controller");
const model = require("./warehouse.model");
module.exports = makeBaseController(model);
