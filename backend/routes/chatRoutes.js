const express = require('express');
const router = express.Router({ mergeParams: true });
const { protect } = require('../middleware/authMiddleware');
const { requireProjectMember } = require('../middleware/projectAuth');
const controller = require('../controller/chatController');

router.get('/', protect, requireProjectMember, controller.listMessages);
router.post('/', protect, requireProjectMember, controller.createMessage);
router.put('/:messageId', protect, requireProjectMember, controller.updateMessage);
router.delete('/:messageId', protect, requireProjectMember, controller.deleteMessage);

module.exports = router;


