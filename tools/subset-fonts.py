#!/usr/bin/env python3
"""Subset the site's self-hosted fonts to the glyphs the pages actually use.

Use the SIL OFL 1.1 fonts from the application's app/assets/fonts folder:
https://github.com/PolyPilot-Lab/dsh-edu/tree/93026500cd1d09b8adc9e5345eaf8c6b8dcf949e/app/assets/fonts
Run from this repository after changing headings or handwriting:

  python3 tools/subset-fonts.py \
    --lxgw ../dsh-edu/app/assets/fonts/LxgwWenKai-Medium-Subset.ttf \
    --caveat ../dsh-edu/app/assets/fonts/Caveat-Bold.ttf \
    --mono ../dsh-edu/app/assets/fonts/JetBrainsMono-Regular.ttf \
    --serif NotoSerifSC-SemiBold.otf

Heading font: https://github.com/notofonts/noto-cjk/tree/main/Serif/OTF/SimplifiedChinese

Requires: pip install fonttools brotli
"""
import argparse
import glob
import json
import os
import re

from fontTools import subset

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(SITE, 'public', 'fonts')
ASCII = ''.join(chr(c) for c in range(0x20, 0x7F))
MATH = '²³¹⁰ⁿ₀₁₂₃ₐᵇˣ−×÷·≈→←↩↺⇆∫∑√πΔ∞≤≥≠±°…—–“”‘’'


def heading_text() -> str:
    """Collect literal h1/h2 text from both routes, plus the dynamic slogan and example labels."""
    with open(os.path.join(SITE, 'src', 'data', 'headline.json'), encoding='utf-8') as f:
        slogan = json.load(f)
    text = [slogan['lead'], slogan['emphasis'], '例 0123456789']
    for path in glob.glob(os.path.join(SITE, 'src', '**', '*.astro'), recursive=True):
        with open(path, encoding='utf-8') as f:
            for title in re.findall(r'<h[12]\b[^>]*>(.*?)</h[12]>', f.read(), re.S):
                text.append(re.sub(r'<[^>]*>|\{[^}]*\}|\s+', '', title))
    return ''.join(text)


def hand_text() -> str:
    """Only text drawn in the handwriting face: `hand-zh` elements and <!-- hand --> regions."""
    text = []
    for path in glob.glob(os.path.join(SITE, 'src', '**', '*.astro'), recursive=True):
        with open(path, encoding='utf-8') as f:
            src = f.read()
        text += re.findall(r'<!-- hand -->(.*?)<!-- /hand -->', src, re.S)
        text += re.findall(r'class="[^"]*hand-zh[^"]*"[^>]*>([^<]*)<', src)
    return ''.join(text)


def run(src: str, dst: str, chars: str, family: str = "") -> None:
    opts = subset.Options()
    opts.flavor = 'woff2'
    opts.layout_features = ['kern', 'liga', 'calt']
    opts.name_IDs = ['*']
    opts.notdef_outline = True
    font = subset.load_font(src, opts)
    sub = subset.Subsetter(opts)
    sub.populate(text=chars)
    sub.subset(font)
    # Avoid carrying a reserved family name into a modified font.
    if family:
        for name in font['name'].names:
            if name.nameID in (1, 3, 4, 6, 16, 18, 21, 25):
                name.string = family.encode(name.getEncoding())
    subset.save_font(font, dst, opts)
    print(f'{os.path.basename(dst)}: {os.path.getsize(dst) / 1024:.1f} KiB')


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('--lxgw', required=True)
    ap.add_argument('--caveat', required=True)
    ap.add_argument('--mono', required=True)
    ap.add_argument('--serif', required=True)
    a = ap.parse_args()
    os.makedirs(OUT, exist_ok=True)
    run(a.serif, os.path.join(OUT, 'study-serif.woff2'), heading_text(), 'StudySerif')
    cjk = ''.join(sorted(set(re.findall(r'[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]', hand_text()))))
    run(a.lxgw, os.path.join(OUT, 'lxgw-hand.woff2'), cjk + ASCII + MATH + '′§①②③', 'StudyNotes')
    run(a.caveat, os.path.join(OUT, 'caveat.woff2'), ASCII + MATH)
    run(a.mono, os.path.join(OUT, 'jbmono.woff2'), ASCII + MATH)


if __name__ == '__main__':
    main()
