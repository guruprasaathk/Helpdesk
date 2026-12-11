const express = require('express');
const { getAiStatus, chatWithAssistant } = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/config', getAiStatus);
router.post('/chat', chatWithAssistant);
router.post('/troubleshoot', chatWithAssistant);

module.exports = router;
