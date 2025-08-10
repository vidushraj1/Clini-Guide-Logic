const express = require('express');
const { getUserProfile, updateUserProfile, deleteUserAccount } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.route('/me')
    .get(getUserProfile)
    .put(updateUserProfile)
    .delete(deleteUserAccount);

module.exports = router;