/**
 * 传承人补充「代表作」字段。
 * 依据《需求与设计说明书》F-14：传承人档案应含 姓名、批次、编号、简介、代表作、肖像。
 * 代表作单列一栏，避免与简介混写；批次仍由 level 承载（如「国家级代表性传承人（第五批）」）。
 */
exports.up = async function up(knex) {
  const has = await knex.schema.hasColumn('inheritors', 'works');
  if (has) return;
  await knex.schema.alterTable('inheritors', (t) => {
    // 不指定 after()，保持 mysql / sqlite 双驱动兼容
    t.string('works', 200).nullable();
  });
};

exports.down = async function down(knex) {
  const has = await knex.schema.hasColumn('inheritors', 'works');
  if (!has) return;
  await knex.schema.alterTable('inheritors', (t) => {
    t.dropColumn('works');
  });
};
