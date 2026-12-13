import json, re, sys, os
CATS = ['icebreakers','wyr','hypo','tot','hot','story','nostalgia','food','travel','movies','music','sports','dreams','rel','work','tech','super','money','holidays','absurd','debate','family','couples','midwest','team']
def norm(s): return re.sub(r'[^a-z0-9 ]','',s.lower()).strip()
seen = {}; out = []; report = []; nid = 1
for ci, c in enumerate(CATS):
    path = f'prompts/{c}.txt'
    if not os.path.exists(path): report.append((c, 0, 0, 0)); continue
    n = dup = bad = 0
    for line in open(path, encoding='utf-8'):
        line = line.strip()
        if not line: continue
        m = re.match(r'^([KA])\|(.+)$', line)
        if not m: bad += 1; continue
        t = m.group(2).strip(); k = norm(t)
        if k in seen: dup += 1; continue
        seen[k] = c; out.append([nid, ci, 1 if m.group(1)=='K' else 0, t]); nid += 1; n += 1
    report.append((c, n, dup, bad))
total = len(out)
for r in report: print(f'{r[0]:12s} kept={r[1]:4d} dup={r[2]:3d} bad={r[3]}')
print('TOTAL', total, 'kids', sum(p[2] for p in out))
if '--write' in sys.argv:
    json.dump({'v':1,'p':out}, open('prompts.json','w',encoding='utf-8'), ensure_ascii=False, separators=(',',':'))
    print('wrote prompts.json')
