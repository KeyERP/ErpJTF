const express = require('express');
const router = express.Router();
const { getCurrencySettings, updateCurrencySettings } = require('./settings.controller');

router.get('/currency', getCurrencySettings);
router.patch('/currency', updateCurrencySettings);

module.exports = router;
