// render.js — draws the ASCII map, HUD, quest panel, encounter choices and
// log as DOM text. Colour supports reading; glyphs carry the meaning.
import { MAP_W, MAP_H, TITLE, SUBTITLE, CREDITS, GEAR } from "./config.js";
import { INTENTS, choicesFor, adjacentFoe } from "./encounters.js";

const TILE_CLASS = { "^": "peak", "#": "rock", ".": "floor", "♣": "pine", "%": "scree",
  "~": "ice", ":": "chasm", "░": "dark", "§": "curse", "R": "rockfall", "<": "exit", ">": "exit", "·": "snow" };
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const bar = (v, max, ch = "█") => ch.repeat(Math.max(0, Math.round(v / max * 12))).padEnd(12, "░");

function mapHtml(state) {
  const r = state.regions[state.region];
  const dark = r.biome === "dark" && !state.gear.lantern;
  let html = "";
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      if (dark && Math.abs(x - state.px) + Math.abs(y - state.py) > 4) { html += '<span class="void"> </span>'; continue; }
      if (x === state.px && y === state.py) { html += '<span class="player">@</span>'; continue; }
      const foe = r.enemies.find(e => e.hp > 0 && e.x === x && e.y === y);
      if (foe) { html += `<span class="foe${foe.stunned > 0 || foe.distracted > 0 ? " foe-off" : ""}">${foe.glyph}</span>`; continue; }
      const item = r.items.find(i => i.x === x && i.y === y);
      if (item) {
        const g = item.kind === "gear" ? GEAR[item.gear].glyph : item.kind === "quest" ? item.glyph : "◍";
        html += `<span class="${item.kind}">${g}</span>`; continue;
      }
      const ch = r.grid[y][x];
      html += `<span class="${TILE_CLASS[ch] || "floor"}">${esc(ch)}</span>`;
    }
    html += "\n";
  }
  return html;
}

export function render(state, els) {
  const r = state.regions[state.region];
  const foe = state.over ? null : adjacentFoe(state);
  els.map.innerHTML = mapHtml(state);
  const phase = state.over ? state.outcome : state.returning ? "◀ RETURN — THE PASS HAS CHANGED" : "▶ OUTBOUND — EAST TO REGION 9";
  els.head.innerHTML =
    `<div class="title">${TITLE}</div><div class="sub">${SUBTITLE}</div>` +
    `<div class="strip">SEED <b>${state.seed}</b> · REGION <b>${state.region + 1}/9 ${esc(r.name)}</b> · TURN <b>${state.turn}</b> · <b class="${state.returning ? "warn" : "ok"}">${phase}</b></div>`;
  const gearLine = Object.entries(GEAR).map(([k, g]) =>
    `<span class="${state.gear[k] ? "gear-on" : "gear-off"}">${g.glyph} ${g.name}${state.gear[k] ? " ✓" : " —"}</span>`).join("  ");
  let panel =
    `<div class="hud">HP <b>${Math.max(0, state.hp)}/24</b> <span class="hpbar">${bar(state.hp, 24)}</span>` +
    ` STAMINA <b>${state.stamina}/10</b> <span class="stbar">${bar(state.stamina, 10)}</span>` +
    ` RATIONS <b>◍×${state.rations}</b> KILLS <b>${state.kills}</b></div>` +
    `<div class="quest">QUEST (${state.quest.id}): <b>${state.quest.verb}</b>${state.questDone ? " — DONE ✓" : ""}<br>` +
    `<span class="clue">${state.quest.clue}</span><br><span class="note">${esc(r.note)}</span></div>` +
    `<div class="gear">GEAR GATES DANGER: ${gearLine}<br><span class="dim">ice needs Crampons · chasm Rope · dark Lantern · curse-mist Ward · rockfall Rope or stamina</span></div>`;
  if (state.over) {
    panel += `<div class="end ${state.won ? "won" : "lost"}">${state.won ? "★ RUN WON — HOME AGAIN ★" : "✚ RUN ENDED — THE MOUNTAIN KEEPS YOU ✚"}<br>` +
      `${esc(state.outcomeText)}<br>Seed ${state.seed} · Quest: ${state.quest.verb} · Turns ${state.turn} · Kills ${state.kills} · HP left ${Math.max(0, state.hp)}<br>` +
      `<b>Press N for a new seed · R to retry seed ${state.seed}</b></div>`;
  } else if (foe) {
    const choices = choicesFor(state, foe).map(c =>
      `<div class="choice"><b>[${c.key}] ${c.name}</b> — ${esc(c.text)}</div>`).join("");
    panel += `<div class="encounter"><div class="enc-head">⚔ ENCOUNTER: ${foe.glyph} ${esc(foe.name)} · HP ${foe.hp}/${foe.maxHp} · DMG ${foe.dmg}` +
      `${foe.stunned > 0 ? " · STUNNED" : ""}${foe.distracted > 0 ? " · FEEDING" : ""}</div>` +
      `<div class="intent">INTENT: ${INTENTS[foe.intent].label}</div>${choices}` +
      `<div class="dim">…or move away (arrows/WASD/vi) and let it follow. Every choice costs something.</div></div>`;
  } else {
    panel += `<div class="encounter calm"><div class="enc-head">No foe adjacent — the pass breathes.</div>` +
      `<div>Move <b>arrows / WASD / hjkl</b> · wait <b>.</b> · eat ration <b>E</b> (+6 HP) · new seed <b>N</b></div>` +
      `<div class="dim">Step beside a foe and its intent + 4 choices appear here. Exits: &lt; west · &gt; east.</div></div>`;
  }
  panel += `<div class="log">${state.log.slice(0, 4).map(l => `<div class="${l.kind}">t${l.turn} ${esc(l.text)}</div>`).join("")}</div>`;
  els.panel.innerHTML = panel;
  els.foot.innerHTML =
    `<span>@ you</span><span>w/g/s/W/l/B foes</span><span>^ peaks</span><span>~ ice</span><span>: chasm</span><span>░ dark</span>` +
    `<span>§ curse-mist</span><span>R rockfall</span><span>◍ ration</span><span>&lt; &gt; exits</span>` +
    `<span class="credits">${CREDITS}</span>`;
  els.status.textContent = `Region ${state.region + 1} of 9, ${r.name}. HP ${state.hp}. ${state.quest.verb}.`;
}
