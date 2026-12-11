const fs = require('fs/promises');
const pdfParse = require('pdf-parse');
const KnowledgeDocument = require('../models/KnowledgeDocument');
const { chunkText } = require('../utils/textChunker');
const { generateEmbedding } = require('./embeddingService');
const { upsertChunks, deleteDocumentVectors } = require('./vectorStoreService');

async function extractTextFromFile(filePath, fileType) {
  if (fileType === 'txt') {
    return fs.readFile(filePath, 'utf-8');
  }
  if (fileType === 'pdf') {
    const buffer = await fs.readFile(filePath);
    const parsed = await pdfParse(buffer);
    return parsed.text || '';
  }
  throw new Error(`Unsupported file type: ${fileType}`);
}

async function processKnowledgeDocument(doc) {
  doc.processingStatus = 'processing';
  doc.errorMessage = '';
  await doc.save();

  try {
    const rawText = await extractTextFromFile(doc.filePath, doc.fileType);
    const textChunks = chunkText(rawText);

    if (textChunks.length === 0) {
      throw new Error('No readable text content could be extracted from this file.');
    }

    const embeddedChunks = [];
    for (const content of textChunks) {
      const embedding = await generateEmbedding(content);
      embeddedChunks.push({ content, embedding });
    }

    await upsertChunks({
      documentId: doc._id,
      documentName: doc.documentName,
      chunks: embeddedChunks,
    });

    doc.processingStatus = 'completed';
    doc.chunkCount = embeddedChunks.length;
    await doc.save();
    return doc;
  } catch (error) {
    doc.processingStatus = 'failed';
    doc.errorMessage = error.message || 'Failed to process knowledge document';
    await doc.save();
    throw error;
  }
}

async function removeKnowledgeDocument(doc) {
  await deleteDocumentVectors(doc._id);
  try {
    await fs.unlink(doc.filePath);
  } catch (err) {
    // Ignore if file was already removed from disk
  }
  await KnowledgeDocument.deleteOne({ _id: doc._id });
}

module.exports = {
  extractTextFromFile,
  processKnowledgeDocument,
  removeKnowledgeDocument,
};
