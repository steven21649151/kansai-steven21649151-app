#!/usr/bin/env python3
"""重新產生標題明體子集（Noto Serif TC，SIL OFL 1.1）。

資料或畫面文字有新字時跑一次：
    pip install fonttools brotli
    npm pack @fontsource/noto-serif-tc  # 解壓到 /tmp/fontsrc/pkg
    python tools/subset_serif.py
會掃 data/*.json、js/、index.html 用到的字，輸出 fonts/kansai-serif-500.woff2、kansai-serif-700.woff2。
"""
import re, json, glob, os, sys
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.merge import Merger
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PKG = '/tmp/fontsrc/pkg/package'
chars = set()
for f in glob.glob(REPO + '/data/*.json') + glob.glob(REPO + '/js/**/*.js', recursive=True) + [REPO + '/index.html']:
    chars |= set(open(f, encoding='utf-8').read())
# 補常用標點、數字、全形
chars |= set('０１２３４５６７８９（）【】「」『』、。，．・…—～！？：；／＋－×')
chars |= set(chr(c) for c in range(0x20, 0x7f))
chars = {c for c in chars if ord(c) >= 0x20}
cps = {ord(c) for c in chars}
print('chars', len(chars))

def ranges(css_path):
    css = open(css_path).read()
    out = []
    for block in re.findall(r'@font-face\s*{(.*?)}', css, re.S):
        m = re.search(r"url\(\./files/([^)]+\.woff2)\)", block) or re.search(r'files/([^)"\']+\.woff2)', block)
        r = re.search(r'unicode-range:\s*([^;]+);', block)
        if not m or not r: continue
        rs = []
        for part in r.group(1).split(','):
            part = part.strip().replace('U+', '')
            if '-' in part:
                a, b = part.split('-'); rs.append((int(a, 16), int(b, 16)))
            else:
                rs.append((int(part, 16), int(part, 16)))
        out.append((m.group(1), rs))
    return out

for w in ('500', '700'):
    files = []
    for fn, rs in ranges(f'{PKG}/{w}.css'):
        if any(a <= cp <= b for cp in cps for a, b in rs):
            files.append(fn)
    print(w, 'chunks', len(files))
    tmp = []
    for i, fn in enumerate(files):
        f = TTFont(f'{PKG}/files/{fn}')
        opts = subset.Options(); opts.layout_features = ['*']; opts.notdef_outline = True; opts.name_IDs = ['*']
        s = subset.Subsetter(opts); s.populate(unicodes=cps); s.subset(f)
        f.flavor = None
        out = f'/tmp/fontsrc/tmp_{w}_{i}.ttf'; f.save(out); tmp.append(out)
    m = Merger()
    merged = m.merge(tmp)
    merged.flavor = 'woff2'
    dest = f'{REPO}/fonts/kansai-serif-{w}.woff2'
    merged.save(dest)
    print(dest, os.path.getsize(dest))
