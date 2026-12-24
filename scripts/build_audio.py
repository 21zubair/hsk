"""Pack word and sentence recordings into one MP3 per study set, with an index of start times.

    python scripts/build_audio.py AUDIO_CMN_DIR SPEECH_CACHE_DIR

AUDIO_CMN_DIR  clone of https://github.com/hugolpz/audio-cmn (64k/hsk and 64k/syllabs)
SPEECH_CACHE_DIR  int16 22.05 kHz .npy files named <voice>-<md5 of text>.npy, made with sherpa-onnx
"""
import hashlib, json, pathlib, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
ROOT = pathlib.Path(__file__).resolve().parent.parent
cmn, cache = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
SR, PAD = 22050, np.zeros(int(22050 * .28), np.float32)

def tidy(x):
    """Trim silence, level the loudness, fade the edges."""
    x = x.astype(np.float32); n = 256
    if len(x) < n * 4: return x
    e = np.sqrt(np.convolve(x * x, np.ones(n) / n, "same")); loud = np.where(e > e.max() * .012)[0]
    x = x[max(0, loud[0] - 2400):loud[-1] + 1500]
    e = np.sqrt(np.convolve(x * x, np.ones(n) / n, "same")); x = x * (.13 / (np.sqrt((e[e > e.max() * .15] ** 2).mean()) + 1e-6))
    peak = np.abs(x).max(); x = x * min(1, .95 / peak); f = min(200, len(x) // 4)
    x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f); return x
def mp3(p):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"], capture_output=True, check=True).stdout, np.int16) / 32768
def speech(text, order):
    for v in order:
        p = cache / f"{v}-{hashlib.md5(text.encode()).hexdigest()}.npy"
        if p.exists():
            x = np.load(p) / 32768
            if len(x) > 2000 and np.abs(x).max() > .02: return x        # skip clips the voice failed to produce
def word(w, num):
    if len(w) == 1 and num[-1] != "5":
        p = cmn / "64k/syllabs" / f"cmn-{num.lower().replace('u:', 'v').replace('ü', 'v')}.mp3"      # recorded syllable: always the right reading
        if p.exists(): return mp3(p), "human"
    p = cmn / "64k/hsk" / f"cmn-{'的' if num == 'de5' else w}.mp3"      # 得 and 地 as particles sound like 的
    if p.exists(): return mp3(p), "human"
    return speech(w, ("chaowen", "melo")), "speech"
def save(path, x):
    path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-c:a", "libmp3lame", "-b:a", "24k", "-write_xing", "0", "-map_metadata", "-1", str(path)], input=x.astype(np.float32).tobytes(), check=True)

def band_job(n):
    js = (ROOT / f"data/hsk{n}.js").read_text(encoding="utf-8").split("\n")[1:-2]
    rows = [json.loads(l.rstrip(",")) for l in js]; index, stat = {}, {"human": 0, "speech": 0, "missing": []}
    def one(k):
        parts, at = [PAD], len(PAD)
        for r in [r for r in rows if r[6] == k]:
            t = []
            w, kind = word(r[1], r[3])
            for x in (w, speech(r[8], ("chaowen", "melo"))):
                if x is None: stat["missing"].append(r[1]); t += [0, 0]; continue
                x = tidy(x); t += [round(at / SR * 1000), round(len(x) / SR * 1000)]; parts += [x, PAD]; at += len(x) + len(PAD)
            stat[kind] += 1; index[r[0]] = t
        save(ROOT / f"audio/hsk{n}/{k + 1:03}.mp3", np.concatenate(parts))
    with ThreadPoolExecutor(2) as ex: list(ex.map(one, range(max(r[6] for r in rows) + 1)))
    size = sum(p.stat().st_size for p in (ROOT / f"audio/hsk{n}").glob("*.mp3"))
    (ROOT / f"audio/hsk{n}.js").write_text(f"window.AUD=window.AUD||{{}};window.AUD[{json.dumps(n)}]={{mb:{size / 1e6:.1f},t:{json.dumps({k: index[k] for k in sorted(index)}, separators=(',', ':'))}}};\n")
    print(n, stat["human"], "recorded by people,", stat["speech"], "synthesised,", f"{size / 1e6:.1f} MB", "missing:", stat["missing"][:10], len(stat["missing"]), flush=True)
if __name__ == "__main__":
    tones, at, idx = [PAD], len(PAD), []
    for s in ("ma1", "ma2", "ma3", "ma4"):
        x = tidy(mp3(cmn / f"64k/syllabs/cmn-{s}.mp3")); idx.append([round(at / SR * 1000), round(len(x) / SR * 1000)]); tones += [x, PAD]; at += len(x) + len(PAD)
    save(ROOT / "audio/tones.mp3", np.concatenate(tones)); print("tones", idx)
    for n in sys.argv[3:] or ["1", "2", "3", "4", "5", "6", "7-9"]: band_job(n)
