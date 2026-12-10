// shots.js — ?shot=cover|quest|return|end stages real game states for the
// dossier screenshots (same code paths a player reaches, posed mid-run).
import { addLog } from "./config.js";
import { rollIntent } from "./encounters.js";

export function applyShot(state, name, enterRegion, finishQuest) {
  if (!name) return;
  state.turn = 87;
  if (name === "cover") {
    // Mid-encounter on the Frozen Tarn: intent telegraphed, four real choices.
    state.gear.rope = true; state.gear.crampons = true;
    enterRegion(3, 23);
    const r = state.regions[3];
    state.py = r.pathY[23]; state.hp = 17; state.stamina = 7; state.rations = 3; state.kills = 2;
    const foe = r.enemies[0];
    Object.assign(foe, { kind: "goat", glyph: "g", name: "Crag Goat", hp: 9, maxHp: 9, dmg: 3,
      trick: "crampons", trickText: "Crampon-kick from a sure stance", x: 24, y: state.py, intent: "lunge" });
    r.enemies[1].x = 30; r.enemies[1].y = r.pathY[30] - 2;
    addLog(state, "Ice underfoot — Crampons bite, no slide.", "good");
    addLog(state, "Crag Goat paws the ice, head low. It WILL LUNGE.", "bad");
    addLog(state, "Region 4/9 The Frozen Tarn. Quest: east, always east.", "");
  } else if (name === "quest") {
    // At the curse-mist gate with full gear: quest, clue and gates legible.
    state.gear = { rope: true, crampons: true, lantern: true, ward: true };
    enterRegion(7, 20);
    const r = state.regions[7];
    state.py = r.pathY[20]; state.hp = 19; state.stamina = 8; state.rations = 2; state.kills = 5; state.turn = 164;
    r.enemies.forEach((e, i) => { e.x = 27 + i * 3; e.y = r.pathY[e.x] - 2; });
    addLog(state, "Ward warm against the curse-mist (§). It parts.", "good");
    addLog(state, "Lantern, Rope, Crampons, Ward — every gate has its key.", "");
    addLog(state, "Region 8/9 The Howling Stair. One region to the quest.", "");
  } else if (name === "return") {
    // Quest done; the pass has changed — rockfall, storm wolf, sealed east.
    state.gear = { rope: true, crampons: true, lantern: true, ward: true };
    finishQuest(true);
    enterRegion(4, 26);
    const r = state.regions[4];
    state.py = r.pathY[26]; state.hp = 13; state.stamina = 6; state.rations = 1; state.kills = 8; state.turn = 231;
    const wolf = r.enemies[r.enemies.length - 1];
    wolf.x = 25; wolf.y = state.py; wolf.intent = "strike";
    addLog(state, "ROCKFALL (R) blocks the old path — Rope or stamina to climb.", "bad");
    addLog(state, "Storm Wolf circles in the changed pass. East is sealed.", "bad");
    addLog(state, "RETURN: Region 5/9, heading west. Home is Region 1.", "");
  } else if (name === "end") {
    state.gear = { rope: true, crampons: true, lantern: true, ward: true };
    finishQuest(true);
    enterRegion(0, 3);
    state.py = state.regions[0].pathY[3];
    state.hp = 11; state.stamina = 4; state.rations = 1; state.kills = 9; state.turn = 268;
    state.over = true; state.won = true;
    state.outcome = "★ VICTORY";
    state.outcomeText = "Quest done, changed pass crossed, home by lantern-light. The mountain called; you answered and came back.";
    addLog(state, "Trailhead pines. Home. Run won in 268 turns.", "good");
  }
  const foe = state.regions[state.region].enemies.find(e => e.hp > 0);
  if (foe && name === "quest") rollIntent(state, foe);
}
