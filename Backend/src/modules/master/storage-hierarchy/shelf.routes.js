const express = require('express');
const router = express.Router();
const ShelfController = require('./shelf.controller');

router.get('/', ShelfController.getAll);
router.get('/:id', ShelfController.getById);
router.post('/', ShelfController.create);
router.put('/:id', ShelfController.update);
router.delete('/:id', ShelfController.delete);

module.exports = router;
