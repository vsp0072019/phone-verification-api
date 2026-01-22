const bcrypt = require('bcryptjs');
const User = require('../models/User');
const twilioService = require('../services/twilioService');

/**
 * Generate random 6-digit verification code
 * @returns {string} - 6-digit code
 */
const generateVerificationCode = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

/**
 * Send verification code to phone number
 * POST /api/verification/send
 */
const sendVerificationCode = async (req, res) => {
    try {
        const { phoneNumber } = req.body;

        // Find user by phone number
        const user = await User.findOne({ phoneNumber });
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found with this phone number'
            });
        }

        // Check if user is already verified
        if (user.isPhoneVerified) {
            return res.status(400).json({
                success: false,
                message: 'Phone number is already verified'
            });
        }

        // Rate limiting: Check if code was sent recently (within last 60 seconds)
        const now = new Date();
        if (user.lastVerificationSent) {
            const timeSinceLastSent = now - user.lastVerificationSent;
            const minTimeBetweenRequests = 60 * 1000; // 60 seconds

            if (timeSinceLastSent < minTimeBetweenRequests) {
                const waitTime = Math.ceil((minTimeBetweenRequests - timeSinceLastSent) / 1000);
                return res.status(429).json({
                    success: false,
                    message: `Please wait ${waitTime} seconds before requesting a new code`
                });
            }
        }

        // Generate verification code
        const code = generateVerificationCode();

        // Hash the code before storing
        const salt = await bcrypt.genSalt(10);
        const hashedCode = await bcrypt.hash(code, salt);

        // Set expiry time (2 minutes from now)
        const expiryMinutes = parseInt(process.env.VERIFICATION_CODE_EXPIRY_MINUTES) || 2;
        const expiryTime = new Date(now.getTime() + expiryMinutes * 60 * 1000);

        // Update user with verification code and expiry
        user.verificationCode = hashedCode;
        user.verificationCodeExpiry = expiryTime;
        user.lastVerificationSent = now;
        user.verificationAttempts = 0; // Reset attempts on new code
        await user.save();

        // Send SMS via Twilio
        try {
            await twilioService.sendVerificationCode(phoneNumber, code);
        } catch (smsError) {
            console.error('SMS sending failed:', smsError);
            return res.status(500).json({
                success: false,
                message: 'Failed to send verification code. Please try again.'
            });
        }

        res.json({
            success: true,
            message: 'Verification code sent successfully',
            data: {
                expiresIn: `${expiryMinutes} minutes`,
                expiryTime: expiryTime.toISOString()
            }
        });
    } catch (error) {
        console.error('Send verification code error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error sending verification code',
            error: error.message
        });
    }
};

/**
 * Verify the code sent to phone number
 * POST /api/verification/verify
 */
const verifyCode = async (req, res) => {
    try {
        const { phoneNumber, code } = req.body;

        // Find user by phone number
        const user = await User.findOne({ phoneNumber });
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found with this phone number'
            });
        }

        // Check if already verified
        if (user.isPhoneVerified) {
            return res.status(400).json({
                success: false,
                message: 'Phone number is already verified'
            });
        }

        // Check if verification code exists
        if (!user.verificationCode) {
            return res.status(400).json({
                success: false,
                message: 'No verification code found. Please request a new code.'
            });
        }

        // Check if code is expired
        if (user.isVerificationCodeExpired()) {
            return res.status(400).json({
                success: false,
                message: 'Verification code has expired. Please request a new code.'
            });
        }

        // Rate limiting: Maximum 5 attempts per code
        if (user.verificationAttempts >= 5) {
            return res.status(429).json({
                success: false,
                message: 'Maximum verification attempts exceeded. Please request a new code.'
            });
        }

        // Increment verification attempts
        user.verificationAttempts += 1;
        await user.save();

        // Compare verification code
        const isCodeValid = await user.compareVerificationCode(code);
        if (!isCodeValid) {
            const remainingAttempts = 5 - user.verificationAttempts;
            return res.status(400).json({
                success: false,
                message: 'Invalid verification code',
                data: {
                    remainingAttempts
                }
            });
        }

        // Code is valid - update user
        user.isPhoneVerified = true;
        user.verificationCode = undefined;
        user.verificationCodeExpiry = undefined;
        user.verificationAttempts = 0;
        await user.save();

        res.json({
            success: true,
            message: 'Phone number verified successfully',
            data: {
                user: user.toJSON()
            }
        });
    } catch (error) {
        console.error('Verify code error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error verifying code',
            error: error.message
        });
    }
};

/**
 * Check verification status
 * GET /api/verification/status
 */
const getVerificationStatus = async (req, res) => {
    try {
        const user = req.user;

        res.json({
            success: true,
            data: {
                phoneNumber: user.phoneNumber,
                isPhoneVerified: user.isPhoneVerified,
                hasActiveCode: !!(user.verificationCode && !user.isVerificationCodeExpired())
            }
        });
    } catch (error) {
        console.error('Get verification status error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error fetching verification status',
            error: error.message
        });
    }
};

module.exports = {
    sendVerificationCode,
    verifyCode,
    getVerificationStatus
};