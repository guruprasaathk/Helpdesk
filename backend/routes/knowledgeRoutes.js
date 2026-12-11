const express = require('express');
const {
  uploadKnowledgeDocument,
  getKnowledgeDocuments,
  deleteKnowledgeDocument,
} = require('../controllers/knowledgeController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { knowledgeUpload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);

router.post('/upload', authorize('admin'), knowledgeUpload.single('file'), uploadKnowledgeDocument);
router.get('/', getKnowledgeDocuments);
router.delete('/:id', authorize('admin'), deleteKnowledgeDocument);

module.exports = router;
