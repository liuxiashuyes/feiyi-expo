/**
 * 同步讲解文章的字幕时间轴到「展厅主持人播报」新旁白（25.875s / 5 句）
 * 用法：node server/scripts/sync_guide_subtitle.js
 */
const db = require('../config/db');

const SLUG = 'guide-yizhen-yixian';

const SUBTITLE = [
  { start: 0.45, end: 4.24, text: '欢迎来到拾遗广绣数字馆，我是阿绣。' },
  { start: 5.62, end: 8.8, text: '我身后的绣片，是广绣的样子。' },
  { start: 10.78, end: 14.46, text: '孔雀尾羽的光泽，靠丝线的反光角度。' },
  { start: 15.95, end: 20.71, text: '钉、垫、拼、缀、铺，一种针法一道光。' },
  { start: 21.12, end: 24.74, text: '慢慢看，一根丝线也能留住岭南的光。' },
];

(async () => {
  try {
    const before = await db('articles').where({ slug: SLUG }).first('id', 'title', 'summary');
    if (!before) {
      console.error(`未找到 slug=${SLUG} 的文章，请确认种子数据已导入`);
      process.exit(1);
    }

    const n = await db('articles').where({ slug: SLUG }).update({
      summary: '半分钟，跟阿绣走一遍广绣展厅，看丝线如何留住光。',
      subtitle_json: JSON.stringify(SUBTITLE),
      updated_at: db.fn.now(),
    });

    const after = await db('articles').where({ slug: SLUG }).first('title', 'summary', 'subtitle_json');
    console.log('影响行数:', n);
    console.log('标题:', after.title);
    console.log('摘要:', after.summary);
    console.log('字幕条数:', JSON.parse(after.subtitle_json).length);
    console.log('末句结束:', JSON.parse(after.subtitle_json).slice(-1)[0].end, 's');
  } catch (e) {
    console.error('更新失败:', e.message);
    process.exitCode = 1;
  } finally {
    await db.destroy();
  }
})();
