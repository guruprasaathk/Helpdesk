const Ticket = require('../models/Ticket');
const TicketActivity = require('../models/TicketActivity');
const KnowledgeDocument = require('../models/KnowledgeDocument');
const User = require('../models/User');

async function getDashboardStats(req, res, next) {
  try {
    const ticketFilter = {};
    if (req.user.role === 'employee') {
      ticketFilter.createdBy = req.user._id;
    } else if (req.user.role === 'staff') {
      ticketFilter.$or = [{ assignedTo: req.user._id }, { createdBy: req.user._id }];
    }

    const tickets = await Ticket.find(ticketFilter)
      .select('ticketId title status priority category createdAt updatedAt')
      .lean();

    const counts = {
      total: tickets.length,
      open: 0,
      assigned: 0,
      inProgress: 0,
      pending: 0,
      resolved: 0,
      closed: 0,
    };

    const byPriority = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    const byCategory = {};

    for (const t of tickets) {
      if (t.status === 'Open') counts.open += 1;
      else if (t.status === 'Assigned') counts.assigned += 1;
      else if (t.status === 'In Progress') counts.inProgress += 1;
      else if (t.status === 'Pending') counts.pending += 1;
      else if (t.status === 'Resolved') counts.resolved += 1;
      else if (t.status === 'Closed') counts.closed += 1;

      if (byPriority[t.priority] !== undefined) byPriority[t.priority] += 1;
      byCategory[t.category] = (byCategory[t.category] || 0) + 1;
    }

    const ticketIds = tickets.map((t) => t._id);
    const activityFilter = req.user.role === 'admin' ? {} : { ticketId: { $in: ticketIds } };

    const recentActivities = await TicketActivity.find(activityFilter)
      .populate('performedBy', 'name role')
      .populate('ticketId', 'ticketId title status')
      .sort({ timestamp: -1 })
      .limit(10)
      .lean();

    const knowledgeCount = await KnowledgeDocument.countDocuments({ processingStatus: 'completed' });
    const staffCount =
      req.user.role === 'admin' ? await User.countDocuments({ role: 'staff', isActive: true }) : undefined;

    res.json({
      counts,
      byPriority,
      byCategory,
      recentActivities,
      knowledgeCount,
      staffCount,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getDashboardStats,
};
