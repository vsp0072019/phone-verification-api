const { body, validationResult } = require('express-validator');

/**
 * Validation Rules
 * Defines validation rules for different endpoints
 */

// Registration validation rules
const registerValidation = [
    body('phoneNumber')
        .trim()
        .notEmpty().withMessage('Phone number is required')
        .matches(/^\+?[1-9]\d{1,14}$/).withMessage('Invalid phone number format (use E.164 format)'),
    body('password')
        .trim()
        .isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('name')
        .optional()
        .trim()
        .isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
    body('email')
        .optional()
        .trim()
        .isEmail().withMessage('Invalid email format')
];

// Login validation rules
const loginValidation = [
    body('phoneNumber')
        .trim()
        .notEmpty().withMessage('Phone number is required'),
    body('password')
        .trim()
        .notEmpty().withMessage('Password is required')
];

// Send verification code validation
const sendCodeValidation = [
    body('phoneNumber')
        .trim()
        .notEmpty().withMessage('Phone number is required')
        .matches(/^\+?[1-9]\d{1,14}$/).withMessage('Invalid phone number format')
];

// Verify code validation
const verifyCodeValidation = [
    body('phoneNumber')
        .trim()
        .notEmpty().withMessage('Phone number is required'),
    body('code')
        .trim()
        .notEmpty().withMessage('Verification code is required')
        .isLength({ min: 6, max: 6 }).withMessage('Verification code must be 6 digits')
];

/**
 * Middleware to handle validation errors
 */
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: errors.array().map(err => ({
                field: err.path,
                message: err.msg
            }))
        });
    }

    next();
};

module.exports = {
    registerValidation,
    loginValidation,
    sendCodeValidation,
    verifyCodeValidation,
    handleValidationErrors
};