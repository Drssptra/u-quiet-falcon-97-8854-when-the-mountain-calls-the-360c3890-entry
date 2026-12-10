// main.js — run state and turn loop: move, pick up gear, cross gates, finish
// the one quest in Region 9, then cross the changed pass home. Death ends it.
import { MAP_W, MAP_H, addLog, GEAR } from "./config.js";
import { makeRng, seedFromUrl } from "./random.js";
import { makeWorld, transformForReturn } from "./world.js";
import { adjacentFoe, resolveChoice, rollIntent } from "./encounters.js";
import { render } from "./render.js";
import { attachInput } from "./input.js";
import { applyShot } from "./shots.js";

const els = { map: document.getElementById("map"), head: document.getElementById("head"),
  panel: document.getElementById("panel"), foot: document.getElementById("foot"),
  status: document.getElementById("status") };
let state;

function newRun(seed) {
  const rng = makeRng(seed * 2654435761);
  const { quest, regions } = makeWorld(rng, seed);
  state = { seed, rng, quest, regions, region: 0, px: 2, py: regions[0].pathY[2],
    hp: 24, stamina: 10, rations: 4, kills: 0, turn: 0,
    gear: { rope: false, crampons: false, lantern: false, ward: false },
    questDone: false, returning: false, over: false, won: false,
    outcome: "", outcomeText: "", log: [], questDonePending: false };
  regions[0].visited = true;
  addLog(state, `Seed ${seed}: ${quest.verb}. Nine regions east, then home west.`, "good");
  addLog(state, quest.clue, "");
  addLog(state, "Gear found in the pass gates the danger ahead. Take it all.", "");
}
function enterRegion(index, x) {
  state.region = index;
  const r = state.regions[index];
  state.px = x; state.py = r.pathY[Math.min(MAP_W - 1, Math.max(0, x))];
  if (!r.visited) { r.visited = true; addLog(state, `Region ${index + 1}/9: ${r.name}. ${r.note}`, ""); }
}
function finishQuest(silent = false) {
  if (state.questDone) return;
  state.questDone = true; state.returning = true;
  transformForReturn(state, state.rng);
  if (!silent) {
    addLog(state, state.quest.done, "good");
    addLog(state, "THE PASS CHANGES: rockfall, storm wolves, east sealed behind you.", "bad");
  }
}
function die(cause) {
  state.over = true; state.won = false; state.outcome = "✚ DEATH";
  state.outcomeText = `${cause} in Region ${state.region + 1}/9 (${state.regions[state.region].name}). ` +
    `Quest ${state.questDone ? "was done — so close to home" : "unfinished"}. Death ends the run.`;
  addLog(state, "You fall. The mountain keeps its own. Run ended.", "bad");
}
function foeTurn() {
  const r = state.regions[state.region];
  for (const e of r.enemies) {
    if (e.hp <= 0) continue;
    if (e.stunned > 0) { e.stunned -= 1; rollIntent(state, e); continue; }
    if (e.distracted > 0) { e.distracted -= 1; continue; }
    const dist = Math.abs(e.x - state.px) + Math.abs(e.y - state.py);
    if (dist === 1) { /* its intent resolves when you choose; holding still invites it */ }
    else if (dist <= 9) {
      const dx = Math.sign(state.px - e.x), dy = Math.sign(state.py - e.y);
      const tries = Math.abs(state.px - e.x) > Math.abs(state.py - e.y) ? [[dx, 0], [0, dy]] : [[0, dy], [dx, 0]];
      for (const [mx, my] of tries) {
        const nx = e.x + mx, ny = e.y + my;
        if (nx > 0 && ny > 0 && nx < MAP_W - 1 && ny < MAP_H - 1 && !"#^R§:~".includes(r.grid[ny][nx]) &&
            !r.enemies.some(o => o !== e && o.hp > 0 && o.x === nx && o.y === ny) &&
            !(nx === state.px && ny === state.py)) { e.x = nx; e.y = ny; break; }
      }
    }
    rollIntent(state, e);
  }
}
function endTurn() {
  state.turn += 1;
  if (state.turn % 6 === 0) state.stamina = Math.min(10, state.stamina + 1);
  foeTurn();
  if (state.questDonePending) { state.questDonePending = false; finishQuest(); }
  if (state.hp <= 0 && !state.over) die("Slain");
  render(state, els);
}
function tryMove(dx, dy) {
  if (state.over) return;
  const r = state.regions[state.region];
  const nx = state.px + dx, ny = state.py + dy;
  // Region exits: walk off the west/east edge through < and >.
  if (nx < 0 || r.grid[state.py][state.px] === "<" && dx < 0) {
    if (state.region === 0) {
      if (state.returning && state.questDone) {
        state.over = true; state.won = true; state.outcome = "★ VICTORY";
        state.outcomeText = "Quest done, changed pass crossed, home by lantern-light. The mountain called; you answered and came back.";
        addLog(state, "Trailhead pines. Home. Run won.", "good"); render(state, els);
      } else addLog(state, "Home is behind you — the quest lies east. Not yet.", "");
      render(state, els); return;
    }
    enterRegion(state.region - 1, MAP_W - 2); endTurn(); return;
  }
  if (nx >= MAP_W || r.grid[state.py][state.px] === ">" && dx > 0) {
    if (state.region < 8) { enterRegion(state.region + 1, 1); endTurn(); }
    else addLog(state, "The far ridge. Your quest, then home west.", "");
    render(state, els); return;
  }
  if (ny < 0 || ny >= MAP_H) return;
  const foe = r.enemies.find(e => e.hp > 0 && e.x === nx && e.y === ny);
  if (foe) { addLog(state, `${foe.glyph} ${foe.name} blocks you — choose: [1] Fight [2] Gear [3] Retreat [4] Ration.`, "bad"); render(state, els); return; }
  const tile = r.grid[ny][nx];
  if ("#^".includes(tile)) { addLog(state, "Rock. The path winds — follow the open ground.", ""); render(state, els); return; }
  if (tile === "~" && !state.gear.crampons) { state.hp -= 2; addLog(state, "ICE without Crampons: you slide and crack a rib. -2 HP. Crampons are in Region 3.", "bad"); endTurn(); return; }
  if (tile === ":" && !state.gear.rope) { addLog(state, "CHASM: no Rope, no crossing. Rope is in Region 2.", "bad"); render(state, els); return; }
  if (tile === "░" && !state.gear.lantern) { addLog(state, "Dark too thick to enter without the Lantern (Region 5).", "bad"); render(state, els); return; }
  if (tile === "§" && !state.gear.ward) { state.hp -= 3; addLog(state, "CURSE-MIST unwarded: skin blisters. -3 HP. The Ward is in Region 7.", "bad"); endTurn(); return; }
  if (tile === "R") {
    if (state.gear.rope) addLog(state, "Rockfall: Rope rigged, you climb through safely.", "good");
    else if (state.stamina >= 3) { state.stamina -= 3; addLog(state, "Rockfall: climbed bare-handed. -3 stamina.", ""); }
    else { addLog(state, "Rockfall and no stamina to climb. Wait or eat.", "bad"); render(state, els); return; }
  }
  if (tile === "%" && state.rng.chance(0.3)) { state.stamina = Math.max(0, state.stamina - 1); addLog(state, "Scree shifts underfoot. -1 stamina.", ""); }
  state.px = nx; state.py = ny;
  const idx = r.items.findIndex(i => i.x === nx && i.y === ny);
  if (idx >= 0) {
    const item = r.items[idx];
    if (item.kind === "gear") {
      state.gear[item.gear] = true; r.items.splice(idx, 1);
      addLog(state, `Picked up ${GEAR[item.gear].glyph} ${GEAR[item.gear].name}: ${GEAR[item.gear].use}.`, "good");
    } else if (item.kind === "ration") {
      state.rations += 1; r.items.splice(idx, 1);
      addLog(state, "Ration ◍ found. Throw it to a foe, or eat it (E) for +6 HP.", "good");
    } else if (item.kind === "quest" && state.quest.id !== "beast") {
      if (state.quest.id === "curse" && !state.gear.ward) addLog(state, "The shrine burns unwarded hands. Bring the Ward.", "bad");
      else { r.items.splice(idx, 1); finishQuest(); }
    }
  }
  endTurn();
}
attachInput({
  move: tryMove,
  choice(n) { const foe = adjacentFoe(state); if (foe && !state.over) { resolveChoice(state, foe, n); endTurn(); } },
  eat() { if (!state.over && state.rations > 0 && state.hp < 24) { state.rations -= 1; state.hp = Math.min(24, state.hp + 6); addLog(state, "Ration eaten. +6 HP.", "good"); endTurn(); } },
  wait() { if (!state.over) { state.stamina = Math.min(10, state.stamina + 2); addLog(state, "You breathe thin air. +2 stamina.", ""); endTurn(); } },
  newSeed() { const s = Math.floor(Math.random() * 100000); history.replaceState(null, "", `?seed=${s}`); newRun(s); render(state, els); },
  retryOrRetreat() {
    const foe = adjacentFoe(state);
    if (foe && !state.over) { resolveChoice(state, foe, 3); endTurn(); }
    else { newRun(state.seed); render(state, els); }
  },
});
newRun(seedFromUrl());
applyShot(state, new URLSearchParams(location.search).get("shot"), enterRegion, finishQuest);
render(state, els);
