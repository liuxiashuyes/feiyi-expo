"""
打包提交物（doc / src 两个压缩包）

用法：
    python scripts/package.py <学号> [姓名]

产物：
    dist-submit/<学号>-<姓名>-综合大作业-doc.zip
    dist-submit/<学号>-<姓名>-综合大作业-src.zip
"""
import glob
import os
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, 'dist-submit')

EXCLUDE_DIRS = {
    'node_modules', '.git', 'dist', 'logs', '__pycache__',
    '.vite', '.cache', 'dist-submit', '答辩-拾遗广绣',
}
EXCLUDE_EXT = {'.log', '.sqlite3', '.pdb'}

DOC_INCLUDE = ['docs', 'README.md', '答辩-拾遗广绣/答辩-拾遗广绣.pptx', '答辩-拾遗广绣/DESIGN.md', '答辩-拾遗广绣/slides']
SRC_INCLUDE = ['server', 'admin', 'mobile', 'assets', 'scripts', '.lingma', 'package.json']

# doc 包额外收集：演示录屏（若已录制）
DOC_EXTRA_GLOBS = ['*-综合大作业-演示.mp4', '*-综合大作业-演示.mov']


def should_skip(path, name):
    if name in EXCLUDE_DIRS:
        return True
    if os.path.splitext(name)[1] in EXCLUDE_EXT:
        return True
    if os.path.basename(path) == 'package-lock.json':
        return False
    return False


def add_tree(zf, rel_root, base):
    abs_root = os.path.join(ROOT, rel_root)
    if os.path.isfile(abs_root):
        zf.write(abs_root, os.path.join(base, rel_root))
        return 0
    count = 0
    for current, dirs, files in os.walk(abs_root):
        dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS]
        for f in files:
            if os.path.splitext(f)[1] in EXCLUDE_EXT:
                continue
            full = os.path.join(current, f)
            rel = os.path.relpath(full, ROOT)
            zf.write(full, os.path.join(base, rel))
            count += 1
    return count


def main():
    sid = sys.argv[1] if len(sys.argv) > 1 else '学号'
    name = sys.argv[2] if len(sys.argv) > 2 else '姓名'
    os.makedirs(OUT_DIR, exist_ok=True)

    stem = f'{sid}-{name}-综合大作业'
    doc_zip = os.path.join(OUT_DIR, f'{stem}-doc.zip')
    src_zip = os.path.join(OUT_DIR, f'{stem}-src.zip')

    with zipfile.ZipFile(doc_zip, 'w', zipfile.ZIP_DEFLATED) as zf:
        n = sum(add_tree(zf, p, '') for p in DOC_INCLUDE)
        for pattern in DOC_EXTRA_GLOBS:
            for f in glob.glob(os.path.join(ROOT, pattern)):
                zf.write(f, os.path.basename(f))
                n += 1

    with zipfile.ZipFile(src_zip, 'w', zipfile.ZIP_DEFLATED) as zf:
        m = sum(add_tree(zf, p, '') for p in SRC_INCLUDE)

    print(f'doc: {doc_zip}  ({n} files, {os.path.getsize(doc_zip)//1024} KB)')
    print(f'src: {src_zip}  ({m} files, {os.path.getsize(src_zip)//1024} KB)')
    if not any(glob.glob(os.path.join(ROOT, p)) for p in DOC_EXTRA_GLOBS):
        print('提示：未找到演示录屏，doc 包仅含文档与 PPT；录好后再重跑本脚本即可。')


if __name__ == '__main__':
    main()
