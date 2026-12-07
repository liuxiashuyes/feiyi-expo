/**
 * 初始表结构（10 张表）
 * 说明：枚举统一用 varchar 存储，取值约束在 service 层校验，
 * 以便 mysql 与 sqlite 双驱动共用同一份迁移。
 */
exports.up = async function up(knex) {
  const isMysql = /mysql/.test(knex.client.config.client);
  const ts = (t) => {
    t.timestamp('created_at').defaultTo(knex.fn.now());
    t.timestamp('updated_at').defaultTo(knex.fn.now());
    t.timestamp('deleted_at').nullable();
  };

  await knex.schema.createTable('users', (t) => {
    t.increments('id').primary();
    t.string('username', 50).notNullable().unique('uk_username');
    t.string('password_hash', 100).notNullable();
    t.string('display_name', 50).notNullable().defaultTo('');
    t.string('role', 20).notNullable().defaultTo('editor'); // admin | editor
    t.integer('status').notNullable().defaultTo(1); // 1 启用 / 0 停用
    ts(t);
  });

  await knex.schema.createTable('categories', (t) => {
    t.increments('id').primary();
    t.string('name', 50).notNullable();
    t.string('slug', 60).notNullable().unique('uk_category_slug');
    t.integer('sort').notNullable().defaultTo(0);
    ts(t);
  });

  await knex.schema.createTable('heritage_items', (t) => {
    t.increments('id').primary();
    t.integer('category_id').unsigned().nullable().references('id').inTable('categories').onDelete('SET NULL');
    t.string('name', 100).notNullable();
    t.string('slug', 80).notNullable().unique('uk_item_slug');
    t.string('alias', 100).nullable();
    t.string('level', 30).nullable(); // 国家级 / 省级
    t.string('code', 30).nullable(); // Ⅶ-20
    t.string('batch', 30).nullable(); // 第一批
    t.string('region', 60).nullable();
    t.text('summary').nullable();
    t.text('intro').nullable();
    t.string('cover_url', 255).nullable();
    t.string('status', 20).notNullable().defaultTo('draft'); // draft | published | archived
    t.integer('sort').notNullable().defaultTo(0);
    ts(t);
    t.index(['status', 'sort'], 'idx_item_status_sort');
    if (isMysql) t.index(['name'], 'idx_item_name');
  });

  await knex.schema.createTable('media_assets', (t) => {
    t.increments('id').primary();
    t.integer('item_id').unsigned().notNullable().references('id').inTable('heritage_items').onDelete('CASCADE');
    t.string('type', 20).notNullable().defaultTo('image'); // image | audio | video
    t.string('url', 255).notNullable();
    t.string('thumb_url', 255).nullable();
    t.integer('width').nullable();
    t.integer('height').nullable();
    t.string('caption', 200).nullable();
    t.boolean('ai_generated').notNullable().defaultTo(false);
    t.string('license_type', 30).notNullable().defaultTo('unknown'); // self | original | cc0 | authorized | ai | unknown
    t.string('license_note', 255).nullable();
    t.string('source_url', 255).nullable();
    t.integer('sort').notNullable().defaultTo(0);
    ts(t);
    t.index(['item_id', 'type'], 'idx_media_item_type');
    t.index(['license_type'], 'idx_media_license');
  });

  await knex.schema.createTable('timeline_events', (t) => {
    t.increments('id').primary();
    t.integer('item_id').unsigned().notNullable().references('id').inTable('heritage_items').onDelete('CASCADE');
    t.string('year_label', 40).notNullable(); // 唐 805
    t.integer('year_num').nullable(); // 排序用，可空
    t.string('title', 120).notNullable();
    t.text('content').nullable();
    t.string('image_url', 255).nullable();
    t.integer('sort').notNullable().defaultTo(0);
    ts(t);
    t.index(['item_id', 'year_num'], 'idx_timeline_item_year');
  });

  await knex.schema.createTable('craft_steps', (t) => {
    t.increments('id').primary();
    t.integer('item_id').unsigned().notNullable().references('id').inTable('heritage_items').onDelete('CASCADE');
    t.integer('step_no').notNullable();
    t.string('title', 80).notNullable();
    t.text('content').nullable();
    t.string('image_url', 255).nullable();
    ts(t);
    t.unique(['item_id', 'step_no'], { indexName: 'uk_craft_item_step' });
  });

  await knex.schema.createTable('inheritors', (t) => {
    t.increments('id').primary();
    t.integer('item_id').unsigned().notNullable().references('id').inTable('heritage_items').onDelete('CASCADE');
    t.string('name', 50).notNullable();
    t.string('gender', 10).nullable();
    t.integer('birth_year').nullable();
    t.string('level', 40).nullable();
    t.string('code', 30).nullable();
    t.text('intro').nullable();
    t.string('avatar_url', 255).nullable();
    t.integer('sort').notNullable().defaultTo(0);
    ts(t);
    t.index(['item_id'], 'idx_inheritor_item');
  });

  await knex.schema.createTable('articles', (t) => {
    t.increments('id').primary();
    t.integer('item_id').unsigned().nullable().references('id').inTable('heritage_items').onDelete('SET NULL');
    t.string('title', 150).notNullable();
    t.string('slug', 100).notNullable().unique('uk_article_slug');
    t.string('summary', 300).nullable();
    t.text('content').nullable();
    t.string('audio_url', 255).nullable();
    t.text('subtitle_json').nullable();
    t.string('type', 20).notNullable().defaultTo('article'); // article | guide
    t.string('status', 20).notNullable().defaultTo('draft'); // draft | published
    t.timestamp('published_at').nullable();
    ts(t);
    t.index(['type', 'status'], 'idx_article_type_status');
  });

  await knex.schema.createTable('messages', (t) => {
    t.increments('id').primary();
    t.string('nickname', 30).notNullable();
    t.string('content', 500).notNullable();
    t.string('contact', 100).nullable();
    t.string('status', 20).notNullable().defaultTo('pending'); // pending | approved | rejected
    t.string('ip_hash', 64).nullable();
    t.integer('audit_by').unsigned().nullable();
    t.timestamp('audited_at').nullable();
    ts(t);
    t.index(['status', 'created_at'], 'idx_message_status_created');
  });

  await knex.schema.createTable('audit_logs', (t) => {
    t.increments('id').primary();
    t.integer('user_id').unsigned().nullable();
    t.string('action', 50).notNullable();
    t.string('target_type', 40).nullable();
    t.integer('target_id').nullable();
    t.text('detail_json').nullable();
    t.string('ip', 45).nullable();
    t.timestamp('created_at').defaultTo(knex.fn.now());
    t.index(['user_id', 'created_at'], 'idx_audit_user_created');
  });
};

exports.down = async function down(knex) {
  const tables = [
    'audit_logs',
    'messages',
    'articles',
    'inheritors',
    'craft_steps',
    'timeline_events',
    'media_assets',
    'heritage_items',
    'categories',
    'users',
  ];
  for (const name of tables) {
    await knex.schema.dropTableIfExists(name);
  }
};
