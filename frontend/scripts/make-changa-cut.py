"""Regenerate the Changa file the site loads: numbers only, at ExtraBold.

Changa draws the game's big numbers (scores, timers, the count) and nothing
else, so the file holds the digits and the signs that stand beside them. The
source is the variable font of the official google/fonts repository
(ofl/changa); it is not kept here.

    pip install fonttools brotli
    python3 scripts/make-changa-cut.py path/to/Changa[wght].ttf   # from frontend/
"""
import sys
from pathlib import Path

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

OUT = Path(__file__).resolve().parent.parent / "src/app/fonts/Changa"

font = instantiateVariableFont(TTFont(sys.argv[1]), {"wght": 800})
options = Options()
options.layout_features = ["*"]
subsetter = Subsetter(options)
subsetter.populate(text="0123456789+-−:/×%.,")
subsetter.subset(font)
font.flavor = "woff2"
font.save(OUT / "Changa-ExtraBold-digits.woff2")
