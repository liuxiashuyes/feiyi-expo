# -*- coding: utf-8 -*-
"""展厅主持人播报成片合成
1) 每段 crop→delogo→scale 归一化  2) 拼接  3) 旁白混音  4) ASS 字幕  5) AI 标识
"""
import json, os, subprocess, sys

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HW = os.path.join(BASE, "assets", "host-film")
CLIPS = os.path.join(HW, "clips")
NORM = os.path.join(HW, "norm")
VOICE = os.path.join(HW, "voice")
os.makedirs(NORM, exist_ok=True)

SEGMENTS = [
    "女讲解员面对镜头开口讲解_嘴唇随话语自然地开合_像在对观众说_2026-12-09T07-12-05.mp4",
    "女讲解员侧身站在玻璃展柜旁_面对镜头开口讲解_嘴唇随话语自然_2026-12-09T07-15-00.mp4",
    "博物馆展柜内的广绣绣片特写_镜头非常缓慢地推近至孔雀尾羽图案_2026-12-09T07-17-16.mp4",
    "女讲解员正面近景面对镜头开口讲解_嘴唇随话语自然开合_讲到重_2026-12-09T07-19-45.mp4",
    "女讲解员站在展厅通道中_回头看向镜头微笑_轻轻点头示意_身体_2026-12-09T07-22-37.mp4",
]

FONT = "C:/Windows/Fonts/msyh.ttc"


def run(args, log="ff.log"):
    r = subprocess.run(args, capture_output=True, text=True, cwd=HW)
    if r.returncode != 0:
        with open(os.path.join(HW, log), "w", encoding="utf-8") as f:
            f.write(" ".join(args) + "\n\n" + r.stderr[-3000:])
        raise SystemExit("ffmpeg failed, see " + log)
    return r


def probe(p):
    o = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                        "-of", "default=noprint_wrappers=1:nokey=1", p],
                       capture_output=True, text=True)
    return float(o.stdout.strip())


# ---------- 1. 归一化 ----------
norm_files = []
for i, name in enumerate(SEGMENTS, 1):
    out = os.path.join(NORM, f"s{i}.mp4")
    run(["ffmpeg", "-y", "-i", os.path.join(CLIPS, name),
         "-vf", "crop=1344:756:0:6,delogo=x=2:y=2:w=116:h=40,scale=1280:720:flags=lanczos,fps=24",
         "-an", "-c:v", "libx264", "-crf", "16", "-preset", "medium", out])
    norm_files.append(out)
    print(f"norm s{i}: {probe(out):.3f}s")

# ---------- 2. 拼接 ----------
listfile = os.path.join(NORM, "list.txt")
with open(listfile, "w", encoding="utf-8") as f:
    for p in norm_files:
        f.write(f"file '{p}'\n")
base = os.path.join(HW, "base.mp4")
run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", listfile,
     "-c", "copy", base])
TOTAL = probe(base)
print("base total:", round(TOTAL, 3))

# ---------- 3. 字幕 ASS ----------
rows = json.load(open(os.path.join(VOICE, "narration.json"), encoding="utf-8"))


def ts(sec):
    h = int(sec // 3600); m = int(sec % 3600 // 60); s = sec % 60
    return f"{h}:{m:02d}:{s:05.2f}"


ass = os.path.join(HW, "subs.ass")
with open(ass, "w", encoding="utf-8") as f:
    f.write("""[Script Info]
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 720
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Line,Microsoft YaHei,38,&H00FFFFFF,&H000000FF,&H00181411,&H7A181411,0,0,0,0,100,100,1,0,1,2.8,1,2,80,80,62,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
""")
    for r in rows:
        st = max(0.0, r["start"] - 0.12)
        en = min(TOTAL - 0.15, r["end"] + 0.55)
        f.write(f"Dialogue: 0,{ts(st)},{ts(en)},Line,,0,0,0,,{r['text']}\n")

# ---------- 4. 混音 + 字幕 + 标识 ----------
# 每句先补齐为「定长片段」(adelay + apad + 精确截断)，再 concat，避免旧版 amix 按最短流截断
SEGLEN = TOTAL / len(rows)
seg_wavs = []
for i, r in enumerate(rows):
    src = r["file"] if os.path.isabs(r["file"]) else os.path.join(BASE, r["file"])
    out = os.path.join(VOICE, f"seg{i+1}.wav")
    delay = int(round((r["start"] - i * SEGLEN) * 1000))
    run(["ffmpeg", "-y", "-i", src, "-af",
         f"adelay={delay}|{delay},apad,volume=1.0",
         "-t", f"{SEGLEN:.3f}", "-ar", "48000", "-ac", "1", out])
    seg_wavs.append(out)
    print(f"seg{i+1}: {probe(out):.3f}s  in-slot {delay}ms")

fc = []
ins = ""
for k, p in enumerate(seg_wavs, start=1):
    ins += f"[{k}:a]"
fc.append(f"{ins}concat=n={len(seg_wavs)}:v=0:a=1,"
          f"highpass=f=90,acompressor=threshold=0.12:ratio=2.5:attack=8:release=180,"
          f"afade=t=in:st=0:d=0.6[voice]")
# 极轻环境底噪（约 -46dB），消除死寂
fc.append(f"[{len(seg_wavs)+1}:a]volume=0.055[amb]")
fc.append("[voice][amb]amix=inputs=2:duration=longest,alimiter=limit=0.94[aout]")

fade_out_st = max(0.1, TOTAL - 0.55)
fc.append(
    f"[0:v]ass=subs.ass,"
    f"fade=t=in:st=0:d=0.55,fade=t=out:st={fade_out_st:.2f}:d=0.55[v0]"
)
bh = len(seg_wavs) + 2
fc.append(f"[{bh}:v]format=rgba[badge]")
fc.append("[v0][badge]overlay=W-w-30:26[vout]")

script = os.path.join(HW, "filter.txt")
with open(script, "w", encoding="utf-8") as f:
    f.write(";".join(fc))

cmd = ["ffmpeg", "-y", "-i", base]
for p in seg_wavs:
    cmd += ["-i", p]
cmd += ["-f", "lavfi", "-t", f"{TOTAL:.3f}", "-i",
        "anoisesrc=color=pink:sample_rate=48000:amplitude=0.5"]
cmd += ["-f", "image2", "-loop", "1", "-t", f"{TOTAL:.3f}", "-i", os.path.join(HW, "badge.png")]
cmd += ["-filter_complex_script", "filter.txt",
        "-map", "[vout]", "-map", "[aout]",
        "-c:v", "libx264", "-crf", "19", "-preset", "slow", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "160k", "-ar", "48000",
        "-movflags", "+faststart", "-t", f"{TOTAL:.3f}",
        os.path.join(HW, "guide-host.mp4")]
run(cmd, log="compose.log")
print("done:", round(probe(os.path.join(HW, "guide-host.mp4")), 3), "s")
