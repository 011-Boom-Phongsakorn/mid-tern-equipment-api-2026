const express = require('express');
const router = express.Router();
const { create, getUserBookings, getAllBookings, updateStatus, cancel } = require('../controllers/bookingController');
const { protect, admin } = require('../middleware/auth');

// User routes (protected)
router.post('/', protect, create);
router.get('/my', protect, getUserBookings);
router.delete('/:id', protect, cancel);

// Admin only routes
router.get('/', protect, admin, getAllBookings);
router.put('/:id/status', protect, admin, updateStatus);

module.exports = router;
