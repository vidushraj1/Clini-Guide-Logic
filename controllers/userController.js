const asyncHandler = require('express-async-handler');
const { StatusCodes } = require('http-status-codes');
const User = require('../models/User');
const ChatSession = require('../models/ChatSession');
const { successResponse, errorResponse } = require('../utils/apiResponse');
const logger = require('../utils/logger');

const getUserProfile = asyncHandler(async (req, res) => {
  const user = req.user;
  if (user) {
    logger.debug(`Fetched profile for user: ${user.email}`);
    successResponse(res, 'User profile fetched successfully', { user: user.toObject() });
  } else {
    logger.error(`getUserProfile Error: User object not found on request for ID: ${req.user?._id}`);
    errorResponse(res, 'User not found', StatusCodes.NOT_FOUND);
  }
});

const updateUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
     logger.warn(`User profile update failed: User not found for ID ${req.user._id}`);
    return errorResponse(res, 'User not found', StatusCodes.NOT_FOUND);
  }
  const { name, age, gender, allergies, existingMedications, lifestyle } = req.body;
  user.profile = user.profile || {};
  if (name !== undefined) user.profile.name = name;
  if (age !== undefined) user.profile.age = age;
  if (gender !== undefined) user.profile.gender = gender;
  if (allergies !== undefined && Array.isArray(allergies)) user.profile.allergies = allergies;
  if (existingMedications !== undefined && Array.isArray(existingMedications)) user.profile.existingMedications = existingMedications;
  if (lifestyle !== undefined) user.profile.lifestyle = lifestyle;

  try {
      const updatedUser = await user.save();
      const userResponse = updatedUser.toObject();
      delete userResponse.password;
      logger.info(`User profile updated successfully for: ${user.email}`);
      successResponse(res, 'Profile updated successfully', { user: userResponse });
  } catch (validationError) {
      if (validationError.name === 'ValidationError') {
         logger.warn(`Profile update validation failed for ${user.email}: ${validationError.message}`);
         const errors = Object.values(validationError.errors).map(el => el.message);
         const message = `Validation Failed: ${errors.join('. ')}`;
         return errorResponse(res, message, StatusCodes.BAD_REQUEST);
      }
      logger.error(`Error saving updated profile for ${user.email}: ${validationError.message}`, validationError);
      throw validationError;
  }
});

const deleteUserAccount = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const userEmail = req.user.email;

    logger.warn(`Attempting to DELETE account for user: ${userEmail} (ID: ${userId})`);

    try {
        const chatDeletionResult = await ChatSession.deleteMany({ userId: userId });
        logger.info(`Deleted ${chatDeletionResult.deletedCount} chat sessions for user ${userEmail}.`);

        const userDeletionResult = await User.findByIdAndDelete(userId);

        if (!userDeletionResult) {
            logger.error(`Failed to delete user account: User ${userId} not found during delete operation.`);
            return errorResponse(res, 'User not found, cannot delete account.', StatusCodes.NOT_FOUND);
        }

        logger.info(`Successfully deleted account for user: ${userEmail} (ID: ${userId})`);
        successResponse(res, 'Your account and associated data have been permanently deleted.', null, StatusCodes.OK);

    } catch (error) {
        logger.error(`Error deleting account for user ${userEmail} (ID: ${userId}): ${error.message}`, error);
        errorResponse(res, 'Failed to delete account due to a server error.', StatusCodes.INTERNAL_SERVER_ERROR);
    }
});

module.exports = {
  getUserProfile,
  updateUserProfile,
  deleteUserAccount,
};