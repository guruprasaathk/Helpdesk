const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema(
  {
    note: {
      type: String,
      required: true,
      trim: true,
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const ticketSchema = new mongoose.Schema(
  {
    ticketId: {
      type: String,
      unique: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Ticket title is required'],
      trim: true,
      maxlength: 160,
    },
    description: {
      type: String,
      required: [true, 'Problem description is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: ['Network', 'Hardware', 'Software', 'Access & Auth', 'Printer', 'Email', 'Other'],
      default: 'Other',
    },
    priority: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: ['Open', 'Assigned', 'In Progress', 'Pending', 'Resolved', 'Closed'],
      default: 'Open',
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    employeeDetails: {
      department: { type: String, trim: true, default: '' },
      location: { type: String, trim: true, default: '' },
      contactPhone: { type: String, trim: true, default: '' },
    },
    attachment: {
      originalName: { type: String, default: '' },
      filename: { type: String, default: '' },
      path: { type: String, default: '' },
      mimeType: { type: String, default: '' },
      size: { type: Number, default: 0 },
    },
    resolution: {
      type: String,
      trim: true,
      default: '',
    },
    notes: [noteSchema],
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

ticketSchema.pre('save', async function generateTicketId(next) {
  if (this.ticketId) return next();
  const count = await mongoose.model('Ticket').countDocuments();
  const randomSuffix = Math.floor(100 + Math.random() * 900);
  this.ticketId = `TKT-${1000 + count + 1}-${randomSuffix}`;
  next();
});

module.exports = mongoose.model('Ticket', ticketSchema);
