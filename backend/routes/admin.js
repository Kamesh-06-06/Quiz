const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { verifyAdmin } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimit');

router.post('/login', authLimiter, adminController.loginAdmin);
router.post('/register', authLimiter, adminController.registerAdmin);
router.get('/stats', verifyAdmin, adminController.getStats);
router.post('/questions', verifyAdmin, adminController.addQuestion);
router.get('/students', verifyAdmin, adminController.getStudents);
router.get('/users', verifyAdmin, adminController.getUsers);
router.post('/users', verifyAdmin, adminController.createUser);
router.delete('/users/:id', verifyAdmin, adminController.deleteUser);
router.get('/results', verifyAdmin, adminController.getResults);
router.put('/profile', verifyAdmin, adminController.updateProfile);
router.put('/password', verifyAdmin, adminController.changePassword);
router.get('/admins', verifyAdmin, adminController.listAdmins);
router.post('/create', verifyAdmin, adminController.createAdmin);

module.exports = router;