const express = require('express');
const router = express.Router();
const resultController = require('../controllers/resultController');
const { verifyAdmin, verifyExamUser } = require('../middleware/auth');

router.get('/my', verifyExamUser, resultController.getMyResult);
router.get('/', verifyAdmin, resultController.listResults);
router.post('/:attemptId/recalculate', verifyAdmin, resultController.recalculateAttempt);
router.post('/exam/:examId/recalculate', verifyAdmin, resultController.recalculateExam);

module.exports = router;
