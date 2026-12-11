const mongoose = require('mongoose');

const knowledgeDocumentSchema = new mongoose.Schema({
  documentName: {
    type: String,
    required: [true, 'Document name is required'],
    trim: true,
  },
  fileType: {
    type: String,
    enum: ['pdf', 'txt'],
    required: true,
  },
  filePath: {
    type: String,
    required: true,
  },
  fileSize: {
    type: Number,
    default: 0,
  },
  category: {
    type: String,
    trim: true,
    default: 'General',
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  uploadDate: {
    type: Date,
    default: Date.now,
  },
  processingStatus: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending',
  },
  chunkCount: {
    type: Number,
    default: 0,
  },
  errorMessage: {
    type: String,
    default: '',
  },
});

module.exports = mongoose.model('KnowledgeDocument', knowledgeDocumentSchema);
