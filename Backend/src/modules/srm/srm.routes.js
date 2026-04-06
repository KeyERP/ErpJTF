const express = require("express");
const router = express.Router();
const srmController = require("./srm.controller");
const verifyToken = require("../../middlewares/auth.middleware");

// All SRM routes require authentication
router.use(verifyToken);

// Procurement Catalog routes
router.get("/catalog", srmController.getCatalog);

// Supplier Offer routes
router.post("/offers", srmController.submitOffer);
router.get("/my-offers", srmController.getMyOffers);

module.exports = router;
