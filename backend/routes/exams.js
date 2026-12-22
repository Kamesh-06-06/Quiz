const express = require('express');
const router = express.Router();
const examAdminController = require('../controllers/examAdminController');
const { verifyAdmin } = require('../middleware/auth');

router.get('/', verifyAdmin, examAdminController.listExams);
router.post('/', verifyAdmin, examAdminController.createExam);
router.put('/:id', verifyAdmin, examAdminController.updateExam);
router.delete('/:id', verifyAdmin, examAdminController.deleteExam);
router.get('/:id/questions', verifyAdmin, examAdminController.getExamQuestionsAdmin);
router.post('/:id/questions', verifyAdmin, examAdminController.assignQuestionsToExam);

module.exports = router;
