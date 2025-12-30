const { makeBaseController } = require("../_shared/base.controller");
const model = require("./locationBayDesign.model");
module.exports = makeBaseController(model);
