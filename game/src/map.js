// map.js — the run's map: a branching road of rooms down into the Hollow.
// Floors 0..7 hold 2-3 rooms each; floor 8 is the boss. A room is one of:
//   battle (a fight), elite (a harder fight, better spoils),
//   rest (heal or upgrade a card), treasure (gold), shop (buy cards, remove one).
// Rooms connect only to the next floor's nearby columns, so the player picks
// a road one floor at a time.
'use strict';

const MAP_FLOORS = 9; // floors 0..7, then floor 8 = boss
const MAP_COLS = 3;

function makeMap(rng) {
  const floors = [];
  for (let f = 0; f < MAP_FLOORS - 1; f++) {
    const count = f === 0 ? 2 : rng.int(2, 3);
    const cols = [];
    // Spread the rooms across the columns, never two in the same column.
    const available = [0, 1, 2];
    for (let i = 0; i < count; i++) {
      const ci = rng.int(0, available.length - 1);
      cols.push(available.splice(ci, 1)[0]);
    }
    cols.sort((a, b) => a - b);
    const nodes = cols.map((col) => {
      let type = 'battle';
      const r = rng.next();
      if (f >= 2 && r < 0.14) type = 'elite';
      else if (r < 0.30) type = 'rest';
      else if (r < 0.44) type = 'treasure';
      else if (r < 0.56) type = 'shop';
      if (f === 0) type = 'battle'; // the first floor is always a fight
      return { floor: f, col, type, cleared: false, next: [] };
    });
    floors.push(nodes);
  }
  // The boss floor: a single room, the throne of the Hollow King.
  floors.push([{ floor: MAP_FLOORS - 1, col: 1, type: 'boss', cleared: false, next: [] }]);

  // Connect each room to the next floor's rooms in a nearby column.
  for (let f = 0; f < MAP_FLOORS - 1; f++) {
    for (const node of floors[f]) {
      for (const below of floors[f + 1]) {
        if (Math.abs(below.col - node.col) <= 1) node.next.push(below);
      }
      if (node.next.length === 0) node.next.push(floors[f + 1][0]);
    }
  }
  return { floors, floor: -1, current: null, available: floors[0].slice() };
}

// Move to a room: it becomes current, the next floor's linked rooms open up.
function mapEnter(map, node) {
  map.current = node;
  map.floor = node.floor;
  map.available = node.floor + 1 < MAP_FLOORS ? node.next.slice() : [];
  return node;
}

// The rooms the player may pick right now.
function mapAvailable(map) {
  return map.available;
}
