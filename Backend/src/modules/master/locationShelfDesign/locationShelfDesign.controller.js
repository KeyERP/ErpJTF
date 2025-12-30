const { makeBaseController } = require("../_shared/base.controller");
const model = require("./locationShelfDesign.model");
module.exports = makeBaseController(model);
