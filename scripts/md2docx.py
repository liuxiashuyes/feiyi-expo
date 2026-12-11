# -*- coding: utf-8 -*-
"""
Markdown -> DOCX（中文报告排版）

用法：
    python scripts/md2docx.py <输入.md> <输出.docx> [--title 文档名] [--name 姓名] [--sid 学号]

排版约定：
    A4 / 上下 2.54cm / 左右 3.17cm；正文 宋体小四、1.5 倍行距、首行缩进 2 字符；
    标题黑体；代码块 Consolas 9pt + 浅底；表格 Table Grid + 表头底纹 + 跨页重复表头；
    封面 + 目录（TOC 域，打开后 Ctrl+A → F9 更新页码）+ 页眉页脚页码。
"""
import os
import re
import sys
import tempfile

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

BODY_EA = '宋体'
BODY_ASCII = 'Times New Roman'
HEAD_EA = '黑体'
MONO = 'Consolas'
INK = RGBColor(0x1A, 0x1A, 0x1A)
GRAY = RGBColor(0x59, 0x59, 0x59)
ACCENT = RGBColor(0x8C, 0x2F, 0x22)   # 绛红，与项目主题一致

EMOJI_RE = re.compile(
    '[\U0001F300-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u2705\u274C\u26A0]')
INLINE_RE = re.compile(r'(\*\*.+?\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|\*[^*\n]+\*)')


# ---------------------------------------------------------------- 基础工具

def set_font(run, ea=BODY_EA, ascii_font=BODY_ASCII, size=None,
             bold=None, color=None, italic=None):
    if size is not None:
        run.font.size = Pt(size)
    if bold is not None:
        run.font.bold = bold
    if italic is not None:
        run.font.italic = italic
    if color is not None:
        run.font.color.rgb = color
    run.font.name = ascii_font
    rpr = run._element.get_or_add_rPr()
    rfonts = rpr.find(qn('w:rFonts'))
    if rfonts is None:
        rfonts = OxmlElement('w:rFonts')
        rpr.append(rfonts)
    rfonts.set(qn('w:ascii'), ascii_font)
    rfonts.set(qn('w:hAnsi'), ascii_font)
    rfonts.set(qn('w:eastAsia'), ea)
    rfonts.set(qn('w:cs'), ascii_font)


PPR_AFTER_SHD = (
    'w:tabs', 'w:suppressAutoHyphens', 'w:kinsoku', 'w:wordWrap', 'w:overflowPunct',
    'w:topLinePunct', 'w:autoSpaceDE', 'w:autoSpaceDN', 'w:bidi', 'w:adjustRightInd',
    'w:snapToGrid', 'w:spacing', 'w:ind', 'w:contextualSpacing', 'w:mirrorIndents',
    'w:suppressOverlap', 'w:jc', 'w:textDirection', 'w:textAlignment',
    'w:textboxTightWrap', 'w:outlineLvl', 'w:divId', 'w:cnfStyle', 'w:rPr',
    'w:sectPr', 'w:pPrChange',
)
TCPR_AFTER_SHD = ('w:noWrap', 'w:tcMar', 'w:textDirection', 'w:tcFitText',
                  'w:vAlign', 'w:hideMark')


def shade(element, hex_fill):
    """给段落或单元格加底纹（按 OOXML 规定顺序插入）。"""
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), hex_fill)
    if element.tag == qn('w:tc'):
        pr = element.get_or_add_tcPr()
        pr.insert_element_before(shd, *TCPR_AFTER_SHD)
    else:
        pr = element.get_or_add_pPr()
        pr.insert_element_before(shd, *PPR_AFTER_SHD)


def para_border(paragraph, side='left', size=18, color='C9BFB0'):
    ppr = paragraph._p.get_or_add_pPr()
    pbdr = ppr.find(qn('w:pBdr'))
    if pbdr is None:
        pbdr = OxmlElement('w:pBdr')
        ppr.insert_element_before(pbdr, 'w:shd', *PPR_AFTER_SHD)
    el = OxmlElement('w:%s' % side)
    el.set(qn('w:val'), 'single')
    el.set(qn('w:sz'), str(size))
    el.set(qn('w:space'), '8')
    el.set(qn('w:color'), color)
    pbdr.append(el)


def repeat_header(row):
    trpr = row._tr.get_or_add_trPr()
    el = OxmlElement('w:tblHeader')
    el.set(qn('w:val'), 'true')
    trpr.append(el)


def cant_split(row):
    trpr = row._tr.get_or_add_trPr()
    el = OxmlElement('w:cantSplit')
    el.set(qn('w:val'), 'true')
    trpr.append(el)


def clean(text):
    text = EMOJI_RE.sub('', text)
    return text.replace('\u200b', '').strip()


def disp_width(s):
    """中文按 2 个宽度计。"""
    n = 0
    for ch in s:
        n += 2 if ord(ch) > 0x2E80 else 1
    return n


# ---------------------------------------------------------------- 行内样式

def add_inline(paragraph, text, size=12, ea=BODY_EA, color=INK, bold=False):
    text = clean(text)
    for token in INLINE_RE.split(text):
        if not token:
            continue
        if token.startswith('**') and token.endswith('**') and len(token) > 4:
            run = paragraph.add_run(token[2:-2])
            set_font(run, ea=ea, size=size, bold=True, color=color)
        elif token.startswith('`') and token.endswith('`') and len(token) > 2:
            run = paragraph.add_run(token[1:-1])
            set_font(run, ea=ea, ascii_font=MONO, size=size - 1, bold=bold, color=color)
            run.font.color.rgb = RGBColor(0x8C, 0x2F, 0x22)
        elif token.startswith('[') and '](' in token:
            label = token[1:token.index('](')]
            run = paragraph.add_run(label)
            set_font(run, ea=ea, size=size, bold=bold, color=color)
        elif token.startswith('*') and token.endswith('*') and len(token) > 2:
            run = paragraph.add_run(token[1:-1])
            set_font(run, ea=ea, size=size, bold=bold, italic=True, color=color)
        else:
            run = paragraph.add_run(token)
            set_font(run, ea=ea, size=size, bold=bold, color=color)
    return paragraph


# ---------------------------------------------------------------- 样式表

def build_styles(doc):
    normal = doc.styles['Normal']
    normal.font.size = Pt(12)
    normal.font.name = BODY_ASCII
    normal.element.rPr.rFonts.set(qn('w:eastAsia'), BODY_EA)
    pf = normal.paragraph_format
    pf.line_spacing = 1.5
    pf.space_before = Pt(0)
    pf.space_after = Pt(4)

    specs = {
        'Heading 1': (18, 18, 10),
        'Heading 2': (15, 14, 8),
        'Heading 3': (13, 12, 6),
        'Heading 4': (12, 10, 4),
    }
    for name, (size, before, after) in specs.items():
        st = doc.styles[name]
        st.font.size = Pt(size)
        st.font.bold = True
        st.font.color.rgb = INK if name != 'Heading 1' else ACCENT
        st.font.name = BODY_ASCII
        st.element.rPr.rFonts.set(qn('w:eastAsia'), HEAD_EA)
        st.paragraph_format.space_before = Pt(before)
        st.paragraph_format.space_after = Pt(after)
        st.paragraph_format.line_spacing = 1.3
        st.paragraph_format.keep_with_next = True
        st.paragraph_format.first_line_indent = Pt(0)


def page_setup(doc):
    sec = doc.sections[0]
    sec.page_width = Cm(21)
    sec.page_height = Cm(29.7)
    sec.top_margin = Cm(2.54)
    sec.bottom_margin = Cm(2.54)
    sec.left_margin = Cm(3.17)
    sec.right_margin = Cm(3.17)
    sec.header_distance = Cm(1.5)
    sec.footer_distance = Cm(1.5)
    return sec


def add_field(paragraph, instr, placeholder=''):
    run = paragraph.add_run()
    begin = OxmlElement('w:fldChar')
    begin.set(qn('w:fldCharType'), 'begin')
    begin.set(qn('w:dirty'), 'true')
    run._r.append(begin)

    run2 = paragraph.add_run()
    it = OxmlElement('w:instrText')
    it.set(qn('xml:space'), 'preserve')
    it.text = instr
    run2._r.append(it)

    run3 = paragraph.add_run()
    sep = OxmlElement('w:fldChar')
    sep.set(qn('w:fldCharType'), 'separate')
    run3._r.append(sep)

    run4 = paragraph.add_run(placeholder)
    set_font(run4, size=9, color=GRAY)

    run5 = paragraph.add_run()
    end = OxmlElement('w:fldChar')
    end.set(qn('w:fldCharType'), 'end')
    run5._r.append(end)


def build_header_footer(doc, title):
    sec = doc.sections[-1]
    sec.different_first_page_header_footer = True

    hp = sec.header.paragraphs[0]
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    run = hp.add_run(title)
    set_font(run, size=9, color=GRAY)

    fp = sec.footer.paragraphs[0]
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r1 = fp.add_run('第 ')
    set_font(r1, size=9, color=GRAY)
    add_field(fp, 'PAGE', '1')
    r2 = fp.add_run(' 页')
    set_font(r2, size=9, color=GRAY)


def build_cover(doc, title, subtitle, name, sid):
    for _ in range(3):
        p = doc.add_paragraph()
        p.paragraph_format.line_spacing = 1.0

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run('网页前端技术 · 综合大作业')
    set_font(run, ea=HEAD_EA, size=14, color=GRAY)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(28)
    run = p.add_run('拾遗 · 广绣数字馆')
    set_font(run, ea=HEAD_EA, size=30, bold=True, color=ACCENT)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run('AIGC 驱动的跨平台非遗数字展馆')
    set_font(run, ea=HEAD_EA, size=13, color=GRAY)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(48)
    run = p.add_run(title)
    set_font(run, ea=HEAD_EA, size=26, bold=True, color=INK)

    if subtitle:
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p.add_run(subtitle)
        set_font(run, size=12, color=GRAY)

    for _ in range(4):
        p = doc.add_paragraph()
        p.paragraph_format.line_spacing = 1.0

    info = [
        ('课　　程', '网页前端技术'),
        ('项目名称', '拾遗 · 广绣数字馆（粤绣 / 广绣）'),
        ('技术栈', 'Express + MySQL｜Vue 3 + Element Plus｜uni-app（H5）'),
        ('姓　　名', name or '＿＿＿＿＿＿'),
        ('学　　号', sid or '＿＿＿＿＿＿'),
        ('提交日期', '2026 年 12 月'),
    ]
    table = doc.add_table(rows=len(info), cols=2)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    for i, (k, v) in enumerate(info):
        row = table.rows[i]
        cant_split(row)
        row.cells[0].width = Cm(3.4)
        row.cells[1].width = Cm(9.6)
        for j, text in enumerate((k, v)):
            cell = row.cells[j]
            para = cell.paragraphs[0]
            para.paragraph_format.space_after = Pt(2)
            para.paragraph_format.line_spacing = 1.2
            run = para.add_run(text)
            set_font(run, ea=BODY_EA, size=11.5,
                     bold=(j == 0), color=GRAY if j == 0 else INK)

    doc.add_page_break()


def build_toc(doc):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = p.add_run('目　　录')
    set_font(run, ea=HEAD_EA, size=18, bold=True, color=INK)
    p.paragraph_format.space_after = Pt(12)

    holder = doc.add_paragraph()
    add_field(holder, 'TOC \\o "1-3" \\h \\z \\u',
              '（目录页码由 Word 生成：打开文档后按 Ctrl+A，再按 F9 选择「只更新页码」或「更新整个目录」）')
    doc.add_page_break()


# ---------------------------------------------------------------- 块级渲染

ER_REL = {
    '||--o{': '1 ── N',
    '||--|{': '1 ── N（至少一条）',
    '}o--||': 'N ── 1',
    '}|--||': 'N ── 1（至少一条）',
    '||--||': '1 ── 1',
    '}o--o{': 'N ── N',
}


def render_er(doc, lines):
    """把 mermaid erDiagram 转成中文关系说明。"""
    for line in lines:
        text = line.strip()
        if not text or text.startswith('erDiagram'):
            continue
        m = re.match(r'^(\S+)\s+(\S+)\s+(\S+)\s*:\s*"?(.*?)"?$', text)
        if not m:
            continue
        left, rel, right, label = m.groups()
        arrow = ER_REL.get(rel)
        if arrow is None:
            continue
        p = doc.add_paragraph()
        pf = p.paragraph_format
        pf.left_indent = Cm(0.8)
        pf.first_line_indent = Pt(0)
        pf.space_after = Pt(2)
        pf.line_spacing = 1.5
        run = p.add_run(left)
        set_font(run, ascii_font=MONO, size=10.5, bold=True)
        run = p.add_run('  %s  ' % arrow)
        set_font(run, size=10.5, color=GRAY)
        run = p.add_run(right)
        set_font(run, ascii_font=MONO, size=10.5, bold=True)
        run = p.add_run('　（%s）' % label)
        set_font(run, size=10.5, color=GRAY)


SKETCH_CHARS = ('┌', '│', '└', '├', '╭', '╰')
WIRE_CHARS = ('┌', '┐', '╭', '╮')


def render_sketch(doc, lines, img_dir, name):
    """ASCII 原型草图：优先栅格化成图片，保证边框对齐。"""
    from sketch_img import render_block
    got = render_block(lines, img_dir, name)
    if not got:
        return False
    path, w, h = got
    cols = max(sum(2 if ord(c) > 0x2E80 else 1 for c in l) for l in lines)
    width_cm = min(13.5, 0.30 * cols)
    height_cm = width_cm * h / float(w)
    if height_cm > 20.0:
        width_cm *= 20.0 / height_cm
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.first_line_indent = Pt(0)
    run = p.add_run()
    run.add_picture(path, width=Cm(width_cm))
    return True


def render_code(doc, lines):
    # 含制表符的结构图：用新宋体（中英文严格 1:2），否则用 Consolas
    is_sketch = any(ch in line for line in lines for ch in SKETCH_CHARS)
    font = 'NSimSun' if is_sketch else MONO
    size = 9
    if is_sketch:
        cols = max(sum(2 if ord(c) > 0x2E80 else 1 for c in l) for l in lines)
        size = max(6.5, min(9.0, 794.0 / cols))
    for idx, line in enumerate(lines):
        p = doc.add_paragraph()
        pf = p.paragraph_format
        pf.line_spacing = Pt(12) if is_sketch else 1.0
        pf.space_before = Pt(3 if idx == 0 else 0)
        pf.space_after = Pt(3 if idx == len(lines) - 1 else 0)
        pf.left_indent = Cm(0.4)
        pf.first_line_indent = Pt(0)
        pf.keep_with_next = idx < len(lines) - 1
        shade(p._p, 'F6F3EE')
        para_border(p, 'left', 12, 'D8CFC0')
        run = p.add_run(line if line else ' ')
        set_font(run, ea=font, ascii_font=font, size=size,
                 color=RGBColor(0x33, 0x33, 0x33))


def column_widths(rows, avail=14.66):
    """按内容长度分配列宽，并给过窄列设下限，避免「访 客」式折行。"""
    ncol = len(rows[0])
    nat = []
    for c in range(ncol):
        w = max([disp_width(clean(r[c])) for r in rows] + [4])
        nat.append(min(max(w, 6), 44))
    total = sum(nat)
    widths = [avail * n / total for n in nat]

    if ncol <= 3:
        floor = 2.8
    elif ncol <= 5:
        floor = 2.0
    elif ncol <= 7:
        floor = 1.7
    else:
        floor = 1.4

    for _ in range(5):
        need = sum(max(0.0, floor - w) for w in widths)
        if need < 0.01:
            break
        spare = [i for i, w in enumerate(widths) if w > floor + 0.6]
        if not spare:
            break
        spare_total = sum(widths[i] - floor for i in spare)
        for i in spare:
            widths[i] -= need * (widths[i] - floor) / spare_total
        widths = [max(w, floor) for w in widths]

    scale = avail / sum(widths)
    return [w * scale for w in widths]


TBLPR_AFTER_CELLMAR = ('w:tblLook', 'w:tblCaption', 'w:tblDescription')


def set_cell_margins(table, left_dxa=70, right_dxa=70):
    tbl_pr = table._tbl.tblPr
    mar = OxmlElement('w:tblCellMar')
    for side, val in (('w:left', left_dxa), ('w:right', right_dxa)):
        el = OxmlElement(side)
        el.set(qn('w:w'), str(val))
        el.set(qn('w:type'), 'dxa')
        mar.append(el)
    tbl_pr.insert_element_before(mar, *TBLPR_AFTER_CELLMAR)


def allow_word_break(paragraph):
    """允许西文在单词中间换行，避免长 URL / 路径撑破单元格。"""
    ppr = paragraph._p.get_or_add_pPr()
    el = OxmlElement('w:wordWrap')
    el.set(qn('w:val'), 'true')
    ppr.insert_element_before(el, 'w:overflowPunct', 'w:topLinePunct',
                              'w:autoSpaceDE', 'w:autoSpaceDN', 'w:bidi',
                              'w:adjustRightInd', 'w:snapToGrid', 'w:spacing',
                              'w:ind', 'w:contextualSpacing', 'w:mirrorIndents',
                              'w:suppressOverlap', 'w:jc', 'w:textDirection',
                              'w:textAlignment', 'w:textboxTightWrap',
                              'w:outlineLvl', 'w:divId', 'w:cnfStyle', 'w:rPr',
                              'w:sectPr', 'w:pPrChange')


def render_table(doc, rows):
    header, body = rows[0], rows[1:]
    ncol = len(header)
    table = doc.add_table(rows=len(rows), cols=ncol)
    table.style = 'Table Grid'
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = True

    if ncol <= 4:
        cell_size = 9.5
        set_cell_margins(table)
    elif ncol <= 6:
        cell_size = 9.0
        set_cell_margins(table)
    else:
        cell_size = 8.2
        set_cell_margins(table, 45, 45)

    widths = column_widths(rows)

    for ri, cells in enumerate(rows):
        row = table.rows[ri]
        cant_split(row)
        if ri == 0:
            repeat_header(row)
        for ci in range(ncol):
            cell = row.cells[ci]
            cell.width = Cm(widths[ci])
            para = cell.paragraphs[0]
            pf = para.paragraph_format
            pf.space_before = Pt(2)
            pf.space_after = Pt(2)
            pf.line_spacing = 1.15
            pf.first_line_indent = Pt(0)
            allow_word_break(para)
            if ri == 0:
                para.alignment = WD_ALIGN_PARAGRAPH.CENTER
                shade(cell._tc, 'EFE9DE')
            add_inline(para, cells[ci], size=cell_size, bold=(ri == 0))

    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_after = Pt(4)
    spacer.paragraph_format.line_spacing = 1.0


def render_quote(doc, lines):
    text = ' '.join(l.strip() for l in lines)
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.left_indent = Cm(0.6)
    pf.first_line_indent = Pt(0)
    pf.space_before = Pt(4)
    pf.space_after = Pt(6)
    para_border(p, 'left', 18, 'C9BFB0')
    add_inline(p, text, size=11, color=GRAY)


def render_list_item(doc, marker, text, level=0):
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.left_indent = Cm(0.74 + 0.74 * level)
    pf.first_line_indent = Cm(-0.74) if marker else Pt(0)
    pf.space_after = Pt(2)
    pf.line_spacing = 1.5
    if marker:
        run = p.add_run(marker + ' ')
        set_font(run, size=12, color=INK)
    add_inline(p, text, size=12)


def render_paragraph(doc, text):
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.first_line_indent = Cm(0.85)
    pf.line_spacing = 1.5
    pf.space_after = Pt(4)
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    add_inline(p, text, size=12)


TABLE_SEP_RE = re.compile(r'^\|?[\s:\-\|]+\|[\s:\-\|]*$')


def split_row(line):
    line = line.strip()
    if line.startswith('|'):
        line = line[1:]
    if line.endswith('|'):
        line = line[:-1]
    return [c.strip() for c in line.split('|')]


def convert(md_path, out_path, title, subtitle, name, sid, img_dir=None):
    with open(md_path, encoding='utf-8') as fh:
        lines = fh.read().split('\n')

    if img_dir is None:
        img_dir = os.path.join(tempfile.gettempdir(), 'feiyi_sketch')
    sketch_no = [0]
    stem = os.path.splitext(os.path.basename(out_path))[0]

    doc = Document()
    page_setup(doc)
    build_styles(doc)
    build_cover(doc, title, subtitle, name, sid)
    build_toc(doc)
    build_header_footer(doc, f'{title}　|　拾遗 · 广绣数字馆')

    i = 0
    first_h1_skipped = False
    n = len(lines)
    while i < n:
        line = lines[i]
        stripped = line.strip()

        # 代码块
        if stripped.startswith('```'):
            lang = stripped[3:].strip()
            i += 1
            buf = []
            while i < n and not lines[i].strip().startswith('```'):
                buf.append(lines[i].rstrip('\n'))
                i += 1
            i += 1
            if lang == 'mermaid':
                p = doc.add_paragraph()
                p.paragraph_format.first_line_indent = Pt(0)
                p.paragraph_format.space_after = Pt(4)
                run = p.add_run('实体关系（ER）：')
                set_font(run, ea=HEAD_EA, size=11, bold=True)
                render_er(doc, buf)
            elif any(ch in ln for ln in buf for ch in WIRE_CHARS) and \
                    max(sum(2 if ord(c) > 0x2E80 else 1 for c in l) for l in buf) <= 70:
                sketch_no[0] += 1
                if not render_sketch(doc, buf, img_dir, '%s-sketch-%d' % (stem, sketch_no[0])):
                    render_code(doc, buf)
            else:
                render_code(doc, buf)
            continue

        # 空行
        if not stripped:
            i += 1
            continue

        # 分隔线
        if re.match(r'^(-{3,}|\*{3,}|_{3,})$', stripped):
            p = doc.add_paragraph()
            p.paragraph_format.space_before = Pt(2)
            p.paragraph_format.space_after = Pt(2)
            para_border(p, 'bottom', 6, 'DCD5C8')
            i += 1
            continue

        # 标题
        m = re.match(r'^(#{1,6})\s+(.*)$', stripped)
        if m:
            level = len(m.group(1))
            text = clean(m.group(2))
            if level == 1 and not first_h1_skipped:
                # 文档标题已上封面，正文不再重复
                first_h1_skipped = True
                i += 1
                continue
            # 正文从 ## 起，映射为 Heading 1 / 2 / 3，使目录层级正确
            style_level = min(max(level - 1, 1), 4)
            p = doc.add_paragraph(text, style='Heading %d' % style_level)
            if style_level == 1:
                p.paragraph_format.space_before = Pt(16)
            i += 1
            continue

        # 表格
        if stripped.startswith('|') and i + 1 < n and TABLE_SEP_RE.match(lines[i + 1].strip()):
            rows = [split_row(stripped)]
            i += 2
            while i < n and lines[i].strip().startswith('|'):
                rows.append(split_row(lines[i]))
                i += 1
            ncol = len(rows[0])
            rows = [r + [''] * (ncol - len(r)) if len(r) < ncol else r[:ncol] for r in rows]
            render_table(doc, rows)
            continue

        # 引用
        if stripped.startswith('>'):
            buf = []
            while i < n and lines[i].strip().startswith('>'):
                buf.append(lines[i].strip()[1:])
                i += 1
            render_quote(doc, buf)
            continue

        # 列表
        m = re.match(r'^(\s*)([-*+]|\d+[.)])\s+(.*)$', line)
        if m:
            indent = len(m.group(1))
            level = 1 if indent >= 2 else 0
            marker = m.group(2)
            text = m.group(3)
            # 收集续行
            i += 1
            while i < n:
                nxt = lines[i]
                if not nxt.strip() or re.match(r'^\s*([-*+]|\d+[.)])\s+', nxt) \
                        or nxt.strip().startswith(('|', '#', '>', '```')):
                    break
                text += ' ' + nxt.strip()
                i += 1
            if marker in '-*+':
                render_list_item(doc, '•', text, level)
            else:
                render_list_item(doc, marker.rstrip(')'), text, level)
            continue

        # 普通段落（合并软换行）
        buf = [stripped]
        i += 1
        while i < n:
            nxt = lines[i].strip()
            if not nxt or nxt.startswith(('|', '#', '>', '```')) \
                    or re.match(r'^\s*([-*+]|\d+[.)])\s+', lines[i]) \
                    or re.match(r'^(-{3,}|\*{3,}|_{3,})$', nxt):
                break
            buf.append(nxt)
            i += 1
        render_paragraph(doc, ' '.join(buf))

    doc.core_properties.title = title
    doc.core_properties.subject = '网页前端技术综合大作业'
    doc.core_properties.author = name or '拾遗 · 广绣数字馆'
    doc.save(out_path)
    return out_path


def main():
    args = sys.argv[1:]
    if len(args) < 2:
        print(__doc__)
        return 1
    md_path, out_path = args[0], args[1]
    opts = {'--title': '', '--sub': '', '--name': '', '--sid': ''}
    k = 2
    while k < len(args):
        if args[k] in opts:
            opts[args[k]] = args[k + 1]
            k += 2
        else:
            k += 1
    title = opts['--title'] or os.path.splitext(os.path.basename(md_path))[0]
    out = convert(md_path, out_path, title, opts['--sub'], opts['--name'], opts['--sid'])
    print('ok ->', out, os.path.getsize(out) // 1024, 'KB')
    return 0


if __name__ == '__main__':
    sys.exit(main())
