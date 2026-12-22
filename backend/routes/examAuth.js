const express = require('express');
const router = express.Router();
const examAuthController = require('../controllers/examAuthController');
const { verifyToken } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimit');

router.post('/room-login', authLimiter, examAuthController.roomLogin);
router.get('/me', verifyToken, examAuthController.getMe);

module.exports = router;
