const express = require('express');
const router = express.Router();
const antiCheatController = require('../controllers/antiCheatController');
const { verifyAdmin, verifyExamUser } = require('../middleware/auth');

router.post('/events', verifyExamUser, antiCheatController.recordEvent);
router.get('/reports', verifyAdmin, antiCheatController.getReports);
router.get('/reports/:userId/:examId/history', verifyAdmin, antiCheatController.getEventHistory);
router.patch('/reports/:userId/:examId', verifyAdmin, antiCheatController.updateReviewStatus);

module.exports = router;
