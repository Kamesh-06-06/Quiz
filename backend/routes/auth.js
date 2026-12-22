const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authLimiter } = require('../middleware/rateLimit');

router.post('/register', authLimiter, authController.registerStudent);
router.post('/login', authLimiter, authController.loginStudent);

module.exports = router;