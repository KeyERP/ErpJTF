const { makeBaseController } = require("../../master/_shared/base.controller");
const CreditNotesModel = require("./credit_notes.model");

module.exports = makeBaseController(CreditNotesModel);
