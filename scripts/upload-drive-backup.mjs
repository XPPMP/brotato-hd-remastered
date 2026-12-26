import { execFileSync, execFile } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve, basename } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const ROOT = resolve(import.meta.dirname, "..");
const FOLDERS = JSON.parse(readFileSync(resolve(ROOT, "scripts/drive-folders.json"), "utf8"));
const CONCURRENCY = 2;

const categories = [
  { name: "style-bible", dir: resolve(ROOT, "masters/style-bible"), extras: [resolve(ROOT, "public/assets/title_keyart.png")] },
  { name: "characters", dir: resolve(ROOT, "masters/characters") },
  { name: "elites-bosses", dir: resolve(ROOT, "masters/elites-bosses") },
  { name: "enemies", dir: resolve(ROOT, "masters/enemies") },
  { name: "weapons", dir: resolve(ROOT, "masters/weapons") },
  { name: "cosmetics", dir: resolve(ROOT, "masters/cosmetics") },
  { name: "items", dir: resolve(ROOT, "masters/items") },
  { name: "arena", dir: resolve(ROOT, "masters/arena") },
  { name: "music", dir: resolve(ROOT, "masters/music") },
];

const tasks = [];
const summary = {};

for (const cat of categories) {
  const folderId = FOLDERS[cat.name];
  if (!folderId) throw new Error(`Missing Drive folder ID for ${cat.name}`);
  const existingRaw = execFileSync("gdrive", ["readonly", "ls", folderId, "--json"], { encoding: "utf8" });
  const existingParsed = JSON.parse(existingRaw || "[]");
  const existingFiles = Array.isArray(existingParsed) ? existingParsed : (existingParsed.files || []);
  const existingNames = new Set(existingFiles.map((f) => f.name));

  const localFiles = [];
  if (existsSync(cat.dir)) {
    for (const f of readdirSync(cat.dir).sort()) {
      if (f.endsWith(".png") || f.endsWith(".mp3") || f.endsWith(".wav") || f.endsWith(".plan.txt")) {
        localFiles.push(resolve(cat.dir, f));
      }
    }
  }
  for (const extra of cat.extras ?? []) {
    if (existsSync(extra)) localFiles.push(extra);
  }

  summary[cat.name] = { total: localFiles.length, uploaded: 0, skipped: 0, failed: 0 };
  for (const fp of localFiles) {
    const fn = basename(fp);
    if (existingNames.has(fn)) {
      summary[cat.name].skipped++;
    } else {
      tasks.push({ cat: cat.name, folderId, filePath: fp, fileName: fn });
    }
  }
}

console.log(`[drive-backup] Queued ${tasks.length} uploads across ${categories.length} subfolders (concurrency=${CONCURRENCY})`);

let cursor = 0;
let done = 0;
async function worker() {
  while (cursor < tasks.length) {
    const t = tasks[cursor++];
    let ok = false;
    for (let attempt = 1; attempt <= 5; attempt++) {
      try {
        await execFileAsync("gdrive", ["mutate", "upload", t.filePath, "--parent", t.folderId]);
        ok = true;
        break;
      } catch (e) {
        const msg = `${e.stderr || ""} ${e.message || ""}`;
        const isRate = /RATE_LIMIT_EXCEEDED|rateLimitExceeded|403|429/i.test(msg);
        if (attempt === 5) {
          console.error(`[FAIL] ${t.cat}/${t.fileName}: ${msg.slice(0, 300)}`);
        } else {
          const waitMs = (isRate ? 5000 : 2000) * 2 ** (attempt - 1) + Math.floor(Math.random() * 1500);
          await new Promise((r) => setTimeout(r, Math.min(30_000, waitMs)));
        }
      }
    }
    if (ok) {
      summary[t.cat].uploaded++;
    } else {
      summary[t.cat].failed++;
    }
    done++;
    if (done % 20 === 0 || done === tasks.length) {
      console.log(`[drive-backup] Progress: ${done}/${tasks.length}`);
    }
    await new Promise((r) => setTimeout(r, 350));
  }
}

await Promise.all(Array.from({ length: Math.min(CONCURRENCY, Math.max(1, tasks.length)) }, () => worker()));

console.log("[drive-backup] Summary:", JSON.stringify(summary, null, 2));
const totalFailed = Object.values(summary).reduce((s, c) => s + c.failed, 0);
if (totalFailed > 0) process.exit(1);
