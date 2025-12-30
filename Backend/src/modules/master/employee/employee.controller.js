const { makeBaseController } = require("../_shared/base.controller");
const model = require("./employee.model");
module.exports = makeBaseController(model);

