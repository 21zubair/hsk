"""Rebuild data/*.js and csv/*.csv from the open source datasets.

    git clone https://github.com/ofou/hsk                              src/official
    git clone https://github.com/kuibinlin/hsk-learning-resources      src/dict
    git clone https://github.com/saymei/zhongdex                       src/sentences
    python scripts/build_data.py src

Words, levels, pinyin and parts of speech: the official syllabus tables.
English: scripts/curated.txt for HSK 1-3, shortened CC-CEDICT glosses for HSK 4-9.
"""
import collections, csv, json, pathlib, re, sys
from gloss import auto

ROOT = pathlib.Path(__file__).resolve().parent.parent
src = pathlib.Path(sys.argv[1])
BANDS = {"1": (0, 300), "2": (300, 500), "3": (500, 1000), "4": (1000, 2000),
         "5": (2000, 3600), "6": (3600, 5400), "7-9": (5400, 11000)}
SET = 25  # words per study set in HSK 4-9

def rows(p):
    with open(p, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))

official = rows(src / "official/词汇.csv")
dic = rows(src / "dict/vocabulary/hsk1-9.csv")
assert len(official) == len(dic) == 11000

# ---- curated themes and glosses -------------------------------------------
theme, order, short, level = {}, {}, {}, None
for line in open(ROOT / "scripts/curated.txt", encoding="utf-8"):
    line = line.strip()
    if not line or line.startswith("# "): continue
    if line.startswith("@"):
        level = line[1:]; a, b = BANDS[level]
        by = collections.defaultdict(list)
        for i in range(a, b): by[dic[i]["simplified"]].append(i)
        continue
    name, *items = line.split("|")
    for it in items:
        w, _, g = it.partition("=")
        i = int(w[1:]) - 1 if w.startswith("#") else None
        if i is None:
            c = [j for j in by.get(w, [])]
            if len(c) != 1: print("CHECK", level, w, c); continue
            i = c[0]
        if i in theme: print("DUPLICATE", level, w); continue
        theme[i], order[i] = name, len(order)
        if g: short[i] = g
print("not themed:", [(i + 1, dic[i]["simplified"]) for i in range(1000) if i not in theme])

# ---- one example sentence per word ----------------------------------------
idx = collections.defaultdict(list)
for l in open(src / "sentences/data/sentences.jsonl", encoding="utf-8"):
    s = json.loads(l)
    if 4 <= s["charLen"] <= 30 and s["english"]:
        for h in s["headwords"]: idx[h["simplified"]].append((s, h))
known = set()
ROUGH = re.compile(r"\b(sex\w*|naked|rape\w*|kill\w*|murder\w*|suicid\w*|prostitut\w*|porn\w*|slap\w*|corpse|drugs?|terroris\w*)\b", re.I)
def sentence(w, numeric):
    best = None
    for s, h in idx[w]:
        if w not in s["hanzi"] or w not in s["words"] or re.search(w + SURNAME, s["hanzi"]): continue
        if ROUGH.search(s["english"]): continue
        reading = h["wordId"].split(":")[2]
        if re.sub(r"5|\s", "", numeric.lower()) != re.sub(r"5|\s", "", reading.lower()): continue
        unknown = sum(x not in known for x in s["words"])
        k = (unknown, abs(s["charLen"] - 10), s["id"])
        if best is None or k < best[0]: best = (k, s)
    return best[1] if best else None

# ---- hand-written sentences (all of HSK 1-2, part of HSK 3-9) --
from pypinyin import pinyin as pp, Style
from itertools import chain
READ = {"还": "hái", "得": "de", "地": "de", "长": "cháng", "过": "guo", "只": "zhǐ", "为": "wèi", "着": "zhe",
        "行": "xíng", "干": "gàn", "过去": "guòqù", "发": "fā", "教": "jiāo", "了": "le", "都": "dōu", "谁": "shéi",
        "号": "hào", "中": "zhōng", "种": "zhǒng", "好": "hǎo", "分": "fēn", "便": "biàn", "北京": "Běijīng", "西安": "Xī’ān",
        "小明": "Xiǎomíng", "小白": "Xiǎobái", "王老师": "Wáng lǎoshī", "画画儿": "huà huàr", "两百": "liǎngbǎi",
        "头疼": "tóu téng", "头发": "tóufa", "晴天": "qíngtiān", "阴天": "yīntiān", "刷牙": "shuā yá", "服务员": "fúwùyuán", "冰水": "bīngshuǐ",
        "对面": "duìmiàn", "好喝": "hǎohē", "点儿": "diǎnr", "画": "huà", "台": "tái", "上不去": "shàng bu qù", "下一站": "xià yí zhàn",
        "下车": "xià chē", "上大学": "shàng dàxué", "唱歌": "chànggē", "火车票": "huǒchēpiào", "电影票": "diànyǐngpiào", "一张": "yì zhāng",
        "西边": "xībian", "北边": "běibian", "东边": "dōngbian", "后边": "hòubian", "休息室": "xiūxishì", "照一张相": "zhào yì zhāng xiàng",
        "一起": "yìqǐ", "吃的": "chī de", "贵姓": "guìxìng", "长得": "zhǎng de", "轻声": "qīngshēng", "大声": "dàshēng", "雨季": "yǔjì",
        "一万": "yí wàn", "还书": "huán shū", "长高": "zhǎnggāo", "我得走了": "wǒ děi zǒu le", "得了第一名": "dé le dì yī míng",
        "过了": "guò le", "借走": "jièzǒu", "飞走": "fēizǒu", "写完": "xiěwán", "起得": "qǐ de", "晴": "qíng", "火车站": "huǒchēzhàn",
        "三百": "sānbǎi", "星期六": "xīngqīliù", "星期几": "xīngqī jǐ", "一个": "yí gè", "一件": "yí jiàn", "一位": "yí wèi", "一天": "yì tiān", "一年": "yì nián",
        "一本": "yì běn", "一杯": "yì bēi", "一条": "yì tiáo", "一间": "yì jiān", "一封": "yì fēng", "一双": "yì shuāng", "一辆": "yí liàng", "一名": "yì míng",
        "一次": "yí cì", "一遍": "yí biàn", "一只": "yì zhī", "两只": "liǎng zhī", "五只": "wǔ zhī", "十只": "shí zhī", "那只": "nà zhī", "一棵": "yì kē", "一刻": "yí kè",
        "有时间": "yǒu shíjiān", "十分钟": "shí fēnzhōng", "二十分": "èrshí fēn", "再说": "zài shuō", "老师们": "lǎoshīmen", "孩子们": "háizimen",
        "一点吃": "yì diǎn chī", "最好吃": "zuì hǎochī", "很重": "hěn zhòng", "扫地": "sǎo dì", "地上": "dìshang", "走走": "zǒuzou", "看看": "kànkan",
        "第一天": "dì yī tiān", "二十": "èrshí", "三十": "sānshí", "五十": "wǔshí", "十二": "shí’èr", "十一": "shíyī",
        "你长": "nǐ zhǎng", "一米八": "yì mǐ bā"}
VOC = {}
for o in official[:2000]:
    VOC.setdefault(re.sub(r"\d+$", "", o["词语"]), re.sub(r"\d+$", "", o["拼音"]).split("/")[0].strip())
VOC.update(READ)
def to_pinyin(text):
    out, i = "", 0
    while i < len(text):
        if text[i] in "，。？！：、":
            out = out.rstrip() + {"，": ", ", "。": ".", "？": "?", "！": "! ", "：": ": ", "、": ", "}[text[i]]; i += 1; continue
        for n in range(6, 0, -1):
            w = text[i:i + n]
            if len(w) == n and w in VOC: out += VOC[w] + " "; break
        else:
            n = 1; out += "".join(chain(*pp(text[i], style=Style.TONE))) + " "; FELL.add(text[i])
        i += n
    out = re.sub(r"\s+([.?!,])", r"\1", out).strip()
    # 不 is said bú before a fourth tone
    out = re.sub(r"\bbù (?=[a-zü]*?[aeiouü]*[àèìòùǜ])", "bú ", out)
    return re.sub(r"(^|[.!?] )(\w)", lambda m: m[1] + m[2].upper(), out)
FELL, own = set(), {}
for line in open(ROOT / "scripts/sentences.txt", encoding="utf-8"):
    line = line.strip()
    if line.startswith("@"): level = line[1:]; continue
    if not line: continue
    w, zh, en = line.split("|")
    a, b = BANDS[level]
    c = [int(w[1:]) - 1] if w.startswith("#") else [i for i in range(a, b) if dic[i]["simplified"] == w]
    if len(c) != 1 or dic[c[0]]["simplified"] not in zh and dic[c[0]]["simplified"] != "收": print("CHECK sentence", level, w, c); continue
    if c[0] in own: print("DUPLICATE sentence", w)
    own[c[0]] = (zh, to_pinyin(zh), en)
print("characters outside the word list:", "".join(FELL))
print("no hand-written sentence:", [dic[i]["simplified"] for i in range(1000) if i not in own and (i < 500 or len(dic[i]["simplified"]) == 1)])
for line in open(ROOT / "scripts/sentences-3-9.txt", encoding="utf-8"):
    line = line.strip()
    if not line or line[0] == "#": continue
    w, zh, en = line.split("|")
    ids = [i for i in range(500, 11000) if dic[i]["simplified"] == w[1:]][:1] if w[0] == "=" else [int(w) - 1]
    if not ids or (w[0] != "=" and dic[ids[0]]["simplified"] not in zh): print("CHECK sentence", line); continue
    for i in ids:
        if i not in own or w[0] == "=": own[i] = (zh, None, en)

# Pinyin for HSK 3-9 sentences: syllabus reading where a word has one reading, sentence context otherwise.
import jieba
jieba.setLogLevel(60)
ALL = collections.defaultdict(set)
for o in official: ALL[re.sub(r"\d+$", "", o["词语"])].add(re.sub(r"\d+$", "", o["拼音"]).split("/")[0].strip())
ALL.pop("都会", None)   # nearly always 都 + 会 in these sentences
for w, p in {"北京": "Běijīng", "上海": "Shànghǎi", "西安": "Xī’ān", "四川": "Sìchuān", "杭州": "Hángzhōu", "新疆": "Xīnjiāng", "重庆": "Chóngqìng", "伦敦": "Lúndūn", "美国": "Měiguó", "英国": "Yīngguó",
             "法国": "Fǎguó", "德国": "Déguó", "日本": "Rìběn", "加拿大": "Jiānádà", "澳大利亚": "Àodàlìyà", "巴西": "Bāxī", "陕西": "Shǎnxī", "唐朝": "Tángcháo", "新疆": "Xīnjiāng", "春节": "Chūnjié", "巴黎": "Bālí"}.items(): ALL[w] = {p}
for w in ALL: jieba.add_word(w)
PUNCT = {"，": ",", "。": ".", "？": "?", "！": "!", "：": ":", "；": ";", "、": ",", "“": '"', "”": '"', "…": "…"}
FIX = {"谁": "shéi", "这": "zhè", "那": "nà", "哪": "nǎ", "了": "le", "着": "zhe", "的": "de", "吗": "ma", "吧": "ba", "呢": "ne", "们": "men", "嘛": "ma", "啦": "la", "呀": "ya"}
def tone(p):
    for c in p:
        for v in ("āēīōūǖ", "áéíóúǘ", "ǎěǐǒǔǚ", "àèìòùǜ"):
            if c in v: return ("āēīōūǖ", "áéíóúǘ", "ǎěǐǒǔǚ", "àèìòùǜ").index(v) + 1
    return 0
def context_pinyin(zh, target, reading):
    ctx = pp(zh, style=Style.TONE, errors=lambda x: list(x))
    at = zh.find(target) if target else -1
    parts = [zh] if at < 0 else [zh[:at], None, zh[at + len(target):]]
    toks = []
    for q in parts:
        if q is None: toks.append((target, True)); continue
        for x in jieba.cut(q, HMM=False):
            while x:                                   # keep only words the syllabus knows, longest first
                k = next((k for k in range(len(x), 1, -1) if x[:k] in ALL), 1)
                toks.append((x[:k], False)); x = x[k:]
    out, pos = [], 0
    for t, is_target in toks:
        if t in PUNCT or not re.search("[\u4e00-\u9fff]", t): p = PUNCT.get(t, t)
        elif is_target: p = reading
        elif len(t) > 1 and len(ALL.get(t, ())) == 1: p = next(iter(ALL[t]))
        elif t == "儿" and out and out[-1][0][-1] not in "女幼婴孤少胎男健生" and zh[pos + 1:pos + 2] not in ("子", "童", "女", "科", "媳"):
            out[-1][1] += "r"; pos += 1; continue
        elif t == "得" and out and out[-1][0][-1] not in "我你他她它们才就也都又还必不所，。": p = "dé" if zh[pos + 1:pos + 2] in ("了", "过", "到") else "de"
        elif t == "地" and out and len(out[-1][0]) > 1 and re.match("[\u4e00-\u9fff]", zh[pos + 1:pos + 2]) and zh[pos + 1] not in "上下里的是有": p = "de"
        elif t == "只" and out and out[-1][0][-1] in "这那几两每一二三四五六七八九十": p = "zhī"
        elif t == "为" and zh[pos + 1:pos + 2] in ("了", "我", "你", "他", "她"): p = "wèi"
        elif t in FIX: p = FIX[t]
        else: p = "".join(("’" if k and c[0][0] in "aoeāáǎàōóǒòēéěè" else "") + c[0] for k, c in enumerate(ctx[pos:pos + len(t)])) if len(ctx) == len(zh) else "".join(c[0] for c in pp(t, style=Style.TONE))
        out.append([t, p]); pos += len(t)
    for k in range(len(out) - 1):
        nxt = tone(out[k + 1][1])
        if out[k][0] == "不" and nxt == 4: out[k][1] = "bú"
        if out[k][0] == "一" and nxt and out[k + 1][0] not in ("月", "日", "号", "级", "楼") and not (k and re.search("[第十一二三四五六七八九月初]$", out[k - 1][0])): out[k][1] = "yí" if nxt == 4 or out[k + 1][0] == "个" else "yì"
    s = " ".join(p for _, p in out)
    s = re.sub(r"\s+([,.?!:;…])", r"\1", s); s = re.sub(r'"\s*([^"]*?)\s*"', r'"\1"', s)
    return re.sub(r'(^"?|[.!?]"? )(\w)', lambda m: m[1] + m[2].upper(), s)
SURNAME = "(先生|女士|医生|教授|同学|院士|小姐|老师|警官|经理)"

(ROOT / "data").mkdir(exist_ok=True); (ROOT / "csv").mkdir(exist_ok=True)
for band, (a, b) in BANDS.items():
    known |= {x["simplified"] for x in dic[a:b]}
    ids = list(range(a, b))
    if band in "123": ids.sort(key=lambda i: order.get(i, 9999))
    else: ids.sort(key=lambda i: -float(dic[i]["frequency_zipf"] or 0))
    out, sets, n = [], [], 0
    for n, i in enumerate(ids):
        o, d = official[i], dic[i]
        name = theme.get(i) if band in "123" else f"Words {n//SET*SET+1}–{min(n//SET*SET+SET, b-a)}"
        if name not in sets: sets.append(name)
        s = own.get(i)
        if not s and i >= 500:
            t = sentence(d["simplified"], d["pinyin_numeric"])
            s = t and (t["hanzi"], None, t["english"])
        py = re.sub(r"\d+$", "", o["拼音"]).split("/")[0].strip()
        if s and s[1] is None: s = (s[0], context_pinyin(s[0], d["simplified"], py), s[2])
        out.append([i + 1, d["simplified"], py, d["pinyin_numeric"], d["pos_en"],
                    short.get(i) or auto(d["meaning"], d["pos_en"], maxlen=60), sets.index(name),
                    d["traditional"] if d["traditional"] != d["simplified"] else ""]
                   + (list(s) if s else []))
    js = f"window.HSK=window.HSK||{{}};window.HSK[{json.dumps(band)}]={{sets:{json.dumps(sets, ensure_ascii=False)},words:[\n"
    js += ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in out) + "\n]};\n"
    (ROOT / f"data/hsk{band}.js").write_text(js, encoding="utf-8")
    with open(ROOT / f"csv/hsk{band}.csv", "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(["No.", "Simplified", "Traditional", "Pinyin", "Part of speech", "English", "Study set", "Example", "Example pinyin", "Example English"])
        for r in out: w.writerow([r[0], r[1], r[7] or r[1], r[2], r[4], r[5], sets[r[6]]] + (r[8:] or ["", "", ""]))
    print(band, len(out), "words,", len(sets), "sets,", sum(len(r) > 8 for r in out), "with a sentence")
