const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * User Schema
 * Stores user information including phone verification status
 */
const userSchema = new mongoose.Schema({
    // User's phone number (unique identifier)
    phoneNumber: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        validate: {
            validator: function (v) {
                // Basic phone number validation (international format)
                return /^\+?[1-9]\d{1,14}$/.test(v);
            },
            message: props => `${props.value} is not a valid phone number!`
        }
    },

    // Optional user details
    name: {
        type: String,
        trim: true
    },

    email: {
        type: String,
        trim: true,
        lowercase: true
    },

    // Password for user authentication (hashed)
    password: {
        type: String,
        required: true,
        minlength: 6
    },

    // Phone verification status
    isPhoneVerified: {
        type: Boolean,
        default: false
    },

    // Current verification code (hashed)
    verificationCode: {
        type: String
    },

    // Expiry time for verification code
    verificationCodeExpiry: {
        type: Date
    },

    // Number of verification attempts (to prevent abuse)
    verificationAttempts: {
        type: Number,
        default: 0
    },

    // Last time verification code was sent
    lastVerificationSent: {
        type: Date
    }
}, {
    timestamps: true // Adds createdAt and updatedAt
});

/**
 * Hash password before saving
 */
userSchema.pre('save', async function (next) {
    // Only hash the password if it has been modified (or is new)
    if (!this.isModified('password')) return next();

    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        next();
    } catch (error) {
        next(error);
    }
});

/**
 * Method to compare password for login
 */
userSchema.methods.comparePassword = async function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

/**
 * Method to compare verification code
 */
userSchema.methods.compareVerificationCode = async function (candidateCode) {
    if (!this.verificationCode) return false;
    return bcrypt.compare(candidateCode, this.verificationCode);
};

/**
 * Check if verification code is expired
 */
userSchema.methods.isVerificationCodeExpired = function () {
    if (!this.verificationCodeExpiry) return true;
    return new Date() > this.verificationCodeExpiry;
};

/**
 * Remove sensitive data when converting to JSON
 */
userSchema.methods.toJSON = function () {
    const obj = this.toObject();
    delete obj.password;
    delete obj.verificationCode;
    delete obj.verificationCodeExpiry;
    delete obj.__v;
    return obj;
};

module.exports = mongoose.model('User', userSchema);