const express = require('express');
const router = express.Router();
const RowController = require('./row.controller');

// Get all rows for a bay
router.get('/', RowController.getAll);

// Get row by ID
router.get('/:id', RowController.getById);

// Create new row
router.post('/', RowController.create);

// Update row
router.put('/:id', RowController.update);

// Delete row
router.delete('/:id', RowController.delete);

module.exports = router;
