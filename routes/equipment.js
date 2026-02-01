const express = require('express');
const router = express.Router();
const { getAll, getById, create, update, remove } = require('../controllers/equipmentController');
const { protect, admin } = require('../middleware/auth');

// Public routes
router.get('/', getAll);
router.get('/:id', getById);

// Admin only routes
router.post('/', protect, admin, create);
router.put('/:id', protect, admin, update);
router.delete('/:id', protect, admin, remove);

module.exports = router;
