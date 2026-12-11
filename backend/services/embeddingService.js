const axios = require('axios');
const { getConfig } = require('../config/env');
const { tokenize } = require('../utils/similarity');

const MOCK_VECTOR_DIM = 128;

function hashToken(str, seed = 0) {
  let h = 2166136261 ^ seed;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

function generateMockEmbedding(text) {
  const vec = new Array(MOCK_VECTOR_DIM).fill(0);
  const tokens = tokenize(text);

  if (tokens.length === 0) {
    vec[0] = 1;
    return vec;
  }

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    const idx1 = hashToken(token, 11) % MOCK_VECTOR_DIM;
    const idx2 = hashToken(token, 37) % MOCK_VECTOR_DIM;
    vec[idx1] += 1;
    vec[idx2] += 0.5;

    if (i < tokens.length - 1) {
      const bigram = `${token}_${tokens[i + 1]}`;
      const bIdx = hashToken(bigram, 73) % MOCK_VECTOR_DIM;
      vec[bIdx] += 1.25;
    }
  }

  let norm = 0;
  for (let i = 0; i < vec.length; i += 1) {
    norm += vec[i] * vec[i];
  }
  norm = Math.sqrt(norm) || 1;
  return vec.map((v) => Number((v / norm).toFixed(6)));
}

async function generateEmbedding(text) {
  const cfg = getConfig();
  const provider = cfg.embedding.effectiveProvider;

  if (provider === 'gemini') {
    const model = cfg.embedding.model || 'text-embedding-004';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:embedContent?key=${cfg.ai.geminiApiKey}`;
    const { data } = await axios.post(
      url,
      {
        model: `models/${model}`,
        content: { parts: [{ text }] },
      },
      { timeout: 15000 }
    );
    return data?.embedding?.values || generateMockEmbedding(text);
  }

  if (provider === 'openai') {
    const model = cfg.embedding.model || 'text-embedding-3-small';
    const { data } = await axios.post(
      'https://api.openai.com/v1/embeddings',
      { model, input: text },
      {
        headers: {
          Authorization: `Bearer ${cfg.ai.openaiApiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 15000,
      }
    );
    return data?.data?.[0]?.embedding || generateMockEmbedding(text);
  }

  return generateMockEmbedding(text);
}

module.exports = {
  generateEmbedding,
  generateMockEmbedding,
};
