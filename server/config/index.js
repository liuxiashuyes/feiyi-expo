require('dotenv').config();

const path = require('path');

const isMysql = (process.env.DB_CLIENT || 'mysql') === 'mysql';

const config = {
  env: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 3000),
  jwt: {
    secret: process.env.JWT_SECRET || 'feiyi-dev-secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '8h',
  },
  upload: {
    dir: path.resolve(__dirname, '..', process.env.UPLOAD_DIR || './uploads'),
    maxSize: Number(process.env.UPLOAD_MAX_SIZE || 5 * 1024 * 1024),
    allowedExt: ['.jpg', '.jpeg', '.png', '.webp', '.gif'],
    allowedMime: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  },
  publicBaseUrl: process.env.PUBLIC_BASE_URL || `http://localhost:${process.env.PORT || 3000}`,
  db: {
    client: isMysql ? 'mysql2' : 'better-sqlite3',
    connection: isMysql
      ? {
          host: process.env.DB_HOST || '127.0.0.1',
          port: Number(process.env.DB_PORT || 3306),
          user: process.env.DB_USER || 'feiyi',
          password: process.env.DB_PASSWORD || '',
          database: process.env.DB_NAME || 'feiyi_expo',
          charset: 'utf8mb4',
          timezone: process.env.DB_TIMEZONE || '+08:00',
          dateStrings: true,
          // MySQL 8 默认 caching_sha2_password；mysql2 3.16+ 默认禁止明文取 RSA 公钥，
          // 本地 127.0.0.1 走非 TLS 连接时必须显式放开，否则报
          // "Server requested authentication using caching_sha2_password"。
          // 若改为远程库，应改用 TLS（ssl）而非本开关。
          allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL !== 'false',
        }
      : { filename: path.resolve(__dirname, '..', process.env.SQLITE_FILE || './db/feiyi.sqlite3') },
    useNullAsDefault: !isMysql,
  },
};

module.exports = config;
