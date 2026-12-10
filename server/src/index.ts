import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { resolve } from 'node:path';
import cookieParser from 'cookie-parser';
import express from 'express';
import { Server } from 'socket.io';
import { db } from './db/index.js';
import { env, rootDir } from './env.js';
import { errorHandler } from './middleware/error.js';
import { optionalAuth } from './middleware/auth.js';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import aiRoutes from './routes/ai.js';
import billingRoutes from './routes/billing.js';
import bodyRoutes from './routes/body.js';
import chatRoutes from './routes/chat.js';
import checkinRoutes from './routes/checkins.js';
import coachRoutes from './routes/coach.js';
import nutritionRoutes from './routes/nutrition.js';
import planRoutes from './routes/plans.js';
import profileRoutes from './routes/profile.js';
import shareRoutes from './routes/share.js';
import siteRoutes from './routes/site.js';
import statsRoutes from './routes/stats.js';
import { initChat } from './sockets/chat.js';

const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(optionalAuth);

app.get('/api/health', (_req, res) => {
  db.prepare('SELECT 1').get();

  res.json({
    ok: true,
    data: {
      status: 'ok',
      env: env.NODE_ENV,
      db: 'ok',
      time: new Date().toISOString(),
    },
    error: null,
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/checkins', checkinRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/body-records', bodyRoutes);
app.use('/api/nutrition', nutritionRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/coach', coachRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/share', shareRoutes);
app.use('/api/site', siteRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({
    ok: false,
    data: null,
    error: { code: 'NOT_FOUND', message: '接口不存在' },
  });
});

const webDist = resolve(rootDir, 'web', 'dist');

if (existsSync(webDist)) {
  app.use(express.static(webDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
      next();
      return;
    }
    res.sendFile(resolve(webDist, 'index.html'));
  });
}

app.use(errorHandler);

function lanAddresses(port: number): string[] {
  const addresses: string[] = [];
  for (const entries of Object.values(networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (entry.family === 'IPv4' && !entry.internal) {
        addresses.push(`http://${entry.address}:${port}`);
      }
    }
  }
  return addresses;
}

const httpServer = createServer(app);
const io = new Server(httpServer, { path: '/socket.io' });

initChat(io);

httpServer.listen(env.PORT, '0.0.0.0', () => {
  console.log(`[server] 已启动，环境：${env.NODE_ENV}`);
  console.log(`[server] 本机访问：http://localhost:${env.PORT}`);
  for (const address of lanAddresses(env.PORT)) {
    console.log(`[server] 手机访问（同一 WiFi）：${address}`);
  }
});
