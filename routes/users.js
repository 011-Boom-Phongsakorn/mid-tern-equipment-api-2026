const express = require('express');
const router = express.Router();
const { getAll, getById, updateRole, remove } = require('../controllers/userController');
const { protect, admin } = require('../middleware/auth');

// All routes are admin only
router.get('/', protect, admin, getAll);
router.get('/:id', protect, admin, getById);
router.put('/:id/role', protect, admin, updateRole);
router.delete('/:id', protect, admin, remove);

module.exports = router;
