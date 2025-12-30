const { makeBaseController } = require("../_shared/base.controller");
const model = require("./equipmentRegistration.model");
module.exports = makeBaseController(model);
