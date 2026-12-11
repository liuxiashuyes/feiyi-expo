# -*- coding: utf-8 -*-
"""
把 Markdown 里的 ASCII 原型草图栅格化成 PNG。

原因：Word 里中英文字宽比不等于 2:1，等宽字体下的方框必然错位；
这里按「ASCII 占 1 格、中文占 2 格」的固定网格绘制，制表符用矢量线段画出，
保证边框严丝合缝。
"""
import os

import re

from PIL import Image, ImageDraw, ImageFont

EMOJI_RE = re.compile('[\U0001F300-\U0001FAFF\u2600-\u27BF\u2B00-\u2BFF\uFE0F]')

FONT_ASCII = 'C:/Windows/Fonts/consola.ttf'
FONT_CJK = 'C:/Windows/Fonts/msyh.ttc'
FONT_SYM = 'C:/Windows/Fonts/seguisym.ttf'
SIZE = 40
LINE_H = 46
BG = '#F9F7F3'
FG = '#222222'

# 制表符 -> 四向线段（u/d/l/r）
BOX = {
    '─': 'lr', '│': 'ud', '┌': 'dr', '┐': 'dl', '└': 'ur', '┘': 'ul',
    '├': 'udr', '┤': 'udl', '┬': 'dlr', '┴': 'ulr', '┼': 'udlr',
    '╭': 'dr', '╮': 'dl', '╰': 'ur', '╯': 'ul',
    '━': 'lr', '┃': 'ud',
}


def _draw_box(draw, ch, x, y, a, lw):
    dirs = BOX.get(ch, '')
    cx, cy = x + a / 2.0, y + LINE_H / 2.0
    if 'l' in dirs:
        draw.line([(x, cy), (cx, cy)], fill=FG, width=lw)
    if 'r' in dirs:
        draw.line([(cx, cy), (x + a, cy)], fill=FG, width=lw)
    if 'u' in dirs:
        draw.line([(cx, y), (cx, cy)], fill=FG, width=lw)
    if 'd' in dirs:
        draw.line([(cx, cy), (cx, y + LINE_H)], fill=FG, width=lw)


def _cmap_of(path):
    try:
        from fontTools.ttLib import TTFont
        return set(TTFont(path, fontNumber=0).getBestCmap().keys())
    except Exception:
        return None


ASCII_CMAP = _cmap_of(FONT_ASCII)
SYM_CMAPS = [(p, _cmap_of(p)) for p in (FONT_SYM, FONT_CJK)]


def _in_ascii_font(ch):
    if ASCII_CMAP is None:
        return ord(ch) < 128
    return ord(ch) in ASCII_CMAP


def _sym_font(ch, fonts):
    """在符号字体里挑一个真正含该字形的。"""
    for path, font in fonts:
        cmap = dict(SYM_CMAPS).get(path)
        if cmap is None or ord(ch) in cmap:
            return font
    return fonts[-1][1]


def normalize(lines):
    """把每行最后一个框线字符对齐到同一列，修正手工草图 ±1~3 格的抖动。"""
    from collections import Counter
    data = []
    for ln in lines:
        cells, col = [], 0
        for ch in ln:
            w = 2 if ord(ch) > 0x2E80 else 1
            cells.append((col, ch, w))
            col += w
        data.append(cells)

    lasts = []
    for cells in data:
        for k in range(len(cells) - 1, -1, -1):
            if cells[k][1] in BOX:
                lasts.append(cells[k][0])
                break
    if not lasts:
        return lines
    target = Counter(lasts).most_common(1)[0][0]

    out = []
    for cells in data:
        idx = None
        for k in range(len(cells) - 1, -1, -1):
            if cells[k][1] in BOX:
                idx = k
                break
        if idx is not None:
            diff = target - cells[idx][0]
            if diff > 0:
                cells = cells[:idx] + [(0, ' ', 1)] * diff + cells[idx:]
            elif diff < 0:
                # 先吃边框右侧（注释间隔）的空格，再吃左侧空格，避免推移正文
                need = -diff
                cells = list(cells)
                k = idx + 1
                while need > 0 and k < len(cells) and cells[k][1] == ' ':
                    del cells[k]
                    need -= 1
                k = idx - 1
                while need > 0 and k >= 0 and cells[k][1] == ' ':
                    del cells[k]
                    need -= 1
                    k -= 1
        out.append(''.join(ch for _, ch, _ in cells))
    return out


def render(lines, out_path):
    f_a = ImageFont.truetype(FONT_ASCII, SIZE)
    f_c = ImageFont.truetype(FONT_CJK, SIZE)
    sym_fonts = []
    for path, ratio in ((FONT_SYM, 0.72), (FONT_CJK, 0.56)):
        try:
            sym_fonts.append((path, ImageFont.truetype(path, int(SIZE * ratio))))
        except Exception:
            pass
    if not sym_fonts:
        sym_fonts = [(FONT_CJK, f_c)]
    a = float(f_a.getlength('M'))
    pad = 8
    lines = [EMOJI_RE.sub('', l) for l in lines]
    lines = normalize(lines)

    cols = 0
    for line in lines:
        cols = max(cols, sum(2 if ord(c) > 0x2E80 else 1 for c in line))
    width = int(cols * a) + pad * 2
    height = int(len(lines) * LINE_H) + pad * 2

    img = Image.new('RGB', (width, height), BG)
    draw = ImageDraw.Draw(img)
    lw = max(2, int(round(a / 11)))

    for row, line in enumerate(lines):
        x = float(pad)
        y = pad + row * LINE_H
        for ch in line:
            if ch in BOX:
                _draw_box(draw, ch, x, y, a, lw)
                x += a
            elif ord(ch) > 0x2E80:
                w = f_c.getlength(ch)
                draw.text((x + (2 * a - w) / 2, y + 2), ch, font=f_c, fill=FG)
                x += 2 * a
            elif _in_ascii_font(ch):
                draw.text((x, y + 2), ch, font=f_a, fill=FG)
                x += a
            else:
                # Consolas 缺字形（如 ▶ Ⅶ），改用中文字体缩小到 1 格内
                f_s = _sym_font(ch, sym_fonts)
                w = f_s.getlength(ch)
                draw.text((x + (a - w) / 2, y + 6), ch, font=f_s, fill=FG)
                x += a

    img.save(out_path)
    return width, height


def render_block(lines, out_dir, name):
    try:
        os.makedirs(out_dir, exist_ok=True)
        path = os.path.join(out_dir, name + '.png')
        w, h = render(lines, path)
        return path, w, h
    except Exception as exc:  # 字体缺失等情况退回文本块
        print('  草图栅格化失败（%s），退回文本块' % exc)
        return None
