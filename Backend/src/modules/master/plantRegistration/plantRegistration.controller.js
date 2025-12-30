const { makeBaseController } = require("../_shared/base.controller");
const model = require("./plantRegistration.model");
module.exports = makeBaseController(model);
