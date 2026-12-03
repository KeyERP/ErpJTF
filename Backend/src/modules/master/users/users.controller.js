const { makeBaseController } = require("../_shared/base.controller");
const model = require("./users.model");
module.exports = makeBaseController(model);
