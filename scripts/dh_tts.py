# -*- coding: utf-8 -*-
"""数字人讲解：文案 -> 逐句 TTS -> 拼接音轨 -> 时间轴 -> 音量包络"""
import asyncio, json, os, subprocess, sys, wave, struct, math

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(BASE, "assets", "dh")
os.makedirs(OUT, exist_ok=True)

VOICE = "zh-CN-XiaoxiaoNeural"
RATE = "-6%"
PITCH = "+3Hz"
GAP = 0.42  # 句间停顿秒

LINES = [
    "你好，我是拾遗数字馆的讲解员阿绣。",
    "今天，我想带你走近以丝线作画的岭南技艺，广绣。",
    "广绣与潮绣合称粤绣，同列中国四大名绣。",
    "它以真丝绒绣、金银线绣、线绣、珠绣四类材料，承载花鸟与人物题材。",
    "所谓钉、垫、拼、缀、铺，是把一根丝线，拆成更细的丝缕。",
    "孔雀尾羽的光泽，不靠颜料，靠丝线的反光角度。",
    "设色分威彩与淡彩，威彩浓烈，淡彩清雅。",
    "看一幅广绣，先看设色，再看针步，最后看丝理是否顺。",
    "愿你在这里，看见一根丝线，如何留住岭南的光。",
    "我是阿绣，我们展厅见。",
]


def probe_dur(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", path],
        capture_output=True, text=True)
    return float(out.stdout.strip())


async def synth():
    import edge_tts
    parts, timeline, t = [], [], 0.0
    for i, text in enumerate(LINES):
        p = os.path.join(OUT, f"line{i+1:02d}.mp3")
        if not os.path.exists(p) or os.path.getsize(p) < 1000:
            com = edge_tts.Communicate(text, VOICE, rate=RATE, pitch=PITCH)
            await com.save(p)
        d = probe_dur(p)
        timeline.append({"idx": i, "text": text, "file": p, "start": round(t, 3), "end": round(t + d, 3)})
        parts.append(p)
        t += d + GAP
    return parts, timeline


def build_audio(parts, timeline):
    """拼接：句 + 静音 gap，输出 48k 单声道 wav 便于包络分析，同时转 mp3"""
    listfile = os.path.join(OUT, "concat.txt")
    gapfile = os.path.join(OUT, "gap.mp3")
    if not os.path.exists(gapfile):
        subprocess.run(["ffmpeg", "-y", "-f", "lavfi", "-i",
                        f"anullsrc=r=24000:cl=mono", "-t", str(GAP),
                        "-q:a", "9", gapfile], check=True, capture_output=True)
    with open(listfile, "w", encoding="utf-8") as f:
        for i, p in enumerate(parts):
            f.write(f"file '{p}'\n")
            if i != len(parts) - 1:
                f.write(f"file '{gapfile}'\n")
    wav = os.path.join(OUT, "voice.wav")
    mp3 = os.path.join(OUT, "voice.mp3")
    subprocess.run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", listfile,
                    "-ar", "48000", "-ac", "1", wav], check=True, capture_output=True)
    subprocess.run(["ffmpeg", "-y", "-i", wav, "-codec:a", "libmp3lame",
                    "-b:a", "160k", mp3], check=True, capture_output=True)
    return wav, mp3


def envelope(wav, fps=30):
    """每帧 RMS（0~1），驱动口型"""
    with wave.open(wav, "rb") as w:
        sr, n, ch = w.getframerate(), w.getnframes(), w.getnchannels()
        raw = w.readframes(n)
    data = struct.unpack("<%dh" % (len(raw) // 2), raw)
    if ch > 1:
        data = [sum(data[i:i+ch]) / ch for i in range(0, len(data), ch)]
    win = int(sr / fps)
    frames = []
    for i in range(0, len(data) - win + 1, win):
        chunk = data[i:i+win]
        rms = math.sqrt(sum(v * v for v in chunk) / len(chunk)) / 32768.0
        frames.append(rms)
    peak = max(frames) or 1
    norm = [min(1.0, (v / peak) ** 0.65) for v in frames]
    # 攻击/释放平滑，避免嘴抖动
    sm, prev = [], 0.0
    for v in norm:
        a = 0.55 if v > prev else 0.22
        prev = prev + (v - prev) * a
        sm.append(round(prev, 4))
    return sm


def main():
    parts, timeline = asyncio.run(synth())
    wav, mp3 = build_audio(parts, timeline)
    env = envelope(wav)
    total = probe_dur(wav)
    meta = {"fps": 30, "duration": round(total, 3), "voice": VOICE,
            "audio": mp3, "lines": timeline, "frames": len(env)}
    with open(os.path.join(OUT, "timeline.json"), "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)
    with open(os.path.join(OUT, "envelope.json"), "w", encoding="utf-8") as f:
        json.dump(env, f)
    print(f"duration={total:.2f}s frames={len(env)} lines={len(timeline)}")
    for l in timeline:
        print(f"  {l['start']:6.2f}-{l['end']:6.2f}  {l['text']}")


if __name__ == "__main__":
    main()
