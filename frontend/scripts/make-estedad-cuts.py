"""Regenerate the two Estedad files the site loads, from the variable font.

The site uses Estedad at two fixed weights: 900 for everything, 800 for the
question. A cut at one weight, declared for the whole range in layout.tsx, is
what keeps a `font-medium` from turning thin, and it is a fraction of the
variable file's size.

Estedad's own same-width digits (`tnum`) stand on a slot far wider than any
digit, so «32» reads as «3 2». Each keeps its drawing and is centred on a slot
as wide as the widest digit.

    pip install fonttools brotli
    python3 scripts/make-estedad-cuts.py      # from frontend/
"""
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

FONTS = Path(__file__).resolve().parent.parent / "src/app/fonts/Estedad"
CUTS = {"Estedad-Black": 900, "Estedad-ExtraBold": 800}


def tighten_digits(font: TTFont) -> int:
    cmap = font.getBestCmap()
    names = [cmap[ord(digit)] for digit in "0123456789"]
    slot = max(font["hmtx"][name][0] for name in names)
    glyphs = font.getGlyphSet()
    for name in (f"{name}.tnum" for name in names):
        pen = BoundsPen(glyphs)
        glyphs[name].draw(pen)
        left, _, right, _ = pen.bounds
        shift = round((slot - (right - left)) / 2 - left)
        glyph = font["glyf"][name]
        if glyph.isComposite():
            for part in glyph.components:
                part.x += shift
        else:
            glyph.coordinates.translate((shift, 0))
        glyph.recalcBounds(font["glyf"])
        font["hmtx"][name] = (slot, glyph.xMin)
    return slot


for name, weight in CUTS.items():
    font = instantiateVariableFont(
        TTFont(FONTS / "Estedad-Variable.ttf"), {"wght": weight}
    )
    slot = tighten_digits(font)
    font.flavor = "woff2"
    font.save(FONTS / f"{name}.woff2")
    print(f"{name}: digits on {slot}/{font['head'].unitsPerEm} em")
