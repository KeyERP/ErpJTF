const { makeBaseController } = require("../_shared/base.controller");
const model = require("./section.model");
module.exports = makeBaseController(model);
