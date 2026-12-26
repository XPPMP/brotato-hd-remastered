import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = "/home/antigravity/brotato-assets";
const manifest = JSON.parse(readFileSync(resolve(ROOT, "scripts/asset-manifest.json"), "utf8"));
const folders = JSON.parse(readFileSync(resolve(ROOT, "scripts/drive-folders.json"), "utf8"));

const anchorUrl = process.env.ANCHOR_DRIVE_URL || `https://drive.google.com/drive/folders/${folders["style-bible"]}`;
const folderUrl = (k) => `https://drive.google.com/drive/folders/${folders[k]}`;

const remaining = manifest.assets.filter((a) => {
  const p =
    a.type === "keyart"
      ? resolve(ROOT, "public/assets/title_keyart.png")
      : resolve(ROOT, `masters/${a.driveFolder}/${a.id}.png`);
  return !existsSync(p) || readFileSync(p).length <= 1024;
});

const weapons = remaining.filter((a) => a.category === "weapons");
const cosmetics = remaining.filter((a) => a.category === "cosmetics");
const items = remaining.filter((a) => a.category === "items");
const arena = remaining.filter((a) => a.category === "arena");
const keyart = remaining.filter((a) => a.category === "keyart");

if (
  remaining.length !== 97 ||
  weapons.length !== 15 ||
  cosmetics.length !== 31 ||
  items.length !== 41 ||
  arena.length !== 9 ||
  keyart.length !== 1
) {
  throw new Error(
    `Unexpected remaining counts: total=${remaining.length}, weapons=${weapons.length}, cosmetics=${cosmetics.length}, items=${items.length}, arena=${arena.length}, keyart=${keyart.length}`
  );
}

function bgNote(asset) {
  if (asset.type === "keyart") return "16:9 opaque (no transparency)";
  if (asset.type === "tile_opaque") return "1:1 opaque seamless tile (edge-to-edge, NO borders)";
  return "transparent PNG (or solid bright green `#00FF00` / solid pure white background if Flow forces opaque — `pack-atlases.py` auto-keys opaque uploads via border flood-fill without touching native RGBA masters)";
}

function renderSection(title, folderKey, list, extraNote) {
  const lines = [
    `## ${title} (${list.length} assets)`,
    ``,
    `Upload finished PNGs to Drive subfolder: [Brotato/${folderKey}/](${folderUrl(folderKey)})`,
    extraNote ? `\n> ${extraNote}\n` : ``,
  ];
  for (const a of list) {
    const filename = a.type === "keyart" ? "title_keyart.png" : `${a.id}.png`;
    lines.push(
      `### \`${filename}\``,
      `- **Target Filename:** \`${filename}\``,
      `- **Aspect Ratio:** \`${a.aspect_ratio}\` (target \`${a.image_size}\` PNG)`,
      `- **Background:** ${bgNote(a)}`,
      `- **Prompt (paste verbatim):**`,
      "```text",
      a.prompt,
      "```",
      ``
    );
  }
  return lines.join("\n");
}

const md = [
  `# Brotato HD Remastered — Google Flow Prompts (97 Remaining Assets)`,
  ``,
  `53/150 master assets (**15/15** characters, **8/8** elites & twin bosses, **14/14** enemies, **14/14** melee weapons + \`wpn_shotgun\`, \`cos_sunglasses\`), the **Style Bible anchor**, and **3/3** Lyria 4 BGM tracks are **already generated and backed up** in Google Drive \`Brotato/\`!`,
  ``,
  `## How to Generate in Google Flow`,
  `1. **Attach the Style Reference Ingredient** on every generation: \`brotato_style_anchor.png\` — [Open in Google Drive](${anchorUrl})`,
  `2. **Keep exact filenames** listed under each heading (e.g. \`wpn_pistol.png\`, \`cos_glasses.png\`, \`prop_ground_tile.png\`, \`title_keyart.png\`).`,
  `3. **Background handling**:`,
  `   - For **transparent sprites** (weapons, cosmetics, items, non-tile props): export **transparent PNG** if available. If Google Flow forces an opaque image, add *"on a flat solid bright chroma green #00FF00 background with no green spill or cast shadows"* to the prompt (or flat solid pure white). Our \`scripts/pack-atlases.py\` automatically detects fully opaque uploads and applies border-connected flood-fill background removal + green despill (never touching our native RGBA Nano Banana 3 masters!).`,
  `   - For **\`prop_ground_tile.png\` & \`prop_wall_tile.png\`**: keep **1:1 opaque seamless edge-to-edge**.`,
  `   - For **\`title_keyart.png\`**: keep **16:9 opaque**.`,
  `4. **Return finished PNGs**: Upload directly into the matching Drive \`Brotato/\` subfolders linked below (or drop them in a ZIP in chat):`,
  `   - \`weapons/\`: [Drive Folder](${folderUrl("weapons")})`,
  `   - \`cosmetics/\`: [Drive Folder](${folderUrl("cosmetics")})`,
  `   - \`items/\`: [Drive Folder](${folderUrl("items")})`,
  `   - \`arena/\`: [Drive Folder](${folderUrl("arena")})`,
  `   - \`style-bible/\` (for \`title_keyart.png\`): [Drive Folder](${folderUrl("style-bible")})`,
  ``,
  `---`,
  ``,
  renderSection(
    "1. Ranged Weapons",
    "weapons",
    weapons,
    "All weapons MUST point STRICTLY horizontally to the RIGHT (+X) with handle/grip on the LEFT and muzzle/tip on the RIGHT."
  ),
  renderSection(
    "2. Cosmetics",
    "cosmetics",
    cosmetics,
    "All cosmetics MUST be floating centered overlay accessories with NO potato head or mannequin underneath."
  ),
  renderSection(
    "3. Non-Cosmetic Items",
    "items",
    items,
    "Single centered passive item icon on transparent (or chroma #00FF00) background."
  ),
  renderSection(
    "4. Arena & Props",
    "arena",
    arena,
    "CRITICAL: `prop_ground_tile.png` and `prop_wall_tile.png` are **1:1 opaque seamless top-down tiles** (NO transparency, NO outer border). The other 7 props use transparent (or chroma #00FF00) background."
  ),
  renderSection(
    "5. Title Key Art",
    "style-bible",
    keyart,
    "Generate at **16:9 opaque** (leave upper-left space clear for the game title logo overlay; NO text/letters/watermarks)."
  ),
].join("\n");

writeFileSync(resolve(ROOT, "google_flow_prompts_97.md"), md, "utf8");
const targetScripts = "/home/antigravity/brotato-hd-remastered/scripts";
mkdirSync(targetScripts, { recursive: true });
writeFileSync(resolve(targetScripts, "google_flow_prompts_97.md"), md, "utf8");
console.log(`Wrote google_flow_prompts_97.md (${remaining.length} assets, ${md.length} bytes)`);
