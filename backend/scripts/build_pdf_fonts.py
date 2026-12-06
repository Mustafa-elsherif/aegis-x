"""Build the static Readex Pro fonts the Arabic IAP PDF is set in.

ReportLab draws one glyph per code point and does not apply OpenType shaping, so the PDF
shapes Arabic with arabic-reshaper, which emits Unicode presentation forms (U+FB50 to
U+FEFF). Readex Pro reaches its contextual forms through GSUB only and maps none of those
code points. This script fixes the weight of the variable font and adds a cmap entry for
every presentation form, pointing at the glyph the font's own init/medi/fina/isol and
lam-alef ligature lookups would produce, so the PDF shows the real Readex letterforms.

Run from backend with fontTools available, for example:
    uv run --with fonttools python scripts/build_pdf_fonts.py ReadexPro[HEXP,wght].ttf
The variable font comes from github.com/google/fonts (ofl/readexpro, SIL OFL 1.1).
"""

from __future__ import annotations

import sys
import unicodedata
from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

OUT = Path(__file__).resolve().parents[2] / "data" / "fonts"
WEIGHTS = {"Regular": 400, "SemiBold": 600}
FORMS = {"<initial>": "init", "<medial>": "medi", "<final>": "fina", "<isolated>": "isol"}


def single_subs(font: TTFont, feature: str) -> dict[str, str]:
    gsub = font["GSUB"].table
    out: dict[str, str] = {}
    for record in gsub.FeatureList.FeatureRecord:
        if record.FeatureTag != feature:
            continue
        for index in record.Feature.LookupListIndex:
            for sub in gsub.LookupList.Lookup[index].SubTable:
                sub = getattr(sub, "ExtSubTable", sub)
                for src, dst in getattr(sub, "mapping", {}).items():
                    out.setdefault(src, dst)
    return out


def ligatures(font: TTFont) -> dict[tuple[str, ...], str]:
    gsub = font["GSUB"].table
    out: dict[tuple[str, ...], str] = {}
    for record in gsub.FeatureList.FeatureRecord:
        if record.FeatureTag not in ("rlig", "liga"):
            continue
        for index in record.Feature.LookupListIndex:
            for sub in gsub.LookupList.Lookup[index].SubTable:
                sub = getattr(sub, "ExtSubTable", sub)
                for first, ligs in getattr(sub, "ligatures", {}).items():
                    for lig in ligs:
                        out.setdefault((first, *lig.Component), lig.LigGlyph)
    return out


def add_presentation_forms(font: TTFont) -> int:
    cmap = font.getBestCmap()
    subs = {tag: single_subs(font, tag) for tag in FORMS.values()}
    ligs = ligatures(font)
    added: dict[int, str] = {}
    for code in [*range(0xFB50, 0xFE00), *range(0xFE70, 0xFF00)]:
        parts = unicodedata.decomposition(chr(code)).split()
        if len(parts) < 2 or parts[0] not in FORMS:
            continue
        tag = FORMS[parts[0]]
        bases = [cmap.get(int(p, 16)) for p in parts[1:]]
        if any(b is None for b in bases):
            continue
        if len(bases) == 1:
            added[code] = subs[tag].get(bases[0], bases[0])
            continue
        # Lam-alef and similar: try the shaped components first, then the bare ones.
        first = subs["init" if tag == "isol" else "medi"].get(bases[0], bases[0])
        last = subs["fina"].get(bases[-1], bases[-1])
        for key in ((first, *bases[1:-1], last), tuple(bases)):
            if key in ligs:
                added[code] = ligs[key]
                break
    for table in font["cmap"].tables:
        if table.isUnicode():
            for code, glyph in added.items():
                if code <= 0xFFFF or table.format in (12, 13):
                    table.cmap.setdefault(code, glyph)
    return len(added)


def main(source: str) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, weight in WEIGHTS.items():
        font = instancer.instantiateVariableFont(
            TTFont(source), {"wght": weight, "HEXP": 0}, updateFontNames=True
        )
        count = add_presentation_forms(font)
        path = OUT / f"ReadexPro-{name}.ttf"
        font.save(path)
        print(f"{path.name}: {count} presentation forms mapped")


if __name__ == "__main__":
    main(sys.argv[1])
