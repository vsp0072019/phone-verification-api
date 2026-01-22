# Phone Number Verification API

A production-ready Node.js/Express API for phone number verification using Twilio SMS, JWT authentication, and MongoDB. Deployable to AWS Lambda with API Gateway.

## Features

- ✅ User registration and authentication with JWT
- ✅ Phone number verification via SMS (Twilio)
- ✅ Time-limited verification codes (2 minutes expiry)
- ✅ Rate limiting and abuse prevention
- ✅ Secure password hashing with bcrypt
- ✅ Input validation and error handling
- ✅ MongoDB persistence
- ✅ AWS Lambda deployment ready
- ✅ Minimal frontend showcase

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB
- **Authentication**: JWT (JSON Web Tokens)
- **SMS Service**: Twilio
- **Deployment**: AWS Lambda + API Gateway (via Serverless Framework)

## Project Structure

```
phone-verification-api/
├── src/
│   ├── config/
│   │   └── database.js          # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js    # Auth logic
│   │   └── verificationController.js  # Verification logic
│   ├── middleware/
│   │   ├── auth.js              # JWT authentication
│   │   └── validation.js        # Input validation
│   ├── models/
│   │   └── User.js              # User schema
│   ├── routes/
│   │   ├── auth.js              # Auth routes
│   │   └── verification.js      # Verification routes
│   ├── services/
│   │   └── twilioService.js     # Twilio SMS service
│   ├── server.js                # Express server (local)
│   └── lambda.js                # Lambda handler
├── frontend/
│   └── index.html               # Demo frontend
├── .env.example                 # Environment variables template
├── package.json
├── serverless.yml               # Serverless config
└── README.md
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (requires JWT)

### Verification
- `POST /api/verification/send` - Send verification code
- `POST /api/verification/verify` - Verify code
- `GET /api/verification/status` - Check verification status (requires JWT)

## Setup Instructions

### Prerequisites

1. **Node.js** (v18+)
2. **MongoDB** (local or Atlas)
3. **Twilio Account** ([Sign up here](https://www.twilio.com/try-twilio))
4. **AWS Account** (for deployment)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
# MongoDB
MONGODB_URI=mongodb://localhost:27017/phone-verification
# or MongoDB Atlas: mongodb+srv://username:password@cluster.mongodb.net/phone-verification

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_EXPIRES_IN=24h

# Twilio (Get from https://console.twilio.com)
TWILIO_ACCOUNT_SID=your-account-sid
TWILIO_AUTH_TOKEN=your-auth-token
TWILIO_PHONE_NUMBER=+1234567890

# Verification
VERIFICATION_CODE_EXPIRY_MINUTES=2

# Server
PORT=3000
NODE_ENV=development
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173
```

### 3. Get Twilio Credentials

1. Go to [Twilio Console](https://console.twilio.com)
2. Copy your **Account SID** and **Auth Token**
3. Get a phone number from **Phone Numbers** section
4. Paste these into your `.env` file

### 4. Run Locally

```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

Server runs on `http://localhost:3000`

### 5. Test the API

Open `frontend/index.html` in your browser or use tools like Postman.

**Example: Register User**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+1234567890",
    "password": "password123",
    "name": "John Doe"
  }'
```

**Example: Send Verification Code**
```bash
curl -X POST http://localhost:3000/api/verification/send \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+1234567890"
  }'
```

**Example: Verify Code**
```bash
curl -X POST http://localhost:3000/api/verification/verify \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+1234567890",
    "code": "123456"
  }'
```

## AWS Lambda Deployment

### 1. Install Serverless Framework

```bash
npm install -g serverless
```

### 2. Configure AWS Credentials

```bash
# Option 1: AWS CLI
aws configure

# Option 2: Set environment variables
export AWS_ACCESS_KEY_ID=your-key
export AWS_SECRET_ACCESS_KEY=your-secret
```

### 3. Update serverless.yml

Edit `serverless.yml` and update the region and environment variables as needed.

### 4. Deploy to AWS

```bash
# Deploy to dev stage
serverless deploy --stage dev

# Deploy to production
serverless deploy --stage prod
```

After deployment, you'll get an API endpoint like:
```
https://abc123xyz.execute-api.us-east-1.amazonaws.com/dev
```

### 5. Update Frontend

Update the `API_URL` in `frontend/index.html`:
```javascript
const API_URL = 'https://your-api-gateway-url.amazonaws.com/dev/api';
```

### 6. Monitor Logs

```bash
# View logs
serverless logs -f api --tail

# View specific invocation
serverless logs -f api --startTime 1h
```

### 7. Remove Deployment

```bash
serverless remove --stage dev
```

## Production Deployment Tips

### MongoDB Atlas Setup

1. Create account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a cluster
3. Add IP whitelist: `0.0.0.0/0` (for Lambda)
4. Create database user
5. Get connection string and update `MONGODB_URI`

### Security Best Practices

1. **Use environment variables** - Never commit `.env` file
2. **Strong JWT secret** - Use long random string
3. **HTTPS only** - API Gateway provides this automatically
4. **Rate limiting** - Already implemented in code
5. **Input validation** - Already implemented with express-validator
6. **Monitor logs** - Use CloudWatch for Lambda

### Cost Optimization

- Lambda Free Tier: 1M requests/month
- API Gateway Free Tier: 1M calls/month
- MongoDB Atlas: Free M0 cluster (512MB)
- Twilio: Pay-as-you-go ($0.0079/SMS in US)

## API Authentication

All protected endpoints require JWT token in header:

```
Authorization: Bearer <your-jwt-token>
```

Get token from `/api/auth/register` or `/api/auth/login` response.

## Error Handling

API returns consistent error format:

```json
{
  "success": false,
  "message": "Error description",
  "errors": []  // Optional validation errors
}
```

## Verification Flow

1. User registers → Gets JWT token
2. User requests verification code → SMS sent via Twilio
3. User enters 6-digit code → Code validated
4. On success → User's `isPhoneVerified` set to `true`

## Rate Limiting

- **Send code**: Max 1 request per 60 seconds
- **Verify code**: Max 5 attempts per code
- **Code expiry**: 2 minutes

## Testing

```bash
# Install dev dependencies
npm install --save-dev jest supertest

# Run tests (add test files in tests/ directory)
npm test
```

## Troubleshooting

### MongoDB Connection Issues
```bash
# Check if MongoDB is running (local)
mongod --version

# Test connection
mongo mongodb://localhost:27017/phone-verification
```

### Twilio SMS Not Sending
- Verify phone numbers are in E.164 format (+1234567890)
- Check Twilio account balance
- For trial accounts, verify destination numbers

### Lambda Deployment Fails
```bash
# Check AWS credentials
aws sts get-caller-identity

# Verify IAM permissions for Lambda, API Gateway, CloudWatch
```

### CORS Issues
- Update `ALLOWED_ORIGINS` in `.env`
- Check API Gateway CORS settings

## License

MIT

## Contributing

Pull requests are welcome! For major changes, please open an issue first.

## Support

For issues and questions:
- Create an issue on GitHub
- Check Twilio docs: https://www.twilio.com/docs
- Check AWS Lambda docs: https://docs.aws.amazon.com/lambda