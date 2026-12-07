/**
 * 种子数据：粤绣（广绣）
 * 事实口径：中国非物质文化遗产网 项目序号 319 / 编号 Ⅶ-20 / 2006 第一批 / 传统美术 / 广州市。
 * 图片：AIGC 素材在 uploads/ai/*.webp；时间轴与工序配图仍为 uploads/seed/*.svg 程序化占位图；
 * 传承人肖像为 uploads/portraits/*.webp（真实人物照片，来源见 docs/05-素材来源与授权清单.md）。
 */
const bcrypt = require('bcryptjs');

exports.seed = async function seed(knex) {
  await knex('audit_logs').del();
  await knex('messages').del();
  await knex('articles').del();
  await knex('inheritors').del();
  await knex('craft_steps').del();
  await knex('timeline_events').del();
  await knex('media_assets').del();
  await knex('heritage_items').del();
  await knex('categories').del();
  await knex('users').del();

  const now = new Date();

  await knex('users').insert([
    {
      id: 1,
      username: 'admin',
      password_hash: bcrypt.hashSync('Admin@2026', 10),
      display_name: '馆员 · 管理员',
      role: 'admin',
      status: 1,
      created_at: now,
      updated_at: now,
    },
    {
      id: 2,
      username: 'editor',
      password_hash: bcrypt.hashSync('Editor@2026', 10),
      display_name: '馆员 · 编辑',
      role: 'editor',
      status: 1,
      created_at: now,
      updated_at: now,
    },
  ]);

  const categories = [
    { id: 1, name: '花鸟', slug: 'huaniao', sort: 1 },
    { id: 2, name: '人物', slug: 'renwu', sort: 2 },
    { id: 3, name: '器物', slug: 'qiwu', sort: 3 },
    { id: 4, name: '纹样', slug: 'wenyang', sort: 4 },
  ].map((c) => ({ ...c, created_at: now, updated_at: now }));
  await knex('categories').insert(categories);

  await knex('heritage_items').insert({
    id: 1,
    category_id: 1,
    name: '粤绣（广绣）',
    slug: 'guangxiu',
    alias: '广绣 / Cantonese Embroidery',
    level: '国家级',
    code: 'Ⅶ-20',
    batch: '第一批（2006）',
    region: '广东省广州市',
    summary:
      '流传于广州及南海、番禺、顺德等地的民间刺绣工艺，中国四大名绣之一。针法多变、针步均匀，以丝理表现物像肌理，讲究「工为艺用」。',
    intro:
      '广绣与潮绣合称粤绣。唐代苏鹗《杜阳杂编》载南海少女卢眉娘「能于尺绢绣《法华经》七卷」；明正德九年（1514），葡萄牙商人自广州购得龙袍绣片献于国王，广绣由此进入欧洲视野；清乾隆年间广州、佛山绣坊绣庄成行成市，仅广州即五十余家、从业者逾三千。2006 年 5 月列入第一批国家级非物质文化遗产名录（编号 Ⅶ-20，申报地区广东省广州市，保护单位广州市文化馆）。设色分「威彩」与「淡彩」两类，按品种而定。',
    cover_url: '/uploads/ai/peacock.webp',
    status: 'published',
    sort: 1,
    created_at: now,
    updated_at: now,
  });

  // 图集：AIGC 实图（提示词见 docs/07-prompts.md）；占位 SVG 仅保留给时间轴 / 工序 / 头像
  const AI_NOTE =
    'AIGC 生成（ImageGen，2026-12-05）；提示词见 docs/07-prompts.md P-01～P-06；图内已含「AI生成」水印，页面另加可见角标';
  const media = [
    ['peacock', '孔雀牡丹会景', 1536, 1024, null],
    ['litchi', '岭南红荔', 1300, 1024, '（P-02 后期裁去右侧接缝，成片 1300×1024）'],
    ['bird', '花鸟绣 · 白鹇木棉', 1536, 1024, null],
    ['figure', '人物绣 · 旗袍女子', 1024, 1536, null],
    ['detail', '丝理细节 · 平绣针步', 1536, 1024, null],
    ['craft', '绣制过程 · 上绷', 1536, 1024, null],
  ].map(([file, caption, width, height, extra], i) => ({
    item_id: 1,
    type: 'image',
    url: `/uploads/ai/${file}.webp`,
    thumb_url: `/uploads/ai/${file}-thumb.webp`,
    width,
    height,
    caption,
    ai_generated: 1,
    license_type: 'ai',
    license_note: extra ? `${AI_NOTE}；${extra}` : AI_NOTE,
    source_url: null,
    sort: i + 1,
    created_at: now,
    updated_at: now,
  }));
  await knex('media_assets').insert(media);

  const timeline = [
    [1, '唐 805 前后', 805, '尺绢绣经', '苏鹗《杜阳杂编》记南海少女卢眉娘「工巧无比，能于尺绢绣《法华经》七卷」，字如粟粒而点画分明。', '/uploads/seed/timeline-tang.svg'],
    [2, '宋', 960, '工艺日臻成熟', '宋代广绣工艺趋于成熟，刺绣由实用向观赏延伸，为后世「绣画」传统奠基。', null],
    [3, '明 1514', 1514, '龙袍绣片入欧', '正德九年，葡萄牙商人自广州购得龙袍绣片归国献于国王，得重赏，广绣声名远播欧洲。', '/uploads/seed/timeline-ming.svg'],
    [4, '清乾隆', 1736, '绣坊成行成市', '广州一口通商，广绣成为外销艺术品重要品类。广州、佛山绣坊绣庄林立，仅广州即五十余家，从业者逾三千。', '/uploads/seed/timeline-qing.svg'],
    [5, '清光绪', 1875, '缤华艺术学校', '广东省设工艺局，开办缤华艺术学校传授刺绣等工艺，技艺由师徒相授转向学校传习。', null],
    [6, '民国初年', 1912, '专业分工', '广绣业出现专业分工，名师辈出，题材与针法体系趋于完备。', null],
    [7, '2006', 2006, '列入国家级非遗', '2006 年 5 月，粤绣（广绣）列入第一批国家级非物质文化遗产名录，项目编号 Ⅶ-20。', null],
    [8, '当代', 2020, '传承与创新', '机绣与电脑绣冲击下手绣市场萎缩，传承人以展览、教学、文创等方式探索活态传承。', null],
  ].map(([id, year_label, year_num, title, content, image_url]) => ({
    id,
    item_id: 1,
    year_label,
    year_num,
    title,
    content,
    image_url,
    sort: id,
    created_at: now,
    updated_at: now,
  }));
  await knex('timeline_events').insert(timeline);

  const craft = [
    ['图稿设计', '依题材起稿，定章法与设色。观赏绣多取自然风光、建筑景观、南国物产与写真人物；设色分「威彩」与「淡彩」，按品种而定。'],
    ['上绷', '将丝绸底料绷于花架，经纬拉平张紧，松紧一致，避免绣制中起皱变形。'],
    ['配线', '按图稿配色选线。广绣用色浓郁，注重光影变化，常以金线勾勒轮廓。'],
    ['劈丝', '将一根丝线劈分为极细的丝缕，最细可达发丝之半，用于表现羽毛、花瓣的渐变。'],
    ['绣制', '以「钉、垫、拼、缀、铺」五种技法施针，针步均匀、针脚齐整，以丝理走向表现物像肌理。'],
    ['整理', '修去线头，熨烫定型，检查针脚与设色是否统一。'],
    ['装裱', '依用途装框或装裱为屏，观赏绣多配木框，讲究留白与画心比例。'],
    ['验收', '核对图稿、针法、设色与尺寸，登记品名、材质与工时。'],
  ].map(([title, content], i) => ({
    item_id: 1,
    step_no: i + 1,
    title,
    content,
    image_url: i === 1 ? '/uploads/seed/craft-frame.svg' : null,
    created_at: now,
    updated_at: now,
  }));
  await knex('craft_steps').insert(craft);

  await knex('inheritors').insert([
    {
      item_id: 1,
      name: '陈少芳',
      gender: '女',
      birth_year: 1937,
      level: '国家级代表性传承人（第一批）',
      code: '01-0081',
      works: '《牧羊姑娘》《我爱小鸡群》《晨曦》《岭南锦绣》《马到功成》',
      intro:
        '1937 年生于广州，1962 年毕业于广州美术学院国画系，师从关山月、黎雄才、杨之光。1964 年以《牧羊姑娘》成为新中国第一幅现代题材广绣作品。她把国画工笔与西洋色彩构成引入刺绣，创「丝线色彩构成法」与「现代人物肖像绣」，并新创绒毛针、个字针、短发针、竹编针等针法。耗时十年完成长 13.8 米的长卷《岭南锦绣》，把广绣几乎所有针法收存其中。',
      avatar_url: '/uploads/portraits/chen-shaofang.webp',
      sort: 1,
      created_at: now,
      updated_at: now,
    },
    {
      item_id: 1,
      name: '许炽光',
      gender: '男',
      birth_year: 1932,
      level: '国家级代表性传承人（第五批）',
      code: '05-2597',
      works: '《红荔白鹅》《红棉八哥》《紫荆孔雀》《竹报平安》《咏鹅》',
      intro:
        '1932 年生于广州刺绣世家，家族第四代传人，7 岁随父学艺，从艺八十余年，是广绣仅存的「花佬」（旧时男性绣工）。1959 年调入广州市工艺美术研究所从事刺绣研究，联合老一辈花佬整理出版《广绣针法》，并发明「施盖针」「鸡仔针」等新针法。2004 年返广州绣品厂任技术总监，召集六位绣工完成《红荔白鹅》。',
      avatar_url: '/uploads/portraits/xu-chiguang.webp',
      sort: 2,
      created_at: now,
      updated_at: now,
    },
    {
      item_id: 1,
      name: '伍洁仪',
      gender: '女',
      birth_year: null,
      level: '国家级代表性传承人（第六批）',
      code: null,
      works: '《夏日海风》《红棉白孔雀》《澳门晨曦》《故乡大吉》《龙翔天下》',
      intro:
        '6 岁随母亲学绣，后师从许炽光、梁桂开，42 岁进入广州绣品工艺厂专事广绣。以岭南画派画作入绣见长，善用蚕丝天然丝光表现羽毛与肌理，参与绣制巨幅《夏日海风》（现陈列于人民大会堂全国人大常委会会议厅）。《故乡大吉》获 2012 年「中国工艺美术文化创意奖」金奖。2025 年 3 月入选第六批国家级代表性传承人。',
      avatar_url: '/uploads/portraits/wu-jieyi.webp',
      sort: 3,
      created_at: now,
      updated_at: now,
    },
  ]);

  await knex('articles').insert([
    {
      item_id: 1,
      title: '听讲解 · 一针一线里的岭南',
      slug: 'guide-yizhen-yixian',
      summary: '三分半钟，听懂广绣为什么讲究「丝理」。',
      content:
        '广绣最难被照片记录的部分，是丝理。\n\n第一段：广绣与潮绣合称粤绣，同列中国四大名绣。它以真丝绒绣、金银线绣、线绣、珠绣四类材料，承载花鸟、人物、器物等题材。\n\n第二段：所谓「钉、垫、拼、缀、铺」，是把一根丝线拆成更细的丝缕，再按物像的走向铺排。孔雀尾羽的光泽，不靠颜料，靠丝线的反光角度。\n\n第三段：设色分威彩与淡彩。威彩浓烈，多用于外销与喜庆题材；淡彩以三间色为主，接近文人画的清雅。看一幅广绣，先看设色，再看针步，最后看丝理是否顺。',
      audio_url: null,
      subtitle_json: JSON.stringify([
        { start: 0, end: 6.2, text: '广绣与潮绣合称粤绣，同列中国四大名绣。' },
        { start: 6.2, end: 13.8, text: '它以真丝绒绣、金银线绣、线绣、珠绣四类材料，承载花鸟与人物题材。' },
        { start: 13.8, end: 22.5, text: '所谓钉、垫、拼、缀、铺，是把一根丝线拆成更细的丝缕。' },
        { start: 22.5, end: 31.0, text: '孔雀尾羽的光泽，不靠颜料，靠丝线的反光角度。' },
        { start: 31.0, end: 39.4, text: '设色分威彩与淡彩：威彩浓烈，淡彩清雅。' },
        { start: 39.4, end: 47.0, text: '看一幅广绣，先看设色，再看针步，最后看丝理是否顺。' },
      ]),
      type: 'guide',
      status: 'published',
      published_at: now,
      created_at: now,
      updated_at: now,
    },
    {
      item_id: 1,
      title: '威彩与淡彩：广绣设色的两种性格',
      slug: 'weicai-dancai',
      summary: '同一门技艺，两套用色逻辑，背后是两条不同的市场路径。',
      content:
        '广绣设色分两类：威彩以较饱满的色彩为主调，淡彩以三间色为主调，具体依刺绣品种而定。\n\n外销市场面向欧洲，为迎合当地审美，广绣常用浓郁的七彩原色，注重光影变化，这是威彩的土壤。而观赏绣中的文人题材，则更接近淡彩，讲究层次与留白。\n\n理解这一点，才能理解为什么同是广绣，一件龙袍绣片与一幅花鸟小品，看起来像两个画种。',
      audio_url: null,
      subtitle_json: null,
      type: 'article',
      status: 'published',
      published_at: now,
      created_at: now,
      updated_at: now,
    },
    {
      item_id: 1,
      title: '为什么广绣的孔雀最难绣',
      slug: 'why-peacock',
      summary: '羽眼的光泽、尾羽的层次、丝理的方向，三重难点叠加。',
      content:
        '孔雀是广绣的经典题材，历代皆有佳作。难在三处：一是羽眼需以不同色阶的丝线层层压叠，稍有偏差便浑浊；二是尾羽的层次依赖劈丝的粗细变化；三是丝理方向必须顺应羽毛生长，逆光看才不「炸」。\n\n因此广绣艺人常说，看一个人的功夫，先看他绣的孔雀。',
      audio_url: null,
      subtitle_json: null,
      type: 'article',
      status: 'published',
      published_at: now,
      created_at: now,
      updated_at: now,
    },
  ]);

  await knex('messages').insert([
    {
      nickname: '阿雯',
      content: '第一次知道广绣的「威彩」和「淡彩」是两种用色逻辑，讲得比展签清楚。',
      contact: null,
      status: 'approved',
      ip_hash: 'seed-1',
      audit_by: 1,
      audited_at: now,
      created_at: now,
      updated_at: now,
    },
    {
      nickname: '老陈',
      content: '希望能加上劈丝的短视频，光看图还是想象不出最细能劈到多细。',
      contact: '13800001234',
      status: 'approved',
      ip_hash: 'seed-2',
      audit_by: 1,
      audited_at: now,
      created_at: now,
      updated_at: now,
    },
    {
      nickname: '待审访客',
      content: '这条留言用于演示审核流程，默认不对外展示。',
      contact: null,
      status: 'pending',
      ip_hash: 'seed-3',
      audit_by: null,
      audited_at: null,
      created_at: now,
      updated_at: now,
    },
  ]);

  await knex('audit_logs').insert([
    {
      user_id: 1,
      action: 'seed.init',
      target_type: 'system',
      target_id: null,
      detail_json: JSON.stringify({ note: '初始化种子数据' }),
      ip: '127.0.0.1',
      created_at: now,
    },
    {
      user_id: 1,
      action: 'message.approve',
      target_type: 'message',
      target_id: 1,
      detail_json: JSON.stringify({ from: 'pending', to: 'approved' }),
      ip: '127.0.0.1',
      created_at: now,
    },
  ]);
};
