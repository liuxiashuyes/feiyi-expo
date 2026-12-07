# -*- coding: utf-8 -*-
"""
生成答辩 PPT（10 页，16:9）
用法：python scripts/make_deck.py
"""
import os
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.oxml.ns import qn

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, '答辩-拾遗广绣.pptx')

PAPER = RGBColor(0xFD, 0xFB, 0xF5)
PAPER2 = RGBColor(0xF8, 0xF2, 0xE4)
CRIMSON = RGBColor(0xB9, 0x3B, 0x28)
CRIMSON_D = RGBColor(0x9C, 0x2E, 0x1F)
PEACOCK = RGBColor(0x2F, 0x66, 0x6D)
GOLD = RGBColor(0xAE, 0x7B, 0x31)
INK = RGBColor(0x1B, 0x18, 0x14)
MUTED = RGBColor(0x7C, 0x75, 0x6A)
LINE = RGBColor(0xE7, 0xE2, 0xD8)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)

SERIF = '宋体'
SANS = '微软雅黑'

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]

M = 0.92  # 左边距


def set_font(run, name):
    run.font.name = name
    rPr = run._r.get_or_add_rPr()
    ea = rPr.find(qn('a:ea'))
    if ea is None:
        ea = rPr.makeelement(qn('a:ea'), {})
        rPr.append(ea)
    ea.set('typeface', name)


def bg(slide, color=PAPER):
    fill = slide.background.fill
    fill.solid()
    fill.fore_color.rgb = color


def text(slide, x, y, w, h, s, size=14, color=INK, font=SANS, bold=False,
         align=PP_ALIGN.LEFT, spacing=1.35, anchor=MSO_ANCHOR.TOP):
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame
    tf.word_wrap = True
    tf.vertical_anchor = anchor
    tf.margin_left = 0
    tf.margin_right = 0
    tf.margin_top = 0
    tf.margin_bottom = 0
    lines = s.split('\n')
    for i, ln in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        p.line_spacing = spacing
        r = p.add_run()
        r.text = ln
        r.font.size = Pt(size)
        r.font.bold = bold
        r.font.color.rgb = color
        set_font(r, font)
    return tb


def rect(slide, x, y, w, h, fill=None, line=None, weight=0.75, shape=MSO_SHAPE.RECTANGLE):
    sp = slide.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    sp.shadow.inherit = False
    if fill is None:
        sp.fill.background()
    else:
        sp.fill.solid()
        sp.fill.fore_color.rgb = fill
    if line is None:
        sp.line.fill.background()
    else:
        sp.line.color.rgb = line
        sp.line.width = Pt(weight)
    sp.text_frame.word_wrap = True
    return sp


def hr(slide, x, y, w, color=LINE, weight=0.75):
    sp = slide.shapes.add_connector(1, Inches(x), Inches(y), Inches(x + w), Inches(y))
    sp.line.color.rgb = color
    sp.line.width = Pt(weight)
    return sp


def kicker(slide, no, label):
    text(slide, M, 0.62, 4, 0.3, f'{no}  {label}', 11, GOLD, SANS)
    hr(slide, M, 1.02, 0.9, GOLD, 1.25)


def title(slide, s, y=1.22, size=34, w=9.6):
    text(slide, M, y, w, 0.7, s, size, INK, SERIF, bold=True, spacing=1.2)


def page(n):
    s = prs.slides.add_slide(BLANK)
    bg(s)
    text(s, 12.0, 7.0, 0.5, 0.25, f'{n:02d}', 10, MUTED, SANS, align=PP_ALIGN.RIGHT)
    return s


# ---------- 01 封面 ----------
s = page(1)
rect(s, M, 1.55, 0.04, 4.15, CRIMSON)

text(s, M + 0.34, 1.5, 6.4, 0.4, '非遗文化数字化展览 · 网页前端技术综合大作业', 11.5, GOLD, SANS)
text(s, M + 0.30, 2.02, 6.6, 1.0, '拾遗', 62, INK, SERIF, bold=True, spacing=1.0)
text(s, M + 0.34, 3.16, 6.6, 0.6, '广绣数字馆', 30, CRIMSON, SERIF, spacing=1.2)
text(s, M + 0.34, 3.95, 6.2, 1.0,
     '一针一线，绣出岭南。\n把针法、丝理与光影，做成可浏览、可听闻的展览。', 13.5, MUTED, SANS, spacing=1.7)

hr(s, M + 0.34, 5.5, 4.6, LINE)
text(s, M + 0.34, 5.66, 6.4, 0.4, 'Vue 3 · Element Plus · uni-app · Express · MySQL 8.4', 11, MUTED, SANS)

st = rect(s, 10.05, 2.05, 1.95, 1.95, None, CRIMSON, 1.25)
tf = st.text_frame
tf.vertical_anchor = MSO_ANCHOR.MIDDLE
p = tf.paragraphs[0]
p.alignment = PP_ALIGN.CENTER
r = p.add_run()
r.text = 'Ⅶ-20'
r.font.size = Pt(30)
r.font.bold = True
r.font.color.rgb = CRIMSON
set_font(r, SERIF)

text(s, 9.55, 4.18, 2.95, 0.3, '国家级非遗 · 2006 第一批', 9.5, MUTED, SANS, align=PP_ALIGN.CENTER)
text(s, 9.55, 6.35, 2.95, 0.3, '2026.12', 10, MUTED, SANS, align=PP_ALIGN.CENTER)

# ---------- 02 选题 ----------
s = page(2)
kicker(s, '01', '选题')
title(s, '为什么是广绣')

metrics = [('319', '项目序号'), ('Ⅶ-20', '项目编号'), ('2006', '第一批国家级')]
for i, (v, k) in enumerate(metrics):
    x = M + i * 2.15
    text(s, x, 2.32, 1.9, 0.55, v, 30, CRIMSON, SERIF, bold=True, spacing=1.0)
    text(s, x, 2.95, 1.9, 0.3, k, 10.5, MUTED, SANS)

hr(s, M, 3.55, 11.3, LINE)

reasons = [
    ('史料链完整', '唐 805 卢眉娘尺绢绣经 → 明 1514 龙袍绣片入欧 → 清乾隆绣坊五十余家 → 2006 列入名录。时间轴上的每个点都有出处。'),
    ('技艺可拆解', '钉、垫、拼、缀、铺五种技法，八道工序。能结构化成内容，而不是只能放几张美图。'),
    ('视觉可落地', '孔雀、红荔、花鸟是广绣的经典题材，既有辨识度，又不至于让 AIGC 画错形制。'),
]
for i, (h, d) in enumerate(reasons):
    x = M + i * 3.82
    text(s, x, 3.92, 3.4, 0.32, h, 15, INK, SANS, bold=True)
    text(s, x, 4.34, 3.45, 1.9, d, 10.5, MUTED, SANS, spacing=1.75)

text(s, M, 6.55, 11.2, 0.3,
     '反例说明：醒狮视觉冲击更强，但狮头形制复杂，AIGC 极易画错——选材要为"能不能讲对"负责，不只是"好不好看"。',
     9.5, MUTED, SANS)

# ---------- 03 目标与边界 ----------
s = page(3)
kicker(s, '02', '范围')
title(s, '做一条完整闭环，不做能力之外的承诺')

col = [(M, '在范围内', CRIMSON, [
    '内容后台 → 公众浏览的完整闭环',
    '图集、时间轴、八道工序、讲解四条叙事线',
    '素材授权与 AI 标识可追溯',
    '接口自测与合规检查留证',
]), (7.0, '主动不做', MUTED, [
    '3D 虚拟人（单机环境不可控）',
    '在线交易与支付',
    '多馆并行运营（数据结构预留，界面不做）',
])]

for x, h, c, items in col:
    text(s, x, 2.3, 4.6, 0.3, h, 12, c, SANS, bold=True)
    hr(s, x, 2.7, 4.4, c, 1.0)
    for i, it in enumerate(items):
        y = 2.95 + i * 0.86
        rect(s, x, y + 0.11, 0.07, 0.07, c)
        text(s, x + 0.26, y, 4.2, 0.6, it, 11.5, INK if c == CRIMSON else MUTED, SANS, spacing=1.6)

text(s, M, 6.35, 11.2, 0.5,
     '一句话概括：先把"能跑、能查、能解释"做扎实，再谈扩展。', 13, INK, SERIF)

# ---------- 04 视觉 ----------
s = page(4)
kicker(s, '03', '视觉')
title(s, '颜色来自技艺本身，不是"国风滤镜"')

text(s, M, 2.2, 11.2, 0.4,
     '广绣设色本就分「威彩」（饱满浓烈）与「淡彩」（三间色为主调）。这组对立被直接做成站点双主题：淡彩用于档案与后台，威彩用于沉浸观展。',
     11, MUTED, SANS, spacing=1.75)

sw = [('#FDFBF5', '素绢', '底色'), ('#B93B28', '绛红', '主色 · 点睛 ≤10%'),
      ('#2F666D', '孔雀蓝', '辅色 · 结构'), ('#AE7B31', '旧金', '点缀 · 金线'),
      ('#1B1814', '墨', '正文')]
for i, (hexv, name, use) in enumerate(sw):
    x = M + i * 2.3
    c = RGBColor.from_string(hexv[1:])
    rect(s, x, 3.15, 1.95, 1.15, c, LINE if hexv == '#FDFBF5' else None)
    text(s, x, 4.42, 1.95, 0.3, name, 13, INK, SANS, bold=True)
    text(s, x, 4.72, 1.95, 0.28, hexv, 9.5, MUTED, 'Consolas')
    text(s, x, 5.0, 1.95, 0.28, use, 9, MUTED, SANS)

hr(s, M, 5.62, 11.3, LINE)
text(s, M, 5.82, 5.4, 0.3, '克制原则', 11, GOLD, SANS, bold=True)
text(s, M, 6.14, 11.2, 0.8,
     '绛红只做点睛，面积不超过 10%；旧金对比度仅 3.1:1，只用于金线与编号，不承载正文；结构层次靠孔雀蓝与素绢撑起，避免"红配金"的廉价感。',
     10.5, MUTED, SANS, spacing=1.7)

# ---------- 05 架构 ----------
s = page(5)
kicker(s, '04', '架构')
title(s, '两端一服务，分层到能替换')

tiers = [
    ('前端', 'uni-app H5（公众）      Vue 3 + Element Plus（管理端）', 1.95, PEACOCK),
    ('接口', 'routes → controllers → services → dao', 3.15, CRIMSON),
    ('数据', 'Knex（参数绑定 / 迁移 / 种子） → MySQL 8.4', 4.35, GOLD),
]
for label, desc, y, c in tiers:
    rect(s, M, y, 11.3, 0.85, PAPER2, LINE)
    rect(s, M, y, 0.06, 0.85, c)
    text(s, M + 0.3, y + 0.12, 1.2, 0.3, label, 10.5, c, SANS, bold=True)
    text(s, M + 1.35, y + 0.16, 9.6, 0.5, desc, 12.5, INK, SANS)

for y in (2.86, 4.06):
    a = s.shapes.add_connector(1, Inches(6.5), Inches(y), Inches(6.5), Inches(y + 0.28))
    a.line.color.rgb = MUTED
    a.line.width = Pt(1.0)

notes = [('为什么坚持分层', 'controllers 只做参数与响应，services 承担规则，dao 只管取数；AI 生成的模块可以逐个替换而不牵连全站。'),
         ('为什么用 Knex', '参数绑定天然防注入，迁移可回滚，一条命令把库恢复到种子状态，答辩演示不怕数据被改乱。')]
for i, (h, d) in enumerate(notes):
    x = M + i * 5.8
    text(s, x, 5.55, 5.4, 0.3, h, 11, INK, SANS, bold=True)
    text(s, x, 5.9, 5.3, 1.0, d, 10, MUTED, SANS, spacing=1.7)

# ---------- 06 移动端 ----------
s = page(6)
kicker(s, '05', '移动端')
title(s, '七个页面，一条观展动线', size=30)

mob = [('01-home.png', '首页 · 卷轴开场'), ('02-gallery.png', '展馆 · 图集'), ('05-guide.png', '讲解 · 立绘与字幕')]
h = 3.9
w = h * 390 / 844
gap = 0.62
total = len(mob) * w + (len(mob) - 1) * gap
x0 = (13.333 - total) / 2
for i, (f, cap) in enumerate(mob):
    x = x0 + i * (w + gap)
    p = os.path.join(ROOT, 'docs', 'qa', 'screens-mobile', f)
    s.shapes.add_picture(p, Inches(x), Inches(2.02), height=Inches(h))
    text(s, x - 0.2, 6.02, w + 0.4, 0.28, cap, 9.5, MUTED, SANS, align=PP_ALIGN.CENTER)

hr(s, M, 6.42, 11.3, LINE)
text(s, M, 6.56, 11.2, 0.6,
     '讲解不是"放个播放器"：语音逐句合成、逐句测长，字幕与音频按句对齐；无音频时进"字幕预览模式"并明确标注，不做假播放。',
     10, MUTED, SANS, spacing=1.6)

# ---------- 07 管理端 ----------
s = page(7)
kicker(s, '06', '管理端')
title(s, '九个页面，把合规做成字段', size=30)

adm = [('02-dashboard.png', '概览 · 待办与趋势'), ('04-media.png', '图集 · 授权登记'), ('09-messages.png', '留言 · 审核')]
w2 = 3.75
h2 = w2 * 900 / 1440
for i, (f, cap) in enumerate(adm):
    x = M + i * (w2 + 0.22)
    p = os.path.join(ROOT, 'docs', 'qa', 'screens', f)
    s.shapes.add_picture(p, Inches(x), Inches(2.15), width=Inches(w2))
    rect(s, x, 2.15, w2, h2, None, LINE)
    text(s, x, 2.19 + h2 + 0.08, w2, 0.28, cap, 9.5, MUTED, SANS)

text(s, M, 5.75, 11.2, 1.0,
     '每一张图都要登记：是否 AI 生成、授权类型、来源链接。未登记的素材在看板上单独计数，标黄提示——合规不是事后补材料，是录入时就要求填。',
     11, INK, SANS, spacing=1.75)

# ---------- 08 素材与合规 ----------
s = page(8)
kicker(s, '07', '素材与合规')
title(s, 'AI 用了多少，就标多少')

stats = [('6', '张 AIGC 图像'), ('90%', '素材压缩比'), ('43s', 'TTS 讲解语音'), ('8/8', '合规检查通过')]
for i, (v, k) in enumerate(stats):
    x = M + i * 1.55
    text(s, x, 2.3, 1.5, 0.55, v, 26, CRIMSON, SERIF, bold=True, spacing=1.0)
    text(s, x, 2.92, 1.5, 0.5, k, 9, MUTED, SANS)

hr(s, M, 3.5, 6.2, LINE)

text(s, M, 3.68, 6.0, 0.3, '三层标识，缺一不可', 11, GOLD, SANS, bold=True)
layers = [('图内', 'ImageGen 自带「AI生成」水印'),
          ('数据', 'ai_generated / license_type / license_note 三个字段'),
          ('界面', '首页、图集、详情、讲解立绘四处可见角标')]
for i, (h, d) in enumerate(layers):
    y = 4.02 + i * 0.72
    text(s, M, y, 0.6, 0.3, h, 10.5, CRIMSON, SANS, bold=True)
    text(s, M + 0.62, y, 5.5, 0.55, d, 10, MUTED, SANS, spacing=1.6)

x2 = 7.35
hr(s, x2, 2.3, 4.6, LINE)
text(s, x2, 2.5, 4.6, 0.3, '一条主动的边界', 11, GOLD, SANS, bold=True)
text(s, x2, 2.88, 4.7, 3.4,
     '传承人陈少芳、许炽光、伍洁仪是具名的真实人物。\n\n用 AIGC 生成面孔去对应真名，属于伪造肖像——所以他们的头像仍是占位图。\n\n数据结构、编号、简介都在，拿到授权照片即可替换。',
     10.5, MUTED, SANS, spacing=1.75)

text(s, M, 6.5, 11.2, 0.4,
     'TTS 说明：系统语音合成（Microsoft Huihui），非生成式模型，页面如实标注为「系统 TTS」，不写「AI 配音」。',
     9.5, MUTED, SANS)

# ---------- 09 测试 ----------
s = page(9)
kicker(s, '08', '测试')
title(s, '能被复现的结果，才算结果')

nums = [('33/33', '接口用例'), ('8/8', '合规检查'), ('17', '页面渲染巡检'), ('0', '控制台报错')]
for i, (v, k) in enumerate(nums):
    x = M + i * 2.9
    text(s, x, 2.25, 2.6, 0.7, v, 32, CRIMSON if i < 2 else PEACOCK, SERIF, bold=True, spacing=1.0)
    text(s, x, 3.0, 2.6, 0.3, k, 10, MUTED, SANS)

hr(s, M, 3.6, 11.3, LINE)

text(s, M, 3.78, 11.2, 0.3, '测试中发现的三条真实缺陷（已修复并回归）', 11, GOLD, SANS, bold=True)

bugs = [
    ('时区分桶错位', '趋势接口用 toISOString 按 UTC 截断，今天的数据落到昨天。改为本地日期拼接。'),
    ('接口契约不严', 'ai_generated 返回 1/0 而非布尔，前端 === true 失效。改在 service 出口统一 Boolean()。'),
    ('rpx 未被转换', 'calc(50% - 8rpx) 里的 rpx 不生效，图集双列退化成单列。改用 48.5% + space-between。'),
]
for i, (h, d) in enumerate(bugs):
    y = 4.2 + i * 0.92
    text(s, M, y, 0.32, 0.3, f'{i+1}', 10, GOLD, 'Consolas', bold=True)
    text(s, M + 0.42, y - 0.02, 2.3, 0.3, h, 11, INK, SANS, bold=True)
    text(s, M + 2.85, y - 0.02, 8.4, 0.6, d, 10, MUTED, SANS, spacing=1.6)

# ---------- 10 取舍 ----------
s = page(10)
kicker(s, '09', '取舍')
title(s, '三个我主动做的减法')

items = [
    ('不做 3D 数字人', '三维虚拟人需要建模、绑定、口型驱动，单机环境不可控；观众会盯着技术看，而不是看绣。'),
    ('不用 AI 生成传承人的脸', '具名真人不可伪造。宁可留白，也不拿生成面孔去对应真名。'),
    ('不追功能数量', '22 项功能里 P2 的收藏、分享海报、双主题切换默认不做，把精力放在"能跑通、能查证"。'),
]
for i, (h, d) in enumerate(items):
    y = 2.35 + i * 1.32
    hr(s, M, y - 0.12, 11.3, LINE)
    text(s, M, y + 0.02, 3.4, 0.35, h, 15, INK, SERIF, bold=True)
    text(s, M + 3.75, y + 0.02, 7.5, 0.8, d, 10.5, MUTED, SANS, spacing=1.75)

hr(s, M, 6.32, 11.3, LINE)
text(s, M, 6.5, 6.2, 0.4, '最大的不足：内容量。6 张图、8 个节点撑得起演示，撑不起"数字馆"。',
     10.5, CRIMSON_D, SANS)
text(s, 7.4, 6.5, 4.8, 0.4, '技术骨架已可扩展，缺的是持续的内容生产。', 10.5, MUTED, SANS)

prs.save(OUT)
print('saved', OUT, os.path.getsize(OUT) // 1024, 'KB', len(prs.slides.slides if hasattr(prs.slides, 'slides') else prs.slides._sldIdLst), 'slides')
