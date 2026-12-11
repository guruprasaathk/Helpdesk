const axios = require('axios');
const KnowledgeChunk = require('../models/KnowledgeChunk');
const { getConfig } = require('../config/env');
const { cosineSimilarity, keywordOverlapScore } = require('../utils/similarity');

async function upsertChunks({ documentId, documentName, chunks }) {
  const cfg = getConfig();
  const provider = cfg.vectorDb.effectiveProvider;

  const docsToSave = chunks.map((chunk, idx) => ({
    documentId,
    documentName,
    chunkIndex: idx,
    content: chunk.content,
    embedding: chunk.embedding,
    vectorProvider: provider,
  }));

  const savedChunks = await KnowledgeChunk.insertMany(docsToSave);

  if (provider === 'pinecone') {
    const vectors = savedChunks.map((item) => ({
      id: String(item._id),
      values: item.embedding,
      metadata: {
        documentId: String(documentId),
        documentName,
        chunkIndex: item.chunkIndex,
        content: item.content,
      },
    }));

    await axios.post(
      `${cfg.vectorDb.pineconeIndexHost.replace(/\/$/, '')}/vectors/upsert`,
      {
        vectors,
        namespace: cfg.vectorDb.pineconeNamespace,
      },
      {
        headers: {
          'Api-Key': cfg.vectorDb.pineconeApiKey,
          'Content-Type': 'application/json',
        },
        timeout: 20000,
      }
    );
  } else if (provider === 'chroma') {
    const baseUrl = cfg.vectorDb.chromaUrl.replace(/\/$/, '');
    const collection = cfg.vectorDb.chromaCollection;
    const colRes = await axios.post(
      `${baseUrl}/api/v1/collections`,
      { name: collection, get_or_create: true },
      { timeout: 10000 }
    );
    const collectionId = colRes.data?.id;
    if (collectionId) {
      await axios.post(
        `${baseUrl}/api/v1/collections/${collectionId}/add`,
        {
          ids: savedChunks.map((c) => String(c._id)),
          embeddings: savedChunks.map((c) => c.embedding),
          documents: savedChunks.map((c) => c.content),
          metadatas: savedChunks.map((c) => ({
            documentId: String(documentId),
            documentName,
            chunkIndex: c.chunkIndex,
          })),
        },
        { timeout: 15000 }
      );
    }
  }

  return savedChunks;
}

async function querySimilarChunks({ queryText, queryEmbedding, topK = 4 }) {
  const cfg = getConfig();
  const provider = cfg.vectorDb.effectiveProvider;

  if (provider === 'pinecone') {
    const { data } = await axios.post(
      `${cfg.vectorDb.pineconeIndexHost.replace(/\/$/, '')}/query`,
      {
        namespace: cfg.vectorDb.pineconeNamespace,
        vector: queryEmbedding,
        topK,
        includeMetadata: true,
      },
      {
        headers: {
          'Api-Key': cfg.vectorDb.pineconeApiKey,
          'Content-Type': 'application/json',
        },
        timeout: 15000,
      }
    );

    return (data?.matches || []).map((match) => ({
      chunkId: match.id,
      documentId: match.metadata?.documentId,
      documentName: match.metadata?.documentName || 'Knowledge Guide',
      chunkIndex: match.metadata?.chunkIndex ?? 0,
      content: match.metadata?.content || '',
      score: Number((match.score || 0).toFixed(4)),
    }));
  }

  if (provider === 'chroma') {
    const baseUrl = cfg.vectorDb.chromaUrl.replace(/\/$/, '');
    const colRes = await axios.get(
      `${baseUrl}/api/v1/collections/${cfg.vectorDb.chromaCollection}`,
      { timeout: 10000 }
    );
    const collectionId = colRes.data?.id;
    if (collectionId) {
      const { data } = await axios.post(
        `${baseUrl}/api/v1/collections/${collectionId}/query`,
        {
          query_embeddings: [queryEmbedding],
          n_results: topK,
        },
        { timeout: 15000 }
      );
      const ids = data?.ids?.[0] || [];
      const docs = data?.documents?.[0] || [];
      const metas = data?.metadatas?.[0] || [];
      const distances = data?.distances?.[0] || [];
      return ids.map((id, i) => ({
        chunkId: id,
        documentId: metas[i]?.documentId,
        documentName: metas[i]?.documentName || 'Knowledge Guide',
        chunkIndex: metas[i]?.chunkIndex ?? 0,
        content: docs[i] || '',
        score: Number(Math.max(0, 1 - (distances[i] ?? 1)).toFixed(4)),
      }));
    }
  }

  // Default: MongoDB vector + lexical hybrid search
  const allChunks = await KnowledgeChunk.find().lean();
  if (allChunks.length === 0) return [];

  const scored = allChunks.map((chunk) => {
    const vecScore = cosineSimilarity(queryEmbedding, chunk.embedding);
    const lexScore = keywordOverlapScore(queryText, chunk.content);
    const combined = 0.6 * vecScore + 0.4 * lexScore;
    return {
      chunkId: String(chunk._id),
      documentId: String(chunk.documentId),
      documentName: chunk.documentName,
      chunkIndex: chunk.chunkIndex,
      content: chunk.content,
      score: Number(combined.toFixed(4)),
    };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}

async function deleteDocumentVectors(documentId) {
  const cfg = getConfig();
  const provider = cfg.vectorDb.effectiveProvider;
  const chunks = await KnowledgeChunk.find({ documentId }).select('_id').lean();
  const ids = chunks.map((c) => String(c._id));

  if (provider === 'pinecone' && ids.length > 0) {
    await axios.post(
      `${cfg.vectorDb.pineconeIndexHost.replace(/\/$/, '')}/vectors/delete`,
      {
        ids,
        namespace: cfg.vectorDb.pineconeNamespace,
      },
      {
        headers: {
          'Api-Key': cfg.vectorDb.pineconeApiKey,
          'Content-Type': 'application/json',
        },
        timeout: 15000,
      }
    );
  } else if (provider === 'chroma' && ids.length > 0) {
    const baseUrl = cfg.vectorDb.chromaUrl.replace(/\/$/, '');
    const colRes = await axios.get(
      `${baseUrl}/api/v1/collections/${cfg.vectorDb.chromaCollection}`,
      { timeout: 10000 }
    );
    if (colRes.data?.id) {
      await axios.post(
        `${baseUrl}/api/v1/collections/${colRes.data.id}/delete`,
        { ids },
        { timeout: 10000 }
      );
    }
  }

  await KnowledgeChunk.deleteMany({ documentId });
}

module.exports = {
  upsertChunks,
  querySimilarChunks,
  deleteDocumentVectors,
};
