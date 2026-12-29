#!/usr/bin/env python3
"""按《06-Ardot对接规范》§6.5-5 从同源 OTF 补字到主包 title.ttf。

流程：提取 CFF 轮廓 -> Cu2QuPen(max_err=1.0, reverse_direction=True)
转 TrueType glyf -> 同步补 cmap / hmtx / vmtx / maxp，族名保持不变。
"""
import argparse
import pathlib
import re

from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

COMMENT_RE = re.compile(r"/\*[\s\S]*?\*/|//.*")
PUNCT = set("，。、：；！？（）【】《》“”‘’—…·￥%×")


def used_chars(root):
    chars = set()
    files = [p for p in (root / "src").rglob("*") if p.suffix in (".js", ".json")]
    files += list((root / "docs/ui").rglob("ui-spec.json"))
    for p in files:
        text = COMMENT_RE.sub("", p.read_text(encoding="utf-8"))
        chars |= {c for c in text if ("\u4e00" <= c <= "\u9fff") or c in PUNCT}
    return chars


def unicode_cmap(font):
    out = {}
    for table in sorted(font["cmap"].tables, key=lambda t: t.format):
        if table.isUnicode():
            out.update(table.cmap)
    return out


def glyph_name(cp, existing):
    for name in (f"uni{cp:04X}" if cp <= 0xFFFF else f"u{cp:05X}", f"u{cp:05X}", f"uni{cp:04X}_add"):
        if name not in existing:
            return name
    raise RuntimeError(f"cannot allocate glyph name for U+{cp:04X}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--otf", required=True, help="同源 SourceHanSansSC-Bold.otf")
    ap.add_argument("--ttf", required=True, help="现有主包 fonts/title.ttf")
    ap.add_argument("--out", required=True, help="补全后的 TTF 输出路径")
    ap.add_argument("--root", default=".", help="项目根目录，用于扫描文案字符")
    ap.add_argument("--chars", default="", help="额外必须覆盖的文案字符（如公共合规固定文案）")
    ap.add_argument("--no-scan", action="store_true", help="不扫描项目目录，仅使用 --chars")
    args = ap.parse_args()
    root = pathlib.Path(args.root)

    otf = TTFont(args.otf)
    ttf = TTFont(args.ttf)
    otf_cmap, ttf_cmap = unicode_cmap(otf), unicode_cmap(ttf)
    used = set() if args.no_scan else {ord(c) for c in used_chars(root)}
    used |= {ord(c) for c in args.chars if ("\u4e00" <= c <= "\u9fff") or c in PUNCT}
    missing = sorted(cp for cp in used if cp not in ttf_cmap)
    unavailable = sorted(cp for cp in missing if cp not in otf_cmap)
    if unavailable:
        raise SystemExit("OTF 仍缺字符: " + "".join(chr(c) for c in unavailable))

    otf_gs = otf.getGlyphSet()
    glyf = ttf["glyf"]
    hmtx = ttf["hmtx"]
    vmtx = ttf["vmtx"]
    order = list(ttf.getGlyphOrder())
    existing = set(order)
    orig_glyph_count = len(order)

    for cp in missing:
        src = otf_cmap[cp]
        name = glyph_name(cp, existing)
        pen = TTGlyphPen(None)
        otf_gs[src].draw(Cu2QuPen(pen, max_err=1.0, reverse_direction=True))
        glyph = pen.glyph()
        glyph.recalcBounds(glyf)
        glyf[name] = glyph
        hmtx.metrics[name] = otf["hmtx"][src]
        vmtx.metrics[name] = otf["vmtx"][src]
        order.append(name)
        existing.add(name)
        for table in ttf["cmap"].tables:
            if table.isUnicode():
                table.cmap[cp] = name

    ttf.setGlyphOrder(order)
    ttf["maxp"].numGlyphs = len(order)
    ttf["maxp"].recalc(ttf)
    ttf["hhea"].numberOfHMetrics = len(order)
    ttf["vhea"].numberOfVMetrics = len(order)
    merged_cmap = unicode_cmap(ttf)
    ttf["OS/2"].usFirstCharIndex = min(merged_cmap)
    ttf["OS/2"].usLastCharIndex = max(merged_cmap)
    ttf.save(args.out)

    check = TTFont(args.out)
    check_cmap = set(unicode_cmap(check))
    still = sorted(used - check_cmap)
    print(f"added glyphs: {len(missing)}")
    print(f"cmap: {len(ttf_cmap)} -> {len(check_cmap)}")
    print(f"glyphs: {orig_glyph_count} -> {len(check.getGlyphOrder())}")
    print(f"used: {len(used)}, still missing: {len(still)}")
    if still:
        raise SystemExit("补字后仍缺: " + "".join(chr(c) for c in still))
    print("OK: 文案字符 100% 覆盖，族名保持不变")


if __name__ == "__main__":
    main()
