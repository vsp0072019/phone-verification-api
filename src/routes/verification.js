const express = require('express');
const router = express.Router();
const verificationController = require('../controllers/verificationController');
const { authenticate } = require('../middleware/auth');
const {
    sendCodeValidation,
    verifyCodeValidation,
    handleValidationErrors
} = require('../middleware/validation');

/**
 * @route   POST /api/verification/send
 * @desc    Send verification code to phone number
 * @access  Public (requires phone number in request body)
 */
router.post(
    '/send',
    sendCodeValidation,
    handleValidationErrors,
    verificationController.sendVerificationCode
);

/**
 * @route   POST /api/verification/verify
 * @desc    Verify the code sent to phone number
 * @access  Public (requires phone number and code in request body)
 */
router.post(
    '/verify',
    verifyCodeValidation,
    handleValidationErrors,
    verificationController.verifyCode
);

/**
 * @route   GET /api/verification/status
 * @desc    Get verification status for authenticated user
 * @access  Private
 */
router.get(
    '/status',
    authenticate,
    verificationController.getVerificationStatus
);

module.exports = router;