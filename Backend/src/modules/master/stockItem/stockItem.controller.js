const { makeBaseController } = require("../_shared/base.controller");
const model = require("./stockItem.model");
module.exports = makeBaseController(model);
