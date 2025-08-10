const asyncHandler = require('express-async-handler');
const jwt = require('jsonwebtoken');
const { StatusCodes } = require('http-status-codes');

const User = require('../models/User');
const config = require('../config');
const { successResponse, errorResponse } = require('../utils/apiResponse');
const logger = require('../utils/logger');

const generateToken = (userId) => {
  return jwt.sign({ id: userId }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
};

const registerUser = asyncHandler(async (req, res) => {
  const { email, password, role, profile } = req.body;

  if (!email || !password || !role) {
    return errorResponse(res, 'Email, password, and role are required.', StatusCodes.BAD_REQUEST);
  }
  if (role === 'patient') {
     if (!profile || typeof profile !== 'object') {
        return errorResponse(res, 'Profile data is missing or invalid.', StatusCodes.BAD_REQUEST);
     }
     const requiredProfileFields = ['age', 'gender', 'existingMedications', 'allergies'];
     const missingFields = requiredProfileFields.filter(field => !(field in profile));
     if (missingFields.length > 0) {
         return errorResponse(res, `Missing required profile fields: ${missingFields.join(', ')}`, StatusCodes.BAD_REQUEST);
     }
     if (typeof profile.age !== 'number' || profile.age < 18 || profile.age > 120) { 
        return errorResponse(res, 'Invalid age provided. Must be between 18 and 120.', StatusCodes.BAD_REQUEST);
     }
      if (!['Male', 'Female', 'Other', 'Prefer not to say'].includes(profile.gender)) {
         return errorResponse(res, 'Invalid gender provided.', StatusCodes.BAD_REQUEST);
      }
      if (!Array.isArray(profile.existingMedications) || !Array.isArray(profile.allergies)) {
          return errorResponse(res, 'Medications and allergies must be provided as lists (arrays).', StatusCodes.BAD_REQUEST);
      }
  }
  else if (role === 'doctor') {
  } else {
      return errorResponse(res, `Invalid role specified: ${role}`, StatusCodes.BAD_REQUEST);
  }

  const userExists = await User.findOne({ email: email.toLowerCase() });
  if (userExists) {
    logger.warn(`Registration attempt failed: Email already exists - ${email}`);
    return errorResponse(res, 'An account with this email already exists.', StatusCodes.BAD_REQUEST);
  }

  const user = new User({
    email: email.toLowerCase(),
    password,
    role,
    profile: profile || {},
  });

  await user.save();

  logger.info(`User registered successfully: ${user.email}, Role: ${user.role}`);

  const userResponse = user.toObject();
  delete userResponse.password;

  successResponse(res, 'User registered successfully', {
    user: userResponse,
    token: generateToken(user._id),
  }, StatusCodes.CREATED);
});

const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
     return errorResponse(res, 'Please provide both email and password.', StatusCodes.BAD_REQUEST);
   }

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (user && (await user.comparePassword(password))) {
    logger.info(`User logged in successfully: ${user.email}`);

    const userResponse = user.toObject();
    delete userResponse.password;

    successResponse(res, 'Login successful', {
      user: userResponse,
      token: generateToken(user._id),
    });
  } else {
    logger.warn(`Login failed for email: ${email} - Invalid credentials.`);
    errorResponse(res, 'Invalid email or password.', StatusCodes.UNAUTHORIZED);
  }
});

module.exports = {
  registerUser,
  loginUser,
};