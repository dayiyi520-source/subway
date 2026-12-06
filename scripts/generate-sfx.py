#!/usr/bin/env python3
"""Generate tiny chiptune SFX for 《下一站，别挤了！》 (WAV, mono 22.05kHz).

Pure standard-library (no numpy) so anyone can regenerate the assets:
    python3 scripts/generate-sfx.py

Why WAV: no mp3 encoder in the toolchain, WAV works in Cocos Creator and in
WeChat's InnerAudioContext, and these clips total ~100KB.

Output: apps/web/public/audio/*.wav
"""
import math
import os
import wave
from array import array

SR = 22050
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "apps/web/public/audio")
TAU = 2.0 * math.pi


def _shape(kind: str, phase: float) -> float:
    if kind == "square":
        return 1.0 if math.sin(phase) >= 0 else -1.0
    if kind == "triangle":
        frac = (phase / TAU) % 1.0
        return 4.0 * abs(frac - 0.5) - 1.0
    if kind == "saw":
        frac = (phase / TAU) % 1.0
        return 2.0 * frac - 1.0
    return math.sin(phase)


def _envelope(i: int, n: int, decay: float) -> float:
    t = i / SR
    env = math.exp(-decay * t)
    attack = min(n // 8, int(SR * 0.004))
    if attack > 0 and i < attack:
        env *= i / attack
    release = min(n // 4, int(SR * 0.006))
    if release > 0 and i >= n - release:
        env *= (n - i) / release
    return env


def tone(freq: float, dur: float, kind: str = "square", amp: float = 0.22, decay: float = 18.0):
    n = max(1, int(SR * dur))
    out = []
    phase = 0.0
    for i in range(n):
        phase += TAU * freq / SR
        out.append(amp * _shape(kind, phase) * _envelope(i, n, decay))
    return out


def glide(f0: float, f1: float, dur: float, kind: str = "square", amp: float = 0.22, decay: float = 10.0):
    n = max(1, int(SR * dur))
    out = []
    phase = 0.0
    for i in range(n):
        freq = f0 + (f1 - f0) * (i / max(1, n - 1))
        phase += TAU * freq / SR
        out.append(amp * _shape(kind, phase) * _envelope(i, n, decay))
    return out


def seq(*chunks):
    out = []
    for chunk in chunks:
        out.extend(chunk)
    return out


def save(name: str, samples) -> None:
    peak = max((abs(s) for s in samples), default=1.0) or 1.0
    scale = 0.82 / peak
    data = array("h", (int(max(-1.0, min(1.0, s * scale)) * 32767) for s in samples))
    path = os.path.join(OUT_DIR, f"{name}.wav")
    with wave.open(path, "wb") as fh:
        fh.setnchannels(1)
        fh.setsampwidth(2)
        fh.setframerate(SR)
        fh.writeframes(data.tobytes())
    print(f"{name:12s} {len(data) * 2 / 1024:6.1f} KB")


def main() -> None:
    os.makedirs(OUT_DIR, exist_ok=True)

    # 上车：短促上扬的双音
    save("board", seq(tone(880, 0.05, "square", 0.18, 26), tone(1180, 0.04, "square", 0.14, 30)))

    # 三人下车：刷卡滴声 + C-E-G 喷射琶音
    save(
        "alight",
        seq(
            tone(2093, 0.045, "sine", 0.22, 24),
            tone(523, 0.065, "triangle", 0.24, 14),
            tone(659, 0.065, "triangle", 0.24, 14),
            tone(784, 0.11, "triangle", 0.26, 11),
            tone(1568, 0.08, "sine", 0.18, 16),
        ),
    )

    # 连消：更高更亮的三连音
    save(
        "combo",
        seq(
            tone(659, 0.05, "square", 0.2, 22),
            tone(880, 0.05, "square", 0.2, 22),
            tone(1047, 0.08, "square", 0.22, 16),
            tone(1319, 0.12, "triangle", 0.24, 12),
        ),
    )

    # 道具：轻点
    save("prop", seq(tone(1250, 0.035, "triangle", 0.18, 34), tone(900, 0.03, "triangle", 0.14, 40)))

    # 点击 / 无效操作
    save("click", tone(700, 0.03, "triangle", 0.14, 40))

    # 失败：下行三音
    save(
        "fail",
        seq(
            tone(392, 0.1, "saw", 0.18, 10),
            tone(311, 0.1, "saw", 0.18, 10),
            glide(262, 196, 0.22, "saw", 0.18, 7),
        ),
    )

    # 通关：上行四音 + 尾音
    save(
        "victory",
        seq(
            tone(523, 0.09, "square", 0.2, 14),
            tone(659, 0.09, "square", 0.2, 14),
            tone(784, 0.09, "square", 0.2, 14),
            tone(1047, 0.22, "triangle", 0.26, 6),
        ),
    )

    # 破冰：高频叮
    save("thaw", seq(tone(1800, 0.05, "sine", 0.16, 30), tone(2400, 0.06, "sine", 0.12, 30)))

    # 潮汐：低频上扫
    save("surge", glide(150, 320, 0.26, "triangle", 0.2, 8))

    # 请出霸座大爷：滑稽踢走 + 清爽升音
    save(
        "hogger_evict",
        seq(
            glide(240, 110, 0.09, "saw", 0.22, 14),
            tone(659, 0.06, "square", 0.18, 22),
            tone(988, 0.11, "triangle", 0.22, 14),
        ),
    )

    # 司机喊话：大喇叭升降双音
    save(
        "shout",
        seq(
            glide(720, 980, 0.08, "saw", 0.2, 16),
            glide(980, 720, 0.1, "saw", 0.2, 14),
        ),
    )

    # VIP 警报/上车
    save("vip", seq(tone(659, 0.07, "square", 0.18, 18), tone(988, 0.12, "square", 0.2, 12)))

    # 进站
    save(
        "arrive",
        seq(
            glide(240, 100, 0.24, "triangle", 0.18, 9),
            tone(659, 0.08, "sine", 0.18, 18),
            tone(880, 0.12, "sine", 0.2, 14),
        ),
    )

    # 发车
    save(
        "depart",
        seq(
            tone(988, 0.055, "square", 0.16, 22),
            tone(988, 0.055, "square", 0.16, 22),
            glide(130, 340, 0.3, "triangle", 0.2, 8),
        ),
    )


if __name__ == "__main__":
    main()
