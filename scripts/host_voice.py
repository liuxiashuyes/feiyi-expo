# -*- coding: utf-8 -*-
"""展厅主持人播报：SAPI(Microsoft Huihui) 生成 5 句旁白 + 时间轴"""
import json, os, subprocess, sys
import win32com.client as win32

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(BASE, "assets", "host-film", "voice")
os.makedirs(OUT, exist_ok=True)

SEG = 5.167
START_PAD = 0.55
RATE = -1          # SAPI 语速 -10..10，中文默认偏快，略降

LINES = [
    "欢迎来到拾遗广绣数字馆，我是阿绣。",
    "我身后的绣片，是广绣最典型的样子。",
    "孔雀尾羽的光泽，靠的是丝线的反光角度。",
    "钉、垫、拼、缀、铺，一种针法就是一道光。",
    "慢慢看，一根丝线也能留住岭南的光。",
]


def dur(p):
    o = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                        "-of", "default=noprint_wrappers=1:nokey=1", p],
                       capture_output=True, text=True)
    return float(o.stdout.strip())


def speak(text, path, rate=RATE):
    voice = win32.Dispatch("SAPI.SpVoice")
    for v in voice.GetVoices():
        if "Huihui" in v.GetDescription():
            voice.Voice = v
            break
    voice.Rate = rate
    voice.Volume = 100
    stream = win32.Dispatch("SAPI.SpFileStream")
    stream.Open(path, 3, False)   # 3 = SSFMCreateForWrite
    voice.AudioOutputStream = stream
    voice.Speak(text)
    voice.WaitUntilDone(15000)
    stream.Close()
    del voice


rows = []
for i, t in enumerate(LINES):
    p = os.path.join(OUT, f"n{i+1}.wav")
    speak(t, p)
    d = dur(p)
    start = round(i * SEG + START_PAD, 3)
    rows.append({"i": i, "text": t, "file": p, "dur": round(d, 3),
                 "start": start, "end": round(start + d, 3)})
    limit = SEG - START_PAD - 0.15
    print(f"{i+1} {d:5.2f}s  起 {start:6.2f}  {t}" + ("  << 超出" if d > limit else ""))

with open(os.path.join(OUT, "narration.json"), "w", encoding="utf-8") as f:
    json.dump(rows, f, ensure_ascii=False, indent=1)
print("video total:", round(SEG * len(LINES), 2), "s")
