import { execFile, execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, renameSync } from "node:fs";
import { resolve, basename, extname } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const ROOT = "/home/antigravity/brotato-assets";
const FOLDERS = JSON.parse(readFileSync(resolve(ROOT, "scripts/drive-folders.json"), "utf8"));
const MANIFEST = JSON.parse(readFileSync(resolve(ROOT, "scripts/asset-manifest.json"), "utf8"));
const CONCURRENCY = 2;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function retryDrive(args, label, attempts = 5) {
  for (let i = 1; i <= attempts; i++) {
    try {
      return await execFileAsync("gdrive", args, { maxBuffer: 20 * 1024 * 1024 });
    } catch (e) {
      const msg = `${e.stderr || ""} ${e.message || ""}`;
      if (i === attempts) throw new Error(`${label} failed after ${attempts} attempts: ${msg.slice(0, 400)}`);
      const isRate = /RATE_LIMIT_EXCEEDED|rateLimitExceeded|403|429/i.test(msg);
      const waitMs = (isRate ? 5000 : 2000) * 2 ** (i - 1) + Math.floor(Math.random() * 1500);
      console.warn(`[retry ${i}/${attempts}] ${label} waiting ${waitMs}ms`);
      await sleep(Math.min(30_000, waitMs));
    }
  }
}

// Build exact set of expected MISSING asset IDs (never overwrite existing Nano Banana 3 masters!)
const missingByFolder = {
  "style-bible": new Map(),
  weapons: new Map(),
  cosmetics: new Map(),
  items: new Map(),
  arena: new Map(),
};

for (const a of MANIFEST.assets) {
  const localPath =
    a.type === "keyart"
      ? resolve(ROOT, "public/assets/title_keyart_master.png")
      : resolve(ROOT, `masters/${a.driveFolder}/${a.id}.png`);
  if (existsSync(localPath) && statSync(localPath).size > 1024) continue;
  const stem = a.type === "keyart" ? "title_keyart" : a.id;
  if (!missingByFolder[a.driveFolder]) missingByFolder[a.driveFolder] = new Map();
  missingByFolder[a.driveFolder].set(stem, { asset: a, localPath });
}

const totalMissing = Object.values(missingByFolder).reduce((s, m) => s + m.size, 0);
console.log(`[download-flow] Expected missing assets to fetch: ${totalMissing}`);
for (const [k, m] of Object.entries(missingByFolder)) {
  console.log(`  - ${k}: ${m.size}`);
}

const queue = [];
const unmatchedDriveFiles = [];

for (const [folderName, targetMap] of Object.entries(missingByFolder)) {
  if (targetMap.size === 0) continue;
  const folderId = FOLDERS[folderName];
  const { stdout } = await retryDrive(["readonly", "ls", folderId, "--json"], `ls ${folderName}`);
  const parsed = JSON.parse(stdout || "[]");
  const files = Array.isArray(parsed) ? parsed : parsed.files || [];
  console.log(`[ls] ${folderName}: ${files.length} files on Drive`);
  const foundStems = new Set();
  for (const f of files) {
    const ext = extname(f.name).toLowerCase();
    const stem = basename(f.name, extname(f.name));
    if (targetMap.has(stem)) {
      const target = targetMap.get(stem);
      foundStems.add(stem);
      queue.push({
        folderName,
        driveName: f.name,
        driveId: f.id,
        mimeType: f.mimeType,
        size: f.size,
        dest: target.localPath,
        stem,
        ext,
      });
    } else if (folderName === "items" || folderName === "arena" || stem === "title_keyart" || stem.startsWith("wpn_") || stem.startsWith("cos_")) {
      // Only note unexpected names not matching already-existing masters
      const existingMaster = resolve(ROOT, `masters/${folderName}/${stem}.png`);
      if (!existsSync(existingMaster)) {
        unmatchedDriveFiles.push(`${folderName}/${f.name} (${f.id})`);
      }
    }
  }
  const stillMissing = [...targetMap.keys()].filter((s) => !foundStems.has(s));
  if (stillMissing.length > 0) {
    console.warn(`[WARN] Still missing on Drive in ${folderName} (${stillMissing.length}): ${stillMissing.join(", ")}`);
  }
  await sleep(400);
}

if (unmatchedDriveFiles.length > 0) {
  console.log(`[NOTE] Unmatched Drive files (${unmatchedDriveFiles.length}):`, unmatchedDriveFiles.slice(0, 30));
}

console.log(`[download-flow] Downloading ${queue.length} files (concurrency=${CONCURRENCY})...`);

let cursor = 0;
let okCount = 0;
let failCount = 0;
const downloaded = [];

async function worker() {
  while (cursor < queue.length) {
    const item = queue[cursor++];
    mkdirSync(resolve(item.dest, ".."), { recursive: true });
    const rawTmp = `${item.dest}.dl`;
    try {
      await retryDrive(["readonly", "download", item.driveId, "--out", rawTmp], `dl ${item.folderName}/${item.driveName}`);
      renameSync(rawTmp, item.dest);
      downloaded.push({ folder: item.folderName, stem: item.stem, driveName: item.driveName, mimeType: item.mimeType, path: item.dest });
      okCount++;
      if (okCount % 15 === 0 || okCount === queue.length) {
        console.log(`[download-flow] Progress: ${okCount}/${queue.length}`);
      }
    } catch (e) {
      failCount++;
      console.error(`[FAIL] ${item.folderName}/${item.driveName}: ${e.message}`);
    }
    await sleep(300);
  }
}

await Promise.all(Array.from({ length: Math.min(CONCURRENCY, Math.max(1, queue.length)) }, () => worker()));

console.log(`[download-flow] Done: ok=${okCount} failed=${failCount}`);
if (failCount > 0 || okCount < totalMissing) {
  console.warn(`[download-flow] Incomplete: got ${okCount}/${totalMissing}`);
}
