import re
BAD=re.compile(r'^\((bound form|dialect|Tw|literary|old|fig|archaic|loanword|Internet slang|slang|math|physics|chemistry|in opposition)|variant of|^surname|^abbr|Kangxi|^used in|Taiwan|pr\. \[|^see |^also written',re.I)
def auto(meaning,pos,n=3,maxlen=52):
    s=[x.strip() for x in meaning.split(';') if x.strip()]
    if 'measure' not in pos: s=[x for x in s if not x.startswith('classifier')] or s
    s=[x for x in s if not re.search(r'prostitut|pornograph|vulgar\)|boobies|penis|goddamn',x)] or s
    good=[x for x in s if not BAD.search(x)] or s
    p=pos.split('/')[0]
    if p=='verb': good.sort(key=lambda x: not x.startswith('to '))
    elif p in('noun','adjective','adverb'): good.sort(key=lambda x: x.startswith('to '))
    out=[]
    for x in good:
        y=re.sub(r'\s*\((?:[^()]|\([^()]*\))*\)\s*',' ',x).strip(' ,') or x.strip('()')
        y=re.sub(r'\s+([,.?!])',r'\1',y)
        if y.lower() in [o.lower() for o in out]: continue
        if out and len('; '.join(out+[y]))>maxlen: break
        out.append(y)
        if len(out)==n: break
    return '; '.join(out)
