/**
 * 重置数据库：回滚全部迁移 → 重新建表 → 重新灌种子数据。
 * 仅用于开发环境，生产禁止执行。
 */
const knexConfig = require('../knexfile');

(async () => {
  const knex = require('knex')(knexConfig);
  try {
    console.log('1/3 回滚迁移...');
    await knex.migrate.rollback({}, true);
    console.log('2/3 执行迁移...');
    const migrated = await knex.migrate.latest();
    const appliedList = Array.isArray(migrated) ? migrated[1] : migrated.migrations;
    console.log(`    已应用 ${Array.isArray(appliedList) ? appliedList.length : 0} 个迁移`);
    console.log('3/3 写入种子数据...');
    const seeded = await knex.seed.run();
    const seedList = Array.isArray(seeded) ? seeded : [];
    console.log(`    已执行 ${seedList.length} 个种子文件`);
    console.log('完成。');
  } catch (e) {
    console.error('重置失败：', e.message);
    process.exitCode = 1;
  } finally {
    await knex.destroy();
  }
})();
