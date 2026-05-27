const Request = require('../models/Request');
const User = require('../models/User');
const Notification = require('../models/Notification');

// ─── Create Request ────────────────────────────────────────────────────────
exports.createRequest = async (req, res) => {
  try {
    const { title, description, section, priority, bugType } = req.body;

    const newRequest = new Request({
      title,
      description,
      section,
      priority,
      bugType,
      screenshot: req.file ? req.file.filename : null,
      createdBy: req.user.id,
      timeline: [{ action: 'Request Created', user: req.user.id }]
    });

    await newRequest.save();
    res.status(201).json(newRequest);

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ─── Get All Requests (Filter + Pagination) ───────────────────────────────
exports.getRequests = async (req, res) => {
  try {
    const {
      status,
      section,
      priority,
      page = 1,
      limit = 20   // ✅ FIX: Replaced 1000000000000 (caused potential timeouts)
                   //    with a safe default of 20.
    } = req.query;

    let filter = {};
    if (status)   filter.status   = status;
    if (section)  filter.section  = section;
    if (priority) filter.priority = priority;

    // ✅ FIX: Parse page/limit as integers. Using string values in skip
    //    arithmetic works via JS coercion but is fragile and unclear.
    const pageNum  = parseInt(page,  10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip     = (pageNum - 1) * limitNum;

    const total = await Request.countDocuments(filter);

    const requests = await Request.find(filter)
      .populate('createdBy',  'name email')
      .populate('assignedTo', 'name email')
      .populate('assignedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    res.json({
      total,
      currentPage: pageNum,
      totalPages:  Math.ceil(total / limitNum) || 1,
      data:        requests
    });

  } catch (error) {
    console.error('GET REQUESTS ERROR:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// ─── Assign Request ────────────────────────────────────────────────────────
exports.assignRequest = async (req, res) => {
  try {
    const { techId } = req.body;
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Not found' });

    request.assignedTo = techId;
    request.assignedBy = req.user.id;
    request.status = 'assigned';
    request.timeline.push({ action: 'Assigned to Tech', user: req.user.id });

    await request.save();

    await Notification.create({
      user: techId,
      request: request._id,
      message: 'New request assigned to you'
    });

    res.json(request);
  } catch (error) {
    console.error('ASSIGN ERROR:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// ─── Start Work ────────────────────────────────────────────────────────────
exports.startWork = async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Not found' });

    request.status = 'in_progress';
    request.timeline.push({ action: 'Work Started', user: req.user?.id || null });
    await request.save();

    const populated = await Request.findById(request._id)
      .populate('createdBy',  'name email')
      .populate('assignedTo', 'name email')
      .populate('assignedBy', 'name email');

    res.json(populated);
  } catch (error) {
    console.error('START WORK ERROR:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// ─── Mark Resolved ─────────────────────────────────────────────────────────
exports.markResolved = async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Not found' });

    request.status = 'resolved';
    request.assignedTo = req.user.id;
    request.timeline.push({ action: 'Marked Resolved', user: req.user?.id || null });
    await request.save();

    const populated = await Request.findById(request._id)
      .populate('createdBy',  'name email')
      .populate('assignedTo', 'name email')
      .populate('assignedBy', 'name email');

    res.json(populated);
  } catch (error) {
    console.error('RESOLVE ERROR:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// ─── Approve Request ───────────────────────────────────────────────────────
exports.approveRequest = async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Not found' });

    request.status = 'closed';
    request.approvedBy = req.user.id;
    request.timeline.push({ action: 'Approved & Closed', user: req.user.id });
    await request.save();

    res.json(request);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// ─── Dashboard Stats ───────────────────────────────────────────────────────
exports.getDashboardStats = async (req, res) => {
  try {
    const userRole = req.user.role;
    let matchStage = {};

    if (userRole === 'layer1') {
      matchStage.createdBy = req.user.id;
    }

    const [total, open, inProgress, resolved, closed, sectionStats, priorityStats] =
      await Promise.all([
        Request.countDocuments(matchStage),
        Request.countDocuments({ ...matchStage, status: 'open' }),
        Request.countDocuments({ ...matchStage, status: 'in_progress' }),
        Request.countDocuments({ ...matchStage, status: 'resolved' }),
        Request.countDocuments({ ...matchStage, status: 'closed' }),
        Request.aggregate([{ $match: matchStage }, { $group: { _id: '$section',  count: { $sum: 1 } } }]),
        Request.aggregate([{ $match: matchStage }, { $group: { _id: '$priority', count: { $sum: 1 } } }])
      ]);

    res.json({ total, open, inProgress, resolved, closed, sectionStats, priorityStats });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// ─── Self Assign ───────────────────────────────────────────────────────────
exports.selfAssign = async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Request not found' });
    if (request.status !== 'open') return res.status(400).json({ message: 'Request cannot be assigned' });

    request.assignedTo = req.user.id;
    request.status = 'assigned';
    request.timeline.push({ action: 'Self Assigned', user: req.user.id });
    await request.save();

    res.json(request);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// ─── Get My Tasks ──────────────────────────────────────────────────────────
// ✅ FIX: Removed role restriction from route (moved to routes.js comment).
//    This controller now returns tasks for ANY authenticated user.
//    Admin (layer3) was getting 403 here, which caused the auth interceptor
//    to cancel all in-flight HTTP requests, leaving the dashboard
//    permanently stuck on "Loading requests...".
exports.getMyTasks = async (req, res) => {
  try {
    const requests = await Request.find({ assignedTo: req.user.id })
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// ─── Get Tech Users ────────────────────────────────────────────────────────
exports.getTechUsers = async (req, res) => {
  try {
    const techUsers = await User.find({ role: 'layer2' }).select('_id name email');
    res.json(techUsers);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// ─── Reject Request ────────────────────────────────────────────────────────
exports.rejectRequest = async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Request not found' });
    if (request.status !== 'assigned') return res.status(400).json({ message: 'Request cannot be rejected' });

    request.status = 'open';
    request.assignedTo  = null;
    request.assignedBy  = null;
    request.timeline.push({ action: 'Request Rejected', user: req.user.id });
    await request.save();

    const populated = await Request.findById(request._id)
      .populate('createdBy',  'name email')
      .populate('assignedTo', 'name email')
      .populate('assignedBy', 'name email');

    res.json(populated);
  } catch (error) {
    console.error('REJECT ERROR:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// ─── Notifications ─────────────────────────────────────────────────────────
exports.getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ user: req.user.id, read: false })
      .populate('request')
      .sort({ createdAt: -1 });

    res.json(notifications);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

exports.markNotificationRead = async (req, res) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) return res.status(404).json({ message: 'Notification not found' });

    notification.read = true;
    await notification.save();

    res.json({ message: 'Notification marked as read' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};