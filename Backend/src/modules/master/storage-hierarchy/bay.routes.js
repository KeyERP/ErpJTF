const express = require('express');
const router = express.Router();
const BayController = require('./bay.controller');

// Get all bays for a warehouse
router.get('/', BayController.getAll);

// Get bay by ID
router.get('/:id', BayController.getById);

// Create new bay
router.post('/', BayController.create);

// Update bay
router.put('/:id', BayController.update);

// Delete bay
router.delete('/:id', BayController.delete);

module.exports = router;
