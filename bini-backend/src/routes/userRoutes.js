const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const authorize = require('../middleware/roleMiddleware');
const {
  getAllUsers,
  createUser,
  bulkCreateUsers,
  deleteUser,
  updateUserRole
} = require('../controllers/userController');

// All user-management routes are admin (layer3) only
router.get('/',              protect, authorize('layer3'), getAllUsers);
router.post('/',             protect, authorize('layer3'), createUser);
router.post('/bulk',         protect, authorize('layer3'), bulkCreateUsers);
router.delete('/:id',        protect, authorize('layer3'), deleteUser);
router.put('/:id/role',      protect, authorize('layer3'), updateUserRole);

module.exports = router;