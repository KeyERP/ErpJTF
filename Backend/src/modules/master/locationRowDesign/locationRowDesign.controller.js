const { makeBaseController } = require("../_shared/base.controller");
const model = require("./locationRowDesign.model");
module.exports = makeBaseController(model);
