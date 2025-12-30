const { makeBaseController } = require("../_shared/base.controller");
const model = require("./locationRackDesign.model");
module.exports = makeBaseController(model);
