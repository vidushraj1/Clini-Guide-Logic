const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema({
    doctorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Doctor ID is required for feedback'],
    },
    thumbs: {
        type: String,
        enum: ['up', 'down'],
        required: [true, 'Thumbs rating (up/down) is required'],
    },
    comment: {
        type: String,
        trim: true
    },
    reason: {
        type: String,
        trim: true
    },
    timestamp: {
        type: Date,
        default: Date.now
    },
}, { _id: false });

const aiResponseDetailsSchema = new mongoose.Schema({
    reasoning: { type: String },
    next_question: { type: String },
    diagnosis: { type: String },
    medication_suggestion: { type: String },
    severity_assessment: { type: String },
    action: { type: String },
    full_text: { type: String },
    response_text: { type: String }, 
}, { _id: false });

const messageSchema = new mongoose.Schema({
    sender: {
        type: String,
        enum: ['user', 'ai'],
        required: [true, 'Message sender (user/ai) is required'],
    },
    content: {
        type: String,
        required: [true, 'Message content cannot be empty'],
        trim: true,
    },
    aiResponseDetails: {
        type: aiResponseDetailsSchema,
    },
    timestamp: {
        type: Date,
        default: Date.now,
    },
    feedback: {
        type: feedbackSchema,
    },
});

const chatSessionSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'User ID is required for the chat session'],
            index: true
        },
        messages: [messageSchema],
    },
    {
        timestamps: true,
    }
);
const ChatSession = mongoose.model('ChatSession', chatSessionSchema);

module.exports = ChatSession;