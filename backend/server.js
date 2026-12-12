const express = require('express');
const cors = require('cors');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { validateConfigOnStartup } = require('./config/env');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');

const authRoutes = require('./routes/authRoutes');
const ticketRoutes = require('./routes/ticketRoutes');
const staffRoutes = require('./routes/staffRoutes');
const aiRoutes = require('./routes/aiRoutes');
const knowledgeRoutes = require('./routes/knowledgeRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

function createApp(cfg) {
  const app = express();

  const allowedOrigins = (cfg.clientUrl || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        const normalizedOrigin = origin ? origin.replace(/\/+$/, '') : '';
        if (!origin || allowedOrigins.includes(normalizedOrigin) || cfg.nodeEnv !== 'production') {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.use('/uploads', express.static(path.resolve(__dirname, 'uploads')));

  app.get('/', (req, res) => {
    res.json({
      status: 'ok',
      message: 'IT Helpdesk Assistant API is running',
      health: '/api/health',
    });
  });

  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'IT Helpdesk Assistant API',
      dbHost: mongoose.connection.host || 'disconnected',
      dbName: mongoose.connection.name || '',
      aiMode: cfg.ai.isMockMode ? 'mock' : 'live',
      aiProvider: cfg.ai.effectiveProvider,
      vectorStore: cfg.vectorDb.effectiveProvider,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/tickets', ticketRoutes);
  app.use('/api/staff', staffRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/knowledge', knowledgeRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/notifications', notificationRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

async function startServer() {
  const cfg = validateConfigOnStartup();
  await connectDB(cfg.mongoUri);
  const app = createApp(cfg);

  app.listen(cfg.port, () => {
    console.log(`[Server] Running on http://localhost:${cfg.port} (${cfg.nodeEnv})`);
    console.log(
      `[AI] Mode: ${cfg.ai.isMockMode ? 'MOCK/DEMO' : 'LIVE'} | Provider: ${cfg.ai.effectiveProvider} | VectorDB: ${cfg.vectorDb.effectiveProvider}`
    );
  });
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error('[Startup Error]', error.message);
    process.exit(1);
  });
}

module.exports = { createApp, startServer };
