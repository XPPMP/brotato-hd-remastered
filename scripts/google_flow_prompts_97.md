# Brotato HD Remastered — Google Flow Prompts (97 Remaining Assets)

53/150 master assets (**15/15** characters, **8/8** elites & twin bosses, **14/14** enemies, **14/14** melee weapons + `wpn_shotgun`, `cos_sunglasses`), the **Style Bible anchor**, and **3/3** Lyria 4 BGM tracks are **already generated and backed up** in Google Drive `Brotato/`!

## How to Generate in Google Flow
1. **Attach the Style Reference Ingredient** on every generation: `brotato_style_anchor.png` — [Open in Google Drive](https://drive.google.com/file/d/1DN8YWCX6flo5_ZUc8TQwYf7Ll_B-qlYf/view)
2. **Keep exact filenames** listed under each heading (e.g. `wpn_pistol.png`, `cos_glasses.png`, `prop_ground_tile.png`, `title_keyart.png`).
3. **Background handling**:
   - For **transparent sprites** (weapons, cosmetics, items, non-tile props): export **transparent PNG** if available. If Google Flow forces an opaque image, add *"on a flat solid bright chroma green #00FF00 background with no green spill or cast shadows"* to the prompt (or flat solid pure white). Our `scripts/pack-atlases.py` automatically detects fully opaque uploads and applies border-connected flood-fill background removal + green despill (never touching our native RGBA Nano Banana 3 masters!).
   - For **`prop_ground_tile.png` & `prop_wall_tile.png`**: keep **1:1 opaque seamless edge-to-edge**.
   - For **`title_keyart.png`**: keep **16:9 opaque**.
4. **Return finished PNGs**: Upload directly into the matching Drive `Brotato/` subfolders linked below (or drop them in a ZIP in chat):
   - `weapons/`: [Drive Folder](https://drive.google.com/drive/folders/1aSb35H6Jv85HbFRnC-557l2skcnYdyF7)
   - `cosmetics/`: [Drive Folder](https://drive.google.com/drive/folders/1plzKOLPfAGMeMUpI_qm_vzTwnXkdjWNz)
   - `items/`: [Drive Folder](https://drive.google.com/drive/folders/1CP2WQmcqEc97ciTkoHlG_VWhlCU1Fimr)
   - `arena/`: [Drive Folder](https://drive.google.com/drive/folders/1jv9pw8dBsR_IFoFOZoiGTt5hudAwDnUL)
   - `style-bible/` (for `title_keyart.png`): [Drive Folder](https://drive.google.com/drive/folders/1aqRwlmsbVFu5DTfzzeFqs1s26Vx8qYPS)

---

## 1. Ranged Weapons (15 assets)

Upload finished PNGs to Drive subfolder: [Brotato/weapons/](https://drive.google.com/drive/folders/1aSb35H6Jv85HbFRnC-557l2skcnYdyF7)

> All weapons MUST point STRICTLY horizontally to the RIGHT (+X) with handle/grip on the LEFT and muzzle/tip on the RIGHT.

### `wpn_pistol.png`
- **Target Filename:** `wpn_pistol.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Ranged game weapon "pistol" — Chunky classic steel semi-auto pistol with worn matte charcoal slide and brown checkered wood grip. Single isolated weapon sprite oriented STRICTLY horizontally pointing RIGHT (+X direction), handle/grip on the LEFT side and business end/muzzle/blade tip pointing cleanly to the RIGHT. Centered vertically and horizontally filling ~75-82% of canvas width on a completely transparent background (RGBA alpha=0 empty space). Crisp heavy black outlines, zero hands holding it, zero text, zero borders.
```

### `wpn_smg.png`
- **Target Filename:** `wpn_smg.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Ranged game weapon "smg" — Compact boxy submachine gun with perforated barrel shroud, extended curved black magazine, gritty welded metal finish. Single isolated weapon sprite oriented STRICTLY horizontally pointing RIGHT (+X direction), handle/grip on the LEFT side and business end/muzzle/blade tip pointing cleanly to the RIGHT. Centered vertically and horizontally filling ~75-82% of canvas width on a completely transparent background (RGBA alpha=0 empty space). Crisp heavy black outlines, zero hands holding it, zero text, zero borders.
```

### `wpn_double_barrel.png`
- **Target Filename:** `wpn_double_barrel.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Ranged game weapon "double_barrel" — Sawed-off classic side-by-side double-barrel shotgun with worn walnut stock and twin fat dark-steel bores. Single isolated weapon sprite oriented STRICTLY horizontally pointing RIGHT (+X direction), handle/grip on the LEFT side and business end/muzzle/blade tip pointing cleanly to the RIGHT. Centered vertically and horizontally filling ~75-82% of canvas width on a completely transparent background (RGBA alpha=0 empty space). Crisp heavy black outlines, zero hands holding it, zero text, zero borders.
```

### `wpn_revolver.png`
- **Target Filename:** `wpn_revolver.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Ranged game weapon "revolver" — Oversized gritty six-shooter iron cowboy revolver with gleaming brass cylinder chambers and carved wooden grip. Single isolated weapon sprite oriented STRICTLY horizontally pointing RIGHT (+X direction), handle/grip on the LEFT side and business end/muzzle/blade tip pointing cleanly to the RIGHT. Centered vertically and horizontally filling ~75-82% of canvas width on a completely transparent background (RGBA alpha=0 empty space). Crisp heavy black outlines, zero hands holding it, zero text, zero borders.
```

### `wpn_laser_gun.png`
- **Target Filename:** `wpn_laser_gun.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Ranged game weapon "laser_gun" — Retro-industrial sci-fi plasma laser pistol with coiled copper capacitors, glowing neon cyan energy core, chunky emitter nozzle. Single isolated weapon sprite oriented STRICTLY horizontally pointing RIGHT (+X direction), handle/grip on the LEFT side and business end/muzzle/blade tip pointing cleanly to the RIGHT. Centered vertically and horizontally filling ~75-82% of canvas width on a completely transparent background (RGBA alpha=0 empty space). Crisp heavy black outlines, zero hands holding it, zero text, zero borders.
```

### `wpn_shredder.png`
- **Target Filename:** `wpn_shredder.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Ranged game weapon "shredder" — Heavy industrial scrap-launcher cannon firing sawblade disks, bulky riveted gunmetal barrel with hazard yellow stripes. Single isolated weapon sprite oriented STRICTLY horizontally pointing RIGHT (+X direction), handle/grip on the LEFT side and business end/muzzle/blade tip pointing cleanly to the RIGHT. Centered vertically and horizontally filling ~75-82% of canvas width on a completely transparent background (RGBA alpha=0 empty space). Crisp heavy black outlines, zero hands holding it, zero text, zero borders.
```

### `wpn_rocket_launcher.png`
- **Target Filename:** `wpn_rocket_launcher.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Ranged game weapon "rocket_launcher" — Thick olive-drab military bazooka rocket tube with steel flared exhaust, iron sight, crimson warhead peeking from the right muzzle. Single isolated weapon sprite oriented STRICTLY horizontally pointing RIGHT (+X direction), handle/grip on the LEFT side and business end/muzzle/blade tip pointing cleanly to the RIGHT. Centered vertically and horizontally filling ~75-82% of canvas width on a completely transparent background (RGBA alpha=0 empty space). Crisp heavy black outlines, zero hands holding it, zero text, zero borders.
```

### `wpn_minigun.png`
- **Target Filename:** `wpn_minigun.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Ranged game weapon "minigun" — Massive six-barrel rotary gatling minigun with heavy ammo feed chute, chunky bolted housing, darkened gunmetal barrels. Single isolated weapon sprite oriented STRICTLY horizontally pointing RIGHT (+X direction), handle/grip on the LEFT side and business end/muzzle/blade tip pointing cleanly to the RIGHT. Centered vertically and horizontally filling ~75-82% of canvas width on a completely transparent background (RGBA alpha=0 empty space). Crisp heavy black outlines, zero hands holding it, zero text, zero borders.
```

### `wpn_slingshot.png`
- **Target Filename:** `wpn_slingshot.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Ranged game weapon "slingshot" — Sturdy forked wooden slingshot aimed right with taut tan rubber bands stretched around a smooth dark pebble pouch. Single isolated weapon sprite oriented STRICTLY horizontally pointing RIGHT (+X direction), handle/grip on the LEFT side and business end/muzzle/blade tip pointing cleanly to the RIGHT. Centered vertically and horizontally filling ~75-82% of canvas width on a completely transparent background (RGBA alpha=0 empty space). Crisp heavy black outlines, zero hands holding it, zero text, zero borders.
```

### `wpn_crossbow.png`
- **Target Filename:** `wpn_crossbow.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Ranged game weapon "crossbow" — Compact tactical medieval oak-and-iron crossbow with curved steel prod arms and loaded bolted arrow tip pointing right. Single isolated weapon sprite oriented STRICTLY horizontally pointing RIGHT (+X direction), handle/grip on the LEFT side and business end/muzzle/blade tip pointing cleanly to the RIGHT. Centered vertically and horizontally filling ~75-82% of canvas width on a completely transparent background (RGBA alpha=0 empty space). Crisp heavy black outlines, zero hands holding it, zero text, zero borders.
```

### `wpn_shuriken.png`
- **Target Filename:** `wpn_shuriken.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Ranged game weapon "shuriken" — Sharp gleaming four-point steel ninja throwing star shuriken with dark wrapped center hole and glint highlight. Single isolated weapon sprite oriented STRICTLY horizontally pointing RIGHT (+X direction), handle/grip on the LEFT side and business end/muzzle/blade tip pointing cleanly to the RIGHT. Centered vertically and horizontally filling ~75-82% of canvas width on a completely transparent background (RGBA alpha=0 empty space). Crisp heavy black outlines, zero hands holding it, zero text, zero borders.
```

### `wpn_wand.png`
- **Target Filename:** `wpn_wand.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Ranged game weapon "wand" — Crooked dark-wood arcane wizard wand inlaid with twisted gold wire and a glowing bright magenta-violet crystal tip. Single isolated weapon sprite oriented STRICTLY horizontally pointing RIGHT (+X direction), handle/grip on the LEFT side and business end/muzzle/blade tip pointing cleanly to the RIGHT. Centered vertically and horizontally filling ~75-82% of canvas width on a completely transparent background (RGBA alpha=0 empty space). Crisp heavy black outlines, zero hands holding it, zero text, zero borders.
```

### `wpn_taser.png`
- **Target Filename:** `wpn_taser.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Ranged game weapon "taser" — Chunky yellow-and-black tactical electric stun gun taser with twin forward prongs crackling with tiny cyan-white sparks. Single isolated weapon sprite oriented STRICTLY horizontally pointing RIGHT (+X direction), handle/grip on the LEFT side and business end/muzzle/blade tip pointing cleanly to the RIGHT. Centered vertically and horizontally filling ~75-82% of canvas width on a completely transparent background (RGBA alpha=0 empty space). Crisp heavy black outlines, zero hands holding it, zero text, zero borders.
```

### `wpn_ghost_scepter.png`
- **Target Filename:** `wpn_ghost_scepter.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Ranged game weapon "ghost_scepter" — Eerie floating ghostly bone scepter staff crowned with a glowing spectral teal spirit lantern skull. Single isolated weapon sprite oriented STRICTLY horizontally pointing RIGHT (+X direction), handle/grip on the LEFT side and business end/muzzle/blade tip pointing cleanly to the RIGHT. Centered vertically and horizontally filling ~75-82% of canvas width on a completely transparent background (RGBA alpha=0 empty space). Crisp heavy black outlines, zero hands holding it, zero text, zero borders.
```

### `wpn_medical_gun.png`
- **Target Filename:** `wpn_medical_gun.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Ranged game weapon "medical_gun" — Clean-yet-gritty white-and-crimson sci-fi medic dart pistol with glowing lime-green healing syringe canister mounted on top. Single isolated weapon sprite oriented STRICTLY horizontally pointing RIGHT (+X direction), handle/grip on the LEFT side and business end/muzzle/blade tip pointing cleanly to the RIGHT. Centered vertically and horizontally filling ~75-82% of canvas width on a completely transparent background (RGBA alpha=0 empty space). Crisp heavy black outlines, zero hands holding it, zero text, zero borders.
```

## 2. Cosmetics (31 assets)

Upload finished PNGs to Drive subfolder: [Brotato/cosmetics/](https://drive.google.com/drive/folders/1plzKOLPfAGMeMUpI_qm_vzTwnXkdjWNz)

> All cosmetics MUST be floating centered overlay accessories with NO potato head or mannequin underneath.

### `cos_glasses.png`
- **Target Filename:** `cos_glasses.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "glasses" — Round antique brass-wire intellectual eyeglasses with clean translucent pale-blue tinted lenses. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_headphones.png`
- **Target Filename:** `cos_headphones.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "headphones" — Bulky cushioned dark-slate retro studio over-ear headphones with small orange trim rings. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_bandana.png`
- **Target Filename:** `cos_bandana.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "bandana" — Folded rugged crimson-red fabric headband bandana tied with trailing knotted tails on the left. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_steel_helmet.png`
- **Target Filename:** `cos_steel_helmet.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "steel_helmet" — Battered dome-shaped riveted dark steel medieval/combat pot helmet with minor battle dents. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_royal_crown.png`
- **Target Filename:** `cos_royal_crown.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "royal_crown" — Chunky ornate burnished gold king crown inlaid with small glowing ruby and emerald cabochon gems. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_demon_horns.png`
- **Target Filename:** `cos_demon_horns.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "demon_horns" — Pair of symmetrical curved dark charcoal-crimson ribbed devil horns spaced wide to sit on top of a round head. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_angel_halo.png`
- **Target Filename:** `cos_angel_halo.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "angel_halo" — Luminous floating golden celestial ring halo glowing gently with subtle crisp inner sparkle. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_wizard_hat.png`
- **Target Filename:** `cos_wizard_hat.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "wizard_hat" — Classic crooked tall dark-indigo stitched witch/wizard pointed hat with tattered brim and gold star buckle. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_hard_hat.png`
- **Target Filename:** `cos_hard_hat.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "hard_hat" — Sturdy scratched construction safety yellow plastic hard hat with center ridge and subtle dirt scuffs. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_eyepatch.png`
- **Target Filename:** `cos_eyepatch.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "eyepatch" — Gritty dark black leather pirate eyepatch with thin diagonal elastic head strap curving outward. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_beanie.png`
- **Target Filename:** `cos_beanie.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "beanie" — Cozy knit olive-charcoal ribbed fisherman wool beanie cap with folded cuff and tiny loose stitch. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_gentle_mustache.png`
- **Target Filename:** `cos_gentle_mustache.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "gentle_mustache" — Extravagant curled handlebar dark-espresso gentleman mustache symmetrical and crisp. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_battle_scar.png`
- **Target Filename:** `cos_battle_scar.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "battle_scar" — Diagonal jagged red-pink stitched roguelike facial battle scar strip with two tiny dark surgical staples. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_vampire_teeth.png`
- **Target Filename:** `cos_vampire_teeth.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "vampire_teeth" — Small grinning pair of sharp glossy ivory vampire fangs framed inside a dark red stylized lip smirk. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_clown_nose.png`
- **Target Filename:** `cos_clown_nose.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "clown_nose" — Glossy squeaky bright-crimson round rubber clown nose ball with crisp white curved shine highlight. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_gas_mask.png`
- **Target Filename:** `cos_gas_mask.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "gas_mask" — Gritty apocalyptic olive-rubber respirator gas mask with twin round amber glass goggles and ribbed filter canister. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_alien_eyes.png`
- **Target Filename:** `cos_alien_eyes.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "alien_eyes" — Eerie pair of oversized glossy almond pitch-black alien eyes with tiny glowing lime pinhole reflections. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_laser_visor.png`
- **Target Filename:** `cos_laser_visor.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "laser_visor" — Sleek futuristic metallic sci-fi visor wraparound shades glowing with intense electric-red horizontal optic slit. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_abyssal_tentacles.png`
- **Target Filename:** `cos_abyssal_tentacles.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "abyssal_tentacles" — Cluster of writhing dark-violet suction-cupped deep-sea eldritch tentacles fanning symmetrically like a back mantle. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_evil_eye.png`
- **Target Filename:** `cos_evil_eye.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "evil_eye" — Mystical glowing cursed amber-and-crimson third eye emblem slit surrounded by smoky purple ink lashes. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_bow_tie.png`
- **Target Filename:** `cos_bow_tie.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "bow_tie" — Dapper slightly crumpled crimson-velvet formal tuxedo bow tie with crisp fabric folds. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_face_bandage.png`
- **Target Filename:** `cos_face_bandage.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "face_bandage" — Crossed beige medical adhesive bandage patch strip with subtle stitching and tiny frayed edge. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_chameleon_cloak.png`
- **Target Filename:** `cos_chameleon_cloak.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "chameleon_cloak" — Shimmering mottled emerald-to-teal scaly camouflage hooded cape mantle draped open like a collar. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_demon_tail.png`
- **Target Filename:** `cos_demon_tail.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "demon_tail" — Curved glossy crimson-obsidian spiked devil tail arching upward ending in a sharp spade barb. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_cyberball.png`
- **Target Filename:** `cos_cyberball.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "cyberball" — Floating tiny spherical sci-fi surveillance drone orb with steel seams and glowing cyan optic eye. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_fairy_pet.png`
- **Target Filename:** `cos_fairy_pet.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "fairy_pet" — Tiny cute glowing winged emerald-gold forest fairy sprite companion floating with sparkling dust motes. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_baby_elephant.png`
- **Target Filename:** `cos_baby_elephant.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "baby_elephant" — Adorable chunky miniature slate-blue baby elephant pet companion with big floppy ears and curled trunk. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_pirate_hat.png`
- **Target Filename:** `cos_pirate_hat.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "pirate_hat" — Weathered dark charcoal tricorne captain pirate hat with frayed gold trim and tiny cracked bone skull badge. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_chef_hat.png`
- **Target Filename:** `cos_chef_hat.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "chef_hat" — Puffy tall slightly creased off-white linen baker/chef toque hat with clean crisp shadow folds. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_spiky_collar.png`
- **Target Filename:** `cos_spiky_collar.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "spiky_collar" — Heavy black studded leather punk collar ring lined with gleaming conical silver steel spikes. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

### `cos_cursed_aura_crown.png`
- **Target Filename:** `cos_cursed_aura_crown.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Wearable cosmetic overlay "cursed_aura_crown" — Jagged floating crown of shattered obsidian shards crackling with abyssal violet-purple corruption flames. Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.
```

## 3. Non-Cosmetic Items (41 assets)

Upload finished PNGs to Drive subfolder: [Brotato/items/](https://drive.google.com/drive/folders/1CP2WQmcqEc97ciTkoHlG_VWhlCU1Fimr)

> Single centered passive item icon on transparent (or chroma #00FF00) background.

### `item_fertilizer.png`
- **Target Filename:** `item_fertilizer.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "fertilizer" — Torn burlap garden sack overflowing with rich dark compost soil and small green sprout icon on front. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_piggy_bank.png`
- **Target Filename:** `item_piggy_bank.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "piggy_bank" — Cracked glossy pastel-pink ceramic piggy bank coin jar with brass coin sticking out of the top slot. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_coupon.png`
- **Target Filename:** `item_coupon.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "coupon" — Slightly crumpled parchment store discount coupon ticket with dashed scissors cut border and crimson % seal stamp (no readable text). Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_bag.png`
- **Target Filename:** `item_bag.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "bag" — Plump tied brown canvas adventurer loot coin sack bulging with gleaming golden coins peeking out. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_metal_detector.png`
- **Target Filename:** `item_metal_detector.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "metal_detector" — Compact rugged handheld treasure metal detector wand with glowing green search coil and coiled cable. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_recycling_machine.png`
- **Target Filename:** `item_recycling_machine.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "recycling_machine" — Chunky riveted teal-and-steel compact mechanical recycler hopper box with curved crank and shiny gears. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_tractor.png`
- **Target Filename:** `item_tractor.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "tractor" — Cute chunky miniature weathered red farm tractor toy vehicle with big knobby black rubber tires and little smokestack. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_lemonade.png`
- **Target Filename:** `item_lemonade.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "lemonade" — Chilled glass tumbler of sunny bright-yellow lemonade filled with ice cubes, lemon slice wheel, and striped straw. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_weird_food.png`
- **Target Filename:** `item_weird_food.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "weird_food" — Suspiciously tasty dark-comedy purple-and-lime alien gelatin casserole meatloaf blob garnished with tiny eyeballs. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_coffee.png`
- **Target Filename:** `item_coffee.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "coffee" — Steaming chipped ceramic diner coffee mug filled with dark espresso brown brew and curled rising aroma wisps. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_plant.png`
- **Target Filename:** `item_plant.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "plant" — Healthy potted terracotta clay flower pot holding a lush glowing emerald leafy healing fern plant. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_metal_plate.png`
- **Target Filename:** `item_metal_plate.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "metal_plate" — Heavy bolted scratched steel armor breastplate chest sheet with rivets and diagonal metallic glint. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_bloody_hand.png`
- **Target Filename:** `item_bloody_hand.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "bloody_hand" — Eerie severed zombie-pale outstretched cartoon hand lightly splattered with crimson ink streaks (stylized roguelike, not gory realism). Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_med_turret.png`
- **Target Filename:** `item_med_turret.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "med_turret" — Compact white-and-red tripod automated healing turret dispenser with glowing green cross canister dome. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_tardigrade.png`
- **Target Filename:** `item_tardigrade.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "tardigrade" — Plump quirky microscopic translucent aqua-blue waterbear tardigrade critter with eight cute stubby clawed legs. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_scared_sausage.png`
- **Target Filename:** `item_scared_sausage.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "scared_sausage" — Wide-eyed terrified sweating pink bratwurst sausage link holding little cartoon flames around its casing. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_snake.png`
- **Target Filename:** `item_snake.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "snake" — Coiled mischievous mossy-emerald cartoon viper snake with flickering forked tongue and yellow slit eyes. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_ricochet.png`
- **Target Filename:** `item_ricochet.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "ricochet" — Gleaming brass bullet slug bouncing dynamically off a tilted steel bumper plate leaving bright curved yellow spark trail. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_giant_belt.png`
- **Target Filename:** `item_giant_belt.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "giant_belt" — Oversized thick cracked leather titan championship belt with huge hammered bronze skull buckle. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_dynamite.png`
- **Target Filename:** `item_dynamite.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "dynamite" — Tied bundle of three classic crimson-red wax dynamite sticks strapped with black tape and sparking lit fuse. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_plastic_explosive.png`
- **Target Filename:** `item_plastic_explosive.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "plastic_explosive" — Chunky gray brick pack of tactical plastic explosive C4 strapped with copper wires, duct tape, and blinking red LED. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_spicy_sauce.png`
- **Target Filename:** `item_spicy_sauce.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "spicy_sauce" — Small glass bottle of fiery crimson-orange hot chili sauce with blazing red pepper emblem and cork cap. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_mouse.png`
- **Target Filename:** `item_mouse.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "mouse" — Tiny scruffy slate-grey alley mouse nibbling a wedge of glowing pale yellow cheese, pink ears and curled tail. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_lens.png`
- **Target Filename:** `item_lens.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "lens" — Thick sparkling circular glass magnifying monocle lens mounted in polished brass rim with light refraction sheen. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_hunting_trophy.png`
- **Target Filename:** `item_hunting_trophy.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "hunting_trophy" — Rustic wooden wall-mount plaque holding a proud little severed alien beetle horned skull trophy. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_extra_tree.png`
- **Target Filename:** `item_extra_tree.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "extra_tree" — Compact sprouting alien miniature sapling tree with glowing mossy emerald leaves and curled roots ball. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_turret.png`
- **Target Filename:** `item_turret.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "turret" — Rugged olive-steel tripod sentry auto-turret gun with boxy ammo drum and glowing amber sensor eye. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_incendiary_turret.png`
- **Target Filename:** `item_incendiary_turret.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "incendiary_turret" — Chunky rust-red armored flamethrower sentry tripod turret with pressurized fuel tank and glowing orange nozzle. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_laser_turret.png`
- **Target Filename:** `item_laser_turret.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "laser_turret" — Sleek dark-slate tripod beam turret crowned with a glowing cobalt-cyan focusing crystal emitter lens. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_landmine.png`
- **Target Filename:** `item_landmine.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "landmine" — Low round heavy iron proximity pressure landmine disc with yellow hazard stripes and glowing red center blinking button. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_pocket_factory.png`
- **Target Filename:** `item_pocket_factory.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "pocket_factory" — Miniature whimsical brass-and-iron steampunk factory box with twin smoking chimneys and turning gear wheels. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_improved_tools.png`
- **Target Filename:** `item_improved_tools.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "improved_tools" — Crisp crossed steel precision calipers wrench and glowing blue oiled tuning gear emblem tied with red cloth. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_lumberjack_shirt.png`
- **Target Filename:** `item_lumberjack_shirt.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "lumberjack_shirt" — Folded rugged crimson-and-black buffalo plaid flannel lumberjack button shirt with sturdy stitched collar. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_fish_hook.png`
- **Target Filename:** `item_fish_hook.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "fish_hook" — Gleaming curved forged iron barbed fishing hook dangling from a short knotted braided rope loop. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_black_flag.png`
- **Target Filename:** `item_black_flag.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "black_flag" — Tattered ragged obsidian-black pirate skull flag banner mounted on a bent dark wooden mast pole. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_cursed_pearl.png`
- **Target Filename:** `item_cursed_pearl.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "cursed_pearl" — Lustrous dark violet-black abyssal cursed sea pearl orb swirling with ominous glowing purple-magenta smoke. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_deep_pearl.png`
- **Target Filename:** `item_deep_pearl.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "deep_pearl" — Radiant iridescent teal-indigo ocean pearl gleaming softly inside a cracked dark barnacle oyster half-shell. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_starfish.png`
- **Target Filename:** `item_starfish.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "starfish" — Chunky vibrant coral-orange five-armed lumpy ocean starfish with tiny crisp white textured bumps. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_treasure_map.png`
- **Target Filename:** `item_treasure_map.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "treasure_map" — Unrolled aged sepia parchment treasure map scroll marked with dotted trail lines and bold crimson X (no readable text). Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_spyglass.png`
- **Target Filename:** `item_spyglass.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "spyglass" — Collapsible polished brass pirate nautical spyglass telescope with worn dark leather middle grip. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `item_sunken_anchor.png`
- **Target Filename:** `item_sunken_anchor.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Passive upgrade item icon "sunken_anchor" — Heavy barnacle-encrusted rusted iron ship anchor wrapped with thick soggy frayed hemp rope. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

## 4. Arena & Props (9 assets)

Upload finished PNGs to Drive subfolder: [Brotato/arena/](https://drive.google.com/drive/folders/1jv9pw8dBsR_IFoFOZoiGTt5hudAwDnUL)

> CRITICAL: `prop_ground_tile.png` and `prop_wall_tile.png` are **1:1 opaque seamless top-down tiles** (NO transparency, NO outer border). The other 7 props use transparent (or chroma #00FF00) background.

### `prop_ground_tile.png`
- **Target Filename:** `prop_ground_tile.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** 1:1 opaque seamless tile (edge-to-edge, NO borders)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Seamless top-down 2D game arena ground floor texture tile — dark alien soil (#2a2528 to #36302d) with subtle hand-painted cracks, muted earthy umber grit, tiny scattered dull pebbles, faint olive dust patches, and uniform low-contrast lighting so characters and projectiles pop sharply on top. Strictly tileable edge-to-edge on all four sides (top matches bottom, left matches right), completely flat orthogonal top-down perspective, NO thick outer border, NO vignette, NO focal object, NO text.
```

### `prop_wall_tile.png`
- **Target Filename:** `prop_wall_tile.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** 1:1 opaque seamless tile (edge-to-edge, NO borders)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Seamless top-down 2D game arena perimeter wall border texture tile — heavy riveted dark-slate alien rock and battered iron barrier blocks with jagged chiselled seams, subtle moss stains, muted crimson-rust rivets, crisp painted bevel highlights. Strictly tileable edge-to-edge, orthogonal top-down view, opaque solid fill, NO bright distracting neon, NO text.
```

### `prop_cursed_tree.png`
- **Target Filename:** `prop_cursed_tree.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Destructible cursed abyssal alien tree prop — twisted dark charcoal-violet bark trunk bursting with glowing amethyst-purple crystal leaves and eerie hanging cyan tendrils, grumpy glowing slit eyes inside trunk hollow. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `prop_material_green.png`
- **Target Filename:** `prop_material_green.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Bright glowing collectible alien XP crystal shard gem — faceted vivid toxic lime-green mineral crystal chunk with crisp emerald shadows and glossy bright specular glint so it pops vividly against dark soil. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `prop_material_cursed.png`
- **Target Filename:** `prop_material_cursed.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Rare cursed collectible abyssal material crystal — faceted radiant violet-magenta obsidian shard humming with bright cyan-purple inner core glow and tiny energy spark rim. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `prop_fruit_consumable.png`
- **Target Filename:** `prop_fruit_consumable.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Juicy collectible healing consumable fruit — plump glossy ruby-red alien apple-berry pear with vibrant lime leaf sprout and shiny white highlight bubble. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `prop_loot_crate.png`
- **Target Filename:** `prop_loot_crate.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Exciting collectible roguelike wooden supply loot crate chest reinforced with chunky brass corner brackets, thick dark iron latch, faint glowing golden seam light peeking slightly beneath lid. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `prop_turret_entity.png`
- **Target Filename:** `prop_turret_entity.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Deployed in-world top-down sentry auto-turret entity — rugged bolted olive-steel rotating gun pod mounted on compact splayed iron tripod legs, muzzle pointing right, tiny glowing amber optic sensor. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

### `prop_landmine_entity.png`
- **Target Filename:** `prop_landmine_entity.png`
- **Aspect Ratio:** `1:1` (target `2K` PNG)
- **Background:** transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Subject: Armed deployed top-down proximity landmine entity — flat squat round charcoal-steel disc mine with worn yellow-black hazard ring notches and bright glowing crimson center warning LED beacon. Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.
```

## 5. Title Key Art (1 assets)

Upload finished PNGs to Drive subfolder: [Brotato/style-bible/](https://drive.google.com/drive/folders/1aqRwlmsbVFu5DTfzzeFqs1s26Vx8qYPS)

> Generate at **16:9 opaque** (leave upper-left space clear for the game title logo overlay; NO text/letters/watermarks).

### `title_keyart.png`
- **Target Filename:** `title_keyart.png`
- **Aspect Ratio:** `16:9` (target `2K` PNG)
- **Background:** 16:9 opaque (no transparency)
- **Prompt (paste verbatim):**
```text
Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders. Dramatic 16:9 widescreen hero key art illustration for "Brotato HD Remastered". Center-left foreground: the iconic grumpy determined round potato warrior wearing cool dark sunglasses and a tiny crimson bandana, dual-wielding a blazing chunky steel shotgun and crackling lightning shiv, dodging sideways amidst flying brass shell casings and toxic lime-green crystal drops. Surrounding background and right side: an overwhelming chaotic horde of grinning purple-and-olive alien monsters, bloated bombers, and colossal abyssal deep-sea kraken tentacles emerging from moody indigo-violet fog on a scarred dusty alien arena crater. Dramatic rim lighting, explosive amber-orange muzzle flare, vivid toxic green XP shard sparkles, deep charcoal-slate atmospheric depth, space along upper-left edge suitable for a clean game title logo overlay. Strictly NO text, NO letters, NO logo, NO watermarks, NO UI frames.
```
