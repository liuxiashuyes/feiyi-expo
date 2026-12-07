/**
 * 生成占位图（SVG）
 * 用途：M2/M3/M4 开发期的视觉占位，M5 由 AIGC 素材替换为 WebP 实图。
 * 这些图不含任何 AIGC 生成内容，属于纯程序化几何图形。
 */
const fs = require('fs');
const path = require('path');

const OUT = path.resolve(__dirname, '..', 'uploads', 'seed');
fs.mkdirSync(OUT, { recursive: true });

const P = {
  paper: '#FDFBF5',
  paper2: '#F3E9D6',
  ink: '#1B1814',
  crimson: '#B93B28',
  crimsonLight: '#E0836F',
  peacock: '#2F666D',
  gold: '#AE7B31',
};

function frame(w, h) {
  return `
  <rect x="0" y="0" width="${w}" height="${h}" fill="${P.paper}"/>
  <rect x="16" y="16" width="${w - 32}" height="${h - 32}" fill="none" stroke="${P.gold}" stroke-width="1" opacity="0.55"/>
  <rect x="24" y="24" width="${w - 48}" height="${h - 48}" fill="none" stroke="${P.gold}" stroke-width="0.5" opacity="0.35"/>`;
}

function petals(cx, cy, r, n, color, opacity = 0.8) {
  let s = '';
  for (let i = 0; i < n; i += 1) {
    const a = (Math.PI * 2 * i) / n;
    const x = cx + Math.cos(a) * r * 0.5;
    const y = cy + Math.sin(a) * r * 0.5;
    s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * 0.34).toFixed(1)}" fill="${color}" opacity="${opacity}"/>`;
  }
  return s;
}

function motif(kind, w, h) {
  const cx = w / 2;
  const cy = h / 2 - 30;
  if (kind === 'peacock') {
    return `
    ${petals(cx, cy, 300, 10, P.peacock, 0.12)}
    <circle cx="${cx}" cy="${cy}" r="150" fill="none" stroke="${P.peacock}" stroke-width="1.2" opacity="0.5"/>
    <circle cx="${cx}" cy="${cy}" r="96" fill="none" stroke="${P.gold}" stroke-width="0.8" opacity="0.6"/>
    ${petals(cx, cy, 190, 8, P.crimson, 0.18)}
    <path d="M${cx - 60} ${cy + 40} q60 -110 120 0 q-60 60 -120 0Z" fill="${P.crimson}" opacity="0.14"/>`;
  }
  if (kind === 'litchi') {
    let dots = '';
    for (let i = 0; i < 90; i += 1) {
      const a = (i * 137.5 * Math.PI) / 180;
      const rr = 16 * Math.sqrt(i);
      dots += `<circle cx="${(cx + Math.cos(a) * rr).toFixed(1)}" cy="${(cy + Math.sin(a) * rr).toFixed(1)}" r="1.6" fill="${P.crimson}" opacity="0.45"/>`;
    }
    return `
    <circle cx="${cx}" cy="${cy}" r="185" fill="${P.crimson}" opacity="0.10"/>
    <circle cx="${cx}" cy="${cy}" r="185" fill="none" stroke="${P.crimson}" stroke-width="1" opacity="0.45"/>
    ${dots}`;
  }
  if (kind === 'bird') {
    return `
    <path d="M${cx - 210} ${cy + 70} C${cx - 120} ${cy - 90}, ${cx + 40} ${cy - 140}, ${cx + 190} ${cy - 20}" fill="none" stroke="${P.ink}" stroke-width="1.4" opacity="0.45"/>
    <path d="M${cx - 120} ${cy + 90} C${cx - 30} ${cy - 40}, ${cx + 80} ${cy - 60}, ${cx + 150} ${cy + 30}" fill="none" stroke="${P.crimson}" stroke-width="1" opacity="0.5"/>
    ${petals(cx, cy + 30, 220, 12, P.gold, 0.10)}`;
  }
  if (kind === 'figure') {
    return `
    <circle cx="${cx}" cy="${cy - 60}" r="62" fill="${P.ink}" opacity="0.10"/>
    <path d="M${cx - 90} ${cy + 150} q90 -190 180 0 Z" fill="${P.peacock}" opacity="0.16"/>
    <path d="M${cx - 90} ${cy + 150} q90 -190 180 0" fill="none" stroke="${P.peacock}" stroke-width="1" opacity="0.5"/>
    ${petals(cx, cy + 40, 240, 16, P.crimsonLight, 0.10)}`;
  }
  if (kind === 'detail') {
    let lines = '';
    for (let i = 0; i < 26; i += 1) {
      const y = 120 + i * 22;
      lines += `<path d="M120 ${y} q${120} ${i % 2 ? -34 : 34} 240 0 t240 0" fill="none" stroke="${i % 3 ? P.gold : P.crimson}" stroke-width="0.7" opacity="0.35"/>`;
    }
    return lines;
  }
  return `${petals(cx, cy, 260, 14, P.crimson, 0.12)}`;
}

function svg(name, label, kind, w = 1200, h = 800, opts = {}) {
  const { withText = true, scale = 1 } = opts;
  const caption = withText
    ? `  <text x="${w / 2}" y="${h - 96}" text-anchor="middle" font-family="Noto Serif SC, Songti SC, serif" font-size="42" fill="${P.ink}" opacity="0.82">${label}</text>
  <text x="${w / 2}" y="${h - 58}" text-anchor="middle" font-family="Noto Sans SC, Microsoft YaHei, sans-serif" font-size="18" fill="${P.gold}" letter-spacing="3">粤绣（广绣）· Ⅶ-20</text>
  <text x="${w - 40}" y="${h - 30}" text-anchor="end" font-family="Noto Sans SC, Microsoft YaHei, sans-serif" font-size="14" fill="${P.ink}" opacity="0.4">开发占位图 · 非实物</text>`
    : '';

  const content = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <title>${label}</title>
  ${frame(w, h)}
  <g transform="translate(${(w / 2) * (1 - scale)} ${(h / 2) * (1 - scale)}) scale(${scale})">
    ${motif(kind, w, h)}
  </g>
${caption}
</svg>
`;
  fs.writeFileSync(path.join(OUT, `${name}.svg`), content, 'utf8');
}

const list = [
  ['cover', '孔雀牡丹会景', 'peacock'],
  ['peacock', '孔雀', 'peacock'],
  ['litchi', '岭南红荔', 'litchi'],
  ['bird', '花鸟绣', 'bird'],
  ['figure', '人物绣', 'figure'],
  ['detail', '丝理细节', 'detail'],
  ['timeline-tang', '唐 · 尺绢绣经', 'detail', { withText: false }],
  ['timeline-ming', '明 · 龙袍绣片', 'figure', { withText: false }],
  ['timeline-qing', '清 · 绣坊成行', 'peacock', { withText: false }],
  ['craft-frame', '上绷', 'detail'],
];

list.forEach(([n, l, k, opts]) => svg(n, l, k, 1200, 800, opts || {}));

// 主视觉：无内嵌文字，避免与页面标题抢位（M5 由 AIGC 氛围图替换）
svg('hero', '孔雀牡丹会景 · 主视觉', 'peacock', 1200, 900, { withText: false, scale: 1.15 });
svg('portrait', '传承人立绘 · 示意', 'figure', 900, 1100, { withText: false, scale: 1.1 });

console.log(`generated ${list.length} placeholders -> ${OUT}`);
