import { writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { GoogleGenAI } from "@google/genai";

if (!process.env.BROTATO_GEMINI_API_KEY) {
  console.error("ERROR: BROTATO_GEMINI_API_KEY is unset");
  process.exit(1);
}

const outDir = resolve("/home/antigravity/brotato-assets/masters/style-bible");
mkdirSync(outDir, { recursive: true });
const outPath = resolve(outDir, "brotato_style_anchor.png");

const ai = new GoogleGenAI({
  apiKey: process.env.BROTATO_GEMINI_API_KEY,
  httpOptions: { apiVersion: "v1beta", timeout: 300_000 },
});

const prompt = `Official art style bible anchor illustration for "Brotato HD Remastered", a dark-comedy indie roguelike top-down arena shooter.

Subject: A single iconic round, slightly bumpy potato warrior character centered in full-body 3/4 top-down view, stubborn grumpy-determined tiny eyes and determined clenched frown, thick short stubby arms and tiny boots planted in a heroic combat bounce stance, minimal muted beige-tan potato skin with organic freckles, shallow dimples, and painterly creases.

Exact Visual Aesthetic & Rendering Style:
- Thick, crisp pitch-black hand-inked outer outlines (6-8px weight at 2K resolution), slightly variable tapered interior ink linework and subtle cross-hatching in deep shadow pockets.
- Dark-comedy indie roguelike cartoon proportions inspired by The Binding of Isaac HD, Don't Starve, and crisp hand-painted 2D Flash/indie remasters.
- Gritty painterly hand-shaded surface texture with visible gouache/matte brush grain, soft cel-shaded shadow blocks blended with subtle rim light and warm top-left key lighting.
- Color palette: muted alien earth tones (dusty charcoal-umber ground, olive-slate shadows, weathered potato tan, bone ivory highlights) punctuated by punchy high-contrast accents (small glowing toxic lime-green crystal pebble and faint abyssal violet mist rim along the far edges of the soil).
- Background: simple, uncluttered dark alien soil arena patch (#232026 to #2e2a2d) with subtle hand-painted cracks, tiny pebbles, and a soft dark contact shadow underneath the potato's feet so the silhouette pops with extreme clarity.
- No text, no letters, no logos, no UI frames, no weapons overlapping the face, no borders, no watermarks. Pure game-art key style reference.`;

console.log("Generating Style Bible anchor with gemini-nano-banana-3...");
const start = Date.now();
try {
  const interaction = await ai.interactions.create({
    model: "gemini-nano-banana-3",
    input: prompt,
    response_modalities: ["text", "image"],
    generation_config: { thinking_level: "high" },
    response_format: {
      type: "image",
      background: "opaque",
      mime_type: "image/png",
      aspect_ratio: "1:1",
      image_size: "2K",
    },
  });

  if (!interaction.output_image?.data) {
    console.error("ERROR: No output_image returned. Status:", interaction.status, "Text:", interaction.output_text);
    process.exit(1);
  }

  const buf = Buffer.from(interaction.output_image.data, "base64");
  writeFileSync(outPath, buf);
  console.log(`SUCCESS: Saved ${outPath} (${buf.length} bytes, mime=${interaction.output_image.mime_type}) in ${((Date.now() - start) / 1000).toFixed(1)}s`);
  if (interaction.output_text) {
    console.log("Model notes:", interaction.output_text.slice(0, 400));
  }
} catch (err) {
  console.error("API_ERROR:", err?.status ?? "", err?.code ?? "", err?.message ?? String(err));
  process.exit(2);
}
