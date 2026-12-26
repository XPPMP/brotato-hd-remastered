import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { GoogleGenAI } from "@google/genai";

/**
 * Resumable HD Remastered Brotato asset generator using gemini-nano-banana-3 (v1beta).
 * - Always attaches masters/style-bible/brotato_style_anchor.png as inline base64 style reference.
 * - 4 concurrent workers with exponential backoff on 429/503/network errors.
 * - Validates PNG magic bytes, IHDR dimensions, and RGBA foreground alpha coverage (2%..96% for transparent assets).
 * - Retries up to 3x on corrupt/empty/solid output.
 * - Supports --dry-run, --only=<comma-separated ids>, --category=<category>, --force.
 */

const ROOT = resolve(import.meta.dirname, "..");
const MANIFEST_PATH = resolve(ROOT, "scripts/asset-manifest.json");
const ANCHOR_PATH = resolve(ROOT, "masters/style-bible/brotato_style_anchor.png");

const args = process.argv.slice(2);
const DRY_RUN = args.includes("--dry-run");
const FORCE = args.includes("--force");
const CONCURRENCY = Number(
  args.find((a) => a.startsWith("--concurrency="))?.split("=")[1] ?? 4
);
const ONLY_IDS = args.find((a) => a.startsWith("--only="))
  ? new Set(args.find((a) => a.startsWith("--only=")).split("=")[1].split(",").filter(Boolean))
  : null;
const CATEGORY = args.find((a) => a.startsWith("--category="))?.split("=")[1] ?? null;

function outputPathFor(asset) {
  if (asset.type === "keyart") {
    return resolve(ROOT, "public/assets/title_keyart.png");
  }
  return resolve(ROOT, `masters/${asset.driveFolder}/${asset.id}.png`);
}

function isValidPngBuffer(buf) {
  const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return buf.length >= 1024 && buf.subarray(0, 8).equals(PNG_SIG);
}

async function validateImageFile(filePath, expectTransparent) {
  if (!existsSync(filePath)) return { ok: false, reason: "missing" };
  const buf = readFileSync(filePath);
  if (!isValidPngBuffer(buf)) return { ok: false, reason: "invalid_png" };

  // Quick RGBA foreground coverage validation via Python Pillow (fast, exact alpha stats)
  const py = [
    "import sys, json",
    "from PIL import Image",
    "im = Image.open(sys.argv[1])",
    "w, h = im.size",
    "has_alpha = im.mode in ('RGBA', 'LA')",
    "cov = 1.0",
    "if has_alpha:",
    "    a = im.convert('RGBA').getchannel('A')",
    "    hist = a.histogram()",
    "    total = w * h",
    "    fg = sum(hist[16:])",
    "    cov = fg / total if total else 0.0",
    "print(json.dumps({'w': w, 'h': h, 'mode': im.mode, 'cov': round(cov, 4)}))",
  ].join("\n");

  const { execFileSync } = await import("node:child_process");
  let info;
  try {
    const out = execFileSync("python3", ["-c", py, filePath], { encoding: "utf8" });
    info = JSON.parse(out.trim());
  } catch (e) {
    return { ok: false, reason: `decode_fail:${e.message}` };
  }

  if (info.w < 512 || info.h < 512) {
    return { ok: false, reason: `too_small:${info.w}x${info.h}` };
  }
  if (expectTransparent) {
    if (info.mode !== "RGBA" && info.mode !== "LA") {
      return { ok: false, reason: `not_rgba:${info.mode}` };
    }
    if (info.cov < 0.02 || info.cov > 0.96) {
      return { ok: false, reason: `bad_coverage:${info.cov}` };
    }
  }
  return { ok: true, info };
}

function isFatalAccessError(err) {
  const status = err?.statusCode ?? err?.status ?? 0;
  const raw = `${err?.body ?? ""} ${err?.message ?? ""}`;
  return (
    status === 401 ||
    status === 403 ||
    /API_KEY_INVALID|PERMISSION_DENIED|MODEL_NOT_FOUND|not enabled|billing|tier|spending cap|spend cap/i.test(raw)
  );
}

function isRetryableError(err) {
  const status = err?.statusCode ?? err?.status ?? 0;
  const raw = `${err?.body ?? ""} ${err?.message ?? ""}`;
  return (
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    /ECONNRESET|ETIMEDOUT|fetch failed|timeout|overloaded|rate.?limit/i.test(raw)
  );
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const manifest = JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));
let queue = manifest.assets;
if (ONLY_IDS) queue = queue.filter((a) => ONLY_IDS.has(a.id) || ONLY_IDS.has(a.rawId));
if (CATEGORY) queue = queue.filter((a) => a.category === CATEGORY);

console.log(
  `[generate-assets] Total selected: ${queue.length} / ${manifest.assets.length} (concurrency=${CONCURRENCY}, dryRun=${DRY_RUN}, force=${FORCE})`
);

if (DRY_RUN) {
  const byCat = {};
  for (const a of queue) byCat[a.category] = (byCat[a.category] ?? 0) + 1;
  console.log("[generate-assets] Category counts:", JSON.stringify(byCat));
  console.log("[generate-assets] Anchor exists:", existsSync(ANCHOR_PATH), ANCHOR_PATH);
  process.exit(0);
}

if (!process.env.BROTATO_GEMINI_API_KEY) {
  console.error("ERROR: BROTATO_GEMINI_API_KEY is unset");
  process.exit(1);
}
if (!existsSync(ANCHOR_PATH)) {
  console.error(`ERROR: Style Bible anchor missing: ${ANCHOR_PATH}. Run scripts/gen-style-anchor.mjs first.`);
  process.exit(1);
}

const anchorB64 = readFileSync(ANCHOR_PATH).toString("base64");
const ai = new GoogleGenAI({
  apiKey: process.env.BROTATO_GEMINI_API_KEY,
  httpOptions: { apiVersion: "v1beta", timeout: 300_000 },
});

let fatalError = null;
const stats = { skipped: 0, generated: 0, failed: 0 };

async function generateOne(asset) {
  if (fatalError) return;
  const outPath = outputPathFor(asset);
  const expectTransparent = asset.background === "transparent";

  if (!FORCE) {
    const check = await validateImageFile(outPath, expectTransparent);
    if (check.ok) {
      stats.skipped++;
      return;
    }
  }

  mkdirSync(dirname(outPath), { recursive: true });
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    if (fatalError) return;
    try {
      const start = Date.now();
      const interaction = await ai.interactions.create({
        model: "gemini-nano-banana-3",
        input: [
          {
            type: "image",
            mime_type: "image/png",
            data: anchorB64,
          },
          {
            type: "text",
            text: asset.prompt,
          },
        ],
        response_modalities: ["text", "image"],
        generation_config: { thinking_level: "medium" },
        response_format: {
          type: "image",
          background: asset.background,
          mime_type: "image/png",
          aspect_ratio: asset.aspect_ratio,
          image_size: asset.image_size,
        },
      });

      if (!interaction.output_image?.data) {
        throw new Error(`No output_image returned (status=${interaction.status})`);
      }

      const buf = Buffer.from(interaction.output_image.data, "base64");
      if (!isValidPngBuffer(buf)) {
        throw new Error(`Output buffer is not a valid PNG (${buf.length} bytes)`);
      }

      writeFileSync(outPath, buf);
      const check = await validateImageFile(outPath, expectTransparent);
      if (!check.ok) {
        if (attempt < maxAttempts) {
          console.warn(`[retry ${attempt}/${maxAttempts}] ${asset.id} validation failed: ${check.reason}`);
          continue;
        }
        throw new Error(`Validation failed after ${maxAttempts} attempts: ${check.reason}`);
      }

      stats.generated++;
      console.log(
        `[ok] ${asset.id} (${check.info.w}x${check.info.h}, mode=${check.info.mode}, cov=${(check.info.cov * 100).toFixed(1)}%, ${((Date.now() - start) / 1000).toFixed(1)}s)`
      );
      return;
    } catch (err) {
      if (isFatalAccessError(err)) {
        fatalError = err;
        console.error(
          `[FATAL] ${asset.id}: status=${err?.statusCode ?? err?.status ?? "?"} body=${err?.body ?? err?.message}`
        );
        return;
      }
      if (attempt < maxAttempts && (isRetryableError(err) || /Validation failed|No output_image|valid PNG/i.test(err?.message ?? ""))) {
        const backoff = Math.min(30_000, 2000 * 2 ** (attempt - 1)) + Math.floor(Math.random() * 1000);
        console.warn(`[retry ${attempt}/${maxAttempts}] ${asset.id}: ${err?.message ?? err} (waiting ${backoff}ms)`);
        await sleep(backoff);
        continue;
      }
      stats.failed++;
      console.error(`[FAIL] ${asset.id}: ${err?.body ?? err?.message ?? err}`);
      return;
    }
  }
}

let cursor = 0;
async function worker() {
  while (cursor < queue.length && !fatalError) {
    const item = queue[cursor++];
    await generateOne(item);
  }
}

await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, () => worker()));

console.log(`[generate-assets] Summary: generated=${stats.generated} skipped=${stats.skipped} failed=${stats.failed}`);
if (fatalError) {
  console.error("[generate-assets] Aborted due to fatal API access/billing/key error.");
  process.exit(2);
}
if (stats.failed > 0) {
  process.exit(1);
}
