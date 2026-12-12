#!/usr/bin/env python3
"""把 photos/CREDITS.json 的作者、授權寫進 data/spots.json 的 photoCredit 欄位（離線也能顯示來源）。

換照片後跑一次：python tools/apply_credits.py
"""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# 不是那家店本身、只是同類料理或附近街景的示意照
SAMPLE = {'fukutaro', 'usamitei', 'shizuka', 'yuyama', 'aburiya', 'sakuraiya', 'rikusui',
          'nakamura-tokichi', 'kyoto-omiyage', 'kakinoha', 'hotel-osaka', 'hotel-hokke'}
credits = {c['id']: c for c in json.load(open(os.path.join(ROOT, 'photos/CREDITS.json'), encoding='utf-8'))}
p = os.path.join(ROOT, 'data/spots.json')
d = json.load(open(p, encoding='utf-8'))
for s in d['spots']:
    c = credits.get(s['id'])
    if not c:
        s.pop('photoCredit', None); continue
    s['photoCredit'] = {'artist': c['artist'], 'license': c['license'], 'url': c['url'], 'sample': s['id'] in SAMPLE}
d['_meta']['photo說明'] = '照片放 photos/<id>.jpg（Wikimedia Commons，900px 寬）；來源在 photos/CREDITS.json，用 tools/apply_credits.py 寫進 photoCredit。'
json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(sum(1 for s in d['spots'] if s.get('photoCredit')), 'spots credited')
