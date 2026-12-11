const Ticket = require('../models/Ticket');
const TicketActivity = require('../models/TicketActivity');
const User = require('../models/User');
const { notifyAdmins, notifyUser } = require('../services/notificationService');

async function logActivity({ ticketId, action, description, performedBy }) {
  return TicketActivity.create({
    ticketId,
    action,
    description,
    performedBy,
  });
}

function canViewTicket(user, ticket) {
  if (user.role === 'admin') return true;
  if (user.role === 'staff') {
    const assignedId = ticket.assignedTo?._id || ticket.assignedTo;
    const creatorId = ticket.createdBy?._id || ticket.createdBy;
    return (
      !assignedId ||
      String(assignedId) === String(user._id) ||
      String(creatorId) === String(user._id)
    );
  }
  const creatorId = ticket.createdBy?._id || ticket.createdBy;
  return String(creatorId) === String(user._id);
}

async function createTicket(req, res, next) {
  try {
    const { title, description, category, priority, department, location, contactPhone } = req.body;

    if (!title || !description) {
      return res.status(400).json({ message: 'Ticket title and problem description are required' });
    }

    const attachment = req.file
      ? {
          originalName: req.file.originalname,
          filename: req.file.filename,
          path: `/uploads/tickets/${req.file.filename}`,
          mimeType: req.file.mimetype,
          size: req.file.size,
        }
      : undefined;

    const ticket = await Ticket.create({
      title: title.trim(),
      description: description.trim(),
      category: category || 'Other',
      priority: priority || 'Medium',
      status: 'Open',
      createdBy: req.user._id,
      employeeDetails: {
        department: department || req.user.department || '',
        location: location || '',
        contactPhone: contactPhone || '',
      },
      attachment,
    });

    await logActivity({
      ticketId: ticket._id,
      action: 'CREATED',
      description: `Ticket ${ticket.ticketId} created with priority ${ticket.priority}`,
      performedBy: req.user._id,
    });

    await notifyAdmins({
      ticketId: ticket._id,
      message: `New ${ticket.priority} ticket ${ticket.ticketId}: "${ticket.title}" submitted by ${req.user.name}.`,
      type: 'ticket_created',
      excludeUserId: req.user._id,
    });

    const populated = await Ticket.findById(ticket._id)
      .populate('createdBy', 'name email role department')
      .populate('assignedTo', 'name email role department');

    res.status(201).json({ ticket: populated });
  } catch (error) {
    next(error);
  }
}

async function getTickets(req, res, next) {
  try {
    const { search, status, priority, category, scope } = req.query;
    const filter = {};

    if (req.user.role === 'employee') {
      filter.createdBy = req.user._id;
    } else if (req.user.role === 'staff') {
      if (scope === 'mine') {
        filter.assignedTo = req.user._id;
      } else {
        filter.$or = [{ assignedTo: req.user._id }, { assignedTo: null }, { createdBy: req.user._id }];
      }
    }

    if (status && status !== 'All') {
      filter.status = status;
    }
    if (priority && priority !== 'All') {
      filter.priority = priority;
    }
    if (category && category !== 'All') {
      filter.category = category;
    }
    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      const searchCond = [{ title: regex }, { description: regex }, { ticketId: regex }];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchCond }];
        delete filter.$or;
      } else {
        filter.$or = searchCond;
      }
    }

    const tickets = await Ticket.find(filter)
      .populate('createdBy', 'name email role department')
      .populate('assignedTo', 'name email role department')
      .sort({ updatedAt: -1 });

    res.json({ tickets });
  } catch (error) {
    next(error);
  }
}

async function getTicketById(req, res, next) {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate('createdBy', 'name email role department')
      .populate('assignedTo', 'name email role department')
      .populate('notes.addedBy', 'name email role');

    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    if (!canViewTicket(req.user, ticket)) {
      return res.status(403).json({ message: 'You do not have permission to view this ticket' });
    }

    const activities = await TicketActivity.find({ ticketId: ticket._id })
      .populate('performedBy', 'name email role')
      .sort({ timestamp: -1 });

    res.json({ ticket, activities });
  } catch (error) {
    next(error);
  }
}

async function updateTicket(req, res, next) {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    const isOwner = String(ticket.createdBy) === String(req.user._id);
    const isAssignedStaff = ticket.assignedTo && String(ticket.assignedTo) === String(req.user._id);

    if (req.user.role !== 'admin' && !isOwner && !isAssignedStaff) {
      return res.status(403).json({ message: 'Not authorized to edit this ticket' });
    }

    const { title, description, category, priority, resolution } = req.body;

    if (title !== undefined) ticket.title = title.trim();
    if (description !== undefined) ticket.description = description.trim();
    if (category !== undefined) ticket.category = category;
    if (priority !== undefined) ticket.priority = priority;
    if (resolution !== undefined && (req.user.role === 'admin' || req.user.role === 'staff')) {
      ticket.resolution = resolution.trim();
    }

    await ticket.save();

    await logActivity({
      ticketId: ticket._id,
      action: 'UPDATED',
      description: `Ticket details updated by ${req.user.name}`,
      performedBy: req.user._id,
    });

    const updated = await Ticket.findById(ticket._id)
      .populate('createdBy', 'name email role department')
      .populate('assignedTo', 'name email role department');

    res.json({ ticket: updated });
  } catch (error) {
    next(error);
  }
}

async function deleteTicket(req, res, next) {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    const isOwner = String(ticket.createdBy) === String(req.user._id);
    if (req.user.role !== 'admin' && !(isOwner && ticket.status === 'Open')) {
      return res.status(403).json({
        message: 'Only admins can delete tickets, or employees may delete their own Open tickets',
      });
    }

    await TicketActivity.deleteMany({ ticketId: ticket._id });
    await Ticket.deleteOne({ _id: ticket._id });

    res.json({ message: `Ticket ${ticket.ticketId} deleted successfully` });
  } catch (error) {
    next(error);
  }
}

async function assignTicket(req, res, next) {
  try {
    const { staffId } = req.body;
    if (!staffId) {
      return res.status(400).json({ message: 'staffId is required' });
    }

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    const staffUser = await User.findById(staffId);
    if (!staffUser || !['staff', 'admin'].includes(staffUser.role)) {
      return res.status(400).json({ message: 'Target user must be an active IT Support Staff or Admin' });
    }

    // Staff can accept unassigned tickets themselves; admins can assign any staff.
    if (req.user.role === 'staff' && String(staffId) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Staff members can only accept/assign tickets to themselves' });
    }

    ticket.assignedTo = staffUser._id;
    if (ticket.status === 'Open') {
      ticket.status = 'Assigned';
    }
    await ticket.save();

    await logActivity({
      ticketId: ticket._id,
      action: 'ASSIGNED',
      description: `Ticket assigned to ${staffUser.name} by ${req.user.name}`,
      performedBy: req.user._id,
    });

    await notifyUser({
      userId: staffUser._id,
      ticketId: ticket._id,
      message: `Ticket ${ticket.ticketId} ("${ticket.title}") has been assigned to you.`,
      type: 'ticket_assigned',
    });

    if (String(ticket.createdBy) !== String(staffUser._id)) {
      await notifyUser({
        userId: ticket.createdBy,
        ticketId: ticket._id,
        message: `Your ticket ${ticket.ticketId} has been assigned to ${staffUser.name}.`,
        type: 'ticket_assigned',
      });
    }

    const populated = await Ticket.findById(ticket._id)
      .populate('createdBy', 'name email role department')
      .populate('assignedTo', 'name email role department');

    res.json({ ticket: populated });
  } catch (error) {
    next(error);
  }
}

async function updateTicketStatus(req, res, next) {
  try {
    const { status, resolution, note } = req.body;
    const allowedStatuses = ['Open', 'Assigned', 'In Progress', 'Pending', 'Resolved', 'Closed'];

    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({ message: 'Valid ticket status is required' });
    }

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    const isAssignedStaff = ticket.assignedTo && String(ticket.assignedTo) === String(req.user._id);
    if (req.user.role === 'employee') {
      return res.status(403).json({ message: 'Employees cannot change ticket workflow status' });
    }
    if (req.user.role === 'staff' && ticket.assignedTo && !isAssignedStaff) {
      return res.status(403).json({ message: 'Only assigned staff or an admin can update this ticket status' });
    }

    const prevStatus = ticket.status;
    ticket.status = status;

    if (req.user.role === 'staff' && !ticket.assignedTo) {
      ticket.assignedTo = req.user._id;
    }

    if (resolution !== undefined) {
      ticket.resolution = resolution.trim();
    }
    if (status === 'Resolved' || status === 'Closed') {
      ticket.resolvedAt = ticket.resolvedAt || new Date();
    }
    if (note && note.trim()) {
      ticket.notes.push({
        note: note.trim(),
        addedBy: req.user._id,
      });
    }

    await ticket.save();

    await logActivity({
      ticketId: ticket._id,
      action: status === 'Resolved' ? 'RESOLVED' : 'STATUS_UPDATED',
      description: `Status changed from ${prevStatus} to ${status} by ${req.user.name}${
        resolution ? ` — Resolution: ${resolution.trim()}` : ''
      }`,
      performedBy: req.user._id,
    });

    await notifyUser({
      userId: ticket.createdBy,
      ticketId: ticket._id,
      message: `Ticket ${ticket.ticketId} status updated to ${status}.`,
      type: status === 'Resolved' ? 'ticket_resolved' : 'status_changed',
    });

    const populated = await Ticket.findById(ticket._id)
      .populate('createdBy', 'name email role department')
      .populate('assignedTo', 'name email role department')
      .populate('notes.addedBy', 'name email role');

    res.json({ ticket: populated });
  } catch (error) {
    next(error);
  }
}

async function addTicketNote(req, res, next) {
  try {
    const { note } = req.body;
    if (!note || !note.trim()) {
      return res.status(400).json({ message: 'Note text is required' });
    }

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    if (!canViewTicket(req.user, ticket)) {
      return res.status(403).json({ message: 'Not authorized to comment on this ticket' });
    }

    ticket.notes.push({
      note: note.trim(),
      addedBy: req.user._id,
    });
    await ticket.save();

    await logActivity({
      ticketId: ticket._id,
      action: 'NOTE_ADDED',
      description: `${req.user.name} added a troubleshooting note`,
      performedBy: req.user._id,
    });

    const populated = await Ticket.findById(ticket._id)
      .populate('createdBy', 'name email role department')
      .populate('assignedTo', 'name email role department')
      .populate('notes.addedBy', 'name email role');

    res.json({ ticket: populated });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createTicket,
  getTickets,
  getTicketById,
  updateTicket,
  deleteTicket,
  assignTicket,
  updateTicketStatus,
  addTicketNote,
};
