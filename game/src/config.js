// config.js — shared constants and the run log helper. No game logic lives here.
export const MAP_W = 40;
export const MAP_H = 21;
export const TITLE = "WHEN THE MOUNTAIN CALLS";
export const SUBTITLE = "The ASCII Roguelike · nine regions · one quest · the way back is not the way in";
export const CREDITS = "All art: original ASCII drawn in code — no external art, no libraries.";
export function addLog(state, text, kind = "") {
  state.log.unshift({ text, kind, turn: state.turn });
  if (state.log.length > 7) state.log.length = 7;
}
export const QUESTS = [
  { id: "relic", verb: "Recover the Sun Relic", object: "Sun Relic", glyph: "◆",
    clue: "TRUE CLUE: three cairns lean east — the Relic sleeps in Region 9, past ice, dark and curse-mist.",
    done: "Relic in your pack. The pass knows. Get home west." },
  { id: "curse", verb: "Break the Summit Curse", object: "Curse Shrine", glyph: "Ψ",
    clue: "TRUE CLUE: bells ring uphill at dusk — the Curse Shrine stands in Region 9; only a ward lets you touch it.",
    done: "The curse breaks like ice on a lake. Get home west." },
  { id: "beast", verb: "Drive out the Summit Beast", object: "Summit Beast", glyph: "B",
    clue: "TRUE CLUE: claw marks score every east-facing stone — the Beast lairs in Region 9 and fears lantern-light.",
    done: "The Beast flees over the far ridge. Get home west." },
];
export const GEAR = {
  rope:     { glyph: "⌒", name: "Rope",     use: "cross chasms, trip beasts, climb rockfall" },
  crampons: { glyph: "≋", name: "Crampons", use: "walk ice, kick from a sure stance" },
  lantern:  { glyph: "☼", name: "Lantern",  use: "see the Sunless Cut, blind shades" },
  ward:     { glyph: "✚", name: "Ward",     use: "pass curse-mist, touch the shrine" },
};
