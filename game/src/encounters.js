// encounters.js — the ordinary-encounter tactical choice. Enemy intent is
// telegraphed BEFORE you choose; every option trades something real.
import { addLog, GEAR } from "./config.js";

export const INTENTS = {
  stalk:  { label: "STALKING — circles, no strike this turn", dmg: 0 },
  strike: { label: "WILL STRIKE — full damage if you stay", dmg: 1 },
  lunge:  { label: "WILL LUNGE — heavy hit, but leaves it open", dmg: 1.6 },
  guard:  { label: "GUARDING — your blows glance off", dmg: 0 },
  howl:   { label: "HOWLING — a packmate is coming", dmg: 0 },
};
export function rollIntent(state, foe) {
  const r = state.rng.next();
  foe.intent = foe.stunned > 0 ? "stalk"
    : r < 0.42 ? "strike" : r < 0.62 ? "lunge" : r < 0.8 ? "guard" : r < 0.9 ? "howl" : "stalk";
}
export function adjacentFoe(state) {
  const r = state.regions[state.region];
  return r.enemies.find(e => e.hp > 0 && Math.abs(e.x - state.px) + Math.abs(e.y - state.py) === 1) || null;
}
// The four choices, with live costs, exactly as the panel prints them.
export function choicesFor(state, foe) {
  const hasTrick = state.gear[foe.trick];
  return [
    { key: "1/F", name: "FIGHT", text: `deal 4–6, cost 2 stamina` +
      (foe.intent === "guard" ? " — GUARDED: only 1–2 lands" : foe.intent === "lunge" ? " — it lunges open: +2 damage" : " — you take its intent") },
    { key: "2/G", name: `GEAR: ${GEAR[foe.trick].name.toUpperCase()}`,
      text: hasTrick ? `${foe.trickText}: stun 2 turns, deal 3, take nothing` : `you lack the ${GEAR[foe.trick].name} — it was earlier in the pass` },
    { key: "3/R", name: "RETREAT TO CHOKE POINT", text: "step back west, +3 stamina, foe advances — lose ground, keep blood" },
    { key: "4/T", name: "THROW A RATION", text: state.rations > 0 ? `spend 1 of ${state.rations} rations: foe feeds 3 turns, walk past free` : "no rations left to throw" },
  ];
}
export function resolveChoice(state, foe, n) {
  const intent = INTENTS[foe.intent];
  const takeIntent = () => {
    const dmg = Math.round(foe.dmg * intent.dmg);
    if (dmg > 0) { state.hp -= dmg; addLog(state, `${foe.name} ${foe.intent}s for ${dmg}. HP ${Math.max(0, state.hp)}.`, "bad"); }
  };
  if (n === 1) {
    if (state.stamina < 2) { addLog(state, "Too winded to fight — retreat or throw food.", "bad"); return; }
    state.stamina -= 2;
    let dmg = state.rng.int(4, 6) + (foe.intent === "lunge" ? 2 : 0);
    if (foe.intent === "guard") dmg = state.rng.int(1, 2);
    foe.hp -= dmg;
    addLog(state, `You strike the ${foe.name} for ${dmg} (${Math.max(0, foe.hp)}/${foe.maxHp} HP).`, "good");
    if (foe.hp > 0) takeIntent();
  } else if (n === 2) {
    if (!state.gear[foe.trick]) { addLog(state, `No ${GEAR[foe.trick].name} in your pack. The ${foe.name} presses in.`, "bad"); takeIntent(); return; }
    foe.hp -= 3; foe.stunned = 2;
    addLog(state, `${foe.trickText}. ${foe.name} stunned 2 turns, -3 HP, you take nothing.`, "good");
  } else if (n === 3) {
    state.stamina = Math.min(10, state.stamina + 3);
    const r = state.regions[state.region];
    if (state.px > 1 && !"#^R".includes(r.grid[state.py][state.px - 1])) state.px -= 1;
    addLog(state, `You give ground to the choke point. +3 stamina; the ${foe.name} advances.`, "");
  } else if (n === 4) {
    if (state.rations < 1) { addLog(state, "Empty pack. Nothing to throw.", "bad"); takeIntent(); return; }
    state.rations -= 1; foe.distracted = 3;
    addLog(state, `Ration thrown. The ${foe.name} feeds for 3 turns — walk past, free.`, "good");
  }
  if (foe.hp <= 0) {
    state.kills += 1;
    addLog(state, `${foe.name} is down. The pass is quieter.`, "good");
    if (foe.kind === "beast") state.questDonePending = true;
  }
}
