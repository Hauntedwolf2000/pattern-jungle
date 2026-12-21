"""python tools/make_bgm.py : writes assets/audio/bgm.wav, an original soft jungle loop made from plain sine waves and noise."""
import pathlib, wave
import numpy as np

RATE, BEAT, BARS = 22050, 60 / 80, 12
SIZE = int(RATE * BEAT * 4 * BARS)
mix = np.zeros(SIZE)
rng = np.random.default_rng(6)
hz = lambda midi: 440 * 2 ** ((midi - 69) / 12)
times = lambda sec: np.arange(int(RATE * sec)) / RATE


def put(beat, sound):
    """Add a sound at a beat; anything past the end wraps to the start, so the loop has no seam."""
    np.add.at(mix, (int(beat * BEAT * RATE) + np.arange(len(sound))) % SIZE, sound)


def marimba(midi, gain):
    t = times(1.4)
    f = hz(midi)
    tone = np.sin(2 * np.pi * f * t) * np.exp(-t * 4) + .25 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 18)
    return gain * tone * np.minimum(1, t / .006)


def pad(midi, gain):
    t = times(BEAT * 5)
    swell = np.clip(np.minimum(t / 1.2, (t[-1] - t) / 1.2), 0, 1)
    f = hz(midi)
    return gain * swell * (np.sin(2 * np.pi * f * t) + .6 * np.sin(2 * np.pi * f * 1.003 * t))


def shaker(gain):
    t = times(.09)
    noise = np.diff(rng.standard_normal(len(t) + 1))
    return gain * noise * np.sin(np.pi * t / t[-1]) ** 2


def chirp(gain):
    t = times(.11)
    return gain * np.sin(2 * np.pi * (2300 * t + 4500 * t * t)) * np.sin(np.pi * t / t[-1]) ** 2


CHORDS = {"C": (48, 55, 64), "Am": (45, 52, 60), "F": (41, 48, 57), "G": (43, 50, 59)}
ORDER = ["C", "Am", "F", "G", "C", "Am", "F", "G", "F", "C", "G", "C"]
# one bar each: (beat within the bar, note) from the C major pentatonic scale
TUNE = [
    [(0, 72), (1.5, 76), (2, 79)], [(0, 81), (1, 79), (2.5, 76)], [(0, 81), (1.5, 84), (3, 81)], [(0, 79), (2, 74)],
    [(0, 72), (1, 74), (1.5, 76), (2.5, 79)], [(0, 76), (2, 81)], [(0, 84), (1.5, 81), (2.5, 79)], [(0, 74), (1, 76), (2, 79)],
    [(0, 81), (2, 84), (3, 81)], [(0, 79), (1.5, 76), (3, 72)], [(0, 74), (1, 79), (2, 76), (3, 74)], [(0, 72), (2, 67)],
]
for bar, (name, notes) in enumerate(zip(ORDER, TUNE)):
    start = bar * 4
    low, *upper = CHORDS[name]
    for midi in upper:
        put(start, pad(midi, .035))
    put(start, marimba(low, .22))
    put(start + 2, marimba(low + 7, .13))
    for beat, midi in notes:
        put(start + beat, marimba(midi, .2))
    for eighth in range(8):
        put(start + eighth / 2, shaker(.012 if eighth % 2 else .006))
for beat in (6.6, 6.85, 22.4, 33.2, 33.45, 33.7):
    put(beat, chirp(.025))

mix *= .7 / np.abs(mix).max()
out = pathlib.Path(__file__).resolve().parent.parent / "assets" / "audio" / "bgm.wav"
with wave.open(str(out), "wb") as f:
    f.setnchannels(1)
    f.setsampwidth(2)
    f.setframerate(RATE)
    f.writeframes((mix * 32767).astype("<i2").tobytes())
print(out.name, f"{SIZE / RATE:.0f}s", f"{out.stat().st_size // 1024} KB")
