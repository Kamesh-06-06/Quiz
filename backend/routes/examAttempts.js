const express = require('express');
const router = express.Router();
const examAttemptController = require('../controllers/examAttemptController');
const { verifyExamUser } = require('../middleware/auth');

router.get('/assigned', verifyExamUser, examAttemptController.getAssignedExam);
router.post('/:examId/start', verifyExamUser, examAttemptController.startOrResumeExam);
router.put('/attempts/:attemptId/answers', verifyExamUser, examAttemptController.saveAnswer);
router.post('/attempts/:attemptId/submit', verifyExamUser, examAttemptController.submitExam);

module.exports = router;
