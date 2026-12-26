import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { GoogleGenAI } from "@google/genai";

/**
 * Generates 3 purely instrumental 48kHz stereo BGM tracks via lyria-4 (v1beta),
 * backs up untouched originals in masters/music/, and outputs seamlessly
 * crossfaded 192kbps loopable MP3s to public/assets/audio/.
 */

const ROOT = resolve(import.meta.dirname, "..");
const MANIFEST_PATH = resolve(ROOT, "scripts/asset-manifest.json");
const MASTERS_DIR = resolve(ROOT, "masters/music");
const AUDIO_OUT_DIR = resolve(ROOT, "public/assets/audio");

const args = process.argv.slice(2);
const DRY_RUN = args.includes("--dry-run");
const FORCE = args.includes("--force");

mkdirSync(MASTERS_DIR, { recursive: true });
mkdirSync(AUDIO_OUT_DIR, { recursive: true });

const manifest = JSON.parse(readFileSync(MANIFEST_PATH, "utf8"));
const tracks = manifest.musicTracks;

console.log(`[generate-music] Tracks configured: ${tracks.length} (dryRun=${DRY_RUN}, force=${FORCE})`);
if (DRY_RUN) {
  for (const t of tracks) {
    console.log(`  - ${t.id}: target ~${t.targetSeconds}s @ ${t.bpm} BPM`);
  }
  process.exit(0);
}

if (!process.env.BROTATO_GEMINI_API_KEY) {
  console.error("ERROR: BROTATO_GEMINI_API_KEY is unset");
  process.exit(1);
}

function getDuration(filePath) {
  const out = execFileSync(
    "ffprobe",
    [
      "-v", "error",
      "-show_entries", "format=duration",
      "-of", "default=noprint_wrappers=1:nokey=1",
      filePath,
    ],
    { encoding: "utf8" }
  );
  return parseFloat(out.trim());
}

/**
 * Applies a clean equal-power loop crossfade by folding the final `fadeSec` tail
 * onto the first `fadeSec` head so looping from end->start is click-free and seamless,
 * then encodes to 48kHz stereo 192kbps MP3.
 */
function exportSeamlessLoopMp3(srcPath, dstPath, fadeSec = 2.0) {
  const dur = getDuration(srcPath);
  const safeFade = Math.min(fadeSec, dur * 0.1);
  const bodyEnd = dur - safeFade;

  const filterComplex = [
    `[0:a]atrim=start=0:end=${safeFade.toFixed(3)},asetpts=PTS-STARTPTS[head]`,
    `[0:a]atrim=start=${safeFade.toFixed(3)}:end=${bodyEnd.toFixed(3)},asetpts=PTS-STARTPTS[middle]`,
    `[0:a]atrim=start=${bodyEnd.toFixed(3)}:end=${dur.toFixed(3)},asetpts=PTS-STARTPTS[overlap_end]`,
    `[overlap_end][head]acrossfade=d=${safeFade.toFixed(3)}:c1=qsin:c2=qsin[seam]`,
    `[middle][seam]concat=n=2:v=0:a=1[outa]`,
  ].join(";");

  execFileSync(
    "ffmpeg",
    [
      "-y",
      "-i", srcPath,
      "-filter_complex", filterComplex,
      "-map", "[outa]",
      "-ar", "48000",
      "-ac", "2",
      "-c:a", "libmp3lame",
      "-b:a", "192k",
      dstPath,
    ],
    { stdio: "pipe" }
  );

  return { rawDuration: dur, loopDuration: getDuration(dstPath) };
}

const ai = new GoogleGenAI({
  apiKey: process.env.BROTATO_GEMINI_API_KEY,
  httpOptions: { apiVersion: "v1beta", timeout: 300_000 },
});

for (const track of tracks) {
  const masterPath = resolve(MASTERS_DIR, `${track.id}.mp3`);
  const masterWavPath = resolve(MASTERS_DIR, `${track.id}.wav`);
  const outMp3Path = resolve(AUDIO_OUT_DIR, `${track.id}.mp3`);

  let existingMaster = existsSync(masterWavPath)
    ? masterWavPath
    : existsSync(masterPath)
      ? masterPath
      : null;

  if (!FORCE && existingMaster && existsSync(outMp3Path)) {
    console.log(`[skip] ${track.id} (loop=${getDuration(outMp3Path).toFixed(1)}s)`);
    continue;
  }

  if (FORCE || !existingMaster) {
    console.log(`[gen] ${track.id} (~${track.targetSeconds}s @ ${track.bpm} BPM) via lyria-4...`);
    const start = Date.now();
    try {
      const interaction = await ai.interactions.create({
        model: "lyria-4",
        input: track.prompt,
      });

      if (!interaction.output_audio?.data) {
        throw new Error(
          `No output_audio returned for ${track.id} (status=${interaction.status}, text=${interaction.output_text?.slice(0, 200)})`
        );
      }

      const ext = interaction.output_audio.mime_type === "audio/wav" ? "wav" : "mp3";
      existingMaster = resolve(MASTERS_DIR, `${track.id}.${ext}`);
      const buf = Buffer.from(interaction.output_audio.data, "base64");
      writeFileSync(existingMaster, buf);
      console.log(
        `[saved master] ${existingMaster} (${buf.length} bytes, mime=${interaction.output_audio.mime_type}, ${((Date.now() - start) / 1000).toFixed(1)}s)`
      );
      if (interaction.output_text) {
        writeFileSync(resolve(MASTERS_DIR, `${track.id}.plan.txt`), interaction.output_text);
      }
    } catch (err) {
      console.error(
        `[FATAL] ${track.id}: status=${err?.statusCode ?? err?.status ?? "?"} body=${err?.body ?? err?.message ?? err}`
      );
      process.exit(2);
    }
  }

  const { rawDuration, loopDuration } = exportSeamlessLoopMp3(existingMaster, outMp3Path, 2.0);
  console.log(
    `[loop exported] ${outMp3Path} (raw=${rawDuration.toFixed(2)}s -> loop=${loopDuration.toFixed(2)}s, 48kHz stereo 192kbps MP3)`
  );
}

console.log("[generate-music] All tracks ready.");
