const asyncHandler = require('express-async-handler');
const { StatusCodes } = require('http-status-codes');
const ChatSession = require('../models/ChatSession');
const { successResponse, errorResponse } = require('../utils/apiResponse');
const logger = require('../utils/logger');
const flaskAIService = require('../services/flaskAIService');
const mongoose = require('mongoose');

const getOrCreateSingleSession = async (userId) => {
    let session = await ChatSession.findOne({ userId: userId });
    if (!session) {
        logger.info(`No existing session found for user ${userId}, creating new one.`);
        session = new ChatSession({ userId: userId, messages: [] });
        await session.save();
        logger.info(`Created new single chat session ${session._id} for user ${userId}`);
    } else {
        logger.debug(`Found existing single chat session ${session._id} for user ${userId}`);
    }
    return session;
};

function isGenericFollowUp(text) {
    const lowerText = text.toLowerCase().trim();
    const followUpPatterns = [
        "suggest me medications",
        "what medications",
        "suggest medication",
        "what about treatment",
        "treatment options",
        "what should i take",
        "tell me more",
        "more details",
        "for this"
    ];
    return followUpPatterns.some(pattern => lowerText.includes(pattern) && lowerText.length < pattern.length + 15);
}

const sendMessage = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const profile = req.user.profile;
    const { userInput, symptoms } = req.body;

    if (!userInput || userInput.trim() === '') { return errorResponse(res, 'User input is required', StatusCodes.BAD_REQUEST); }
    if (!profile) { logger.error(`Profile data missing for user ${userId}`); return errorResponse(res, 'User profile data missing.', StatusCodes.INTERNAL_SERVER_ERROR); }

    logger.info(`sendMessage request for user ${userId}. Input: "${userInput}"`);
    let session;

    try {
        session = await getOrCreateSingleSession(userId);
        const currentSessionId = session._id;

        const userMessage = { sender: 'user', content: userInput.trim(), timestamp: new Date() };
        session.messages.push(userMessage);
        await session.save();
        logger.debug(`Saved user message to session ${currentSessionId}`);

        const historyLimit = 8;
        const historyForLLM = session.messages.slice(-historyLimit -1).map(msg => ({
             role: msg.sender === 'ai' ? 'assistant' : msg.sender,
             content: msg.content
         }));

        let inputForRAG = userInput.trim();
        const lastUserMessageIndex = session.messages.slice(0, -1).findLastIndex(m => m.sender === 'user');

        if (isGenericFollowUp(userInput) && lastUserMessageIndex !== -1) {
            inputForRAG = session.messages[lastUserMessageIndex].content;
            logger.info(`Generic follow-up detected. Using previous input for RAG search: "${inputForRAG}"`);
        } else {
             logger.info(`Using current input for RAG search: "${inputForRAG}"`);
        }

        const flaskPayload = {
            session_id: currentSessionId.toString(),
            user_input: inputForRAG,
            actual_user_input: userInput.trim(),
            symptoms: symptoms && Array.isArray(symptoms) ? symptoms : [],
            profile: profile,
            history: historyForLLM,
        };

        logger.debug(`Calling Flask AI for session ${currentSessionId}`);
        const aiResult = await flaskAIService.callReasoningAPI(flaskPayload);

        if (!aiResult?.ai_response || typeof aiResult.ai_response !== 'object') {
             logger.error(`Invalid ai_response structure received from Flask: ${JSON.stringify(aiResult?.ai_response)}`);
             throw new Error('AI service returned invalid response structure (expected object).');
        }
        const aiResponseDetailsParsed = aiResult.ai_response;
        const aiMessageContent = aiResponseDetailsParsed.response_text || aiResponseDetailsParsed.full_text || "[AI Response Content Missing]";

        const aiMessage = {
             sender: 'ai',
             content: aiMessageContent,
             aiResponseDetails: aiResponseDetailsParsed,
             timestamp: new Date(),
             feedback: null
        };
        logger.debug(`Attempting to add AI Message. Details Type: ${typeof aiMessage.aiResponseDetails}`);

        session.messages.push(aiMessage);
        await session.save();
        const savedAiMessageId = session.messages[session.messages.length - 1]._id.toString();
        logger.info(`Session ${currentSessionId} updated with AI response. New AI message ID: ${savedAiMessageId}`);

        successResponse(res, 'AI response received', {
             ai_response: aiResponseDetailsParsed,
             explanation: aiResult.explanation,
             session_id: currentSessionId.toString(),
             ai_message_id: savedAiMessageId
        });

    } catch (error) {
        logger.error(`Error during sendMessage for user ${userId}: ${error.message}`, error);
        const errorMsg = error.name === 'ValidationError'
            ? `Validation Error: ${error.message}`
            : `Failed to get AI response: ${error.message}`;
        errorResponse(res, errorMsg, StatusCodes.INTERNAL_SERVER_ERROR);
    }
});
const getSingleChatSession = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    logger.debug(`Fetching single chat session for user ${userId}`);
    const session = await ChatSession.findOne({ userId: userId }).lean();
    if (!session) {
        logger.info(`No chat session found for user ${userId}. Returning null session.`);
         return successResponse(res, 'No chat session found for user.', { session: null });
    }
    successResponse(res, 'Chat session retrieved successfully', { session });
});

const getChatSessionById_Debug = asyncHandler(async (req, res) => {
    const requestUserId = req.user._id; const sessionId = req.params.sessionId;
    if (!mongoose.Types.ObjectId.isValid(sessionId)) return errorResponse(res, 'Invalid session ID format', StatusCodes.BAD_REQUEST);
    const session = await ChatSession.findById(sessionId).lean();
    if (!session) return errorResponse(res, 'Chat session not found', StatusCodes.NOT_FOUND);
    if (session.userId.toString() !== requestUserId.toString()) {
        logger.warn(`Auth failed: User ${requestUserId} tried GET /api/chat/session/${sessionId}`);
        return errorResponse(res, 'Forbidden', StatusCodes.FORBIDDEN);
    }
    logger.debug(`Retrieved specific chat session (Debug): ${sessionId}`);
    successResponse(res, 'Session retrieved', { session });
});

module.exports = {
    sendMessage,
    getSingleChatSession,
    getChatSessionById_Debug,
};