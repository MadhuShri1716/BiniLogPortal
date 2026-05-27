const express = require('express');
const router = express.Router();

const protect = require('../middleware/authMiddleware');
const authorize = require('../middleware/roleMiddleware');
const upload = require('../middleware/uploadMiddleware');
const {
  createRequest,
  getRequests,
  assignRequest,
  startWork,
  markResolved,
  approveRequest,
  selfAssign,
  getMyTasks,
  getDashboardStats,
  getTechUsers,
  rejectRequest,
  getNotifications,
  markNotificationRead
} = require('../controllers/requestController');

// =============================================
//  FIX: All named/static routes MUST come
//    before any /:id dynamic routes to avoid
//    Express matching "stats", "my-tasks" etc.
//    as an :id param.
// =============================================

// -- Stats & Aggregates --
router.get('/stats', protect, getDashboardStats);

// -- My Tasks --
//  FIX: Removed authorize('layer2') restriction.
//    Admin (layer3) and other roles were getting 403,
//    which caused the auth interceptor to cancel ALL
//    in-flight requests including loadRequests(),
//    leaving the dashboard stuck on "Loading...".
router.get('/my-tasks', protect, getMyTasks);

// -- Tech Users --
router.get('/tech-users', protect, authorize('layer1', 'layer2', 'layer3'), getTechUsers);

// -- Notifications (static routes before /:id) --
router.get('/notifications', protect, getNotifications);
router.put('/notifications/:id/read', protect, markNotificationRead);

// =============================================
// CRUD routes
// =============================================

// Create request
router.post(
  '/',
  protect,
  authorize('layer1', 'layer2', 'layer3'),
  upload.single('screenshot'),
  createRequest
);

// Get all requests (all roles, filtered in controller)
router.get('/', protect, getRequests);

// =============================================
// /:id dynamic routes — must come LAST
// =============================================
router.put('/:id/self-assign', protect, authorize('layer2'), selfAssign);
router.put('/:id/assign', protect, authorize('layer1', 'layer3'), assignRequest);
router.put('/:id/start', protect, authorize('layer2'), startWork);
router.put('/:id/resolve', protect, authorize('layer2'), markResolved);
router.put('/:id/approve', protect, authorize('layer3'), approveRequest);
router.put('/:id/reject', protect, authorize('layer2'), rejectRequest);

module.exports = router;