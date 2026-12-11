const path = require('path');
const KnowledgeDocument = require('../models/KnowledgeDocument');
const { processKnowledgeDocument, removeKnowledgeDocument } = require('../services/knowledgeService');

async function uploadKnowledgeDocument(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Please attach a .pdf or .txt file to upload' });
    }

    const ext = path.extname(req.file.originalname).toLowerCase().replace('.', '');
    const documentName = (req.body.documentName || req.file.originalname).trim();
    const category = (req.body.category || 'General').trim();

    const doc = await KnowledgeDocument.create({
      documentName,
      fileType: ext,
      filePath: req.file.path,
      fileSize: req.file.size,
      category,
      uploadedBy: req.user._id,
      processingStatus: 'pending',
    });

    try {
      await processKnowledgeDocument(doc);
    } catch (processingError) {
      // Return 422 if extraction/processing fails, while keeping failed status record visible
      const populatedFailed = await KnowledgeDocument.findById(doc._id).populate(
        'uploadedBy',
        'name email'
      );
      return res.status(422).json({
        message: processingError.message,
        document: populatedFailed,
      });
    }

    const populated = await KnowledgeDocument.findById(doc._id).populate('uploadedBy', 'name email');
    res.status(201).json({ document: populated });
  } catch (error) {
    next(error);
  }
}

async function getKnowledgeDocuments(req, res, next) {
  try {
    const documents = await KnowledgeDocument.find()
      .populate('uploadedBy', 'name email role')
      .sort({ uploadDate: -1 });
    res.json({ documents });
  } catch (error) {
    next(error);
  }
}

async function deleteKnowledgeDocument(req, res, next) {
  try {
    const doc = await KnowledgeDocument.findById(req.params.id);
    if (!doc) {
      return res.status(404).json({ message: 'Knowledge document not found' });
    }

    await removeKnowledgeDocument(doc);
    res.json({ message: `Knowledge document "${doc.documentName}" deleted` });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  uploadKnowledgeDocument,
  getKnowledgeDocuments,
  deleteKnowledgeDocument,
};
