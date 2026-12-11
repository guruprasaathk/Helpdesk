const { getConfig } = require('../config/env');
const { generateEmbedding } = require('./embeddingService');
const { querySimilarChunks } = require('./vectorStoreService');
const { generateTroubleshootingAnswer } = require('./llmService');

const RELEVANCE_THRESHOLD = 0.22;

async function troubleshootIssue(query) {
  const cleanQuery = String(query || '').trim();
  if (!cleanQuery) {
    throw new Error('Please describe your technical issue.');
  }

  const cfg = getConfig();
  const queryEmbedding = await generateEmbedding(cleanQuery);
  const candidates = await querySimilarChunks({
    queryText: cleanQuery,
    queryEmbedding,
    topK: 4,
  });

  const relevantChunks = candidates.filter((item) => item.score >= RELEVANCE_THRESHOLD);
  const answer = await generateTroubleshootingAnswer({
    query: cleanQuery,
    retrievedChunks: relevantChunks,
  });

  const referenceMap = new Map();
  for (const chunk of relevantChunks) {
    if (!referenceMap.has(chunk.documentName)) {
      referenceMap.set(chunk.documentName, {
        documentId: chunk.documentId,
        documentName: chunk.documentName,
        relevanceScore: chunk.score,
        excerpt:
          chunk.content.length > 220 ? `${chunk.content.slice(0, 220).trim()}...` : chunk.content,
      });
    }
  }

  return {
    query: cleanQuery,
    answer,
    references: Array.from(referenceMap.values()),
    hasRelevantGuide: relevantChunks.length > 0,
    askResolutionConfirmation: true,
    offerCreateTicket: true,
    mode: cfg.ai.isMockMode ? 'mock' : 'live',
    provider: cfg.ai.effectiveProvider,
    model: cfg.ai.model,
    embeddingProvider: cfg.embedding.effectiveProvider,
    vectorStore: cfg.vectorDb.effectiveProvider,
  };
}

module.exports = {
  troubleshootIssue,
};
