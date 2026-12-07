const knex = require('knex');
const config = require('./index');

const db = knex({
  client: config.db.client,
  connection: config.db.connection,
  useNullAsDefault: config.db.useNullAsDefault,
  pool: { min: 0, max: 10 },
});

module.exports = db;
