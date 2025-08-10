const asyncHandler = require('express-async-handler');
const { StatusCodes } = require('http-status-codes');
const ChatSession = require('../models/ChatSession');
const { successResponse, errorResponse } = require('../utils/apiResponse');
const logger = require('../utils/logger');
const mongoose = require('mongoose');
const submitFeedback = asyncHandler(async (req, res) => {
    const doctorId = req.user._id;
    const { sessionId, messageId, thumbs, comment, reason } = req.body;

    // --- Input Validation ---
    if (!sessionId || !messageId || !thumbs) {
        return errorResponse(res, 'sessionId, messageId, and thumbs rating are required.', StatusCodes.BAD_REQUEST);
    }
    if (!['up', 'down'].includes(thumbs)) {
        return errorResponse(res, 'Invalid thumbs value. Must be "up" or "down".', StatusCodes.BAD_REQUEST);
    }
    if (!mongoose.Types.ObjectId.isValid(sessionId) || !mongoose.Types.ObjectId.isValid(messageId)) {
         return errorResponse(res, 'Invalid sessionId or messageId format.', StatusCodes.BAD_REQUEST);
    }
    logger.info(`Feedback submission attempt by Doctor ${doctorId} for message ${messageId} in session ${sessionId}`);

    const session = await ChatSession.findOne({
      _id: sessionId,
      "messages._id": messageId,
      "messages.sender": "ai"
    });

    if (!session) {
      logger.warn(`Feedback submission failed: Session ${sessionId} or AI message ${messageId} not found.`);
      return errorResponse(res, 'Session or target AI message not found.', StatusCodes.NOT_FOUND);
    }

    const messageIndex = session.messages.findIndex(m => m._id.toString() === messageId);
    if (messageIndex === -1) {
         logger.error(`Consistency error: Message ${messageId} found in session ${sessionId} but index not found during update attempt.`);
        return errorResponse(res, 'Internal error finding message for update.', StatusCodes.INTERNAL_SERVER_ERROR);
    }

    if (session.messages[messageIndex].feedback) {
         logger.warn(`Feedback submission failed: Feedback already exists for message ${messageId}.`);
        return errorResponse(res, 'Feedback has already been submitted for this message.', StatusCodes.BAD_REQUEST);
    }

    const newFeedback = {
        doctorId: doctorId,
        thumbs: thumbs,
        comment: comment || null,
        reason: reason || null, 
        timestamp: new Date(),
    };

    session.messages[messageIndex].feedback = newFeedback;

    try {
        await session.save();
        logger.info(`Feedback successfully saved by Doctor ${doctorId} for message ${messageId}`);
        successResponse(res, 'Feedback submitted successfully', {
            submittedFeedback: newFeedback
        });
    } catch (validationError) {
        logger.error(`Validation error saving feedback for message ${messageId}: ${validationError.message}`, validationError);
        errorResponse(res, `Failed to save feedback: ${validationError.message}`, StatusCodes.BAD_REQUEST);
    }
});

const getAllFeedback = asyncHandler(async (req, res) => {
    logger.info("Request received for retrieving all feedback entries for training.");

    const sessionsWithFeedback = await ChatSession.find({
        "messages.feedback": { $exists: true, $ne: null }
    })
    .populate({
        path: 'userId',
        select: 'profile email role'
    })
    .lean();

    if (!sessionsWithFeedback || sessionsWithFeedback.length === 0) {
        logger.info("No feedback entries found across all sessions.");
        return successResponse(res, 'No feedback entries found.', { feedbackEntries: [] });
    }
    const feedbackEntries = [];
    sessionsWithFeedback.forEach(session => {
        let historyForMessage = [];
        session.messages.forEach((msg, index) => {
            if (msg.feedback && msg.sender === 'ai') {
                feedbackEntries.push({
                    feedbackId: msg._id?.toString(),
                    sessionId: session._id?.toString(),
                    userId: session.userId?._id?.toString(),
                    userProfile: session.userId?.profile ?? {},
                    userEmail: session.userId?.email ?? 'N/A',
                    userRole: session.userId?.role ?? 'N/A',
                    history: historyForMessage.map(h => ({
                        role: h.sender === 'ai' ? 'assistant' : h.sender,
                        content: h.content
                    })),
                    aiResponseText: msg.content,
                    aiResponseDetails: msg.aiResponseDetails ?? {},
                  
                    feedbackData: msg.feedback,
                    feedbackTimestamp: msg.feedback.timestamp
                });
            }
            historyForMessage.push({ sender: msg.sender, content: msg.content });
        });
    });

    logger.info(`Formatted and retrieved ${feedbackEntries.length} feedback entries for training/analysis.`);
    successResponse(res, 'Feedback entries retrieved successfully', { feedbackEntries });
});


module.exports = {
    submitFeedback,
    getAllFeedback,
};