const express = require('express');
const router = express.Router();
const auth = require('../controller/authController');

router.post('/send-otp', auth.sendOtp);
router.post('/verify-otp', auth.verifyOtp);
router.post('/reset-password', auth.resetPassword);

module.exports = router;


