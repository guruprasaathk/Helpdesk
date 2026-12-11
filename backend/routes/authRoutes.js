const express = require('express');
const {
  register,
  login,
  getProfile,
  listUsers,
  updateUserRoleOrStatus,
} = require('../controllers/authController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/profile', protect, getProfile);
router.get('/users', protect, authorize('admin'), listUsers);
router.patch('/users/:id', protect, authorize('admin'), updateUserRoleOrStatus);

module.exports = router;
