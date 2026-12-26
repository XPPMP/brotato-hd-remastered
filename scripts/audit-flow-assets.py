#!/usr/bin/env python3
"""
Audits the 97 newly downloaded Google Flow assets:
1. Inspects true image format (PNG/JPEG/WEBP), dimensions, mode, alpha extrema, border RGB.
2. Normalizes any non-PNG file (e.g. JPEG/WEBP saved as .png) into genuine PNG.
3. Builds labeled checkerboard contact sheets showing auto-keyed cutouts for:
   - 15 new ranged weapons (audit_weapons_15.png)
   - 31 new cosmetics (audit_cosmetics_31.png)
   - 41 items (audit_items_41.png)
   - 9 arena props + 2x2 seamless tile preview for ground/wall (audit_arena_9.png)
"""

from __future__ import annotations

import importlib.util
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path("/home/antigravity/brotato-assets")
AUDIT_DIR = ROOT / "audit"
AUDIT_DIR.mkdir(parents=True, exist_ok=True)

spec = importlib.util.spec_from_file_location("pa", ROOT / "scripts" / "pack-atlases.py")
pa = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pa)

NATIVE_EXISTING = {
    "wpn_fist", "wpn_knife", "wpn_stick", "wpn_wrench", "wpn_screwdriver",
    "wpn_scissors", "wpn_ghost_flint", "wpn_ghost_axe", "wpn_torch",
    "wpn_spiky_shield", "wpn_lightning_shiv", "wpn_circular_saw", "wpn_sword",
    "wpn_hammer", "wpn_shotgun", "cos_sunglasses",
}

MANIFEST = json.loads((ROOT / "scripts" / "asset-manifest.json").read_text(encoding="utf-8"))


def make_checkerboard(w: int, h: int, tile: int = 16) -> Image.Image:
    bg = Image.new("RGBA", (w, h), (62, 62, 68, 255))
    d = ImageDraw.Draw(bg)
    for y in range(0, h, tile):
        for x in range(0, w, tile):
            if ((x // tile) + (y // tile)) % 2 == 0:
                d.rectangle([x, y, x + tile - 1, y + tile - 1], fill=(88, 88, 96, 255))
    return bg


def make_contact_sheet(items: list[tuple[str, Path, str]], cols: int, cell: int, out_path: Path):
    rows = math.ceil(len(items) / cols)
    label_h = 24
    W = cols * cell
    H = rows * (cell + label_h)
    sheet = Image.new("RGBA", (W, H), (28, 26, 32, 255))
    draw = ImageDraw.Draw(sheet)

    for idx, (label, path, kind) in enumerate(items):
        r = idx // cols
        c = idx % cols
        x0 = c * cell
        y0 = r * (cell + label_h)
        chk = make_checkerboard(cell - 8, cell - 8, tile=14)
        sheet.paste(chk, (x0 + 4, y0 + 4))

        im = Image.open(path)
        if kind == "tile_opaque":
            # Show 2x2 tiled preview to visually inspect seamless edges!
            t = im.convert("RGBA").resize(((cell - 12) // 2, (cell - 12) // 2), Image.Resampling.LANCZOS)
            tile_box = Image.new("RGBA", (t.width * 2, t.height * 2))
            for ty in (0, t.height):
                for tx in (0, t.width):
                    tile_box.paste(t, (tx, ty))
            sheet.paste(tile_box, (x0 + 6, y0 + 6))
        else:
            try:
                fitted = pa.fit_inside_square(im, target_size=cell - 16, margin_ratio=0.05, auto_key=True)
                sheet.paste(fitted, (x0 + 8, y0 + 8), fitted)
            except Exception as e:
                draw.text((x0 + 12, y0 + cell // 2), f"ERR: {e}", fill=(255, 80, 80, 255))

        # Flag auto-keyed vs native RGBA with subtle label color
        is_op = pa.is_fully_opaque(im) and kind != "tile_opaque"
        tag = f"{label} [KEY]" if is_op else f"{label}"
        col = (255, 220, 110, 255) if is_op else (220, 240, 255, 255)
        draw.rectangle([x0 + 4, y0 + cell - 2, x0 + cell - 4, y0 + cell + label_h - 2], fill=(20, 20, 24, 255))
        draw.text((x0 + 8, y0 + cell + 4), tag[:30], fill=col)

    sheet.convert("RGB").save(out_path, "PNG")
    print(f"[sheet] {out_path.name}: {sheet.size[0]}x{sheet.size[1]} ({len(items)} items)")


def main():
    converted = []
    opaque_list = []
    rgba_list = []
    missing = []
    stats = {}

    groups = {"weapons": [], "cosmetics": [], "items": [], "arena": []}

    for a in MANIFEST["assets"]:
        if a["type"] == "keyart":
            kp = ROOT / "public" / "assets" / "title_keyart_master.png"
            if not kp.exists():
                missing.append("title_keyart")
                continue
            im = Image.open(kp)
            print(f"[keyart] fmt={im.format} size={im.size} mode={im.mode}")
            if im.format != "PNG":
                converted.append(f"title_keyart ({im.format}->PNG)")
                im.convert("RGB").save(kp, "PNG")
            continue

        if a["id"] in NATIVE_EXISTING or a["category"] not in groups:
            continue

        p = ROOT / "masters" / a["driveFolder"] / f"{a['id']}.png"
        if not p.exists():
            missing.append(a["id"])
            continue

        im = Image.open(p)
        fmt = im.format
        sz = im.size
        mode = im.mode
        is_op = pa.is_fully_opaque(im)
        # Sample border avg color
        rgb = im.convert("RGB")
        w, h = rgb.size
        cs = [rgb.getpixel((0, 0)), rgb.getpixel((w - 1, 0)), rgb.getpixel((0, h - 1)), rgb.getpixel((w - 1, h - 1))]
        avg = tuple(round(sum(c[i] for c in cs) / 4) for i in range(3))

        if fmt != "PNG":
            converted.append(f"{a['id']} ({fmt}->PNG, {sz}, {mode})")
            save_im = im.convert("RGBA") if mode in ("RGBA", "LA", "PA") else im.convert("RGB")
            save_im.save(p, "PNG")

        if a["type"] != "tile_opaque":
            if is_op:
                opaque_list.append((a["id"], sz, fmt, avg))
            else:
                rgba_list.append((a["id"], sz, fmt))

        stats[a["id"]] = {"fmt": fmt, "size": sz, "mode": mode, "opaque": is_op, "borderAvg": avg}
        groups[a["category"]].append((a["id"].replace("wpn_", "").replace("cos_", "").replace("item_", "").replace("prop_", ""), p, a["type"]))

    print(f"Missing: {len(missing)} -> {missing}")
    print(f"Converted non-PNG -> PNG: {len(converted)}")
    for c in converted[:30]:
        print("  convert:", c)
    print(f"New non-tile native RGBA: {len(rgba_list)}")
    print(f"New non-tile OPAQUE (will auto-key): {len(opaque_list)}")
    for row in opaque_list[:20]:
        print("  opaque:", row)
    if len(opaque_list) > 20:
        print(f"  ... (+{len(opaque_list) - 20} more)")

    (AUDIT_DIR / "flow_audit_report.json").write_text(json.dumps({
        "missing": missing,
        "converted": converted,
        "nativeRgbaCount": len(rgba_list),
        "opaqueAutoKeyCount": len(opaque_list),
        "stats": stats,
    }, indent=2))

    if groups["weapons"]:
        make_contact_sheet(groups["weapons"], cols=5, cell=240, out_path=AUDIT_DIR / "audit_weapons_15.png")
    if groups["cosmetics"]:
        make_contact_sheet(groups["cosmetics"], cols=6, cell=200, out_path=AUDIT_DIR / "audit_cosmetics_31.png")
    if groups["items"]:
        make_contact_sheet(groups["items"], cols=7, cell=180, out_path=AUDIT_DIR / "audit_items_41.png")
    if groups["arena"]:
        make_contact_sheet(groups["arena"], cols=3, cell=280, out_path=AUDIT_DIR / "audit_arena_9.png")


if __name__ == "__main__":
    main()
