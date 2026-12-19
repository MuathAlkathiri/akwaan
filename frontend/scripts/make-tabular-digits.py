"""Regenerate src/app/fonts/Lalezar/Lalezar-TabularDigits.woff2.

Lalezar draws a narrow 1 and a wide 0 and carries no `tnum` feature, so a
countdown set in it shuffles sideways every second. This cuts the ten digits
out of the bundled Lalezar and centres each on one shared width. The drawings
are untouched; only the space around them changes. `.akwaan-numeral` and
`.tabular-nums` (globals.css) put this file before Lalezar.

    pip install fonttools brotli
    python3 scripts/make-tabular-digits.py      # from frontend/
"""
from pathlib import Path

from fontTools import subset
from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib import TTFont

FONTS = Path(__file__).resolve().parent.parent / "src/app/fonts/Lalezar"

font = TTFont(FONTS / "Lalezar-Regular.ttf")
options = subset.Options(layout_features=[], name_IDs=["*"], flavor="woff2")
subsetter = subset.Subsetter(options)
subsetter.populate(text="0123456789")
subsetter.subset(font)

cmap = font.getBestCmap()
glyphs = font.getGlyphSet()
names = [cmap[ord(digit)] for digit in "0123456789"]
width = max(font["hmtx"][name][0] for name in names)
for name in names:
    pen = BoundsPen(glyphs)
    glyphs[name].draw(pen)
    left, _, right, _ = pen.bounds
    shift = round((width - (right - left)) / 2 - left)
    font["glyf"][name].coordinates.translate((shift, 0))
    font["glyf"][name].recalcBounds(font["glyf"])
    font["hmtx"][name] = (width, round(left + shift))

font.flavor = "woff2"
font.save(FONTS / "Lalezar-TabularDigits.woff2")
print(f"10 digits at {width}/{font['head'].unitsPerEm} em")
