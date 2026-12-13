# -*- coding: utf-8 -*-
"""拾遗·广绣数字馆 答辩 PPT 生成器 —— 方向1 书卷气 grammar。
每页严格遵守可编辑 PPTX 四条硬约束：文字包 p/h、无渐变、背景挂 div、无 background-image。
"""
import os

OUT = os.path.join(os.path.dirname(__file__), "slides")
os.makedirs(OUT, exist_ok=True)

CSS = """
*{margin:0;padding:0;box-sizing:border-box}
body{width:960pt;height:540pt;background:#F4EFE4;font-family:"Noto Serif SC",serif;position:relative;overflow:hidden}
.band{position:absolute;left:0;top:0;width:14pt;height:540pt;background:#B93B28}
.rail{position:absolute;left:42pt;top:50pt;width:104pt;height:436pt;border-left:1px solid #C9BFA8;padding-left:14pt}
.rail p{font-family:"Noto Sans SC",sans-serif;font-size:12pt;color:#655B4B;line-height:2.0}
.rail p.tag{font-size:14pt;color:#8C2B1B;font-weight:bold;margin-bottom:8pt}
.main{position:absolute;left:170pt;top:48pt;width:742pt;height:436pt;overflow:hidden}
.eyebrow{font-family:"Noto Sans SC",sans-serif;font-size:12pt;color:#655B4B;letter-spacing:2pt}
h1{font-size:31pt;color:#1C1815;margin-top:8pt;line-height:1.32;font-weight:900}
.hair{width:742pt;height:1px;background:#C9BFA8;margin-top:16pt}
.page{position:absolute;right:44pt;bottom:22pt}
.page p{font-family:"Noto Sans SC",sans-serif;font-size:12pt;color:#655B4B}
.foot{position:absolute;left:170pt;top:488pt;width:742pt;border-top:1px solid #C9BFA8;padding-top:8pt}
.foot p{font-family:"Noto Sans SC",sans-serif;font-size:11pt;color:#655B4B}
.k{font-family:"Noto Sans SC",sans-serif;font-size:13pt;color:#8C2B1B;letter-spacing:2pt}
.v{font-size:19pt;color:#1C1815;line-height:1.6}
.vm{font-size:18pt;color:#4A4238;line-height:1.65}
.box{border:1px solid #C9BFA8;padding:12pt 14pt}
.boxred{background:#B93B28;padding:12pt 14pt}
.boxred p{color:#F4EFE4}
.red{color:#8C2B1B}
.note{margin-top:18pt;border-left:3pt solid #B93B28;padding-left:12pt}
.note p{font-size:18pt;color:#4A4238;line-height:1.6}
.rowline{display:flex;border-top:1px solid #C9BFA8;align-items:center;min-height:44pt}
.rowline:last-child{border-bottom:1px solid #C9BFA8}
.lab{width:110pt;font-family:"Noto Sans SC",sans-serif;font-size:14pt;color:#8C2B1B}
.val{flex:1;font-size:18pt;color:#1C1815;line-height:1.5}
.num{font-family:"Noto Serif SC",serif;font-size:38pt;color:#8C2B1B;font-weight:900;line-height:1}
.numcap{font-family:"Noto Sans SC",sans-serif;font-size:13pt;color:#655B4B;line-height:1.5; margin-top:6pt}
"""

def head():
    return '<!DOCTYPE html><html lang="zh"><head><meta charset="utf-8"><style>' + CSS + '</style></head><body><div class="band"></div>'

def rail(tag, lines):
    s = '<div class="rail"><p class="tag">' + tag + '</p>'
    for ln in lines:
        s += '<p>' + ln + '</p>'
    return s + '</div>'

def chrome(eyebrow, title, body, page_no, rail_tag, rail_lines):
    return (head() + rail(rail_tag, rail_lines) +
            '<div class="main"><p class="eyebrow">' + eyebrow + '</p><h1>' + title + '</h1><div class="hair"></div>' +
            body + '</div>' +
            '<div class="foot"><p>拾遗 · 广绣数字馆</p></div>' +
            '<div class="page"><p>' + page_no + '</p></div></body></html>')

pages = {}

# ---------- P1 封面 ----------
pages[1] = head() + """
<div class="rail"><p class="tag">01 / 12</p><p>拾遗</p><p>广绣数字馆</p><p>课程答辩</p><p>2026 · 12</p></div>
<div class="main" style="top:70pt">
<h1 style="font-size:76pt;line-height:1.25;letter-spacing:6pt">拾遗<br><span class="red">广绣</span>数字馆</h1>
<p class="vm" style="font-size:19pt;margin-top:26pt">AIGC 驱动的跨平台非遗数字展馆</p>
<div style="width:120pt;height:3pt;background:#B93B28;margin-top:30pt"></div>
</div>
<div style="position:absolute;left:780pt;top:150pt;width:66pt;height:66pt;background:#B93B28"><p style="font-size:28pt;color:#F4EFE4;text-align:center;line-height:66pt;font-weight:900">绣</p></div>
<div class="foot"><p>何迅毅 · 2420505310　｜　国家级非遗 · 粤绣（广绣）</p></div>
</body></html>"""

# ---------- P2 选题缘由 ----------
b = """
<div style="display:flex;gap:12pt;margin-top:26pt">
<div class="box" style="flex:1"><p class="k">难处</p><p class="v" style="margin-top:10pt">广绣散在书里、馆里、师傅手上</p><p class="vm" style="margin-top:8pt">照片讲不清针法怎么走、丝理怎么反光</p></div>
<div class="box" style="flex:1"><p class="k">做法</p><p class="v" style="margin-top:10pt">把史料与针法收成可查条目</p><p class="vm" style="margin-top:8pt">唐卢眉娘 → 明绣片入欧 → 清绣坊 → 2006 入选</p></div>
<div class="boxred" style="flex:1"><p class="k" style="color:#F4EFE4">结论</p><p class="v" style="margin-top:10pt">为传承，办这座数字馆</p><p class="vm" style="margin-top:8pt;color:#F4EFE4">只做四块：图集 / 时间轴 / 讲解 / 工序</p></div>
</div>
<div class="note"><p>钉、垫、拼、缀、铺五种针法，图稿到装裱八道工序——这些图片里没有，条目里能写清。</p></div>
"""
pages[2] = chrome("01 · 选题缘由", "为传承广绣办数字馆", b, "02", "目录", ["选题缘由", "功能实现", "AI 使用", "合规审查"])

# ---------- P3 PC 管理 ----------
b = """
<div style="margin-top:24pt">
<div class="rowline"><div class="lab"><p>内容生产</p></div><div class="val"><p>项目 / 时间轴 / 工序 / 传承人 / 文章与讲解，增删改查、排序、上下架</p></div></div>
<div class="rowline"><div class="lab"><p>授权登记</p></div><div class="val"><p>四字段 ai_generated · license_type · license_note · source_url，缺一不上架</p></div></div>
<div class="rowline"><div class="lab"><p>留言审核</p></div><div class="val"><p>通过 / 拒绝 / 删除，审核后移动端可见性同步</p></div></div>
<div class="rowline"><div class="lab"><p>账号与看板</p></div><div class="val"><p>JWT 登录、管理员 / 编辑双角色；概览三待办与趋势图</p></div></div>
</div>
<div class="note"><p>授权字段不填全，素材上不了架——合规做成流程，不靠记性。</p></div>
"""
pages[3] = chrome("02 · 功能实现", "PC 管理", b, "03", "功能实现", ["管理端 10 页", "内容生产", "授权登记", "留言审核"])

# ---------- P4 用户端界面 ----------
b = """
<div style="margin-top:24pt">
<p class="k">七页参观动线</p>
<div style="display:flex;gap:4pt;margin-top:12pt">
<div style="width:100pt;background:#B93B28;padding:8pt 2pt"><p style="font-size:11pt;color:#F4EFE4;text-align:center">首页</p></div>
<div style="width:100pt;border:1px solid #B93B28;padding:8pt 2pt"><p style="font-size:11pt;color:#8C2B1B;text-align:center">展馆</p></div>
<div style="width:100pt;border:1px solid #C9BFA8;padding:8pt 2pt"><p style="font-size:11pt;color:#1C1815;text-align:center">时间轴</p></div>
<div style="width:100pt;border:1px solid #C9BFA8;padding:8pt 2pt"><p style="font-size:11pt;color:#1C1815;text-align:center">工序</p></div>
<div style="width:100pt;border:1px solid #C9BFA8;padding:8pt 2pt"><p style="font-size:11pt;color:#1C1815;text-align:center">听讲解</p></div>
<div style="width:100pt;border:1px solid #C9BFA8;padding:8pt 2pt"><p style="font-size:11pt;color:#1C1815;text-align:center">详情</p></div>
<div style="width:100pt;border:1px solid #C9BFA8;padding:8pt 2pt"><p style="font-size:11pt;color:#1C1815;text-align:center">我的</p></div>
</div>
<div style="display:flex;gap:20pt;margin-top:24pt">
<div style="flex:1"><p class="k">图集 · 第二站</p><p class="v" style="margin-top:8pt">6 张绣品图双列网格 + 大图预览</p><p class="vm" style="margin-top:6pt">时间轴 8 节点、工序 8 道、传承人 3 位</p></div>
<div style="flex:1"><p class="k">讲解播放器</p><p class="v" style="margin-top:8pt">5 句 / 5 镜头 / 25.9 秒</p><p class="vm" style="margin-top:6pt">逐句高亮字幕；无音轨进「字幕预览模式」并标注</p></div>
</div>
<div class="note"><p>首页与三个 Tab 自定义导航，子页保留系统返回栏；收藏走本地存储，不依赖登录。</p></div>
"""
pages[4] = chrome("02 · 功能实现", "用户端界面", b, "04", "功能实现", ["移动端 7 页", "参观动线", "图集第二站", "讲解片"])

# ---------- P5 后端 ----------
b = """
<div style="margin-top:22pt">
<div class="rowline"><div class="lab"><p>接口层</p></div><div class="val"><p>routes → controllers，只接请求、按统一格式返回</p></div></div>
<div class="rowline"><div class="lab"><p>业务层</p></div><div class="val"><p>services，业务判断只在这一层；统一响应体与错误码</p></div></div>
<div class="rowline"><div class="lab"><p>数据层</p></div><div class="val"><p>dao → Knex → MySQL / SQLite（可切换）</p></div></div>
<div class="rowline"><div class="lab"><p>约束</p></div><div class="val"><p>参数化查询、JWT + 角色校验、限流 60s 10 次、分页钳制 ≤50</p></div></div>
</div>
<div class="note"><p>哪一层交给 AI 重写，都能单独换、单独测，其他层不动。接口以 docs/02-api.md 为唯一事实源。</p></div>
"""
pages[5] = chrome("02 · 功能实现", "后端", b, "05", "功能实现", ["四层架构", "单一事实源", "鉴权限流", "部署"])

# ---------- P6 Skill 配置 ----------
b = """
<div style="margin-top:22pt">
<div class="rowline"><div class="lab"><p>R1 组长</p></div><div class="val"><p>pm-agent → 文档三件套（docx · pptx · github）</p></div></div>
<div class="rowline"><div class="lab"><p>R2 后端</p></div><div class="val"><p>server-agent → 无需 Skill，Node 原生能力</p></div></div>
<div class="rowline"><div class="lab"><p>R3 PC / R4 移动</p></div><div class="val"><p>admin-agent · mobile-agent → frontend-design</p></div></div>
<div class="rowline"><div class="lab"><p>R5 素材测试</p></div><div class="val"><p>asset-qa-agent → ImageGen · VideoGen · playwright · 压缩</p></div></div>
</div>
<div class="note"><p>本作为个人完成，用 5 个子代理模拟 5 角色分工；各写各目录，接口以文档为唯一事实源。</p></div>
"""
pages[6] = chrome("03 · AI 使用", "Skill 配置", b, "06", "AI 使用", ["分工", "子代理", "按部分配 Skill", "验证留痕"])

# ---------- P7 提示词优化 ----------
b = """
<div style="display:flex;gap:14pt;margin-top:24pt">
<div class="box" style="flex:1"><p class="k">考核给的模板</p><p class="v" style="margin-top:10pt">拆模块优先级</p><p class="v">出表结构与接口清单</p><p class="v">指出合规风险</p><p class="vm" style="margin-top:8pt">用表格输出，标注需人工确认</p></div>
<div class="boxred" style="flex:1"><p class="k" style="color:#F4EFE4">改写后分派</p><p class="v" style="margin-top:10pt">后端加分层与参数化</p><p class="v">两端加 Token 与导航</p><p class="v">图像加「艺术示意非文物」</p><p class="vm" style="margin-top:8pt;color:#F4EFE4">AIGC 指图像与视频，语音标「系统 TTS」</p></div>
</div>
<div class="note"><p>模板骨架保留，项目约束叠加。标注「需人工确认」的地方，逐条查过再定稿。</p></div>
"""
pages[7] = chrome("03 · AI 使用", "提示词优化", b, "07", "AI 使用", ["提示词", "模板改写", "项目约束", "人工确认"])

# ---------- P8 迭代过程 ----------
b = """
<div style="display:flex;gap:10pt;margin-top:24pt">
<div style="flex:1"><div class="box"><p class="k">生成</p><p class="v" style="margin-top:8pt">骨架与 CRUD 一次成型</p></div></div>
<div style="flex:1"><div class="box"><p class="k">跑用例</p><p class="v" style="margin-top:8pt">33 条逐模块跑</p></div></div>
<div style="flex:1"><div class="box"><p class="k">修具体文件</p><p class="v" style="margin-top:8pt">定位到文件与行</p></div></div>
<div style="flex:1"><div class="boxred"><p class="k" style="color:#F4EFE4">留痕</p><p class="v" style="margin-top:8pt">证据进 docs/qa</p></div></div>
</div>
<div style="display:flex;gap:30pt;margin-top:26pt">
<div><p class="num">5</p><p class="numcap">测试报告记录的产品缺陷<br>其中 3 条真实代码缺陷</p></div>
<div><p class="num">3</p><p class="numcap">测试脚本自身问题<br>非产品缺陷</p></div>
<div style="flex:1"><p class="k">两个具体返工</p><p class="vm" style="margin-top:8pt">五镜头共用人物锚点帧，脸才不换；主视觉换无字底图，标题不再被压。</p></div>
</div>
"""
pages[8] = chrome("03 · AI 使用", "迭代过程", b, "08", "AI 使用", ["生成 → 跑 → 修", "逐文件修改", "缺陷记录", "留痕"])

# ---------- P9 效率提升 ----------
b = """
<div style="display:flex;gap:20pt;margin-top:26pt">
<div class="box" style="flex:1"><p class="k">省在哪里</p><p class="v" style="margin-top:12pt">接口不用照文档一行行敲</p><p class="v" style="margin-top:8pt">CRUD 与表单页基本一次成型</p><p class="vm" style="margin-top:12pt">分层骨架与字段声明表写得合理，可维护</p></div>
<div class="boxred" style="flex:1"><p class="k" style="color:#F4EFE4">时间投向</p><p class="v" style="margin-top:12pt">自测与合规</p><p class="v" style="margin-top:8pt">逐文件人工修复</p><p class="vm" style="margin-top:12pt;color:#F4EFE4">素材生成、压缩、登记、标识四道关口</p></div>
</div>
<div class="note"><p>AI 写的测试也需要被测试——断言写错字段导致假失败，这条是实打实踩出来的。</p></div>
"""
pages[9] = chrome("03 · AI 使用", "效率提升", b, "09", "AI 使用", ["效率", "时间再分配", "自测", "诚实边界"])

# ---------- P10 检查与证据 ----------
b = """
<div style="display:flex;gap:14pt;margin-top:22pt">
<div class="box" style="flex:1"><p class="k">注入与越权</p><p class="vm" style="margin-top:8pt">SQL 注入返回 400；editor 令牌调管理员接口返回 403</p></div>
<div class="box" style="flex:1"><p class="k">敏感信息与限流</p><p class="vm" style="margin-top:8pt">不返回 password_hash，手机号掩码；超限 429</p></div>
<div class="box" style="flex:1"><p class="k">素材与运行</p><p class="vm" style="margin-top:8pt">AI 角标常驻；iOS Safari 与安卓 Chrome 各走一遍</p></div>
</div>
<div style="display:flex;gap:34pt;margin-top:26pt">
<div><p class="num">33/33</p><p class="numcap">接口用例全过</p></div>
<div><p class="num">8/8</p><p class="numcap">合规检查全过</p></div>
<div><p class="num">17</p><p class="numcap">页页面巡检<br>零控制台报错</p></div>
<div style="flex:1"><p class="k">证据可查</p><p class="vm" style="margin-top:8pt">每项都留截图或命令输出，不靠「我注意了」。</p></div>
</div>
"""
pages[10] = chrome("04 · 合规审查", "检查与证据", b, "10", "合规审查", ["八项检查", "逐条留证", "越权实测", "回归"])

# ---------- P11 素材与授权 ----------
b = """
<div style="margin-top:22pt">
<p class="k">10 件上架素材 = 6 张图 + 3 张肖像 + 1 条成片（过程稿与备份不计）</p>
<div style="display:flex;gap:10pt;margin-top:16pt">
<div class="box" style="flex:1"><p class="k">生成</p><p class="vm" style="margin-top:8pt">提示词、工具、时间、种子值记进 prompts.md</p></div>
<div class="box" style="flex:1"><p class="k">压缩</p><p class="vm" style="margin-top:8pt">图片转 WebP，原文件不进工程</p></div>
<div class="box" style="flex:1"><p class="k">登记</p><p class="vm" style="margin-top:8pt">四字段逐条写，后台可筛未登记授权</p></div>
<div class="boxred" style="flex:1"><p class="k" style="color:#F4EFE4">标识</p><p class="vm" style="margin-top:8pt;color:#F4EFE4">AI 角标常驻，不藏在片尾</p></div>
</div>
</div>
<div class="note"><p>上架素材四道走完，缺一件登记就不给上架；传承人肖像用公开渠道真实照片并注明出处。</p></div>
"""
pages[11] = chrome("04 · 合规审查", "素材与授权", b, "11", "合规审查", ["素材清单", "四道关口", "AI 标识", "来源可溯"])

# ---------- P12 结尾 ----------
pages[12] = head() + """
<div class="rail"><p class="tag">感谢观看</p><p>拾遗</p><p>广绣数字馆</p><p>2026 · 12</p></div>
<div class="main" style="top:104pt">
<h1 style="font-size:64pt;letter-spacing:8pt">感谢观看</h1>
<div style="width:120pt;height:3pt;background:#B93B28;margin-top:28pt"></div>
<p class="v" style="font-size:18pt;margin-top:14pt">广绣的东西现在能查了；</p>
<p class="v" style="font-size:18pt;margin-top:6pt">愿<span class="red">一针一线</span>，继续被看见。</p>
</div>
<div class="foot"><p>拾遗 · 广绣数字馆　｜　2026.12</p></div>
</body></html>"""

for i in range(1, 13):
    with open(os.path.join(OUT, "%02d.html" % i), "w", encoding="utf-8") as f:
        f.write(pages[i])

print("已生成 %d 页 → %s" % (len(pages), OUT))
