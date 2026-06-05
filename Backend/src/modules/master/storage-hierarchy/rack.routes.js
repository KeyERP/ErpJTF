const express = require('express');
const router = express.Router();
const RackController = require('./rack.controller');

router.get('/', RackController.getAll);
router.get('/:id', RackController.getById);
router.post('/', RackController.create);
router.put('/:id', RackController.update);
router.delete('/:id', RackController.delete);

module.exports = router;
