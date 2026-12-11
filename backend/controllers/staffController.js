const User = require('../models/User');
const Ticket = require('../models/Ticket');

async function getStaffList(req, res, next) {
  try {
    const staffMembers = await User.find({ role: { $in: ['staff', 'admin'] } })
      .select('-password')
      .sort({ createdAt: -1 })
      .lean();

    const ticketAgg = await Ticket.aggregate([
      { $match: { assignedTo: { $ne: null } } },
      {
        $group: {
          _id: '$assignedTo',
          totalAssigned: { $sum: 1 },
          activeCount: {
            $sum: {
              $cond: [{ $in: ['$status', ['Assigned', 'In Progress', 'Pending']] }, 1, 0],
            },
          },
          resolvedCount: {
            $sum: {
              $cond: [{ $in: ['$status', ['Resolved', 'Closed']] }, 1, 0],
            },
          },
        },
      },
    ]);

    const statsMap = new Map(ticketAgg.map((item) => [String(item._id), item]));

    const staff = staffMembers.map((member) => {
      const stats = statsMap.get(String(member._id)) || {
        totalAssigned: 0,
        activeCount: 0,
        resolvedCount: 0,
      };
      return {
        ...member,
        workload: {
          totalAssigned: stats.totalAssigned,
          activeCount: stats.activeCount,
          resolvedCount: stats.resolvedCount,
        },
      };
    });

    res.json({ staff });
  } catch (error) {
    next(error);
  }
}

async function createStaff(req, res, next) {
  try {
    const { name, email, password, department, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(400).json({ message: 'A user with this email already exists' });
    }

    const assignedRole = role === 'admin' ? 'admin' : 'staff';

    const staffUser = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: assignedRole,
      department: department ? department.trim() : 'IT Support',
    });

    res.status(201).json({
      staff: {
        _id: staffUser._id,
        name: staffUser.name,
        email: staffUser.email,
        role: staffUser.role,
        department: staffUser.department,
        isActive: staffUser.isActive,
        createdAt: staffUser.createdAt,
        workload: { totalAssigned: 0, activeCount: 0, resolvedCount: 0 },
      },
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getStaffList,
  createStaff,
};
