// enemies.js — the creatures of the Hollow: their stats, looks and intents.
// An intent is { kind, value, block } where kind is one of:
//   attack (deal value damage), block (gain value Block), buff (gain value Strength),
//   weak (apply value Weak to the player), vulnerable (apply value Vulnerable),
//   heal (recover value HP), attackBlock (deal value and gain block).
// Each enemy picks its next intent from its own pattern, so the player can plan.
'use strict';

const ENEMIES = {
  'shard-mite': {
    name: 'Shard Mite', maxHp: 16, color: '#e8b34b', shape: 'mite',
    intents: [
      { kind: 'attack', value: 5 },
      { kind: 'attack', value: 4, block: 4 },
      { kind: 'attack', value: 6 },
    ],
  },
  'gloom-bat': {
    name: 'Gloom Bat', maxHp: 22, color: '#8a7bd8', shape: 'bat',
    intents: [
      { kind: 'attack', value: 6 },
      { kind: 'attack', value: 3, weak: 1 },
      { kind: 'attack', value: 7 },
    ],
  },
  'sporecap': {
    name: 'Sporecap', maxHp: 26, color: '#7ec850', shape: 'cap',
    intents: [
      { kind: 'weak', value: 2 },
      { kind: 'attack', value: 5 },
      { kind: 'attack', value: 3, block: 8 },
    ],
  },
  'cave-wisp': {
    name: 'Cave Wisp', maxHp: 20, color: '#6fd3e7', shape: 'wisp',
    intents: [
      { kind: 'attack', value: 4 },
      { kind: 'vulnerable', value: 2 },
      { kind: 'attack', value: 6 },
    ],
  },
  'moss-troll': {
    name: 'Moss Troll', maxHp: 34, color: '#5da85d', shape: 'troll',
    intents: [
      { kind: 'attack', value: 8 },
      { kind: 'attack', value: 6, vulnerable: 1 },
      { kind: 'block', value: 10 },
    ],
  },
  'rust-golem': {
    name: 'Rust Golem', maxHp: 44, color: '#c46a3d', shape: 'golem', elite: true,
    intents: [
      { kind: 'attack', value: 10 },
      { kind: 'attack', value: 7, block: 6 },
      { kind: 'buff', value: 2 },
      { kind: 'attack', value: 12 },
    ],
  },
  'hollow-king': {
    name: 'The Hollow King', maxHp: 95, color: '#e7c65a', shape: 'king', boss: true,
    intents: [
      { kind: 'attack', value: 12 },
      { kind: 'attack', value: 8, weak: 1 },
      { kind: 'buff', value: 3 },
      { kind: 'attack', value: 16 },
      { kind: 'heal', value: 10, block: 8 },
    ],
  },
};

// A live enemy in a battle: hp, block, statuses and its current intent.
function spawnEnemy(id, rng) {
  const def = ENEMIES[id];
  return {
    id,
    name: def.name,
    color: def.color,
    shape: def.shape,
    maxHp: def.maxHp,
    hp: def.maxHp,
    block: 0,
    strength: 0,
    vulnerable: 0,
    weak: 0,
    intent: null,
    intentIndex: rng.int(0, def.intents.length - 1),
    flash: 0, // hit flash timer, for the renderer
  };
}

// Pick the enemy's next intent (advances through its pattern, shuffled by rng).
function chooseIntent(enemy, rng) {
  const def = ENEMIES[enemy.id];
  enemy.intent = def.intents[enemy.intentIndex % def.intents.length];
  enemy.intentIndex += rng.int(1, 2); // step 1 or 2, so patterns vary run to run
}

// Enemy groups by floor band: early floors are gentle, later floors bite.
function pickGroup(rng, floor, kind) {
  const early = [['shard-mite'], ['gloom-bat'], ['shard-mite', 'gloom-bat'], ['sporecap'], ['cave-wisp', 'shard-mite']];
  const mid = [['moss-troll'], ['gloom-bat', 'sporecap'], ['cave-wisp', 'gloom-bat'], ['sporecap', 'shard-mite'], ['moss-troll', 'cave-wisp']];
  const elite = [['rust-golem'], ['rust-golem', 'gloom-bat'], ['moss-troll', 'cave-wisp']];
  if (kind === 'boss') return ['hollow-king'];
  if (kind === 'elite') return rng.pick(elite);
  if (floor <= 2) return rng.pick(early);
  return rng.pick(mid);
}
