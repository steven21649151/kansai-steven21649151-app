#!/usr/bin/env python3
"""重新產生早春繪卷版用的字型子集（全部 SIL OFL 1.1，來源是 npm 的 @fontsource 套件）。

資料或畫面文字有新字時跑一次：
    pip install fonttools brotli
    mkdir -p /tmp/fontsrc && cd /tmp/fontsrc
    npm pack @fontsource/noto-sans-tc @fontsource/lxgw-wenkai-tc @fontsource/outfit @fontsource/noto-serif-tc @fontsource/noto-serif-jp
    for p in noto-sans-tc lxgw-wenkai-tc outfit noto-serif-tc noto-serif-jp; do mkdir -p $p && tar xzf fontsource-$p-*.tgz -C $p; done
    python tools/subset_fonts.py

輸出：
    fonts/noto-sans-tc-400.woff2、noto-sans-tc-700.woff2  內文（只含 App 用到的字，使用者自己打的字回落到系統黑體）
    fonts/wenkai-tc-regular.woff2、wenkai-tc-bold.woff2    標題、分頁、時段、對話框、手帳疊字（Big5 常用字＋App 用到的字）
    fonts/outfit-500.woff2、outfit-600.woff2、outfit-700.woff2  數字、時間、金額（拉丁子集）
    fonts/noto-serif-tc-600.woff2、noto-serif-tc-700.woff2  明朝體：只給每日大卡片標題、頂部「關西六日」、時段短冊（只含這幾處的字）
    fonts/noto-serif-jp-600.woff2                         只有「昼」一個字（Noto Serif TC 沒有這個日文字形，從 JP 版補）
"""
import glob, json, os, re, shutil
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.merge import Merger

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = '/tmp/fontsrc'


def app_chars():
    chars = set()
    for f in glob.glob(REPO + '/data/*.json') + glob.glob(REPO + '/js/**/*.js', recursive=True) + [REPO + '/index.html']:
        chars |= set(open(f, encoding='utf-8').read())
    chars |= set('０１２３４５６７８９（）【】「」『』、。，．・…—–～！？：；／＋－×·%°¥')
    chars |= set(chr(c) for c in range(0x20, 0x7f))
    return {c for c in chars if ord(c) >= 0x20}


def serif_chars():
    """明朝體只用在三個地方：每日標題（一般版＋雨天版）、頂部「關西六日」、時段短冊（朝・昼・午後・夜）。"""
    chars = set('關西六日朝昼午後夜')
    for name in ('days.json', 'days_rain.json'):
        data = json.load(open(f'{REPO}/data/{name}', encoding='utf-8'))
        days = data['days'] if isinstance(data, dict) else data
        for d in days:
            chars |= set(d.get('title') or '')
    chars |= set(chr(c) for c in range(0x20, 0x7f))
    chars |= set('·・×＋、，（）「」…—–')
    return {ord(c) for c in chars if ord(c) >= 0x20}


def big5_common():
    chars = set()
    for lead in range(0xA4, 0xC7):
        for trail in list(range(0x40, 0x7F)) + list(range(0xA1, 0xFF)):
            code = (lead << 8) | trail
            if 0xA440 <= code <= 0xC67E:
                try:
                    chars.add(bytes([lead, trail]).decode('big5'))
                except UnicodeDecodeError:
                    pass
    chars |= set(chr(c) for c in range(0x3000, 0x30FF + 1))
    chars |= set(chr(c) for c in range(0xFF00, 0xFFEF + 1))
    return chars


def css_chunks(css_path):
    css = open(css_path, encoding='utf-8').read()
    out = []
    for block in re.findall(r'@font-face\s*{(.*?)}', css, re.S):
        m = re.search(r'files/([^)"\']+\.woff2)', block)
        r = re.search(r'unicode-range:\s*([^;]+);', block)
        if not m or not r:
            continue
        rs = []
        for part in r.group(1).split(','):
            part = part.strip().replace('U+', '')
            if '-' in part:
                a, b = part.split('-')
                rs.append((int(a, 16), int(b, 16)))
            else:
                rs.append((int(part, 16), int(part, 16)))
        out.append((m.group(1), rs))
    return out


def build(pkg, weight, cps, dest):
    base = f'{SRC}/{pkg}/package'
    files = [fn for fn, rs in css_chunks(f'{base}/{weight}.css')
             if any(a <= cp <= b for cp in cps for a, b in rs)]
    tmp = []
    for i, fn in enumerate(files):
        f = TTFont(f'{base}/files/{fn}')
        opts = subset.Options()
        opts.layout_features = ['kern', 'liga', 'ccmp', 'locl', 'mark', 'mkmk', 'palt', 'tnum']
        opts.notdef_outline = True
        opts.name_IDs = ['*']
        opts.hinting = False
        s = subset.Subsetter(opts)
        s.populate(unicodes=cps)
        s.subset(f)
        f.flavor = None
        p = f'{SRC}/tmp_{pkg}_{weight}_{i}.ttf'
        f.save(p)
        tmp.append(p)
    if len(tmp) == 1:
        font = TTFont(tmp[0])
    else:
        font = Merger().merge(tmp)
    font.flavor = 'woff2'
    font.save(dest)
    print(dest, len(files), 'chunks', round(os.path.getsize(dest) / 1024), 'KB')


def main():
    app = {ord(c) for c in app_chars()}
    wk = app | {ord(c) for c in big5_common()}
    for w in ('400', '700'):
        build('noto-sans-tc', w, app, f'{REPO}/fonts/noto-sans-tc-{w}.woff2')
    build('lxgw-wenkai-tc', '400', wk, f'{REPO}/fonts/wenkai-tc-regular.woff2')
    build('lxgw-wenkai-tc', '700', wk, f'{REPO}/fonts/wenkai-tc-bold.woff2')
    latin = {c for c in range(0x20, 0x7f)} | {ord(c) for c in '¥·–—…°×'}
    for w in ('500', '600', '700'):
        build('outfit', w, latin, f'{REPO}/fonts/outfit-{w}.woff2')
    serif = serif_chars()
    for w in ('600', '700'):
        build('noto-serif-tc', w, serif, f'{REPO}/fonts/noto-serif-tc-{w}.woff2')
    build('noto-serif-jp', '600', {ord('昼')}, f'{REPO}/fonts/noto-serif-jp-600.woff2')


if __name__ == '__main__':
    main()
