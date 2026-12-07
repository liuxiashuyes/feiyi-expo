/**
 * 将 AIGC 素材写入数据库（M5）
 * - 把图集的占位 SVG 换成 WebP 实图，补齐 AI 标识与授权字段
 * - 绑定讲解音频与逐句字幕
 * - 幂等：按 sort 就地更新，可重复执行；`npm run seed` 之后也可再跑一次
 * 运行：node scripts/apply-assets.js
 */
const fs = require('fs');
const path = require('path');
const db = require('../config/db');

const GUIDE = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', '..', 'assets', 'tts', 'guide.json'), 'utf8'));

const AI_NOTE = 'AIGC 生成（ImageGen，2026-12-05）；提示词见 docs/07-prompts.md P-01～P-06；图内已含「AI生成」水印，页面另加可见角标';

const MEDIA = [
  { file: 'peacock', caption: '孔雀牡丹会景', w: 1536, h: 1024, sort: 1 },
  {
    file: 'litchi',
    caption: '岭南红荔',
    w: 1300,
    h: 1024,
    sort: 2,
    extra: '（P-02 后期裁去右侧接缝，成片 1300×1024）',
  },
  { file: 'bird', caption: '花鸟绣 · 白鹇木棉', w: 1536, h: 1024, sort: 3 },
  { file: 'figure', caption: '人物绣 · 旗袍女子', w: 1024, h: 1536, sort: 4 },
  { file: 'detail', caption: '丝理细节 · 平绣针步', w: 1536, h: 1024, sort: 5 },
  { file: 'craft', caption: '绣制过程 · 上绷', w: 1536, h: 1024, sort: 6 },
];

(async () => {
  try {
    const item = await db('heritage_items').where({ slug: 'guangxiu' }).first();
    if (!item) throw new Error('未找到项目 guangxiu');

    for (const m of MEDIA) {
      const row = {
        item_id: item.id,
        type: 'image',
        url: `/uploads/ai/${m.file}.webp`,
        thumb_url: `/uploads/ai/${m.file}-thumb.webp`,
        width: m.w,
        height: m.h,
        caption: m.caption,
        ai_generated: 1,
        license_type: 'ai',
        license_note: m.extra ? `${AI_NOTE}；${m.extra}` : AI_NOTE,
        source_url: null,
        sort: m.sort,
        updated_at: new Date(),
      };
      const exist = await db('media_assets').where({ item_id: item.id, sort: m.sort }).first();
      if (exist) await db('media_assets').where({ id: exist.id }).update(row);
      else await db('media_assets').insert({ ...row, created_at: new Date() });
    }

    // 清掉本条目的历史占位行（同一 sort 已覆盖，这里处理多余的旧行）
    const kept = await db('media_assets').where({ item_id: item.id }).select('id', 'sort');
    const extra = kept.filter((r) => !MEDIA.some((m) => m.sort === r.sort));
    if (extra.length) await db('media_assets').whereIn('id', extra.map((r) => r.id)).del();

    await db('heritage_items').where({ id: item.id }).update({
      cover_url: '/uploads/ai/peacock.webp',
      updated_at: new Date(),
    });

    const guide = await db('articles').where({ slug: 'guide-yizhen-yixian' }).first();
    if (guide) {
      await db('articles').where({ id: guide.id }).update({
        audio_url: GUIDE.audio,
        subtitle_json: JSON.stringify(GUIDE.subtitles),
        updated_at: new Date(),
      });
    }

    const rows = await db('media_assets').where({ item_id: item.id }).orderBy('sort');
    console.log(`媒体条数: ${rows.length}`);
    rows.forEach((r) => console.log(`  ${r.sort}. ${r.caption} -> ${r.url} (${r.width}×${r.height}, ai=${r.ai_generated})`));
    console.log('封面:', '/uploads/ai/peacock.webp');
    console.log(`音频: ${GUIDE.audio} (${GUIDE.duration}s, 字幕 ${GUIDE.subtitles.length} 条)`);
  } catch (e) {
    console.error('写入失败:', e.message);
    process.exitCode = 1;
  } finally {
    await db.destroy();
  }
})();
