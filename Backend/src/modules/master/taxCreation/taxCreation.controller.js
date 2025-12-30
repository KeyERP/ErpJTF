const { makeBaseController } = require("../_shared/base.controller");
const model = require("./taxCreation.model");
module.exports = makeBaseController(model);
