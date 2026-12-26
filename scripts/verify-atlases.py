#!/usr/bin/env python3
"""
Verifies packed Brotato HD Remastered atlases against canonical asset-manifest.json:
1. All canonical frame IDs exist across the 4 PixiJS atlases + manifest.json.
2. All atlas PNGs exist, are RGBA, and satisfy width <= 4096 and height <= 4096.
3. Zero stray alpha pixels (1 <= alpha < 16) exist inside any packed sprite rect.
4. All 4-frame animation sequences share identical sourceSize (512x512) and have non-empty bboxes.
5. Opaque arena tiles (prop_ground_tile, prop_wall_tile) are strictly 512x512 fully opaque.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
MANIFEST_PATH = ROOT / "scripts" / "asset-manifest.json"
ATLAS_DIR = ROOT / "public" / "assets" / "atlases"
MAX_ATLAS_DIM = 4096
ALPHA_NOISE_CUTOFF = 16


def main() -> int:
    errors: list[str] = []
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    atlas_manifest_path = ATLAS_DIR / "manifest.json"
    if not atlas_manifest_path.exists():
        print(f"ERROR: Missing {atlas_manifest_path}", file=sys.stderr)
        return 1
    atlas_manifest = json.loads(atlas_manifest_path.read_text(encoding="utf-8"))

    all_frames: dict[str, tuple[str, dict]] = {}
    atlas_images: dict[str, Image.Image] = {}

    for atlas_name in ("characters", "enemies_bosses", "weapons_items", "cosmetics_arena"):
        png_path = ATLAS_DIR / f"{atlas_name}.png"
        json_path = ATLAS_DIR / f"{atlas_name}.json"
        if not png_path.exists() or not json_path.exists():
            errors.append(f"Missing atlas pair for '{atlas_name}'")
            continue

        img = Image.open(png_path)
        w, h = img.size
        if img.mode != "RGBA":
            errors.append(f"Atlas '{atlas_name}.png' mode is {img.mode}, expected RGBA")
        if w > MAX_ATLAS_DIM or h > MAX_ATLAS_DIM:
            errors.append(f"Atlas '{atlas_name}.png' dimensions {w}x{h} exceed {MAX_ATLAS_DIM}x{MAX_ATLAS_DIM}")
        atlas_images[atlas_name] = img.convert("RGBA")

        data = json.loads(json_path.read_text(encoding="utf-8"))
        for fname, fmeta in data.get("frames", {}).items():
            if fname in all_frames:
                errors.append(f"Duplicate frame ID '{fname}' in '{atlas_name}' and '{all_frames[fname][0]}'")
            all_frames[fname] = (atlas_name, fmeta)

            fr = fmeta["frame"]
            crop = atlas_images[atlas_name].crop((fr["x"], fr["y"], fr["x"] + fr["w"], fr["y"] + fr["h"]))
            alpha_hist = crop.getchannel("A").histogram()
            stray = sum(alpha_hist[1:ALPHA_NOISE_CUTOFF])
            if stray > 0:
                errors.append(f"Frame '{fname}' in '{atlas_name}' has {stray} stray pixels with 1 <= alpha < {ALPHA_NOISE_CUTOFF}")
            fg = sum(alpha_hist[ALPHA_NOISE_CUTOFF:])
            if fg == 0:
                errors.append(f"Frame '{fname}' in '{atlas_name}' is completely empty")

    # Verify every canonical ID from asset-manifest.json
    expected_frames: list[str] = []
    for asset in manifest["assets"]:
        if asset.get("atlas") is None:
            continue
        for fname in asset["frames"]:
            expected_frames.append(fname)
            if fname not in all_frames:
                errors.append(f"Missing canonical frame '{fname}' (expected in atlas '{asset['atlas']}')")
            elif all_frames[fname][0] != asset["atlas"]:
                errors.append(f"Frame '{fname}' found in '{all_frames[fname][0]}', expected '{asset['atlas']}'")

        if asset["type"] in ("sheet_2x2_walk", "sheet_2x2_atk"):
            dims = set()
            for fname in asset["frames"]:
                if fname in all_frames:
                    ss = all_frames[fname][1]["sourceSize"]
                    dims.add((ss["w"], ss["h"]))
            if dims != {(512, 512)}:
                errors.append(f"Animation '{asset['id']}' inconsistent or non-512 sourceSize: {dims}")

        if asset["type"] == "tile_opaque":
            fname = asset["frames"][0]
            if fname in all_frames:
                aname, fmeta = all_frames[fname]
                fr = fmeta["frame"]
                if (fr["w"], fr["h"]) != (512, 512):
                    errors.append(f"Opaque tile '{fname}' is {fr['w']}x{fr['h']}, expected 512x512")
                crop = atlas_images[aname].crop((fr["x"], fr["y"], fr["x"] + fr["w"], fr["y"] + fr["h"]))
                ah = crop.getchannel("A").histogram()
                if ah[255] != 512 * 512:
                    errors.append(f"Opaque tile '{fname}' contains non-opaque pixels (opaque={ah[255]}/{512*512})")

    keyart = ROOT / "public" / "assets" / "title_keyart.png"
    if not keyart.exists():
        errors.append("Missing public/assets/title_keyart.png")

    if "animations" not in atlas_manifest or len(atlas_manifest["animations"]) != 23:
        errors.append(f"Expected 23 animation entries in manifest.json, got {len(atlas_manifest.get('animations', {}))}")

    if errors:
        print(f"VERIFICATION FAILED ({len(errors)} error(s)):", file=sys.stderr)
        for e in errors[:50]:
            print(f"  - {e}", file=sys.stderr)
        return 1

    print(
        f"VERIFICATION PASSED: {len(expected_frames)}/{len(expected_frames)} canonical frames packed across "
        f"{len(atlas_images)} RGBA atlases (<= {MAX_ATLAS_DIM}x{MAX_ATLAS_DIM}), zero stray alpha<16 pixels, "
        f"23/23 uniform 512x512 4-frame animations verified."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
