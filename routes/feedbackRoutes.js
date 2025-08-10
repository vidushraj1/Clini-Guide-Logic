const express = require('express');
const { submitFeedback, getAllFeedback } = require('../controllers/feedbackController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeDoctor } = require('../middleware/roleMiddleware');
const { authenticateInternalApiKey } = require('../middleware/apiKeyMiddleware');
const router = express.Router();

router.post('/', protect, authorizeDoctor, submitFeedback);

router.get('/all', authenticateInternalApiKey, getAllFeedback);

module.exports = router;