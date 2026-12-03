const express = require('express');
const router = express.Router();

const bayRoutes = require('./bay.routes');
const rowRoutes = require('./row.routes');
const rackRoutes = require('./rack.routes');
const shelfRoutes = require('./shelf.routes');

// Mount sub-routers
router.use('/bays', bayRoutes);
router.use('/rows', rowRoutes);
router.use('/racks', rackRoutes);
router.use('/shelves', shelfRoutes);

module.exports = router;
