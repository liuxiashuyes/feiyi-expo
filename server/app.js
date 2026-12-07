const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');

const config = require('./config');
const routes = require('./routes');
const { globalLimiter } = require('./middlewares/rateLimit');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');
const db = require('./config/db');

const app = express();

app.disable('x-powered-by');

app.use((req, res, next) => {
  res.locals.requestId = crypto.randomBytes(4).toString('hex');
  res.setHeader('X-Request-Id', res.locals.requestId);
  next();
});

app.use(
  cors({
    origin: true,
    credentials: true,
    exposedHeaders: ['X-Request-Id'],
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

if (config.env !== 'test') {
  morgan.token('rid', (req, res) => res.locals.requestId || '-');
  app.use(morgan(':rid :method :url :status :response-time ms'));
}

app.use(globalLimiter);

app.use('/uploads', express.static(config.upload.dir, { maxAge: '7d', index: false }));
app.get('/health', async (req, res) => {
  try {
    await db.raw('select 1');
    res.json({ code: 0, message: 'ok', data: { db: 'up', env: config.env, client: config.db.client } });
  } catch (e) {
    res.status(503).json({ code: 50001, message: '数据库不可用', data: null });
  }
});

app.use('/api', routes);

/**
 * 生产部署：单端口同时托管两端产物
 *   移动端 H5  ->  /
 *   管理端 SPA ->  /admin
 * 前端未构建时自动跳过，不影响开发。
 */
const mobileDist = path.resolve(__dirname, '..', 'mobile', 'dist', 'build', 'h5');
const adminDist = path.resolve(__dirname, '..', 'admin', 'dist');

/**
 * history fallback：uni-app H5 使用 history 路由，直接刷新 /pages/timeline/index
 * 时磁盘上不存在该文件，必须回落到 index.html 交给前端路由，否则 404。
 * 只对「GET + 接受 HTML + 不带扩展名」的请求生效，静态资源与接口不受影响。
 */
function spaFallback(htmlFile) {
  return (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (!req.accepts('html')) return next();
    if (path.extname(req.path)) return next();
    res.sendFile(htmlFile);
  };
}

if (fs.existsSync(mobileDist)) {
  const mobileIndex = path.join(mobileDist, 'index.html');
  app.use(express.static(mobileDist, { index: 'index.html' }));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/') || req.path.startsWith('/admin')) {
      return next();
    }
    return spaFallback(mobileIndex)(req, res, next);
  });
}

if (fs.existsSync(adminDist)) {
  const adminIndex = path.join(adminDist, 'index.html');
  app.use('/admin', express.static(adminDist, { index: 'index.html' }));
  app.get('/admin/*', spaFallback(adminIndex));
}

app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(config.port, () => {
  // eslint-disable-next-line no-console
  console.log(`[feiyi-server] listening on http://localhost:${config.port} (db=${config.db.client})`);
});

process.on('SIGINT', () => {
  server.close(() => db.destroy().then(() => process.exit(0)));
});

module.exports = app;
