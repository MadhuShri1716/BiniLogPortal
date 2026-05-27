const User = require('../models/User');
const bcrypt = require('bcryptjs');

// ─── Get All Users ─────────────────────────────────────────────────────────
exports.getAllUsers = async (req, res) => {
  try {
    const { role, search, page = 1, limit = 20 } = req.query;
    let filter = {};
    if (role && role !== 'all') filter.role = role;
    if (search) {
      filter.$or = [
        { name:  { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    const pageNum  = parseInt(page,  10) || 1;
    const limitNum = parseInt(limit, 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const [total, users] = await Promise.all([
      User.countDocuments(filter),
      User.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(limitNum)
    ]);

    res.json({ total, currentPage: pageNum, totalPages: Math.ceil(total / limitNum) || 1, data: users });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// ─── Create Single User ────────────────────────────────────────────────────
exports.createUser = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: 'All fields are required' });
    }
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email already registered' });

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashed, role });
    const { password: _, ...userOut } = user.toObject();
    res.status(201).json(userOut);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// ─── Bulk Create Users from CSV ────────────────────────────────────────────
exports.bulkCreateUsers = async (req, res) => {
  try {
    const { users } = req.body; // array of { name, email, password, role }
    if (!Array.isArray(users) || users.length === 0) {
      return res.status(400).json({ message: 'No users provided' });
    }

    const results = { created: [], skipped: [], errors: [] };

    for (const u of users) {
      try {
        if (!u.name || !u.email || !u.password || !u.role) {
          results.errors.push({ email: u.email || '?', reason: 'Missing fields' });
          continue;
        }
        const exists = await User.findOne({ email: u.email });
        if (exists) {
          results.skipped.push(u.email);
          continue;
        }
        const hashed = await bcrypt.hash(u.password, 10);
        await User.create({ name: u.name, email: u.email, password: hashed, role: u.role });
        results.created.push(u.email);
      } catch (e) {
        results.errors.push({ email: u.email, reason: e.message });
      }
    }

    res.status(201).json(results);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// ─── Delete User ───────────────────────────────────────────────────────────
exports.deleteUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'layer3') return res.status(403).json({ message: 'Cannot delete admin' });
    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'User deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// ─── Update User Role ──────────────────────────────────────────────────────
exports.updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id, { role }, { new: true }
    ).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};