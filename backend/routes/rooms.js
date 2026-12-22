const express = require('express');
const router = express.Router();
const roomController = require('../controllers/roomController');
const { verifyAdmin } = require('../middleware/auth');

router.get('/', verifyAdmin, roomController.listRooms);
router.post('/', verifyAdmin, roomController.createRoom);
router.put('/:id', verifyAdmin, roomController.updateRoom);
router.delete('/:id', verifyAdmin, roomController.deleteRoom);
router.post('/:id/codes', verifyAdmin, roomController.generateRoomCode);
router.patch('/codes/:codeId/toggle', verifyAdmin, roomController.toggleRoomCode);
router.get('/:id/users', verifyAdmin, roomController.getRoomUsers);
router.post('/:id/users', verifyAdmin, roomController.assignUserToRoom);

module.exports = router;
