"""Regenerate src/app/opengraph-image.png — the card people see when the site
is shared in WhatsApp, X or anywhere else that reads Open Graph tags.

Run it from the frontend directory:

    pip install pillow
    brew install librsvg fribidi   # rsvg-convert draws the logo
    python3 scripts/make-og-image.py

WHY A CHECKED-IN PNG AND NOT next/og
------------------------------------
Generating this card at build time with `next/og` was tried and abandoned.
satori, which backs it, cannot read this repo's variable Noto Kufi font, cannot
apply the lookup types Arabic joining needs, and lays words left to right, so
the Arabic came out unjoined and in reverse word order. A static PNG also means
the build can never fail on this file.

WHAT MAKES THE ARABIC CORRECT HERE
----------------------------------
The text is drawn raw with direction="rtl". Pillow hands it to Raqm, which
shapes it with HarfBuzz and reorders it with FriBiDi — real OpenType shaping.
Noto Kufi carries no legacy presentation forms, so joining has to come from
that path; pre-reshaping the string instead (arabic_reshaper) produces
disconnected letters with this font.

Pillow must therefore be built with Raqm. Check before trusting the output:

    python3 -c "from PIL import features; print(features.check('raqm'))"

On a Mac, a False there usually means Pillow cannot find Homebrew's FriBiDi;
prefix the command with DYLD_LIBRARY_PATH=/opt/homebrew/lib.

WHERE THE LOOK COMES FROM
-------------------------
The logo is `public/brand/logo-header.svg`, the one the site header wears, and
every colour is read from `globals.css` and `tailwind.config.ts` at run time, so
this file holds no colour of its own and cannot drift from the site. After an
identity change, run it again and commit the PNG.
"""
import colorsys
import io
import re
import shutil
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, features

W, H = 1200, 630
# Drawn at twice the size and scaled down, because ImageDraw does not
# anti-alias the edges of shapes.
S = 2

ROOT = Path(__file__).resolve().parent.parent
FONTS = ROOT / "src/app/fonts"
DISPLAY = FONTS / "NotoKufiArabic/NotoKufiArabic-Variable.ttf"
BODY = FONTS / "ReadexPro/ReadexPro-Variable.ttf"
LOGO = ROOT / "public/brand/logo-header.svg"
OUT = ROOT / "src/app/opengraph-image.png"

TITLE = "لعبة جماعية لعوالم وتحديات"
SUB = "شاشة وحدة للكل، وكل واحد يشارك من جواله"

if not features.check("raqm"):
    raise SystemExit(
        "Pillow has no Raqm support, so Arabic would render unjoined.\n"
        "Install a Pillow wheel built with Raqm (libraqm + harfbuzz + fribidi) "
        "and run this again. On a Mac with Homebrew's fribidi, try prefixing "
        "the command with DYLD_LIBRARY_PATH=/opt/homebrew/lib."
    )
if not shutil.which("rsvg-convert"):
    raise SystemExit("rsvg-convert is missing: brew install librsvg")


def css_token(name: str) -> tuple[int, int, int]:
    """An `--name: H S% L%` token from globals.css, as RGB."""
    css = (ROOT / "src/app/globals.css").read_text()
    match = re.search(rf"--{name}: ([\d.]+) ([\d.]+)% ([\d.]+)%;", css)
    if not match:
        raise SystemExit(f"--{name} is not in globals.css")
    hue, sat, light = (float(v) for v in match.groups())
    rgb = colorsys.hls_to_rgb(hue / 360, light / 100, sat / 100)
    return tuple(round(c * 255) for c in rgb)


def tailwind_hex(name: str) -> tuple[int, int, int]:
    """A `name: "#RRGGBB"` brand neutral from tailwind.config.ts, as RGB."""
    config = (ROOT / "tailwind.config.ts").read_text()
    match = re.search(rf'\b{name}: "#([0-9A-Fa-f]{{6}})"', config)
    if not match:
        raise SystemExit(f"{name} is not in tailwind.config.ts")
    return tuple(bytes.fromhex(match.group(1)))


NAVY = css_token("brand-navy")
GOLD = css_token("brand-gold")
PURPLE = css_token("brand-purple")
LAVENDER = tailwind_hex("lavender")


def font(path: Path, size: int, weight: int):
    face = ImageFont.truetype(str(path), size * S)
    axes = face.get_variation_axes()
    # Weight is the first axis in Noto Kufi and the second in Readex Pro.
    face.set_variation_by_axes(
        [weight if a["maximum"] >= 700 else a["default"] for a in axes]
    )
    return face


def centred(draw: ImageDraw.ImageDraw, text: str, face, cy: int, fill) -> tuple:
    """Centre the ink of `text` on the card and on `cy`; returns its ink box."""
    opts = {"font": face, "direction": "rtl", "language": "ar"}
    left, top, right, bottom = draw.textbbox((0, 0), text, **opts)
    x = (W * S - (right - left)) / 2 - left
    y = cy * S - (bottom - top) / 2 - top
    draw.text((x, y), text, fill=fill, **opts)
    return x + left, y + top, x + right, y + bottom


def planet(draw: ImageDraw.ImageDraw, cx: int, cy: int, r: int, fill) -> None:
    """A disc worn as a sticker: navy outline, hard shadow, no blur."""
    for dx, dy, colour, radius in ((7, 8, NAVY, r), (0, 0, NAVY, r), (0, 0, fill, r - 6)):
        draw.ellipse(
            [v * S for v in (cx + dx - radius, cy + dy - radius, cx + dx + radius, cy + dy + radius)],
            fill=colour,
        )


canvas = Image.new("RGB", (W * S, H * S), LAVENDER)
draw = ImageDraw.Draw(canvas)

# Kept to the edges, clear of the logo, which a square crop of the middle keeps.
planet(draw, 70, 92, 120, PURPLE)
planet(draw, 1150, 560, 130, PURPLE)
planet(draw, 1068, 112, 38, GOLD)
planet(draw, 130, 520, 30, GOLD)

svg = subprocess.run(
    ["rsvg-convert", "-w", str(1500 * S), str(LOGO)], check=True, capture_output=True
).stdout
logo = Image.open(io.BytesIO(svg)).convert("RGBA")
logo = logo.crop(logo.getchannel("A").getbbox())  # the viewBox has wide margins
logo_w = 530 * S
logo = logo.resize((logo_w, round(logo.height * logo_w / logo.width)), Image.LANCZOS)
canvas.paste(logo, ((W * S - logo.width) // 2, 40 * S), logo)

# The title on the gold sticker the site uses for its main action.
title_face = font(DISPLAY, 54, 800)
title_cy, half_h = 435, 56
left, _, right, _ = draw.textbbox((0, 0), TITLE, font=title_face, direction="rtl", language="ar")
half_w = (right - left) / 2 / S + 44
box = (W / 2 - half_w, title_cy - half_h, W / 2 + half_w, title_cy + half_h)
draw.rounded_rectangle(
    [v * S for v in (box[0] + 7, box[1] + 8, box[2] + 7, box[3] + 8)], 26 * S, fill=NAVY
)
draw.rounded_rectangle([v * S for v in box], 26 * S, fill=GOLD, outline=NAVY, width=5 * S)
centred(draw, TITLE, title_face, title_cy, NAVY)

centred(draw, SUB, font(BODY, 35, 600), 553, NAVY)

canvas.resize((W, H), Image.LANCZOS).save(OUT, optimize=True)
print(f"wrote {OUT.relative_to(ROOT)} ({W}x{H}, {OUT.stat().st_size // 1024} KB)")
