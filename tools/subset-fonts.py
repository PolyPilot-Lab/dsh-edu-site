#!/usr/bin/env python3
"""Build the site's shared LXGW WenKai Medium subset after editing site copy.

Source (SIL OFL 1.1):
https://github.com/PolyPilot-Lab/dsh-edu/tree/93026500cd1d09b8adc9e5345eaf8c6b8dcf949e/app/assets/fonts

  python3 tools/subset-fonts.py --lxgw ../dsh-edu/app/assets/fonts/LxgwWenKai-Medium-Subset.ttf

Requires: pip install fonttools brotli
"""
import argparse
from pathlib import Path

from fontTools import subset

SITE = Path(__file__).resolve().parents[1]
OUT = SITE / 'public' / 'fonts' / 'study-notes.woff2'


def site_characters() -> set[str]:
    """Include hidden, generated and interactive text, not just the first HTML frame."""
    chars = {chr(code) for code in range(32, 127)}
    chars.update('０１２３４５６７８９＋－．')
    for path in (SITE / 'src').rglob('*'):
        if path.suffix in {'.astro', '.css', '.ts', '.json'}:
            chars.update(path.read_text(encoding='utf-8'))
    # The spoken formula uses ˣ, while visible powers are typeset with <sup>x</sup>.
    return chars.difference('ˣ\r\n\t')


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument('--lxgw', required=True)
    args = parser.parse_args()
    opts = subset.Options()
    opts.flavor = 'woff2'
    opts.layout_features = ['kern', 'liga', 'calt']
    opts.name_IDs = ['*']
    opts.notdef_outline = True
    font = subset.load_font(args.lxgw, opts)
    chars = site_characters()
    missing = chars.difference(map(chr, font.getBestCmap()))
    if missing:
        raise ValueError(f"Missing source glyphs: {''.join(sorted(missing))}")
    sub = subset.Subsetter(opts)
    sub.populate(text=''.join(sorted(chars)))
    sub.subset(font)
    # Do not use a reserved family name for a modified font.
    for name in font['name'].names:
        if name.nameID in (1, 3, 4, 6, 16, 18, 21, 25):
            name.string = 'StudyNotes'.encode(name.getEncoding())
    subset.save_font(font, str(OUT), opts)
    print(f'{OUT.name}: {len(chars)} characters, {OUT.stat().st_size / 1024:.1f} KiB')


if __name__ == '__main__':
    main()
