const config = require('./config');

module.exports = {
  client: config.db.client,
  connection: config.db.connection,
  useNullAsDefault: config.db.useNullAsDefault,
  pool: { min: 0, max: 10 },
  migrations: { directory: './db/migrations', tableName: 'knex_migrations' },
  seeds: { directory: './db/seeds' },
};
