"""Build data/course1.js, and with a speech cache audio/course1/*.mp3, from course-hsk1.txt and mock-hsk1.txt.

    python scripts/build_course.py src texts.txt            list every sentence that needs sound
    python scripts/build_course.py src SPEECH_CACHE_DIR     build data and sound
"""
import json, pathlib, re, subprocess, sys
import numpy as np
target = pathlib.Path(sys.argv[2])
import build_data as B                                     # also gives the pinyin rules (reads src from argv)
B.ALL.update({"小明": {"Xiǎomíng"}, "小雪": {"Xiǎoxuě"}, "王老师": {"Wáng lǎoshī"}, "多大": {"duō dà"}, "怎么了": {"zěnme le"}, "看病": {"kànbìng"}, "里边": {"lǐbian"}, "后边": {"hòubian"}, "前边": {"qiánbian"}, "贵姓": {"guìxìng"},
              "手机号": {"shǒujī hào"}, "飞机票": {"fēijīpiào"}, "太好了": {"tài hǎo le"}, "可以": {"kěyǐ"}, "多穿": {"duō chuān"}, "上班": {"shàngbān"}, "大学": {"dàxué"}})
for w in B.ALL: B.jieba.add_word(w)
ROOT = pathlib.Path(__file__).resolve().parent.parent
CJK = "[\u4e00-\u9fff]"
def py(t):
    t = t.replace("〇", "零")
    if not re.search(CJK, t): return ""
    p = B.context_pinyin(t, "", "")
    for a, b in (("yí yuè", "yī yuè"), ("shí yì diǎn", "shíyī diǎn"), ("shífēn", "shí fēn"), ("zàishuō", "zài shuō"), ("yì sān wǔ", "yī sān wǔ")): p = p.replace(a, b)
    p = re.sub(r"\b(èr|[Ss]ān|[Ss]ì|[Ww]ǔ|liù) shí\b", r"\1shí", p)                              # tens as one word
    p = re.sub(r"\b([Ss]hí) (wǔ|sān|sì|liù|qī|bā|jiǔ) (?!diǎn|gè|kuài)", r"\1\2 ", p + " ").strip()
    p = re.sub(r"\bshí èr\b", "shí’èr", p); p = re.sub(r"([Xx]īngqī) (yī|èr|sān|sì|wǔ|liù)\b", r"\1\2", p)
    return re.sub(r"^Shí wǔ$", "Shíwǔ", p)
clips, texts = {}, []
def clip(t, voice="A"):
    key = f"{voice}|{t}"
    if key not in clips: clips[key] = len(clips); texts.append((voice, t))
    return clips[key]
def turns(t): return [(m[0], m[1].strip()) for m in re.findall(r"([AB]):([^AB]+)", t)] or [("A", t)]
def question(line):
    q, audio, opts, why = [x.strip() for x in line.split("|")]
    o = opts.split(";"); assert len(o) in (2, 4) and len(set(o)) == len(o), line
    r = {"q": q, "o": o, "w": why}
    if audio: r["a"] = [[v, t, py(t), clip(t, v)] for v, t in turns(audio)]
    zh = q.replace("＿＿", o[0]) if "＿＿" in q else (o[0] if re.search(CJK, o[0]) else "")
    if "——" in zh: zh = zh.split("——")[0]
    if zh and "wrong" not in q:
        zh = re.sub(r"^[^\u4e00-\u9fff]*", "", zh) if "＿＿" in q else zh
        r["p"] = [zh, py(zh)]
    return r
units = []
for l in open(ROOT / "scripts/course-hsk1.txt", encoding="utf-8"):
    l = l.strip()
    if not l or l.startswith("//"): continue
    k, rest = l[0], l[1:].strip(); u = units[-1] if units else None
    if k == "#":
        t, goal, sets = rest.split("|"); units.append({"t": t, "g": goal, "s": [int(x) - 1 for x in sets.split(",")], "d": [], "n": [], "q": []})
    elif k == "D": w, zh, en = rest.split("|"); u["d"].append([w, zh, py(zh), en, clip(zh, w)])
    elif k == "N": t, x = rest.split("|"); u["n"].append({"t": t, "x": x, "e": []})
    elif k == "E": zh, en = rest.split("|"); u["n"][-1]["e"].append([zh, py(zh), en, clip(zh)])
    elif k == "Q": u["q"].append(question(rest))
    elif k == "O":
        t, en, why = rest.split("|"); toks = t.split("/"); zh = "".join(toks)
        end = "？" if en.endswith("?") else "。"
        u["q"].append({"q": en, "t": toks, "ok": [zh], "w": why, "p": [zh + end, py(zh + end)], "c": clip(zh + end)})
    elif k == "=": u["q"][-1]["ok"].append(rest.replace("/", ""))
    else: raise SystemExit(l)
mock = []
for l in open(ROOT / "scripts/mock-hsk1.txt", encoding="utf-8"):
    l = l.strip()
    if not l or l.startswith("//"): continue
    if l[0] == "@": a, b = l[1:].split("|"); mock.append({"t": a, "i": b, "q": []})
    else: mock[-1]["q"].append(question(l[1:].strip()))
assert [len(m["q"]) for m in mock] == [5] * 8

known = {x["simplified"] for x in B.dic[:300]} | set("小明 小雪 王 北京 图书馆".split())
def unknown(t):
    out, i = [], 0
    while i < len(t):
        n = next((n for n in range(5, 0, -1) if t[i:i + n] in known), 0)
        if not n and re.match(CJK, t[i]): out.append(t[i])
        i += n or 1
    return out
allzh = [t for _, t in texts] + [o for s in units + mock for q in s["q"] for o in q.get("o", [])]
beyond = {}
for t in allzh:
    for c in unknown(t): beyond.setdefault(c, t)
print(len(units), "units,", sum(len(u["q"]) for u in units), "questions,", len(texts), "clips; characters beyond HSK 1:", beyond)
if target.suffix == ".txt":
    target.write_text("\n".join(dict.fromkeys(t for _, t in texts)), encoding="utf-8"); raise SystemExit
sys.argv = [sys.argv[0], ".", str(target)]
import build_audio as S
def voice(t, v):
    x = S.tidy(S.speech(t, ("chaowen",)))
    if v == "B":                                           # speaker B: the same voice, a little higher
        x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", "22050", "-ac", "1", "-i", "-", "-af", "rubberband=pitch=1.22", "-f", "f32le", "-"], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stdout, np.float32)
    return x
parts, at, idx = [S.PAD], len(S.PAD), []
for v, t in texts:
    x = voice(t, v); idx.append([round(at / S.SR * 1000), round(len(x) / S.SR * 1000)]); parts += [x, S.PAD]; at += len(x) + len(S.PAD)
S.save(ROOT / "audio/course1.mp3", np.concatenate(parts))
data = {"units": units, "mock": mock, "clips": idx}
(ROOT / "data/course1.js").write_text("window.COURSE=window.COURSE||{};window.COURSE[1]=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace('{"t":', '\n{"t":') + ";\n", encoding="utf-8")
print("sound", round(at / S.SR), "seconds")
