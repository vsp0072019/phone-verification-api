const twilio = require('twilio');

/**
 * Twilio Service
 * Handles SMS sending functionality using Twilio API
 */
class TwilioService {
    constructor() {
        // Initialize Twilio client
        this.client = twilio(
            process.env.TWILIO_ACCOUNT_SID,
            process.env.TWILIO_AUTH_TOKEN
        );
        this.fromNumber = process.env.TWILIO_PHONE_NUMBER;
    }

    /**
     * Send verification code via SMS
     * @param {string} phoneNumber - Recipient's phone number
     * @param {string} code - Verification code to send
     * @returns {Promise<object>} - Twilio message response
     */
    async sendVerificationCode(phoneNumber, code) {
        try {
            const message = await this.client.messages.create({
                body: `Your verification code is: ${code}. This code will expire in ${process.env.VERIFICATION_CODE_EXPIRY_MINUTES || 2} minutes.`,
                from: this.fromNumber,
                to: phoneNumber
            });

            console.log(`Verification SMS sent to ${phoneNumber}, SID: ${message.sid}`);
            return {
                success: true,
                messageSid: message.sid
            };
        } catch (error) {
            console.error('Error sending SMS:', error.message);
            throw new Error(`Failed to send SMS: ${error.message}`);
        }
    }

    /**
     * Send custom SMS message
     * @param {string} phoneNumber - Recipient's phone number
     * @param {string} messageBody - Message content
     * @returns {Promise<object>} - Twilio message response
     */
    async sendSMS(phoneNumber, messageBody) {
        try {
            const message = await this.client.messages.create({
                body: messageBody,
                from: this.fromNumber,
                to: phoneNumber
            });

            return {
                success: true,
                messageSid: message.sid
            };
        } catch (error) {
            console.error('Error sending SMS:', error.message);
            throw new Error(`Failed to send SMS: ${error.message}`);
        }
    }
}

module.exports = new TwilioService();