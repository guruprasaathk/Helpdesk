const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const VALID_AI_PROVIDERS = ['mock', 'gemini', 'openai', 'groq'];
const VALID_EMBEDDING_PROVIDERS = ['mock', 'gemini', 'openai'];
const VALID_VECTOR_PROVIDERS = ['mongodb', 'pinecone', 'chroma'];

function getConfig() {
  const aiProvider = (process.env.AI_PROVIDER || 'mock').toLowerCase();
  const embeddingProvider = (process.env.EMBEDDING_PROVIDER || 'mock').toLowerCase();
  const vectorDbProvider = (process.env.VECTOR_DB_PROVIDER || 'mongodb').toLowerCase();

  const resolvedAiProvider = VALID_AI_PROVIDERS.includes(aiProvider) ? aiProvider : 'mock';
  const resolvedEmbeddingProvider = VALID_EMBEDDING_PROVIDERS.includes(embeddingProvider)
    ? embeddingProvider
    : 'mock';
  const resolvedVectorProvider = VALID_VECTOR_PROVIDERS.includes(vectorDbProvider)
    ? vectorDbProvider
    : 'mongodb';

  const hasAiKey =
    (resolvedAiProvider === 'gemini' && Boolean(process.env.GEMINI_API_KEY)) ||
    (resolvedAiProvider === 'openai' && Boolean(process.env.OPENAI_API_KEY)) ||
    (resolvedAiProvider === 'groq' && Boolean(process.env.GROQ_API_KEY));

  const hasEmbeddingKey =
    (resolvedEmbeddingProvider === 'gemini' && Boolean(process.env.GEMINI_API_KEY)) ||
    (resolvedEmbeddingProvider === 'openai' && Boolean(process.env.OPENAI_API_KEY));

  const effectiveAiMode = resolvedAiProvider !== 'mock' && hasAiKey ? resolvedAiProvider : 'mock';
  const effectiveEmbeddingMode =
    resolvedEmbeddingProvider !== 'mock' && hasEmbeddingKey ? resolvedEmbeddingProvider : 'mock';

  const isPineconeReady =
    resolvedVectorProvider === 'pinecone' &&
    Boolean(process.env.PINECONE_API_KEY) &&
    Boolean(process.env.PINECONE_INDEX_HOST);

  const effectiveVectorStore =
    resolvedVectorProvider === 'pinecone' && !isPineconeReady
      ? 'mongodb'
      : resolvedVectorProvider;

  return {
    port: Number(process.env.PORT) || 5000,
    nodeEnv: process.env.NODE_ENV || 'development',
    clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
    mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/it_helpdesk',
    jwtSecret: process.env.JWT_SECRET || 'dev_only_fallback_secret_change_in_env',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    ai: {
      configuredProvider: resolvedAiProvider,
      effectiveProvider: effectiveAiMode,
      isMockMode: effectiveAiMode === 'mock',
      model: process.env.AI_MODEL || defaultModelForProvider(effectiveAiMode),
      geminiApiKey: process.env.GEMINI_API_KEY || '',
      openaiApiKey: process.env.OPENAI_API_KEY || '',
      groqApiKey: process.env.GROQ_API_KEY || '',
    },
    embedding: {
      configuredProvider: resolvedEmbeddingProvider,
      effectiveProvider: effectiveEmbeddingMode,
      isMockMode: effectiveEmbeddingMode === 'mock',
      model:
        process.env.EMBEDDING_MODEL ||
        (effectiveEmbeddingMode === 'openai' ? 'text-embedding-3-small' : 'text-embedding-004'),
    },
    vectorDb: {
      configuredProvider: resolvedVectorProvider,
      effectiveProvider: effectiveVectorStore,
      pineconeApiKey: process.env.PINECONE_API_KEY || '',
      pineconeIndexHost: process.env.PINECONE_INDEX_HOST || '',
      pineconeNamespace: process.env.PINECONE_NAMESPACE || 'it-helpdesk',
      chromaUrl: process.env.CHROMA_URL || 'http://localhost:8000',
      chromaCollection: process.env.CHROMA_COLLECTION || 'it_helpdesk_kb',
    },
  };
}

function defaultModelForProvider(provider) {
  switch (provider) {
    case 'gemini':
      return 'gemini-2.5-flash';
    case 'openai':
      return 'gpt-4o-mini';
    case 'groq':
      return 'llama-3.3-70b-versatile';
    default:
      return 'mock-rag-assistant';
  }
}

function validateConfigOnStartup() {
  const cfg = getConfig();
  if (!process.env.JWT_SECRET) {
    console.warn('[Config] JWT_SECRET is not set in .env; using development fallback secret.');
  }
  if (cfg.ai.configuredProvider !== 'mock' && cfg.ai.isMockMode) {
    console.warn(
      `[Config] AI_PROVIDER="${cfg.ai.configuredProvider}" requested, but API key is missing. Falling back to Mock/Demo AI mode.`
    );
  }
  if (cfg.embedding.configuredProvider !== 'mock' && cfg.embedding.isMockMode) {
    console.warn(
      `[Config] EMBEDDING_PROVIDER="${cfg.embedding.configuredProvider}" requested, but API key is missing. Falling back to Mock/Demo embeddings.`
    );
  }
  if (cfg.vectorDb.configuredProvider === 'pinecone' && cfg.vectorDb.effectiveProvider !== 'pinecone') {
    console.warn(
      '[Config] VECTOR_DB_PROVIDER="pinecone" requested, but PINECONE_API_KEY/PINECONE_INDEX_HOST missing. Falling back to MongoDB vector store.'
    );
  }
  return cfg;
}

module.exports = {
  getConfig,
  validateConfigOnStartup,
};
