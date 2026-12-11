const express = require('express');
const { getStaffList, createStaff } = require('../controllers/staffController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', authorize('admin', 'staff'), getStaffList);
router.post('/', authorize('admin'), createStaff);

module.exports = router;
