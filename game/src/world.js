// world.js — generates the seeded pass: nine connected regions, gear placed
// before the hazard it gates, enemies with names, and the return-trip changes.
import { MAP_W, MAP_H, QUESTS } from "./config.js";

export const REGION_DEFS = [
  { name: "Trailhead Pines",    biome: "pines",   gate: null,       gear: null,       note: "Cairns lean east. The clue is true." },
  { name: "Rope Bridge Gully",  biome: "gully",   gate: null,       gear: "rope",     note: "A dropped Rope coils by the scree." },
  { name: "Whiteout Shelf",     biome: "snow",    gate: null,       gear: "crampons", note: "Crampons, left by someone wise." },
  { name: "The Frozen Tarn",    biome: "ice",     gate: "crampons", gear: null,       note: "ICE GATE: bare boots slide. Crampons bite." },
  { name: "Lantern Hollow",     biome: "hollow",  gate: null,       gear: "lantern",  note: "A Lantern still burns, somehow." },
  { name: "The Sunless Cut",    biome: "dark",    gate: "lantern",  gear: null,       note: "DARK + CHASM: Lantern to see, Rope to cross." },
  { name: "The Wardstones",     biome: "stones",  gate: null,       gear: "ward",     note: "A Ward hangs from the tallest stone." },
  { name: "The Howling Stair",  biome: "stair",   gate: "ward",     gear: null,       note: "CURSE-MIST GATE: unwarded skin blisters." },
  { name: "Summit Shrine",      biome: "summit",  gate: null,       gear: null,       note: "The quest ends here. The way home won't." },
];
const FOES = [
  { kind: "wolf",  glyph: "w", name: "Pass Wolf",    hp: 7,  dmg: 2, trick: "rope",     trickText: "Rope-trip it into the scree" },
  { kind: "goat",  glyph: "g", name: "Crag Goat",    hp: 9,  dmg: 3, trick: "crampons", trickText: "Crampon-kick from a sure stance" },
  { kind: "shade", glyph: "s", name: "Cut Shade",    hp: 8,  dmg: 3, trick: "lantern",  trickText: "Lantern-flare: shades hate light" },
  { kind: "wraith",glyph: "W", name: "Mist Wraith",  hp: 11, dmg: 4, trick: "ward",     trickText: "Raise the Ward: it recoils" },
  { kind: "lynx",  glyph: "l", name: "Snow Lynx",    hp: 6,  dmg: 2, trick: "rope",     trickText: "Rope-snare its pounce" },
];
export function foeForRegion(rng, regionIndex) {
  const pool = regionIndex < 2 ? [FOES[0], FOES[4]]
    : regionIndex < 4 ? [FOES[0], FOES[1], FOES[4]]
    : regionIndex < 6 ? [FOES[1], FOES[2], FOES[0]]
    : [FOES[3], FOES[2], FOES[1]];
  const base = rng.pick(pool);
  return { ...base, maxHp: base.hp, hp: base.hp, intent: "stalk", distracted: 0, stunned: 0, x: 0, y: 0 };
}

function blankGrid(rng, biome) {
  const deco = { pines: "♣", gully: "%", snow: "·", ice: "·", hollow: "♣", dark: " ", stones: "▲", stair: "^", summit: "^" }[biome];
  const g = [];
  for (let y = 0; y < MAP_H; y++) {
    const row = [];
    for (let x = 0; x < MAP_W; x++) {
      if (x === 0 || x === MAP_W - 1 || y === 0 || y === MAP_H - 1) row.push(rng.chance(0.72) ? "^" : "#");
      else if (rng.chance(0.16)) row.push(rng.chance(0.6) ? "^" : "#");
      else if (rng.chance(0.2)) row.push(deco);
      else row.push(".");
    }
    g.push(row);
  }
  return g;
}

export function makeRegion(rng, index, quest) {
  const def = REGION_DEFS[index];
  const grid = blankGrid(rng, def.biome);
  // Carve a winding east-west path so the pass is always connected.
  let y = Math.floor(MAP_H / 2);
  const pathY = [];
  for (let x = 0; x < MAP_W; x++) {
    y = Math.max(3, Math.min(MAP_H - 4, y + rng.int(-1, 1)));
    pathY.push(y);
    for (let dy = -1; dy <= 1; dy++) grid[y + dy][x] = ".";
  }
  const midY = pathY[Math.floor(MAP_W / 2)];
  grid[pathY[0]][0] = "<";            // west exit (home / previous region)
  grid[pathY[MAP_W - 1]][MAP_W - 1] = ">"; // east exit (next region)
  // Hazard gates: a full-height band you must have the gear for.
  const band = (x, ch) => { for (let yy = 1; yy < MAP_H - 1; yy++) grid[yy][x] = ch; };
  if (index === 3) { band(24, "~"); band(25, "~"); }                    // ice
  if (index === 5) { band(18, ":"); band(19, ":");                     // chasm (rope)
    for (let yy = 1; yy < MAP_H - 1; yy++) for (let xx = 26; xx < 34; xx++)
      if (grid[yy][xx] === ".") grid[yy][xx] = "░"; }                  // dark floor (lantern)
  if (index === 7) { band(22, "§"); band(23, "§"); }                    // curse-mist
  if (index === 1) for (let i = 0; i < 26; i++) grid[rng.int(2, MAP_H - 3)][rng.int(8, 32)] = "%";
  const items = [];
  if (def.gear) items.push({ kind: "gear", gear: def.gear, x: 12, y: pathY[12] - 1 });
  if (index > 0 && rng.chance(0.8)) items.push({ kind: "ration", x: rng.int(6, 34), y: pathY[20] + 1 });
  if (index === 8) items.push({ kind: "quest", x: 33, y: pathY[33], glyph: quest.glyph, name: quest.object });
  const enemies = [];
  const count = index === 0 ? 1 : 2 + (index > 4 ? 1 : 0);
  for (let i = 0; i < count; i++) {
    const e = foeForRegion(rng, index);
    e.x = rng.int(16, 36); e.y = Math.max(2, Math.min(MAP_H - 3, pathY[e.x] + rng.pick([-2, 2, 3])));
    enemies.push(e);
  }
  if (index === 8 && quest.id === "beast") {
    enemies.push({ kind: "beast", glyph: "B", name: "SUMMIT BEAST", hp: 18, maxHp: 18, dmg: 4,
      trick: "lantern", trickText: "Lantern-flare into its eyes", intent: "lunge", distracted: 0, stunned: 0, x: 33, y: pathY[33] });
  }
  return { index, ...def, grid, pathY, midY, items, enemies, visited: false, changed: false };
}

export function makeWorld(rng, seed) {
  const quest = QUESTS[seed % QUESTS.length];
  const regions = REGION_DEFS.map((_, i) => makeRegion(rng, i, quest));
  return { quest, regions };
}

// The pass changes on the way back: rockfall on the path, storm, new foes,
// a blocked east exit (you are going west anyway — that is the point).
export function transformForReturn(state, rng) {
  for (const r of state.regions) {
    r.changed = true;
    for (let x = 6; x < MAP_W - 6; x += rng.int(4, 7)) {
      const y = r.pathY[x];
      r.grid[y - 1][x] = "R"; r.grid[y][x] = "R"; // rockfall: gap remains at y+1
    }
    r.grid[r.pathY[MAP_W - 1]][MAP_W - 1] = "#"; // east way sealed behind you
    const wolf = { kind: "wolf", glyph: "w", name: "Storm Wolf", hp: 8, maxHp: 8, dmg: 3,
      trick: "rope", trickText: "Rope-trip it into the scree", intent: "lunge", distracted: 0, stunned: 0,
      x: rng.int(10, 30), y: 0 };
    wolf.y = Math.max(2, Math.min(MAP_H - 3, r.pathY[wolf.x] - 2));
    r.enemies.push(wolf);
    r.note = "CHANGED: rockfall (R), storm wolves, east sealed. West. Home.";
  }
}
