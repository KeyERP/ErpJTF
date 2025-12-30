const { makeBaseController } = require("../_shared/base.controller");
const model = require("./fleetRegistration.model");
module.exports = makeBaseController(model);
