const express = require('express');
const multer = require('multer');
const router = express.Router();
const questionController = require('../controllers/questionController');
const { verifyAdmin } = require('../middleware/auth');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /\.(xlsx|xls|csv)$/i.test(file.originalname || '');
    if (!allowed) {
      return cb(new Error('Only .xlsx, .xls, and .csv files are supported.'));
    }
    return cb(null, true);
  },
});

router.get('/template', verifyAdmin, questionController.downloadTemplate);
router.post('/import/preview', verifyAdmin, upload.single('file'), questionController.previewImport);
router.post('/import/confirm', verifyAdmin, questionController.confirmImport);

router.get('/', verifyAdmin, questionController.listQuestions);
router.post('/', verifyAdmin, questionController.createQuestion);
router.put('/:id', verifyAdmin, questionController.updateQuestion);
router.delete('/:id', verifyAdmin, questionController.deleteQuestion);

module.exports = router;
