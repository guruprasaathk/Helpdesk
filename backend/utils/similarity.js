const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'my', 'i', 'me', 'to', 'of', 'in', 'on', 'at', 'for', 'with', 'and',
  'or', 'not', 'no', 'it', 'its', 'this', 'that', 'can', 'cannot', 'cant',
  'do', 'does', 'did', 'have', 'has', 'had', 'how', 'why', 'what', 'when',
]);

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

function cosineSimilarity(vecA, vecB) {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length === 0 || vecA.length !== vecB.length) {
    return 0;
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i += 1) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

function keywordOverlapScore(queryText, chunkText) {
  const queryTokens = tokenize(queryText);
  if (queryTokens.length === 0) return 0;

  const chunkLower = String(chunkText || '').toLowerCase();
  let hits = 0;
  for (const token of queryTokens) {
    if (chunkLower.includes(token)) {
      hits += 1;
    }
  }
  return hits / queryTokens.length;
}

module.exports = {
  tokenize,
  cosineSimilarity,
  keywordOverlapScore,
};
