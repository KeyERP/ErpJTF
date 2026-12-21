const express = require("express");
const router = express.Router();
const controller = require("./auth.controller");

router.post("/login", controller.login);
router.post("/force-change-password", controller.forceChangePassword);
router.post("/forgot-password", controller.forgotPassword);
router.post("/verify-otp", controller.verifyOTP);
router.post("/reset-password", controller.resetPassword);


router.post("/register", controller.register);

module.exports = router;
