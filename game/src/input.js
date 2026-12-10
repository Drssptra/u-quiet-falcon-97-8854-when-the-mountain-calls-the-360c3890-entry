// input.js — keyboard turns only: arrows, WASD and vi keys move; 1-4 (or
// F/G/R/T) pick an encounter choice; E eats, N new seed, R retry, . waits.
const MOVES = {
  arrowup: [0, -1], w: [0, -1], k: [0, -1],
  arrowdown: [0, 1], s: [0, 1], j: [0, 1],
  arrowleft: [-1, 0], a: [-1, 0], h: [-1, 0],
  arrowright: [1, 0], d: [1, 0], l: [1, 0],
  y: [-1, -1], u: [1, -1], b: [-1, 1], n2: [1, 1],
};
export function attachInput(handlers) {
  addEventListener("keydown", ev => {
    const key = ev.key.toLowerCase();
    if (MOVES[key] && key !== "n") { ev.preventDefault(); handlers.move(...MOVES[key]); return; }
    if (["1", "2", "3", "4"].includes(key)) { handlers.choice(Number(key)); return; }
    if (key === "f") handlers.choice(1);
    else if (key === "g") handlers.choice(2);
    else if (key === "t") handlers.choice(4);
    else if (key === "e") handlers.eat();
    else if (key === ".") handlers.wait();
    else if (key === "n") handlers.newSeed();
    else if (key === "r") handlers.retryOrRetreat();
  });
}
