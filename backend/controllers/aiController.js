const { getConfig } = require('../config/env');
const { troubleshootIssue } = require('../services/ragService');

async function getAiStatus(req, res) {
  const cfg = getConfig();
  res.json({
    mode: cfg.ai.isMockMode ? 'mock' : 'live',
    provider: cfg.ai.effectiveProvider,
    model: cfg.ai.model,
    embeddingProvider: cfg.embedding.effectiveProvider,
    vectorStore: cfg.vectorDb.effectiveProvider,
  });
}

async function chatWithAssistant(req, res, next) {
  try {
    const query = req.body.message || req.body.query;
    if (!query || !String(query).trim()) {
      return res.status(400).json({ message: 'Please enter a technical question or problem description' });
    }

    const result = await troubleshootIssue(query);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getAiStatus,
  chatWithAssistant,
};
