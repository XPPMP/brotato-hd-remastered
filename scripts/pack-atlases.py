#!/usr/bin/env python3
"""
Packs Brotato HD Remastered 2K master PNGs into PixiJS v8-compatible JSON+PNG atlases (<= 4096x4096).
Pipeline:
1. Strips sparse alpha noise (alpha < 16 -> 0) on every RGBA PNG.
2. Slices 2x2 animation sheets (15 chars + 4 elites + 2 bosses * 2 states = 23 sheets)
   into 4 quadrants, computes tight alpha bbox per quadrant, and aligns all 4 frames by
   bottom-center centroid onto uniform 512x512 frames saved in sliced/.
3. Resizes single sprites via Lanczos to 256x256 (enemies/weapons/items/cosmetics/props)
   and opaque arena tiles (ground_tile, wall_tile) to 512x512, then strips alpha < 16 -> 0
   again post-resample so zero stray alpha pixels enter the atlas.
4. Packs tight alpha-trimmed frames (preserving exact sourceSize & spriteSourceSize so
   PixiJS v8 renders zero-jitter bottom-center frames) into:
   - characters.png / characters.json
   - enemies_bosses.png / enemies_bosses.json
   - weapons_items.png / weapons_items.json
   - cosmetics_arena.png / cosmetics_arena.json
   - manifest.json
"""

from __future__ import annotations

from collections import deque
import json
import math
import sys
from pathlib import Path
from typing import Any

from PIL import Image, ImageChops, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
MANIFEST_PATH = ROOT / "scripts" / "asset-manifest.json"
SLICED_DIR = ROOT / "sliced"
ATLAS_DIR = ROOT / "public" / "assets" / "atlases"

ALPHA_NOISE_CUTOFF = 16
MAX_ATLAS_DIM = 4096
PADDING = 4


def is_fully_opaque(img: Image.Image) -> bool:
    """Returns True only when an image has no real transparency (RGB or all alpha >= 250)."""
    if img.mode not in ("RGBA", "LA", "PA"):
        return True
    a_extrema = img.convert("RGBA").getchannel("A").getextrema()
    return a_extrema[0] >= 250


def remove_opaque_bg_fallback(img: Image.Image) -> Image.Image:
    """
    Removes background strictly for fully opaque uploaded Flow images (e.g. solid #00FF00
    green-screen or solid white/near-white studio fill) using border-connected BFS flood fill
    so internal white highlights or green alien crystals remain completely untouched.
    Also despills slight green fringe pixels on the immediate silhouette boundary.
    NEVER called on native RGBA Nano Banana 3 masters.
    """
    rgba = img.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()

    # Sample border corners & edge midpoints to detect green-screen vs solid uniform background
    samples = [
        px[0, 0][:3], px[w - 1, 0][:3], px[0, h - 1][:3], px[w - 1, h - 1][:3],
        px[w // 2, 0][:3], px[w // 2, h - 1][:3], px[0, h // 2][:3], px[w - 1, h // 2][:3],
    ]
    avg_r = sum(c[0] for c in samples) / len(samples)
    avg_g = sum(c[1] for c in samples) / len(samples)
    avg_b = sum(c[2] for c in samples) / len(samples)
    is_green_screen = (avg_g - max(avg_r, avg_b)) > 60 and avg_g > 120

    def is_bg(r: int, g: int, b: int) -> bool:
        if is_green_screen:
            return (g - max(r, b)) > 45 and g > 95
        # Solid uniform color match (e.g. white or flat dark/gray backdrop matching border average)
        dr = r - avg_r
        dg = g - avg_g
        db = b - avg_b
        return (dr * dr + dg * dg + db * db) <= (32 * 32)

    visited = bytearray(w * h)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        for y in (0, h - 1):
            r, g, b, _ = px[x, y]
            if is_bg(r, g, b):
                idx = y * w + x
                if not visited[idx]:
                    visited[idx] = 1
                    q.append((x, y))
    for y in range(1, h - 1):
        for x in (0, w - 1):
            r, g, b, _ = px[x, y]
            if is_bg(r, g, b):
                idx = y * w + x
                if not visited[idx]:
                    visited[idx] = 1
                    q.append((x, y))

    while q:
        x, y = q.popleft()
        px[x, y] = (0, 0, 0, 0)
        if x > 0:
            idx = y * w + (x - 1)
            if not visited[idx] and is_bg(*px[x - 1, y][:3]):
                visited[idx] = 1
                q.append((x - 1, y))
        if x + 1 < w:
            idx = y * w + (x + 1)
            if not visited[idx] and is_bg(*px[x + 1, y][:3]):
                visited[idx] = 1
                q.append((x + 1, y))
        if y > 0:
            idx = (y - 1) * w + x
            if not visited[idx] and is_bg(*px[x, y - 1][:3]):
                visited[idx] = 1
                q.append((x, y - 1))
        if y + 1 < h:
            idx = (y + 1) * w + x
            if not visited[idx] and is_bg(*px[x, y + 1][:3]):
                visited[idx] = 1
                q.append((x, y + 1))

    # Gentle despill only on opaque pixels adjacent to cleared background when green-screen
    if is_green_screen:
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                if visited[y * w + x]:
                    continue
                if visited[(y - 1) * w + x] or visited[(y + 1) * w + x] or visited[y * w + x - 1] or visited[y * w + x + 1]:
                    r, g, b, a = px[x, y]
                    cap = max(r, b)
                    if g > cap + 15:
                        px[x, y] = (r, cap + 10, b, a)

    return rgba


def strip_alpha_noise(img: Image.Image, cutoff: int = ALPHA_NOISE_CUTOFF, remove_specks: bool = False) -> Image.Image:
    """Zero out any pixel whose alpha < cutoff (1..15 -> 0); optionally also erase isolated 1-4px corner dust."""
    rgba = img.convert("RGBA")
    r, g, b, a = rgba.split()
    a = a.point(lambda p: 0 if p < cutoff else p)
    if remove_specks:
        # Fast 1/4-res BOX downsample drops isolated 1-7px corner dust specks (<16 avg in 4x4 block)
        # while keeping real outlines/shapes intact; MaxFilter(7) at 1/4-res restores a +-12px halo
        # margin so thin straps, glows, and soft smoke edges are never clipped.
        w, h = a.size
        sw, sh = max(16, w // 4), max(16, h // 4)
        small = a.resize((sw, sh), Image.Resampling.BOX)
        bmask = small.point(lambda p: 255 if p >= 32 else 0)
        opened = bmask.filter(ImageFilter.MaxFilter(7)).resize((w, h), Image.Resampling.NEAREST)
        a = ImageChops.multiply(a, opened)
    return Image.merge("RGBA", (r, g, b, a))


def alpha_bbox(img: Image.Image) -> tuple[int, int, int, int] | None:
    """Returns tight bounding box (left, top, right, bottom) of pixels with alpha >= 16."""
    a = img.convert("RGBA").getchannel("A")
    mask = a.point(lambda p: 255 if p >= ALPHA_NOISE_CUTOFF else 0)
    return mask.getbbox()


def next_pow2_or_cap(n: int, cap: int = MAX_ATLAS_DIM) -> int:
    if n <= 0:
        return 64
    p = 1 << (n - 1).bit_length()
    return min(cap, max(64, p))


def fit_inside_square(img: Image.Image, target_size: int, margin_ratio: float = 0.06, auto_key: bool = True) -> Image.Image:
    """Tightly trims transparent margins, scales cleanly via Lanczos to fit inside target_size, and centers."""
    if auto_key and is_fully_opaque(img):
        img = remove_opaque_bg_fallback(img)
    cleaned = strip_alpha_noise(img, remove_specks=True)
    bbox = alpha_bbox(cleaned)
    if bbox is None:
        raise ValueError("Image is completely transparent after alpha cleanup")
    crop = cleaned.crop(bbox)
    cw, ch = crop.size
    inner = max(16, int(round(target_size * (1.0 - margin_ratio * 2))))
    scale = min(inner / cw, inner / ch)
    nw = max(1, int(round(cw * scale)))
    nh = max(1, int(round(ch * scale)))
    resized = crop.resize((nw, nh), Image.Resampling.LANCZOS)
    resized = strip_alpha_noise(resized)
    canvas = Image.new("RGBA", (target_size, target_size), (0, 0, 0, 0))
    ox = (target_size - nw) // 2
    oy = (target_size - nh) // 2
    canvas.paste(resized, (ox, oy))
    return canvas


def slice_2x2_sheet(src_path: Path, frame_names: list[str], out_dir: Path, frame_size: int = 512) -> list[tuple[str, Image.Image]]:
    """
    Splits a 2x2 sprite sheet into 4 quadrants (TL, TR, BL, BR).
    Computes a shared uniform scale across all 4 frames based on the largest frame bbox
    so character silhouette scale stays 100% locked, then aligns EVERY frame by its
    bottom-center centroid onto a uniform 512x512 RGBA canvas (zero walk/attack jitter!).
    """
    raw = strip_alpha_noise(Image.open(src_path), remove_specks=True)
    w, h = raw.size
    hw, hh = w // 2, h // 2
    quad_boxes = [
        (0, 0, hw, hh),        # f0: TL
        (hw, 0, w, hh),        # f1: TR
        (0, hh, hw, h),        # f2: BL
        (hw, hh, w, h),        # f3: BR
    ]

    crops: list[Image.Image] = []
    max_cw, max_ch = 1, 1
    for i, qbox in enumerate(quad_boxes):
        quad = raw.crop(qbox)
        bbox = alpha_bbox(quad)
        if bbox is None:
            raise ValueError(f"{src_path.name} quadrant {i} ({frame_names[i]}) is empty!")
        c = quad.crop(bbox)
        crops.append(c)
        max_cw = max(max_cw, c.size[0])
        max_ch = max(max_ch, c.size[1])

    margin = int(round(frame_size * 0.05))
    bottom_baseline = frame_size - margin
    usable_w = frame_size - margin * 2
    usable_h = frame_size - margin * 2
    uniform_scale = min(usable_w / max_cw, usable_h / max_ch)

    results: list[tuple[str, Image.Image]] = []
    out_dir.mkdir(parents=True, exist_ok=True)
    for name, c in zip(frame_names, crops):
        cw, ch = c.size
        nw = max(1, int(round(cw * uniform_scale)))
        nh = max(1, int(round(ch * uniform_scale)))
        scaled = strip_alpha_noise(c.resize((nw, nh), Image.Resampling.LANCZOS))
        sbb = alpha_bbox(scaled)
        if sbb is not None:
            scaled = scaled.crop(sbb)
        sw, sh = scaled.size

        canvas = Image.new("RGBA", (frame_size, frame_size), (0, 0, 0, 0))
        # Align by bottom-center centroid of non-transparent pixels horizontally,
        # and place actual visible bottom pixel flush on shared baseline vertically.
        a = scaled.getchannel("A")
        alpha_bytes = a.tobytes()
        sum_x = 0.0
        sum_w = 0.0
        # Weight pixels inside the bottom 30% heavier for true foot/base grounding
        foot_row_start = int(sh * 0.7)
        for y in range(foot_row_start, sh):
            row_off = y * sw
            for x in range(sw):
                av = alpha_bytes[row_off + x]
                if av >= ALPHA_NOISE_CUTOFF:
                    sum_x += x * av
                    sum_w += av
        if sum_w <= 0:
            centroid_x = sw / 2.0
        else:
            centroid_x = sum_x / sum_w

        paste_x = int(round(frame_size / 2.0 - centroid_x))
        paste_x = max(margin // 2, min(frame_size - sw - margin // 2, paste_x))
        paste_y = max(margin // 2, bottom_baseline - sh)
        canvas.paste(scaled, (paste_x, paste_y))
        canvas = strip_alpha_noise(canvas)
        canvas.save(out_dir / f"{name}.png", "PNG")
        results.append((name, canvas))
    return results


def make_trimmed_entry(name: str, full_img: Image.Image, allow_trim: bool) -> dict[str, Any]:
    """Prepares a sprite image and metadata for shelf packing."""
    sw, sh = full_img.size
    if allow_trim:
        bbox = alpha_bbox(full_img)
        if bbox is None:
            raise ValueError(f"Frame {name} has zero opaque pixels")
        trimmed = full_img.crop(bbox)
        tx, ty, tr, tb = bbox
        tw, th = tr - tx, tb - ty
        return {
            "name": name,
            "img": trimmed,
            "trimmed": (tw != sw or th != sh),
            "spriteSourceSize": {"x": tx, "y": ty, "w": tw, "h": th},
            "sourceSize": {"w": sw, "h": sh},
        }
    return {
        "name": name,
        "img": full_img.convert("RGBA"),
        "trimmed": False,
        "spriteSourceSize": {"x": 0, "y": 0, "w": sw, "h": sh},
        "sourceSize": {"w": sw, "h": sh},
    }


def try_shelf_pack(entries: list[dict[str, Any]], max_width: int, padding: int = PADDING):
    """Packs sprites sorted tallest-first onto shelves up to max_width."""
    ordered = sorted(entries, key=lambda e: (-e["img"].size[1], -e["img"].size[0], e["name"]))
    placements: dict[str, tuple[int, int]] = {}
    x = padding
    y = padding
    shelf_h = 0
    used_w = 0
    for e in ordered:
        w, h = e["img"].size
        if w + padding * 2 > max_width:
            return None
        if x + w + padding > max_width:
            x = padding
            y += shelf_h + padding
            shelf_h = 0
        placements[e["name"]] = (x, y)
        x += w + padding
        used_w = max(used_w, x)
        shelf_h = max(shelf_h, h)
    used_h = y + shelf_h + padding
    if used_h > MAX_ATLAS_DIM:
        return None
    return placements, used_w, used_h


def pack_atlas(atlas_name: str, entries: list[dict[str, Any]], out_dir: Path) -> dict[str, Any]:
    """Finds compact <=4096x4096 packing, writes PNG + PixiJS JSON."""
    best = None
    total_area = sum((e["img"].size[0] + PADDING) * (e["img"].size[1] + PADDING) for e in entries)
    min_side = max(256, int(math.sqrt(total_area * 1.1)))
    candidates = sorted({w for w in [1024, 1536, 2048, 2560, 3072, 3584, 4096] if w >= min_side * 0.7} | {4096})

    for w in candidates:
        res = try_shelf_pack(entries, w, PADDING)
        if res is not None:
            placements, used_w, used_h = res
            cw = next_pow2_or_cap(used_w)
            ch = next_pow2_or_cap(used_h)
            if best is None or (cw * ch < best[0]):
                best = (cw * ch, cw, ch, placements)

    if best is None:
        raise RuntimeError(f"Atlas '{atlas_name}' overflowed {MAX_ATLAS_DIM}x{MAX_ATLAS_DIM}!")

    _, atlas_w, atlas_h, placements = best
    sheet = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    frames_json: dict[str, Any] = {}
    for e in sorted(entries, key=lambda it: it["name"]):
        px, py = placements[e["name"]]
        img = e["img"]
        fw, fh = img.size
        sheet.paste(img.convert("RGBA"), (px, py))
        frames_json[e["name"]] = {
            "frame": {"x": px, "y": py, "w": fw, "h": fh},
            "rotated": False,
            "trimmed": e["trimmed"],
            "spriteSourceSize": e["spriteSourceSize"],
            "sourceSize": e["sourceSize"],
            "anchor": {"x": 0.5, "y": 0.5},
        }

    out_dir.mkdir(parents=True, exist_ok=True)
    png_path = out_dir / f"{atlas_name}.png"
    json_path = out_dir / f"{atlas_name}.json"
    sheet.save(png_path, "PNG", optimize=True)

    payload = {
        "frames": frames_json,
        "meta": {
            "app": "brotato-hd-pack-atlases",
            "version": "1.0",
            "image": f"{atlas_name}.png",
            "format": "RGBA8888",
            "size": {"w": atlas_w, "h": atlas_h},
            "scale": "1",
        },
    }
    json_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(f"[atlas] {atlas_name}: {atlas_w}x{atlas_h} RGBA, {len(entries)} frames -> {png_path.name}")
    return {
        "name": atlas_name,
        "image": f"{atlas_name}.png",
        "data": f"{atlas_name}.json",
        "width": atlas_w,
        "height": atlas_h,
        "frameCount": len(entries),
        "frames": sorted(frames_json.keys()),
    }


def main() -> int:
    auto_key = "--no-auto-key" not in sys.argv
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    by_atlas: dict[str, list[dict[str, Any]]] = {
        "characters": [],
        "enemies_bosses": [],
        "weapons_items": [],
        "cosmetics_arena": [],
    }
    animations: dict[str, list[str]] = {}

    missing: list[str] = []
    for asset in manifest["assets"]:
        atlas = asset.get("atlas")
        if atlas is None:
            continue
        src = ROOT / "masters" / asset["driveFolder"] / f"{asset['id']}.png"
        if not src.exists():
            missing.append(str(src))
            continue

        atype = asset["type"]
        if atype in ("sheet_2x2_walk", "sheet_2x2_atk"):
            raw_check = Image.open(src)
            if auto_key and is_fully_opaque(raw_check):
                print(f"[auto-key] Applying opaque bg removal fallback to sheet {src.name}")
                raw_check = remove_opaque_bg_fallback(raw_check)
                tmp = SLICED_DIR / f"_keyed_{src.name}"
                SLICED_DIR.mkdir(parents=True, exist_ok=True)
                raw_check.save(tmp, "PNG")
                src_for_slice = tmp
            else:
                src_for_slice = src
            sliced = slice_2x2_sheet(src_for_slice, asset["frames"], SLICED_DIR, frame_size=512)
            animations[asset["id"]] = asset["frames"]
            for fname, fimg in sliced:
                by_atlas[atlas].append(make_trimmed_entry(fname, fimg, allow_trim=True))
        elif atype == "tile_opaque":
            raw = Image.open(src).convert("RGBA")
            resized = raw.resize((512, 512), Image.Resampling.LANCZOS)
            # Ensure strictly opaque RGBA (alpha=255) for seamless ground/wall tiles
            resized.putalpha(255)
            by_atlas[atlas].append(make_trimmed_entry(asset["frames"][0], resized, allow_trim=False))
        else:
            raw = Image.open(src)
            if auto_key and is_fully_opaque(raw):
                print(f"[auto-key] Applying opaque bg removal fallback to {src.name}")
            fitted = fit_inside_square(raw, target_size=256, margin_ratio=0.05, auto_key=auto_key)
            by_atlas[atlas].append(make_trimmed_entry(asset["frames"][0], fitted, allow_trim=True))

    if missing:
        print(f"ERROR: Missing {len(missing)} master PNG(s):", file=sys.stderr)
        for m in missing[:20]:
            print(f"  - {m}", file=sys.stderr)
        return 1

    atlas_summaries = {}
    for atlas_name, entries in by_atlas.items():
        atlas_summaries[atlas_name] = pack_atlas(atlas_name, entries, ATLAS_DIR)

    # Also copy animations index into manifest.json for PixiJS AnimatedSprite convenience
    manifest_out = {
        "version": "1.0.0",
        "atlases": atlas_summaries,
        "animations": animations,
        "keyArt": "/assets/title_keyart.png",
        "audio": {
            "menu_shop": "/assets/audio/bgm_menu_shop.mp3",
            "combat": "/assets/audio/bgm_combat.mp3",
            "boss": "/assets/audio/bgm_boss.mp3",
        },
    }
    (ATLAS_DIR / "manifest.json").write_text(json.dumps(manifest_out, indent=2), encoding="utf-8")
    print(f"[manifest] Wrote {ATLAS_DIR / 'manifest.json'} ({len(animations)} animations)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
