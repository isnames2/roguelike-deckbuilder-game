// combat.js — the battle state machine.
// One battle: the player draws 5 cards, spends 3 energy a turn, and the
// enemies show their intent before they act. Damage flows through Block,
// then Strength / Vulnerable / Weak modify it. A battle ends when every
// enemy is dead (reward) or the player's HP hits 0 (run over).
'use strict';

// Apply `amount` damage to a target that may hold Block. Returns damage dealt to HP.
function dealDamage(target, amount, ignoreBlock) {
  let left = amount;
  if (!ignoreBlock && target.block > 0) {
    const absorbed = Math.min(target.block, left);
    target.block -= absorbed;
    left -= absorbed;
  }
  target.hp = Math.max(0, target.hp - left);
  return left;
}

// Damage after attacker Strength, target Vulnerable and attacker Weak.
function scaledDamage(base, attacker, target) {
  let dmg = base + (attacker.strength || 0);
  if (attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (target.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

function makeBattle(run, enemyIds, kind) {
  const battle = {
    kind, // 'battle' | 'elite' | 'boss'
    enemies: enemyIds.map((id) => spawnEnemy(id, run.rng)),
    deck: makeDeck(run.deck, run.rng),
    energy: 3,
    maxEnergy: 3,
    turn: 1,
    selected: -1, // index of the selected hand card, -1 = none
    log: [],
    over: false,
    won: false,
    reward: null,
  };
  for (const e of battle.enemies) chooseIntent(e, run.rng);
  battle.deck.draw(5);
  battle.log.push('The battle begins. Draw 5 cards.');
  return battle;
}

// Play hand card `handIdx` on enemy `targetIdx` (-1 for self / all).
// Returns true when the card was played.
function playCard(run, battle, handIdx, targetIdx) {
  const inst = battle.deck.hand[handIdx];
  if (!inst || battle.over) return false;
  const stats = cardStats(inst);
  if (stats.cost > battle.energy) return false;
  const player = run.player;
  const alive = battle.enemies.filter((e) => e.hp > 0);
  let target = null;
  if (stats.target === 'enemy') {
    target = battle.enemies[targetIdx];
    if (!target || target.hp <= 0) target = alive[0];
    if (!target) return false;
  }

  battle.energy -= stats.cost;
  battle.deck.playFromHand(handIdx, !!stats.exhaust);
  battle.selected = -1;
  run.stats.cardsPlayed++;
  run.audio.playCard();

  if (stats.loseHp) {
    player.hp = Math.max(1, player.hp - stats.loseHp);
    battle.log.push(stats.name + ': the pact takes ' + stats.loseHp + ' HP.');
  }
  if (stats.energy) {
    battle.energy += stats.energy;
    battle.log.push(stats.name + ': +' + stats.energy + ' Energy.');
  }
  if (stats.strength) {
    player.strength += stats.strength;
    battle.log.push(stats.name + ': +' + stats.strength + ' Strength.');
  }
  if (stats.block) {
    player.block += stats.block;
    run.audio.block();
  }
  if (stats.draw) battle.deck.draw(stats.draw);
  if (stats.heal) {
    player.hp = Math.min(player.maxHp, player.hp + stats.heal);
    run.audio.heal();
  }
  if (stats.damage) {
    const hits = stats.hits || 1;
    const victims = stats.target === 'all' ? alive : [target];
    for (const v of victims) {
      for (let h = 0; h < hits; h++) {
        const dmg = scaledDamage(stats.damage, player, v);
        const dealt = dealDamage(v, dmg, !!stats.ignoreBlock);
        v.flash = 0.25;
        run.audio.hit();
        battle.log.push(stats.name + ' hits ' + v.name + ' for ' + dealt + '.');
        if (v.hp <= 0) {
          battle.log.push(v.name + ' falls!');
          run.audio.enemyDie();
        }
      }
    }
    if (stats.vulnerable) for (const v of victims) v.vulnerable += stats.vulnerable;
    if (stats.weak) for (const v of victims) v.weak += stats.weak;
  } else {
    if (stats.vulnerable) for (const v of alive) v.vulnerable += stats.vulnerable;
    if (stats.weak) for (const v of alive) v.weak += stats.weak;
  }

  // Did the player win?
  if (battle.enemies.every((e) => e.hp <= 0)) {
    battle.over = true;
    battle.won = true;
    battle.reward = buildReward(run, battle);
    run.audio.victory();
    battle.log.push('Victory!');
  }
  return true;
}

// End the player's turn: discard the hand, let the enemies act, start a new turn.
function endTurn(run, battle) {
  if (battle.over) return;
  battle.deck.discardHand();
  battle.log.push('— Turn ' + battle.turn + ' ends —');
  // Enemies act on their shown intent.
  for (const e of battle.enemies) {
    if (e.hp <= 0) continue;
    e.block = 0; // an enemy's Block expires as its turn starts
    const intent = e.intent;
    if (!intent) continue;
    const player = run.player;
    if (intent.kind === 'attack' || intent.kind === 'attackBlock') {
      const dmg = scaledDamage(intent.value, e, player);
      const dealt = dealDamage(player, dmg, false);
      run.audio.hit();
      battle.log.push(e.name + ' strikes for ' + dealt + '.');
      if (intent.block) e.block += intent.block;
    } else if (intent.kind === 'block') {
      e.block += intent.value;
      battle.log.push(e.name + ' raises ' + intent.value + ' Block.');
    } else if (intent.kind === 'buff') {
      e.strength += intent.value;
      battle.log.push(e.name + ' grows +' + intent.value + ' Strength.');
    } else if (intent.kind === 'weak') {
      player.weak += intent.value;
      battle.log.push(e.name + ' weakens you (' + intent.value + ').');
    } else if (intent.kind === 'vulnerable') {
      player.vulnerable += intent.value;
      battle.log.push(e.name + ' exposes you (' + intent.value + ' Vulnerable).');
    } else if (intent.kind === 'heal') {
      e.hp = Math.min(e.maxHp, e.hp + intent.value);
      if (intent.block) e.block += intent.block;
      battle.log.push(e.name + ' mends ' + intent.value + ' HP.');
    }
    if (intent.weak) player.weak += intent.weak;
    if (intent.vulnerable) player.vulnerable += intent.vulnerable;
  }
  if (run.player.hp <= 0) {
    battle.over = true;
    battle.won = false;
    run.audio.defeat();
    battle.log.push('You fall...');
    return;
  }
  // A new turn: Block fades, statuses tick down, energy refills, draw 5.
  battle.turn++;
  run.player.block = 0;
  if (run.player.weak > 0) run.player.weak--;
  if (run.player.vulnerable > 0) run.player.vulnerable--;
  for (const e of battle.enemies) {
    if (e.hp <= 0) continue;
    if (e.weak > 0) e.weak--;
    if (e.vulnerable > 0) e.vulnerable--;
    chooseIntent(e, run.rng);
  }
  battle.energy = battle.maxEnergy;
  battle.deck.draw(5);
  battle.log.push('Turn ' + battle.turn + ': draw 5, energy refills.');
}

// The spoils of a won battle: gold and a 3-card choice.
function buildReward(run, battle) {
  const elite = battle.kind === 'elite';
  const boss = battle.kind === 'boss';
  const gold = boss ? 0 : elite ? run.rng.int(30, 40) : run.rng.int(15, 25);
  run.player.gold += gold;
  return {
    gold,
    cards: boss ? [] : rollReward(run.rng, elite ? 0.10 : 0),
  };
}
