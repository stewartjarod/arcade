"""Turns text into wav files with Kokoro. Called by voices.mjs: reads {"file.wav": "text"} JSON on stdin."""
import json
import re
import sys

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro


def is_piece(text):
    """Part of a sentence that the game joins together, like "427," or "minus," or "193."."""
    return text.endswith(",") or re.fullmatch(r"[$\d.:]+\.", text) is not None


def trim(samples, rate):
    """Cut the quiet from both ends, so joined pieces follow each other closely. A tiny fade avoids clicks."""
    step = rate // 100  # look at 10 milliseconds at a time
    loud = [i for i in range(0, len(samples), step) if np.abs(samples[i : i + step]).max() > 0.02]
    if not loud:
        return samples
    cut = samples[max(0, loud[0] - step) : loud[-1] + 3 * step].copy()
    fade = np.linspace(0, 1, rate // 250)
    cut[: len(fade)] *= fade
    cut[-len(fade) :] *= fade[::-1]
    return cut


model_dir, voice, speed = sys.argv[1], sys.argv[2], float(sys.argv[3])
kokoro = Kokoro(f"{model_dir}/kokoro-v1.0.onnx", f"{model_dir}/voices-v1.0.bin")
for path, text in json.load(sys.stdin).items():
    samples, rate = kokoro.create(text, voice=voice, speed=speed, lang="en-us")
    samples = np.asarray(samples).squeeze()
    sf.write(path, trim(samples, rate) if is_piece(text) else samples, rate)
