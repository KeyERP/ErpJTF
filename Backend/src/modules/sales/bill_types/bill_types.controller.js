const { makeBaseController } = require("../../master/_shared/base.controller");
const BillTypesModel = require("./bill_types.model");

module.exports = makeBaseController(BillTypesModel);
