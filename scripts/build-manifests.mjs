import { writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const SCRIPTS_DIR = resolve("/home/antigravity/brotato-assets/scripts");
mkdirSync(SCRIPTS_DIR, { recursive: true });

const STYLE_LOCK =
  "Match the exact HD Remastered Brotato art style of the attached reference image: thick crisp pitch-black hand-inked outer outlines (6-8px at 2K), dark-comedy indie roguelike cartoon proportions (Binding of Isaac HD / Don't Starve clarity), gritty painterly hand-shaded gouache texture with subtle ink cross-hatching, warm top-left key light and crisp rim highlights, muted alien earth tones with punchy high-contrast accents. No text, no labels, no watermarks, no UI borders.";

const GRID_WALK_RULES =
  "Layout: strictly evenly spaced 2x2 sprite sheet grid containing 4 centered full-body animation frames of the EXACT SAME character on a completely transparent background (RGBA alpha=0 empty space). Zero grid lines, zero dividing borders, zero drop shadows touching the cell edges, zero labels, zero numbers, identical character silhouette scale and facing direction (3/4 front-right) across all 4 quadrants. Top-Left quadrant (f0): neutral idle bounce, feet planted evenly. Top-Right quadrant (f1): squash stride with left foot forward and right foot back, slight torso tilt. Bottom-Left quadrant (f2): stretch mid-hop upward bounce, both stubby feet lifted slightly. Bottom-Right quadrant (f3): squash stride with right foot forward and left foot back, slight opposite torso tilt. Leave generous transparent margin around each of the 4 figures so none crop or overlap.";

const GRID_ATK_RULES =
  "Layout: strictly evenly spaced 2x2 sprite sheet grid containing 4 centered full-body attack animation frames of the EXACT SAME boss creature on a completely transparent background (RGBA alpha=0 empty space). Zero grid lines, zero dividing borders, zero labels, zero numbers, identical boss silhouette scale and facing direction across all 4 quadrants. Top-Left quadrant (f0): dramatic telegraph windup, coiled back, glowing energy charging. Top-Right quadrant (f1): explosive forward lunge/cast strike pose. Bottom-Left quadrant (f2): peak impact flare, limbs/tentacles/mandibles splayed wide with compact glowing slash/energy aura tightly around the body. Bottom-Right quadrant (f3): recoil and recovery stance settling back toward neutral. Leave generous transparent margin around every frame so nothing clips.";

const SINGLE_RULES =
  "Single isolated centered subject occupying ~65-75% of the square canvas on a completely transparent background (RGBA alpha=0 empty space). Generous transparent padding around all edges, zero floor plane, zero cast shadow blob underneath, zero text, zero borders.";

const WEAPON_RULES =
  "Single isolated weapon sprite oriented STRICTLY horizontally pointing RIGHT (+X direction), handle/grip on the LEFT side and business end/muzzle/blade tip pointing cleanly to the RIGHT. Centered vertically and horizontally filling ~75-82% of canvas width on a completely transparent background (RGBA alpha=0 empty space). Crisp heavy black outlines, zero hands holding it, zero text, zero borders.";

const COSMETIC_RULES =
  "Single isolated wearable cosmetic accessory overlay centered cleanly on a completely transparent background (RGBA alpha=0 empty space) with NO head, NO potato body, NO mannequin underneath — ONLY the floating accessory itself so it can be layered directly onto a round potato character in-game. Generous transparent margin, thick crisp outlines, zero text.";

const characters = [
  ["well_rounded", "Classic bumpy tan warrior potato with determined grumpy eyes, subtle freckles, stout little boots, and tiny fists ready for anything."],
  ["ranger", "Sharp-eyed desert potato scout wearing a weathered olive-green hood scarf tucked below the brow and a leather shoulder strap, focused squinted eyes."],
  ["brawler", "Stocky battle-hardened reddish-russet potato with thick furrowed eyebrows, taped-up bruised stubby boxing fists, tiny championship belt buckle, and grit."],
  ["crazy", "Unhinged wide-eyed manic pale potato with mismatched dilated pupils, crooked jagged toothy grin, and spiky wild tufts of sprouting potato roots like hair."],
  ["loud", "Boisterous barrel-chested potato with an exaggerated roaring open mouth, tiny angry brows, flushed rosy cheeks, puffed out stance, wearing a tiny spiked shoulder strap."],
  ["multitasker", "Busy tan potato with a tiny green sprout antenna, four stubby little working arms held outward ready to juggle weapons, slightly overwhelmed confident expression."],
  ["one_armed", "Grizzled scarred potato veteran with only ONE oversized muscular strong right arm and an empty stitched sleeve stub on the left, stoic pirate-grit stare."],
  ["engineer", "Inventive soot-smudged potato tinkerer wearing dark leather overalls strap, utility belt with miniature nuts and bolts, small warm-brass pocket wrench pouch, bright clever eyes."],
  ["demon", "Infernal charred crimson-obsidian devil potato with glowing ember-orange eyes, jagged stone-cracked skin, small curved charcoal horns, sharp mischievous smirk."],
  ["bull", "Massive broad-shouldered snorting bronze-brown bull-potato with tiny thick nose ring, heavy bull horns, flared angry nostrils, stubby hoofed boots, charging energy."],
  ["ghost", "Translucent spectral ectoplasmic seafoam-cyan ghost potato with wispy fading phantom tail instead of feet, hollow glowing white eyes, eerie wavy outline."],
  ["mage", "Mystical indigo-tinted wizard potato draped in a frayed starry violet collar mantle with subtle arcane runes, glowing golden rune-lit eyes, tiny floating sparks around fists."],
  ["glutton", "Chubby oversized plump golden-butter potato with round belly, crumbs around a happy stuffed grin, rosy cheeks, stained bib collar tucked around neck."],
  ["renegade", "Slick rogue outlaw potato with dark plum cloak collar, jagged bandana mask pulled under squinting glowing amber eyes, cool brooding posture."],
  ["creature", "Corrupted abyssal purple-violet mutant potato with bioluminescent teal fissures across dark plum bumpy skin, extra tiny blinking alien eye near the temple, eerie twitchy grin."],
].map(([id, desc]) => ({
  id: `char_${id}`,
  rawId: id,
  category: "characters",
  driveFolder: "characters",
  atlas: "characters",
  type: "sheet_2x2_walk",
  frames: [`char_${id}_f0`, `char_${id}_f1`, `char_${id}_f2`, `char_${id}_f3`],
  background: "transparent",
  aspect_ratio: "1:1",
  image_size: "2K",
  prompt: `${STYLE_LOCK} Subject: Playable hero "${id}" — ${desc} ${GRID_WALK_RULES}`,
}));

const elites = [
  ["rhino", "Colossal armored alien rhinoceros beetle-beast elite with thick cracked obsidian-slate carapace plates, huge jagged horn, glowing crimson eye slits, stomping heavy legs."],
  ["butcher", "Hulking grotesque alien butcher elite wearing a blood-spattered torn leather apron over pale fleshy ribbed torso, oversized rusty jagged cleaver fused to one claw, angry tusked snout."],
  ["monk", "Eerie levitating alien cultist monk elite in tattered burgundy-charcoal hooded robes, pale tentacled face mask, floating glowing abyssal purple prayer beads orbiting shoulders."],
  ["abyssal_croc", "Ferocious deep-sea abyssal crocodile brute elite with jagged barnacle-encrusted indigo-teal armored scales, glowing chartreuse eyes, oversized toothy maw, thick spiky tail."],
].map(([id, desc]) => ({
  id: `elite_${id}`,
  rawId: id,
  category: "elites-bosses",
  driveFolder: "elites-bosses",
  atlas: "enemies_bosses",
  type: "sheet_2x2_walk",
  frames: [`elite_${id}_f0`, `elite_${id}_f1`, `elite_${id}_f2`, `elite_${id}_f3`],
  background: "transparent",
  aspect_ratio: "1:1",
  image_size: "2K",
  prompt: `${STYLE_LOCK} Subject: Elite mini-boss monster "${id}" — ${desc} ${GRID_WALK_RULES}`,
}));

const bosses = [
  ["hive_overlord", "Towering biomechanical alien Hive Overlord wave-20 boss — bloated armored chitin queen thorax bursting with glowing toxic lime-green egg sacs, crown of curved ivory mandibles, multiple sinister jagged scythe-legs, clusters of glowing crimson insect eyes."],
  ["abyssal_leviathan", "Nightmarish Abyssal Leviathan wave-20 deep-sea boss — titanic purple-indigo crustacean kraken horror with jagged coral armor crown, gaping lamprey maw lined with bone fangs, writhing bioluminescent cyan-violet tentacles, glowing amber deep-sea eyes."],
].flatMap(([id, desc]) => [
  {
    id: `boss_${id}_move`,
    rawId: id,
    category: "elites-bosses",
    driveFolder: "elites-bosses",
    atlas: "enemies_bosses",
    type: "sheet_2x2_walk",
    frames: [`boss_${id}_move_f0`, `boss_${id}_move_f1`, `boss_${id}_move_f2`, `boss_${id}_move_f3`],
    background: "transparent",
    aspect_ratio: "1:1",
    image_size: "2K",
    prompt: `${STYLE_LOCK} Subject: Final Boss "${id}" (MOVEMENT/LOCOMOTION cycle) — ${desc} ${GRID_WALK_RULES}`,
  },
  {
    id: `boss_${id}_atk`,
    rawId: id,
    category: "elites-bosses",
    driveFolder: "elites-bosses",
    atlas: "enemies_bosses",
    type: "sheet_2x2_atk",
    frames: [`boss_${id}_atk_f0`, `boss_${id}_atk_f1`, `boss_${id}_atk_f2`, `boss_${id}_atk_f3`],
    background: "transparent",
    aspect_ratio: "1:1",
    image_size: "2K",
    prompt: `${STYLE_LOCK} Subject: Final Boss "${id}" (ATTACK/CAST cycle) — ${desc} ${GRID_ATK_RULES}`,
  },
]);

const enemies = [
  ["baby_alien", "Tiny stubby pale olive-pink baby alien grub with huge glossy black bug eyes, little wiggling nubby legs, cute-creepy menacing grimace."],
  ["chaser", "Sleek hunched crimson-purple alien hound runner with forward-swept spines, snarling jaw, twitchy spring-loaded hind legs."],
  ["charger", "Broad armored bronze-red alien bull beetle lowered in a charging crouch, thick skull ram plate, glowing hot orange brow marks."],
  ["spitter", "Bulbous toxic yellow-green alien slug-turret creature with swollen translucent acid sack on its back, puckered spitting snout dripping lime slime."],
  ["buffer_fly", "Chubby buzzing violet-iridescent alien mosquito fly with tattered translucent wings, glowing cyan healing/buff aura orb held underneath thorax."],
  ["tree", "Whimsical gnarled alien forest tree with dark bark, twisty roots, sparse teal-olive canopy leaves, subtly grumpy tiny hollow knot-eyes."],
  ["bruiser", "Thick muscular slate-grey fleshy alien ogre brute with oversized knuckle-dragging forearms, cracked bony shoulder plates, dumb scowling underbite."],
  ["pursuer", "Eerie sleek pale-violet alien mantis stalker with long needle-sharp scythe forelimbs, piercing crimson visor eyes, predatory sleek posture."],
  ["fin", "Fast streamlined shark-finned abyssal swamp crawler lunging low, dark petrol-blue scaly dorsal fin with glowing jagged teeth."],
  ["loot_alien", "Quirky plump golden-amber shimmering alien treasure bug carrying a bulging sack of glowing lime crystals, panicked goofy eyes, tiny fast feet."],
  ["summoner", "Hooded floating alien hive-shaman wrapped in fungal ivory ribs and purple tendrils, cradling a cracked glowing green egg cocoon."],
  ["horned_tank", "Massive quadrupedal fortress-crab alien tank with spiked thick charcoal basalt shell, twin curled ramming horns, glowing magma seams."],
  ["tentacle_lurker", "Slimy abyssal deep-purple squid-horror bursting from a wet collar of writhing suction-cup tentacles, single giant staring yellow abyssal eye."],
  ["bomber", "Unstable bloated rust-red volatile tick alien with swollen glowing orange magma-bomb abdomen leaking sparks and smoke wisps."],
].map(([id, desc]) => ({
  id: `enemy_${id}`,
  rawId: id,
  category: "enemies",
  driveFolder: "enemies",
  atlas: "enemies_bosses",
  type: "single",
  frames: [`enemy_${id}`],
  background: "transparent",
  aspect_ratio: "1:1",
  image_size: "2K",
  prompt: `${STYLE_LOCK} Subject: Top-down indie roguelike enemy "${id}" — ${desc} ${SINGLE_RULES}`,
}));

const meleeWeapons = [
  ["fist", "Chunky brass-knuckled bruised leather fighting fist gauntlet / boxing knuckle wrap pointing right."],
  ["knife", "Compact gritty steel combat dagger with dark leather-wrapped grip, blood-nicked blade edge, brass crossguard."],
  ["stick", "Gnarled sturdy sharpened wooden tree-branch cudgel stick with tiny mossy leaf twig and cracked bark."],
  ["wrench", "Heavy greasy steel mechanic pipe wrench with worn red enamel handle and thick notched adjustable jaw."],
  ["screwdriver", "Chunky industrial yellow-and-black ribbed-handle flathead screwdriver with long sharp steel shaft."],
  ["scissors", "Oversized dark-steel tailor/surgical shears scissors open slightly at a snappy cutting angle, crimson finger rings."],
  ["ghost_flint", "Mystical ethereal spectral flint-stone ritual blade glowing pale cyan-ectoplasm with floating wispy spirit smoke."],
  ["ghost_axe", "Spectral translucent seafoam-cyan double-edged executioner battle axe bound to a shadowy bone haft with ghostly wisps."],
  ["torch", "Rough pitch-soaked wooden dungeon torch wrapped in charred rag with roaring warm amber-orange flame at the right tip."],
  ["spiky_shield", "Thick battered iron buckler shield bristling with heavy riveted steel spikes facing right, dark wood rim."],
  ["lightning_shiv", "Jagged sleek cyber-iron shiv dagger crackling with bright electric-blue lightning arcs around the twin conductive blades."],
  ["circular_saw", "Brutal handheld industrial buzz-saw blade weapon with spinning notched crimson-stained steel teeth and bolted yellow guard."],
  ["sword", "Classic chunky fantasy steel broadsword with notched weathered blade edge, dark iron crossguard, leather pommel."],
  ["hammer", "Massive heavy forged iron war-hammer sledge with studded rectangular crushing head and riveted oak handle."],
].map(([id, desc]) => ({
  id: `wpn_${id}`,
  rawId: id,
  weaponKind: "melee",
  category: "weapons",
  driveFolder: "weapons",
  atlas: "weapons_items",
  type: "weapon",
  frames: [`wpn_${id}`],
  background: "transparent",
  aspect_ratio: "1:1",
  image_size: "2K",
  prompt: `${STYLE_LOCK} Subject: Melee game weapon "${id}" — ${desc} ${WEAPON_RULES}`,
}));

const rangedWeapons = [
  ["pistol", "Chunky classic steel semi-auto pistol with worn matte charcoal slide and brown checkered wood grip."],
  ["smg", "Compact boxy submachine gun with perforated barrel shroud, extended curved black magazine, gritty welded metal finish."],
  ["shotgun", "Heavy pump-action combat trench shotgun with wooden pump grip, thick wide steel barrel, brass shell port."],
  ["double_barrel", "Sawed-off classic side-by-side double-barrel shotgun with worn walnut stock and twin fat dark-steel bores."],
  ["revolver", "Oversized gritty six-shooter iron cowboy revolver with gleaming brass cylinder chambers and carved wooden grip."],
  ["laser_gun", "Retro-industrial sci-fi plasma laser pistol with coiled copper capacitors, glowing neon cyan energy core, chunky emitter nozzle."],
  ["shredder", "Heavy industrial scrap-launcher cannon firing sawblade disks, bulky riveted gunmetal barrel with hazard yellow stripes."],
  ["rocket_launcher", "Thick olive-drab military bazooka rocket tube with steel flared exhaust, iron sight, crimson warhead peeking from the right muzzle."],
  ["minigun", "Massive six-barrel rotary gatling minigun with heavy ammo feed chute, chunky bolted housing, darkened gunmetal barrels."],
  ["slingshot", "Sturdy forked wooden slingshot aimed right with taut tan rubber bands stretched around a smooth dark pebble pouch."],
  ["crossbow", "Compact tactical medieval oak-and-iron crossbow with curved steel prod arms and loaded bolted arrow tip pointing right."],
  ["shuriken", "Sharp gleaming four-point steel ninja throwing star shuriken with dark wrapped center hole and glint highlight."],
  ["wand", "Crooked dark-wood arcane wizard wand inlaid with twisted gold wire and a glowing bright magenta-violet crystal tip."],
  ["taser", "Chunky yellow-and-black tactical electric stun gun taser with twin forward prongs crackling with tiny cyan-white sparks."],
  ["ghost_scepter", "Eerie floating ghostly bone scepter staff crowned with a glowing spectral teal spirit lantern skull."],
  ["medical_gun", "Clean-yet-gritty white-and-crimson sci-fi medic dart pistol with glowing lime-green healing syringe canister mounted on top."],
].map(([id, desc]) => ({
  id: `wpn_${id}`,
  rawId: id,
  weaponKind: "ranged",
  category: "weapons",
  driveFolder: "weapons",
  atlas: "weapons_items",
  type: "weapon",
  frames: [`wpn_${id}`],
  background: "transparent",
  aspect_ratio: "1:1",
  image_size: "2K",
  prompt: `${STYLE_LOCK} Subject: Ranged game weapon "${id}" — ${desc} ${WEAPON_RULES}`,
}));

const cosmetics = [
  ["sunglasses", "Sleek dark-tinted thick-framed retro cool sunglasses slightly tilted with crisp diagonal white lens reflection."],
  ["glasses", "Round antique brass-wire intellectual eyeglasses with clean translucent pale-blue tinted lenses."],
  ["headphones", "Bulky cushioned dark-slate retro studio over-ear headphones with small orange trim rings."],
  ["bandana", "Folded rugged crimson-red fabric headband bandana tied with trailing knotted tails on the left."],
  ["steel_helmet", "Battered dome-shaped riveted dark steel medieval/combat pot helmet with minor battle dents."],
  ["royal_crown", "Chunky ornate burnished gold king crown inlaid with small glowing ruby and emerald cabochon gems."],
  ["demon_horns", "Pair of symmetrical curved dark charcoal-crimson ribbed devil horns spaced wide to sit on top of a round head."],
  ["angel_halo", "Luminous floating golden celestial ring halo glowing gently with subtle crisp inner sparkle."],
  ["wizard_hat", "Classic crooked tall dark-indigo stitched witch/wizard pointed hat with tattered brim and gold star buckle."],
  ["hard_hat", "Sturdy scratched construction safety yellow plastic hard hat with center ridge and subtle dirt scuffs."],
  ["eyepatch", "Gritty dark black leather pirate eyepatch with thin diagonal elastic head strap curving outward."],
  ["beanie", "Cozy knit olive-charcoal ribbed fisherman wool beanie cap with folded cuff and tiny loose stitch."],
  ["gentle_mustache", "Extravagant curled handlebar dark-espresso gentleman mustache symmetrical and crisp."],
  ["battle_scar", "Diagonal jagged red-pink stitched roguelike facial battle scar strip with two tiny dark surgical staples."],
  ["vampire_teeth", "Small grinning pair of sharp glossy ivory vampire fangs framed inside a dark red stylized lip smirk."],
  ["clown_nose", "Glossy squeaky bright-crimson round rubber clown nose ball with crisp white curved shine highlight."],
  ["gas_mask", "Gritty apocalyptic olive-rubber respirator gas mask with twin round amber glass goggles and ribbed filter canister."],
  ["alien_eyes", "Eerie pair of oversized glossy almond pitch-black alien eyes with tiny glowing lime pinhole reflections."],
  ["laser_visor", "Sleek futuristic metallic sci-fi visor wraparound shades glowing with intense electric-red horizontal optic slit."],
  ["abyssal_tentacles", "Cluster of writhing dark-violet suction-cupped deep-sea eldritch tentacles fanning symmetrically like a back mantle."],
  ["evil_eye", "Mystical glowing cursed amber-and-crimson third eye emblem slit surrounded by smoky purple ink lashes."],
  ["bow_tie", "Dapper slightly crumpled crimson-velvet formal tuxedo bow tie with crisp fabric folds."],
  ["face_bandage", "Crossed beige medical adhesive bandage patch strip with subtle stitching and tiny frayed edge."],
  ["chameleon_cloak", "Shimmering mottled emerald-to-teal scaly camouflage hooded cape mantle draped open like a collar."],
  ["demon_tail", "Curved glossy crimson-obsidian spiked devil tail arching upward ending in a sharp spade barb."],
  ["cyberball", "Floating tiny spherical sci-fi surveillance drone orb with steel seams and glowing cyan optic eye."],
  ["fairy_pet", "Tiny cute glowing winged emerald-gold forest fairy sprite companion floating with sparkling dust motes."],
  ["baby_elephant", "Adorable chunky miniature slate-blue baby elephant pet companion with big floppy ears and curled trunk."],
  ["pirate_hat", "Weathered dark charcoal tricorne captain pirate hat with frayed gold trim and tiny cracked bone skull badge."],
  ["chef_hat", "Puffy tall slightly creased off-white linen baker/chef toque hat with clean crisp shadow folds."],
  ["spiky_collar", "Heavy black studded leather punk collar ring lined with gleaming conical silver steel spikes."],
  ["cursed_aura_crown", "Jagged floating crown of shattered obsidian shards crackling with abyssal violet-purple corruption flames."],
].map(([id, desc]) => ({
  id: `cos_${id}`,
  rawId: id,
  category: "cosmetics",
  driveFolder: "cosmetics",
  atlas: "cosmetics_arena",
  type: "cosmetic",
  frames: [`cos_${id}`],
  background: "transparent",
  aspect_ratio: "1:1",
  image_size: "2K",
  prompt: `${STYLE_LOCK} Subject: Wearable cosmetic overlay "${id}" — ${desc} ${COSMETIC_RULES}`,
}));

const items = [
  ["fertilizer", "Torn burlap garden sack overflowing with rich dark compost soil and small green sprout icon on front."],
  ["piggy_bank", "Cracked glossy pastel-pink ceramic piggy bank coin jar with brass coin sticking out of the top slot."],
  ["coupon", "Slightly crumpled parchment store discount coupon ticket with dashed scissors cut border and crimson % seal stamp (no readable text)."],
  ["bag", "Plump tied brown canvas adventurer loot coin sack bulging with gleaming golden coins peeking out."],
  ["metal_detector", "Compact rugged handheld treasure metal detector wand with glowing green search coil and coiled cable."],
  ["recycling_machine", "Chunky riveted teal-and-steel compact mechanical recycler hopper box with curved crank and shiny gears."],
  ["tractor", "Cute chunky miniature weathered red farm tractor toy vehicle with big knobby black rubber tires and little smokestack."],
  ["lemonade", "Chilled glass tumbler of sunny bright-yellow lemonade filled with ice cubes, lemon slice wheel, and striped straw."],
  ["weird_food", "Suspiciously tasty dark-comedy purple-and-lime alien gelatin casserole meatloaf blob garnished with tiny eyeballs."],
  ["coffee", "Steaming chipped ceramic diner coffee mug filled with dark espresso brown brew and curled rising aroma wisps."],
  ["plant", "Healthy potted terracotta clay flower pot holding a lush glowing emerald leafy healing fern plant."],
  ["metal_plate", "Heavy bolted scratched steel armor breastplate chest sheet with rivets and diagonal metallic glint."],
  ["bloody_hand", "Eerie severed zombie-pale outstretched cartoon hand lightly splattered with crimson ink streaks (stylized roguelike, not gory realism)."],
  ["med_turret", "Compact white-and-red tripod automated healing turret dispenser with glowing green cross canister dome."],
  ["tardigrade", "Plump quirky microscopic translucent aqua-blue waterbear tardigrade critter with eight cute stubby clawed legs."],
  ["scared_sausage", "Wide-eyed terrified sweating pink bratwurst sausage link holding little cartoon flames around its casing."],
  ["snake", "Coiled mischievous mossy-emerald cartoon viper snake with flickering forked tongue and yellow slit eyes."],
  ["ricochet", "Gleaming brass bullet slug bouncing dynamically off a tilted steel bumper plate leaving bright curved yellow spark trail."],
  ["giant_belt", "Oversized thick cracked leather titan championship belt with huge hammered bronze skull buckle."],
  ["dynamite", "Tied bundle of three classic crimson-red wax dynamite sticks strapped with black tape and sparking lit fuse."],
  ["plastic_explosive", "Chunky gray brick pack of tactical plastic explosive C4 strapped with copper wires, duct tape, and blinking red LED."],
  ["spicy_sauce", "Small glass bottle of fiery crimson-orange hot chili sauce with blazing red pepper emblem and cork cap."],
  ["mouse", "Tiny scruffy slate-grey alley mouse nibbling a wedge of glowing pale yellow cheese, pink ears and curled tail."],
  ["lens", "Thick sparkling circular glass magnifying monocle lens mounted in polished brass rim with light refraction sheen."],
  ["hunting_trophy", "Rustic wooden wall-mount plaque holding a proud little severed alien beetle horned skull trophy."],
  ["extra_tree", "Compact sprouting alien miniature sapling tree with glowing mossy emerald leaves and curled roots ball."],
  ["turret", "Rugged olive-steel tripod sentry auto-turret gun with boxy ammo drum and glowing amber sensor eye."],
  ["incendiary_turret", "Chunky rust-red armored flamethrower sentry tripod turret with pressurized fuel tank and glowing orange nozzle."],
  ["laser_turret", "Sleek dark-slate tripod beam turret crowned with a glowing cobalt-cyan focusing crystal emitter lens."],
  ["landmine", "Low round heavy iron proximity pressure landmine disc with yellow hazard stripes and glowing red center blinking button."],
  ["pocket_factory", "Miniature whimsical brass-and-iron steampunk factory box with twin smoking chimneys and turning gear wheels."],
  ["improved_tools", "Crisp crossed steel precision calipers wrench and glowing blue oiled tuning gear emblem tied with red cloth."],
  ["lumberjack_shirt", "Folded rugged crimson-and-black buffalo plaid flannel lumberjack button shirt with sturdy stitched collar."],
  ["fish_hook", "Gleaming curved forged iron barbed fishing hook dangling from a short knotted braided rope loop."],
  ["black_flag", "Tattered ragged obsidian-black pirate skull flag banner mounted on a bent dark wooden mast pole."],
  ["cursed_pearl", "Lustrous dark violet-black abyssal cursed sea pearl orb swirling with ominous glowing purple-magenta smoke."],
  ["deep_pearl", "Radiant iridescent teal-indigo ocean pearl gleaming softly inside a cracked dark barnacle oyster half-shell."],
  ["starfish", "Chunky vibrant coral-orange five-armed lumpy ocean starfish with tiny crisp white textured bumps."],
  ["treasure_map", "Unrolled aged sepia parchment treasure map scroll marked with dotted trail lines and bold crimson X (no readable text)."],
  ["spyglass", "Collapsible polished brass pirate nautical spyglass telescope with worn dark leather middle grip."],
  ["sunken_anchor", "Heavy barnacle-encrusted rusted iron ship anchor wrapped with thick soggy frayed hemp rope."],
].map(([id, desc]) => ({
  id: `item_${id}`,
  rawId: id,
  category: "items",
  driveFolder: "items",
  atlas: "weapons_items",
  type: "single",
  frames: [`item_${id}`],
  background: "transparent",
  aspect_ratio: "1:1",
  image_size: "2K",
  prompt: `${STYLE_LOCK} Subject: Passive upgrade item icon "${id}" — ${desc} ${SINGLE_RULES}`,
}));

const props = [
  {
    id: "prop_ground_tile",
    rawId: "ground_tile",
    category: "arena",
    driveFolder: "arena",
    atlas: "cosmetics_arena",
    type: "tile_opaque",
    frames: ["prop_ground_tile"],
    background: "opaque",
    aspect_ratio: "1:1",
    image_size: "2K",
    prompt: `${STYLE_LOCK} Subject: Seamless top-down 2D game arena ground floor texture tile — dark alien soil (#2a2528 to #36302d) with subtle hand-painted cracks, muted earthy umber grit, tiny scattered dull pebbles, faint olive dust patches, and uniform low-contrast lighting so characters and projectiles pop sharply on top. Strictly tileable edge-to-edge on all four sides (top matches bottom, left matches right), completely flat orthogonal top-down perspective, NO thick outer border, NO vignette, NO focal object, NO text.`,
  },
  {
    id: "prop_wall_tile",
    rawId: "wall_tile",
    category: "arena",
    driveFolder: "arena",
    atlas: "cosmetics_arena",
    type: "tile_opaque",
    frames: ["prop_wall_tile"],
    background: "opaque",
    aspect_ratio: "1:1",
    image_size: "2K",
    prompt: `${STYLE_LOCK} Subject: Seamless top-down 2D game arena perimeter wall border texture tile — heavy riveted dark-slate alien rock and battered iron barrier blocks with jagged chiselled seams, subtle moss stains, muted crimson-rust rivets, crisp painted bevel highlights. Strictly tileable edge-to-edge, orthogonal top-down view, opaque solid fill, NO bright distracting neon, NO text.`,
  },
  {
    id: "prop_cursed_tree",
    rawId: "cursed_tree",
    category: "arena",
    driveFolder: "arena",
    atlas: "cosmetics_arena",
    type: "single",
    frames: ["prop_cursed_tree"],
    background: "transparent",
    aspect_ratio: "1:1",
    image_size: "2K",
    prompt: `${STYLE_LOCK} Subject: Destructible cursed abyssal alien tree prop — twisted dark charcoal-violet bark trunk bursting with glowing amethyst-purple crystal leaves and eerie hanging cyan tendrils, grumpy glowing slit eyes inside trunk hollow. ${SINGLE_RULES}`,
  },
  {
    id: "prop_material_green",
    rawId: "material_green",
    category: "arena",
    driveFolder: "arena",
    atlas: "cosmetics_arena",
    type: "single",
    frames: ["prop_material_green"],
    background: "transparent",
    aspect_ratio: "1:1",
    image_size: "2K",
    prompt: `${STYLE_LOCK} Subject: Bright glowing collectible alien XP crystal shard gem — faceted vivid toxic lime-green mineral crystal chunk with crisp emerald shadows and glossy bright specular glint so it pops vividly against dark soil. ${SINGLE_RULES}`,
  },
  {
    id: "prop_material_cursed",
    rawId: "material_cursed",
    category: "arena",
    driveFolder: "arena",
    atlas: "cosmetics_arena",
    type: "single",
    frames: ["prop_material_cursed"],
    background: "transparent",
    aspect_ratio: "1:1",
    image_size: "2K",
    prompt: `${STYLE_LOCK} Subject: Rare cursed collectible abyssal material crystal — faceted radiant violet-magenta obsidian shard humming with bright cyan-purple inner core glow and tiny energy spark rim. ${SINGLE_RULES}`,
  },
  {
    id: "prop_fruit_consumable",
    rawId: "fruit_consumable",
    category: "arena",
    driveFolder: "arena",
    atlas: "cosmetics_arena",
    type: "single",
    frames: ["prop_fruit_consumable"],
    background: "transparent",
    aspect_ratio: "1:1",
    image_size: "2K",
    prompt: `${STYLE_LOCK} Subject: Juicy collectible healing consumable fruit — plump glossy ruby-red alien apple-berry pear with vibrant lime leaf sprout and shiny white highlight bubble. ${SINGLE_RULES}`,
  },
  {
    id: "prop_loot_crate",
    rawId: "loot_crate",
    category: "arena",
    driveFolder: "arena",
    atlas: "cosmetics_arena",
    type: "single",
    frames: ["prop_loot_crate"],
    background: "transparent",
    aspect_ratio: "1:1",
    image_size: "2K",
    prompt: `${STYLE_LOCK} Subject: Exciting collectible roguelike wooden supply loot crate chest reinforced with chunky brass corner brackets, thick dark iron latch, faint glowing golden seam light peeking slightly beneath lid. ${SINGLE_RULES}`,
  },
  {
    id: "prop_turret_entity",
    rawId: "turret_entity",
    category: "arena",
    driveFolder: "arena",
    atlas: "cosmetics_arena",
    type: "single",
    frames: ["prop_turret_entity"],
    background: "transparent",
    aspect_ratio: "1:1",
    image_size: "2K",
    prompt: `${STYLE_LOCK} Subject: Deployed in-world top-down sentry auto-turret entity — rugged bolted olive-steel rotating gun pod mounted on compact splayed iron tripod legs, muzzle pointing right, tiny glowing amber optic sensor. ${SINGLE_RULES}`,
  },
  {
    id: "prop_landmine_entity",
    rawId: "landmine_entity",
    category: "arena",
    driveFolder: "arena",
    atlas: "cosmetics_arena",
    type: "single",
    frames: ["prop_landmine_entity"],
    background: "transparent",
    aspect_ratio: "1:1",
    image_size: "2K",
    prompt: `${STYLE_LOCK} Subject: Armed deployed top-down proximity landmine entity — flat squat round charcoal-steel disc mine with worn yellow-black hazard ring notches and bright glowing crimson center warning LED beacon. ${SINGLE_RULES}`,
  },
];

const keyArt = [
  {
    id: "title_keyart",
    rawId: "title_keyart",
    category: "keyart",
    driveFolder: "style-bible",
    atlas: null,
    type: "keyart",
    frames: [],
    background: "opaque",
    aspect_ratio: "16:9",
    image_size: "2K",
    prompt: `${STYLE_LOCK} Dramatic 16:9 widescreen hero key art illustration for "Brotato HD Remastered". Center-left foreground: the iconic grumpy determined round potato warrior wearing cool dark sunglasses and a tiny crimson bandana, dual-wielding a blazing chunky steel shotgun and crackling lightning shiv, dodging sideways amidst flying brass shell casings and toxic lime-green crystal drops. Surrounding background and right side: an overwhelming chaotic horde of grinning purple-and-olive alien monsters, bloated bombers, and colossal abyssal deep-sea kraken tentacles emerging from moody indigo-violet fog on a scarred dusty alien arena crater. Dramatic rim lighting, explosive amber-orange muzzle flare, vivid toxic green XP shard sparkles, deep charcoal-slate atmospheric depth, space along upper-left edge suitable for a clean game title logo overlay. Strictly NO text, NO letters, NO logo, NO watermarks, NO UI frames.`,
  },
];

const assets = [
  ...characters,
  ...elites,
  ...bosses,
  ...enemies,
  ...meleeWeapons,
  ...rangedWeapons,
  ...cosmetics,
  ...items,
  ...props,
  ...keyArt,
];

// Assert exact canonical counts
const checks = {
  characters: characters.length === 15,
  elites: elites.length === 4,
  bossSheets: bosses.length === 4,
  enemies: enemies.length === 14,
  meleeWeapons: meleeWeapons.length === 14,
  rangedWeapons: rangedWeapons.length === 16,
  cosmetics: cosmetics.length === 32,
  items: items.length === 41,
  props: props.length === 9,
  keyArt: keyArt.length === 1,
};
for (const [k, ok] of Object.entries(checks)) {
  if (!ok) {
    throw new Error(`Count mismatch for ${k}`);
  }
}

const uniqueIds = new Set(assets.map((a) => a.id));
if (uniqueIds.size !== assets.length) {
  throw new Error("Duplicate asset IDs detected!");
}

const manifest = {
  project: "Brotato HD Remastered",
  version: "1.0.0",
  model: "gemini-nano-banana-3",
  styleAnchor: "masters/style-bible/brotato_style_anchor.png",
  musicModel: "lyria-4",
  counts: {
    characters: characters.length,
    elites: elites.length,
    bossSheets: bosses.length,
    enemies: enemies.length,
    weapons: meleeWeapons.length + rangedWeapons.length,
    cosmetics: cosmetics.length,
    items: items.length,
    props: props.length,
    keyArt: keyArt.length,
    totalAssets: assets.length,
  },
  musicTracks: [
    {
      id: "bgm_menu_shop",
      targetSeconds: 60,
      bpm: 110,
      prompt:
        "Instrumental only, no vocals, no singing, no speech. Quirky dark-comedy indie roguelike shop and menu groove at 110 BPM in D minor. Punchy muted bassline, cheeky dry snare and hi-hat shuffle, crunchy low-gain electric guitar rhythm chords, playful analog synth plucks and subtle eerie organ pads. Clean cohesive game loop feel, warm gritty indie production, 48kHz stereo, starts promptly and resolves cleanly into a loopable ending bar.",
    },
    {
      id: "bgm_combat",
      targetSeconds: 90,
      bpm: 138,
      prompt:
        "Instrumental only, no vocals, no singing, no speech. Driving high-energy dark-synth and distorted electric guitar arena combat loop at 138 BPM in E minor for a top-down indie bullet-heaven shooter. Tight relentless drum kit with punchy kick, crisp gritty bass synth arpeggio, aggressive palm-muted rock guitar riffs, urgent catchy minor-key lead melody. High clarity mix without mud, loop-friendly steady intensity, 48kHz stereo.",
    },
    {
      id: "bgm_boss",
      targetSeconds: 90,
      bpm: 148,
      prompt:
        "Original instrumental game soundtrack, zero vocals, no singing, no spoken words. Chaotic dark-comedy alien hive boss battle music at 148 BPM in F-sharp Phrygian mode. Heavy stomping acoustic-industrial drum kit with metallic anvil clangs and taiko-like low toms, squelchy acid modular bassline, distorted fuzz baritone guitar stabs, eerie erratic theremin-style analog lead synth weaving tense boss tension, dramatic brassy sawtooth swells. Completely original indie roguelike composition, crisp punchy mix, steady looping energy, 48kHz stereo.",
    },
  ],
  assets,
};

writeFileSync(
  resolve(SCRIPTS_DIR, "asset-manifest.json"),
  JSON.stringify(manifest, null, 2)
);

// Export flow-mcp compatible manifest (GTAI-1/flow-mcp batch prompt schema)
const flowMcpManifest = {
  schema: "flow-mcp/v1",
  project: "brotato-hd-remastered",
  style_reference: "masters/style-bible/brotato_style_anchor.png",
  defaults: {
    model: "gemini-nano-banana-3",
    mime_type: "image/png",
    aspect_ratio: "1:1",
    image_size: "2K",
    background: "transparent",
  },
  jobs: assets.map((a) => ({
    job_id: a.id,
    group: a.category,
    output_path:
      a.type === "keyart"
        ? "public/assets/title_keyart.png"
        : `masters/${a.driveFolder}/${a.id}.png`,
    aspect_ratio: a.aspect_ratio,
    image_size: a.image_size,
    background: a.background,
    references: ["masters/style-bible/brotato_style_anchor.png"],
    prompt: a.prompt,
  })),
  audio_jobs: manifest.musicTracks.map((t) => ({
    job_id: t.id,
    model: "lyria-4",
    output_path: `masters/music/${t.id}.mp3`,
    target_seconds: t.targetSeconds,
    bpm: t.bpm,
    prompt: t.prompt,
  })),
};

writeFileSync(
  resolve(SCRIPTS_DIR, "flow-mcp-manifest.json"),
  JSON.stringify(flowMcpManifest, null, 2)
);

console.log("Manifests generated:", JSON.stringify(manifest.counts));
