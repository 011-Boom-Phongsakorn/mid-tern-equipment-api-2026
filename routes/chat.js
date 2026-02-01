const express = require('express');
const router = express.Router();
const { getRooms, getMessages, markAsRead } = require('../controllers/chatController');
const { protect, admin } = require('../middleware/auth');

// Get all chat rooms (admin only)
router.get('/rooms', protect, admin, getRooms);

// Get messages for a room
router.get('/:room', protect, getMessages);

// Mark messages as read
router.put('/:room/read', protect, markAsRead);

module.exports = router;
