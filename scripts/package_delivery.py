# -*- coding: utf-8 -*-
"""
生成交付目录：E:/前端工程文件/大作业/交付

用法：
    python scripts/package_delivery.py [学号] [姓名]

产物（<stem> = 学号-姓名-综合大作业）：
    交付/01-需求与设计说明书.docx  ... 05-AI使用声明.docx
    交付/答辩PPT-拾遗广绣.pptx
    交付/Git仓库地址与运行说明.txt
    交付/<stem>-doc.zip     文档 + PPT + 测试证据截图
    交付/<stem>-src.zip     完整源代码（后端 + PC 端 + 移动端）
"""
import os
import shutil
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(os.path.dirname(ROOT), '交付')

DOCS = [
    ('01-需求与设计说明书.docx', 'docs/01-需求与设计说明书.md',
     '需求与设计说明书', '功能清单 · 表结构 · 接口清单 · 原型草图 · 分工与进度'),
    ('02-接口自测报告.docx', 'docs/03-接口自测报告.md',
     '接口自测报告', '33 条用例 · 六项必做检查 · 证据索引'),
    ('03-测试报告.docx', 'docs/04-测试报告.md',
     '测试报告', '接口自动化 · 合规检查 · UI 巡检 · 构建验证'),
    ('04-素材来源与授权清单.docx', 'docs/05-素材来源与授权清单.md',
     '素材来源与授权清单', '图像 · 音频 · 视频 · 肖像 · 开源组件'),
    ('05-AI使用声明.docx', 'docs/06-AI使用声明.md',
     'AI 使用声明', '工具边界 · 环节记录 · 人工修改与承诺'),
]

EXCLUDE_DIRS = {
    'node_modules', '.git', 'dist', 'logs', '__pycache__', '.vite', '.cache',
    'dist-submit', '答辩-拾遗广绣', '.slidep', '交付',
}
EXCLUDE_EXT = {'.log', '.sqlite3', '.pdb'}
SRC_INCLUDE = ['server', 'admin', 'mobile', 'assets', 'scripts', '.lingma',
               'README.md', 'package.json', '.gitignore']

README = """拾遗 · 广绣数字馆 —— 交付说明与 Git 仓库地址
================================================================

一、Git 仓库地址

    仓库：https://github.com/liuxiashuyes/feiyi-expo
    主分支：main（可交付版本，打 tag v1.0.2）
    开发分支：develop；功能分支 feature/server、feature/admin、feature/mobile、feature/assets
    提交规范：<type>(<scope>): <说明>，type ∈ feat/fix/docs/test/chore/refactor
    克隆：git clone https://github.com/liuxiashuyes/feiyi-expo.git

二、交付物清单（对应考核文档「六、实验报告与提交要求」）

    1. 《需求与设计说明书》  → 01-需求与设计说明书.docx
       含功能清单（22 项，标 P0/P1/P2）、10 张表结构、30 个接口清单、
       三张页面原型草图、分工与进度计划、合规与风险。

    2. 《接口自测报告》      → 02-接口自测报告.docx（33 条用例，六项必做检查）
       《测试报告》          → 03-测试报告.docx（接口 33/33、合规 8/8、页面 17/17）
       《素材来源与授权清单》→ 04-素材来源与授权清单.docx
       《AI 使用声明》       → 05-AI使用声明.docx

    3. 完整源代码            → {sid}-{name}-综合大作业-src.zip
       后端 server/（Express + Knex + MySQL/SQLite）
       PC 端 admin/（Vue 3 + Vite + Element Plus + Pinia）
       移动端 mobile/（uni-app，H5 优先）
       素材 assets/、脚本 scripts/、工程规范 .lingma/
       仓库地址见本文件第一节。

    4. 答辩演示录屏（约 2 分钟）
       单独提交：{sid}-{name}-综合大作业-演示.mp4（时长 1 分 58 秒，不进 doc.zip）

    答辩 PPT：答辩-拾遗广绣.pptx（书卷气版，备用，不计入必交项）

三、压缩包命名（与考核文档一致）

    {sid}-{name}-综合大作业-doc.zip    文档包（五份报告 + PPT + 证据截图）
    {sid}-{name}-综合大作业-src.zip    源码包（三端源代码 + 素材）

四、运行方式（评委复现用）

    环境：Node 22 / MySQL 8.4（无 MySQL 时可用 SQLite）

    后端：
        cd server
        npm install
        npm run migrate && npm run seed
        npm run dev                 → http://localhost:3000
        健康检查 GET /health

    管理端（PC）：
        cd admin
        npm install
        npm run dev                 → http://127.0.0.1:5173

    移动端（H5）：
        cd mobile
        npm install
        npm run dev:h5              → http://127.0.0.1:5174

    演示账号：admin / Admin@2026（管理员）、editor / Editor@2026（编辑）
    数据库：feiyi_expo，应用账号 feiyi / Feiyi@2026（server/.env 中配置）

五、说明

    文档包内「证据截图」目录为 Playwright 自动截取的页面巡检图与控制台日志，
    对应《测试报告》第 6 节证据索引。

    提交人：{name}（学号 {sid}）
"""


def write_readme(sid, name):
    path = os.path.join(OUT, 'Git仓库地址与运行说明.txt')
    with open(path, 'w', encoding='utf-8') as fh:
        fh.write(README.format(sid=sid, name=name))
    return path



def zip_tree(zf, rel, base=''):
    """base 非空时，压缩包内路径以 base 为根（用于证据目录改名）。"""
    abs_path = os.path.join(ROOT, rel)
    if os.path.isfile(abs_path):
        zf.write(abs_path, os.path.join(base, os.path.basename(rel) if base else rel))
        return 1
    count = 0
    for cur, dirs, files in os.walk(abs_path):
        dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS]
        for f in files:
            if os.path.splitext(f)[1] in EXCLUDE_EXT:
                continue
            full = os.path.join(cur, f)
            arc = os.path.join(base, os.path.relpath(full, abs_path)) if base \
                else os.path.join(rel, os.path.relpath(full, abs_path))
            zf.write(full, arc)
            count += 1
    return count


def build_docs(sid, name):
    """先写到暂存目录，再逐个替换，避免文件被 Word 占用时半途失败。"""
    sys.path.insert(0, os.path.join(ROOT, 'scripts'))
    from md2docx import convert
    cover_name = '' if name in ('姓名', '') else name
    cover_sid = '' if sid in ('学号', '') else sid
    stage = os.path.join(OUT, '.stage')
    os.makedirs(stage, exist_ok=True)
    locked = []
    for out_name, md_rel, title, sub in DOCS:
        tmp = os.path.join(stage, out_name)
        convert(os.path.join(ROOT, md_rel), tmp, title, sub, cover_name, cover_sid)
        dst = os.path.join(OUT, out_name)
        try:
            shutil.copyfile(tmp, dst)
            print('  文档 ->', out_name)
        except PermissionError:
            locked.append(out_name)
    shutil.rmtree(stage, ignore_errors=True)
    return locked


def main():
    sid = sys.argv[1] if len(sys.argv) > 1 else '学号'
    name = sys.argv[2] if len(sys.argv) > 2 else '姓名'
    stem = f'{sid}-{name}-综合大作业'
    os.makedirs(OUT, exist_ok=True)

    print('[1/5] 生成 Word 文档')
    locked = build_docs(sid, name)
    if locked:
        print('  !! 以下文档正被占用，未能更新：' + '、'.join(locked))
        print('     请关闭后重跑本脚本。')

    print('[2/5] 写交付说明')
    write_readme(sid, name)
    print('  -> Git仓库地址与运行说明.txt')

    print('[3/5] 复制答辩 PPT')
    # 书卷气版为当前定稿；huashu/ 下的 pptx 为源，顶层同名文件为兼容旧路径的副本
    ppt_candidates = [
        os.path.join(ROOT, '答辩-拾遗广绣', 'huashu', '答辩-拾遗广绣-书卷气版.pptx'),
        os.path.join(ROOT, '答辩-拾遗广绣', '答辩-拾遗广绣.pptx'),
    ]
    ppt_src = next((p for p in ppt_candidates if os.path.exists(p)), None)
    ppt_dst = os.path.join(OUT, '答辩-拾遗广绣.pptx')
    legacy = os.path.join(OUT, '答辩PPT-拾遗广绣.pptx')
    if os.path.exists(legacy):
        os.remove(legacy)
        print('  - 清理旧命名 -> 答辩PPT-拾遗广绣.pptx')
    if ppt_src:
        try:
            shutil.copy2(ppt_src, ppt_dst)
        except PermissionError:
            print('  !! PPT 正被占用，沿用目录中已有的一份')
        if os.path.exists(ppt_dst):
            print('  ->', os.path.basename(ppt_dst),
                  round(os.path.getsize(ppt_dst) / 1048576, 1), 'MB')

    print('[4/5] 打包 doc.zip')
    doc_zip = os.path.join(OUT, f'{stem}-doc.zip')
    with zipfile.ZipFile(doc_zip, 'w', zipfile.ZIP_DEFLATED) as zf:
        for out_name, _, _, _ in DOCS:
            zf.write(os.path.join(OUT, out_name), out_name)
        if os.path.exists(ppt_dst):
            zf.write(ppt_dst, os.path.basename(ppt_dst))
        zf.write(os.path.join(OUT, 'Git仓库地址与运行说明.txt'),
                 'Git仓库地址与运行说明.txt')
        n = zip_tree(zf, 'docs/qa', '证据截图')
        # 录屏单独提交（123MB），不塞进 doc 包，避免文档包体量与平台上传上限冲突
        video = [f for f in os.listdir(OUT) if f.lower().endswith(('.mp4', '.mov'))]
    print('  ->', os.path.basename(doc_zip),
          round(os.path.getsize(doc_zip) / 1048576, 1), 'MB',
          f'(证据 {n} 个文件；录屏 {len(video)} 个未打包，单独提交)')

    print('[5/5] 打包 src.zip')
    src_zip = os.path.join(OUT, f'{stem}-src.zip')
    with zipfile.ZipFile(src_zip, 'w', zipfile.ZIP_DEFLATED) as zf:
        total = sum(zip_tree(zf, p) for p in SRC_INCLUDE)
    print('  ->', os.path.basename(src_zip),
          round(os.path.getsize(src_zip) / 1048576, 1), 'MB', f'({total} 个文件)')


if __name__ == '__main__':
    main()
