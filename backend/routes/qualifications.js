const express = require('express');
const router = express.Router();
const qualificationController = require('../controllers/qualificationController');
const { verifyAdmin } = require('../middleware/auth');

router.get('/', verifyAdmin, qualificationController.listQualifications);
router.patch('/:id', verifyAdmin, qualificationController.updateQualification);
router.post('/bulk', verifyAdmin, qualificationController.bulkUpdate);
router.post('/publish', verifyAdmin, qualificationController.publishExamResults);

module.exports = router;
