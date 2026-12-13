// cards.js — every card in Glimmerdeep Delve, as data.
// A card is { id, name, cost, target, rarity, text, ...effects, up }.
// Effects are read by combat.js: damage, block, draw, energy, strength,
// vulnerable, weak, heal, loseHp, hits (repeat the damage), ignoreBlock,
// exhaust (goes to the exhaust pile instead of discard).
// `up` holds the upgraded values; an upgraded card uses them in place.
'use strict';

const CARDS = [
  { id: 'shard-cut', name: 'Shard Cut', cost: 1, target: 'enemy', rarity: 'common',
    text: 'Deal 6 damage.', damage: 6, up: { damage: 9 } },
  { id: 'stone-guard', name: 'Stone Guard', cost: 1, target: 'self', rarity: 'common',
    text: 'Gain 5 Block.', block: 5, up: { block: 8 } },
  { id: 'crystal-bolt', name: 'Crystal Bolt', cost: 1, target: 'enemy', rarity: 'common',
    text: 'Deal 7 damage.', damage: 7, up: { damage: 10 } },
  { id: 'swift-step', name: 'Swift Step', cost: 0, target: 'self', rarity: 'common',
    text: 'Draw 1 card. Gain 2 Block.', draw: 1, block: 2, up: { draw: 2, block: 2 } },
  { id: 'deep-breath', name: 'Deep Breath', cost: 0, target: 'self', rarity: 'common',
    text: 'Gain 3 Block. Draw 1 card.', block: 3, draw: 1, up: { block: 5, draw: 1 } },
  { id: 'ember-lash', name: 'Ember Lash', cost: 1, target: 'enemy', rarity: 'common',
    text: 'Deal 5 damage. Apply 1 Vulnerable.', damage: 5, vulnerable: 1, up: { damage: 8, vulnerable: 1 } },
  { id: 'wild-swing', name: 'Wild Swing', cost: 2, target: 'all', rarity: 'common',
    text: 'Deal 9 damage to ALL enemies.', damage: 9, up: { damage: 12 } },
  { id: 'kindle', name: 'Kindle', cost: 1, target: 'self', rarity: 'uncommon',
    text: 'Gain 1 Energy. Draw 1 card.', energy: 1, draw: 1, up: { energy: 1, draw: 2 } },
  { id: 'leech-bite', name: 'Leech Bite', cost: 1, target: 'enemy', rarity: 'uncommon',
    text: 'Deal 4 damage. Heal 4 HP.', damage: 4, heal: 4, up: { damage: 6, heal: 6 } },
  { id: 'focus', name: 'Focus', cost: 1, target: 'self', rarity: 'uncommon',
    text: 'Gain 2 Strength.', strength: 2, up: { strength: 3 } },
  { id: 'pierce', name: 'Pierce', cost: 1, target: 'enemy', rarity: 'uncommon',
    text: 'Deal 8 damage. Ignores Block.', damage: 8, ignoreBlock: true, up: { damage: 11, ignoreBlock: true } },
  { id: 'aegis-ward', name: 'Aegis Ward', cost: 1, target: 'self', rarity: 'uncommon',
    text: 'Gain 7 Block. Draw 1 card.', block: 7, draw: 1, up: { block: 10, draw: 1 } },
  { id: 'spore-cloud', name: 'Spore Cloud', cost: 1, target: 'all', rarity: 'uncommon',
    text: 'Apply 2 Weak to ALL enemies.', weak: 2, up: { weak: 3 } },
  { id: 'shatter', name: 'Shatter', cost: 2, target: 'enemy', rarity: 'uncommon',
    text: 'Deal 12 damage. Apply 2 Vulnerable.', damage: 12, vulnerable: 2, up: { damage: 16, vulnerable: 2 } },
  { id: 'overcharge', name: 'Overcharge', cost: 2, target: 'enemy', rarity: 'rare',
    text: 'Deal 10 damage. Gain 1 Energy.', damage: 10, energy: 1, up: { damage: 14, energy: 1 } },
  { id: 'second-wind', name: 'Second Wind', cost: 0, target: 'self', rarity: 'rare',
    text: 'Draw 2 cards. Exhaust.', draw: 2, exhaust: true, up: { draw: 3, exhaust: true } },
  { id: 'blood-pact', name: 'Blood Pact', cost: 0, target: 'self', rarity: 'rare',
    text: 'Lose 3 HP. Gain 2 Energy. Draw 1 card.', loseHp: 3, energy: 2, draw: 1, up: { loseHp: 2, energy: 2, draw: 1 } },
  { id: 'echo-strike', name: 'Echo Strike', cost: 1, target: 'enemy', rarity: 'rare',
    text: 'Deal 4 damage twice.', damage: 4, hits: 2, up: { damage: 6, hits: 2 } },
];

const CARD_BY_ID = {};
for (const c of CARDS) CARD_BY_ID[c.id] = c;

// A fresh card instance as it lives in a deck (upgraded flag included).
function makeCard(id, upgraded) {
  return { id, upgraded: !!upgraded };
}

// The effective numbers of a card instance (upgraded values replace base ones).
function cardStats(inst) {
  const def = CARD_BY_ID[inst.id];
  const out = Object.assign({}, def);
  if (inst.upgraded && def.up) Object.assign(out, def.up);
  return out;
}

// The starter deck: 10 cards a new delver carries into the Hollow.
function starterDeck() {
  return [
    makeCard('shard-cut'), makeCard('shard-cut'), makeCard('shard-cut'), makeCard('shard-cut'),
    makeCard('stone-guard'), makeCard('stone-guard'), makeCard('stone-guard'),
    makeCard('crystal-bolt'), makeCard('swift-step'), makeCard('deep-breath'),
  ];
}

// Roll a 3-card reward: rare 10%, uncommon 35%, common 55% (elite/boss raise rare).
function rollReward(rng, rareBoost) {
  const out = [];
  for (let i = 0; i < 3; i++) {
    const r = rng.next();
    const rareP = 0.10 + (rareBoost || 0);
    const pool = r < rareP
      ? CARDS.filter((c) => c.rarity === 'rare')
      : r < rareP + 0.35
        ? CARDS.filter((c) => c.rarity === 'uncommon')
        : CARDS.filter((c) => c.rarity === 'common');
    let pick = rng.pick(pool);
    // Avoid offering the same card twice in one reward.
    let guard = 0;
    while (out.some((c) => c.id === pick.id) && guard++ < 8) pick = rng.pick(pool);
    out.push(makeCard(pick.id));
  }
  return out;
}
