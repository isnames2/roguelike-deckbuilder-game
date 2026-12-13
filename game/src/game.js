// game.js — the game itself: state machine, input, and the main loop.
// Screens: title, map, battle, reward, rest, shop, victory, defeat.
// A run holds the player, the map, the deck and the stats; the screens above
// read it. `?shot=title|map|battle|victory&seed=N` jumps straight to a
// screen for screenshots, with a fixed seed so the layout is repeatable.
'use strict';

function newPlayer() {
  return {
    hp: 60, maxHp: 60, gold: 40,
    block: 0, strength: 0, weak: 0, vulnerable: 0,
  };
}

function newRun(seed) {
  const rng = makeRng(seed);
  const run = {
    rng,
    seed,
    player: newPlayer(),
    deck: starterDeck(),
    map: makeMap(rng),
    battle: null,
    rest: null,
    shop: null,
    audio: makeAudio(),
    stats: { floors: 0, battlesWon: 0, cardsPlayed: 0, goldEarned: 0, cardsDrafted: 0 },
  };
  return run;
}

function makeGame(canvas) {
  const ctx = canvas.getContext('2d');
  const game = {
    canvas, ctx,
    screen: 'title',
    run: null,
    ui: { hot: [] },
    lastTs: 0,
  };

  game.startRun = function (seed) {
    game.run = newRun(seed == null ? randomSeed() : seed);
    game.screen = 'map';
    game.run.audio.ensure();
  };

  game.enterNode = function (node) {
    const run = game.run;
    mapEnter(run.map, node);
    node.cleared = true;
    run.stats.floors++;
    const audio = run.audio;
    if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
      const group = pickGroup(run.rng, node.floor, node.type);
      run.battle = makeBattle(run, group, node.type);
      game.screen = 'battle';
      audio.ensure();
    } else if (node.type === 'rest') {
      run.rest = { mode: 'choose', choices: [] };
      game.screen = 'rest';
      audio.heal();
    } else if (node.type === 'treasure') {
      const gold = run.rng.int(30, 50);
      run.player.gold += gold;
      run.stats.goldEarned += gold;
      audio.coin();
      game.screen = 'map';
      run.map.current.cleared = true;
      game.flashNote = 'Found ' + gold + ' gold in a crystal cache!';
      setTimeout(() => { game.flashNote = null; }, 1800);
    } else if (node.type === 'shop') {
      const items = rollReward(run.rng, 0.05).map((card) => ({
        card,
        price: cardStats(card).rarity === 'rare' ? 90 : cardStats(card).rarity === 'uncommon' ? 60 : 40,
        sold: false,
      }));
      run.shop = { items, removed: false };
      game.screen = 'shop';
      audio.coin();
    }
  };

  game.afterBattle = function () {
    const battle = game.run.battle;
    if (battle.kind === 'boss') {
      game.screen = 'victory';
      return;
    }
    game.screen = 'reward';
  };

  game.finishReward = function (pickedIndex) {
    const battle = game.run.battle;
    if (pickedIndex >= 0) {
      game.run.deck.push(battle.reward.cards[pickedIndex]);
      game.run.stats.cardsDrafted++;
      game.run.audio.coin();
    }
    game.run.stats.battlesWon++;
    game.run.battle = null;
    game.screen = 'map';
  };

  game.restHeal = function () {
    const p = game.run.player;
    p.hp = Math.min(p.maxHp, p.hp + 18);
    game.run.audio.heal();
    game.screen = 'map';
  };

  game.restUpgradePick = function () {
    const deck = game.run.deck;
    const pool = deck.slice();
    const choices = [];
    for (let i = 0; i < 3 && pool.length > 0; i++) {
      const idx = game.run.rng.int(0, pool.length - 1);
      choices.push(pool.splice(idx, 1)[0]);
    }
    game.run.rest = { mode: 'upgrade-pick', choices };
  };

  game.restUpgrade = function (index) {
    const inst = game.run.rest.choices[index];
    if (!inst) return;
    inst.upgraded = true;
    game.run.audio.playCard();
    game.screen = 'map';
  };

  game.shopBuy = function (index) {
    const shop = game.run.shop;
    const item = shop.items[index];
    if (!item || item.sold) return;
    if (game.run.player.gold < item.price) return;
    game.run.player.gold -= item.price;
    game.run.deck.push(item.card);
    game.run.stats.cardsDrafted++;
    item.sold = true;
    game.run.audio.coin();
  };

  game.shopRemove = function () {
    const shop = game.run.shop;
    if (shop.removed || game.run.player.gold < 50) return;
    // Remove the weakest card: a basic Strike first, else the cheapest.
    const deck = game.run.deck;
    let idx = deck.findIndex((c) => c.id === 'shard-cut' && !c.upgraded);
    if (idx < 0) idx = deck.findIndex((c) => c.id === 'stone-guard' && !c.upgraded);
    if (idx < 0) idx = 0;
    deck.splice(idx, 1);
    game.run.player.gold -= 50;
    shop.removed = true;
    game.run.audio.click();
  };

  // --- input ---

  function canvasPos(ev) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (ev.clientX - rect.left) * scaleX,
      y: (ev.clientY - rect.top) * scaleY,
    };
  }

  game.handleClick = function (ev) {
    const p = canvasPos(ev);
    const hot = game.ui.hot;
    for (let i = hot.length - 1; i >= 0; i--) {
      const z = hot[i];
      if (p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h) {
        game.handleAction(z);
        return;
      }
    }
    // Clicking empty space in battle cancels the selected card.
    if (game.screen === 'battle' && game.run.battle) game.run.battle.selected = -1;
  };

  game.handleAction = function (z) {
    const run = game.run;
    const audio = run ? run.audio : null;
    if (audio) audio.ensure();
    switch (game.screen) {
      case 'title':
        if (z.action === 'Begin the Delve') {
          if (audio) audio.click();
          game.startRun();
        }
        break;
      case 'map':
        if (z.action === 'map-node') {
          if (audio) audio.click();
          game.enterNode(z.node);
        }
        break;
      case 'battle': {
        const battle = run.battle;
        if (!battle || battle.over) break;
        if (z.action === 'End Turn (E)') {
          endTurn(run, battle);
          if (battle.over && !battle.won) game.screen = 'defeat';
        } else if (z.action === 'card') {
          const inst = battle.deck.hand[z.index];
          if (!inst) break;
          const stats = cardStats(inst);
          if (battle.selected === z.index) {
            // Clicking the selected card again plays it (self / all cards).
            if (stats.target !== 'enemy') playCard(run, battle, z.index, -1);
            else battle.selected = -1;
          } else if (stats.target === 'enemy') {
            battle.selected = z.index;
            if (audio) audio.click();
          } else {
            playCard(run, battle, z.index, -1);
          }
          if (battle.over && battle.won) game.afterBattle();
          else if (battle.over) game.screen = 'defeat';
        } else if (z.action === 'enemy') {
          if (battle.selected >= 0) {
            playCard(run, battle, battle.selected, z.index);
            if (battle.over && battle.won) game.afterBattle();
            else if (battle.over) game.screen = 'defeat';
          }
        }
        break;
      }
      case 'reward':
        if (z.action === 'reward-card') {
          game.finishReward(z.index);
        } else if (z.action === 'Skip') {
          game.finishReward(-1);
        } else if (z.action === 'Claim the Crown') {
          game.screen = 'victory';
        }
        break;
      case 'rest':
        if (z.action === 'Heal 18 HP') game.restHeal();
        else if (z.action === 'Upgrade a Card') game.restUpgradePick();
        else if (z.action === 'rest-upgrade') game.restUpgrade(z.index);
        else if (z.action === 'Move On') game.screen = 'map';
        break;
      case 'shop':
        if (z.action === 'shop-card') game.shopBuy(z.index);
        else if (z.action === 'Remove a Card (50g)') game.shopRemove();
        else if (z.action === 'Leave') game.screen = 'map';
        break;
      case 'victory':
      case 'defeat':
        if (z.action === 'Delve Again' || z.action === 'Try Again') game.startRun();
        break;
      default:
        break;
    }
  };

  game.handleKey = function (ev) {
    const run = game.run;
    if (!run) return;
    const audio = run.audio;
    if (ev.key === 'm' || ev.key === 'M') {
      audio.muted = !audio.muted;
      return;
    }
    if (game.screen === 'title' && (ev.key === 'Enter' || ev.key === ' ')) {
      game.startRun();
      return;
    }
    if (game.screen !== 'battle' || !run.battle || run.battle.over) return;
    const battle = run.battle;
    if (ev.key === 'e' || ev.key === 'E' || ev.key === ' ') {
      endTurn(run, battle);
      if (battle.over && !battle.won) game.screen = 'defeat';
      return;
    }
    const n = parseInt(ev.key, 10);
    if (n >= 1 && n <= battle.deck.hand.length) {
      const idx = n - 1;
      const stats = cardStats(battle.deck.hand[idx]);
      if (stats.target === 'enemy') {
        playCard(run, battle, idx, 0);
      } else {
        playCard(run, battle, idx, -1);
      }
      if (battle.over && battle.won) game.afterBattle();
      else if (battle.over) game.screen = 'defeat';
    }
  };

  // --- main loop ---

  game.tick = function (ts) {
    const dt = Math.min(0.05, (ts - game.lastTs) / 1000 || 0.016);
    game.lastTs = ts;
    if (game.run && game.run.battle) {
      for (const e of game.run.battle.enemies) {
        if (e.flash > 0) e.flash = Math.max(0, e.flash - dt);
      }
    }
    drawFrame(ctx, game);
    if (game.flashNote) {
      ctx.fillStyle = 'rgba(13,10,26,0.85)';
      rr(ctx, W / 2 - 220, H - 60, 440, 36, 18);
      ctx.fill();
      centerText(ctx, game.flashNote, W / 2, H - 41, 15, PALETTE.gold, 'bold');
    }
    requestAnimationFrame(game.tick);
  };

  // --- demo hooks for screenshots (?shot=...&seed=...) ---

  game.applyShot = function () {
    const params = new URLSearchParams(window.location.search);
    const shot = params.get('shot');
    const seed = parseInt(params.get('seed') || '20261213', 10);
    if (!shot) return;
    if (shot === 'title') {
      game.screen = 'title';
      return;
    }
    game.startRun(seed);
    if (shot === 'map') {
      game.screen = 'map';
      return;
    }
    if (shot === 'battle' || shot === 'boss') {
      const node = shot === 'boss'
        ? { floor: 8, col: 1, type: 'boss', cleared: false, next: [] }
        : game.run.map.floors[0][0];
      game.enterNode(node);
      // Liven the board: play two cards so the log, discard and board read played.
      const battle = game.run.battle;
      if (battle) {
        const hand = battle.deck.hand;
        for (let i = hand.length - 1; i >= 0 && battle.energy >= 1; i--) {
          const stats = cardStats(hand[i]);
          if (stats.id === 'stone-guard' || stats.id === 'shard-cut') {
            playCard(game.run, battle, i, 0);
            if (battle.over) break;
          }
        }
        if (battle.enemies[0]) battle.enemies[0].hp = Math.max(1, Math.floor(battle.enemies[0].maxHp * 0.45));
      }
      return;
    }
    if (shot === 'victory') {
      game.run.stats = { floors: 9, battlesWon: 11, cardsPlayed: 87, goldEarned: 214, cardsDrafted: 9 };
      game.screen = 'victory';
    }
  };

  canvas.addEventListener('click', game.handleClick);
  window.addEventListener('keydown', game.handleKey);
  game.applyShot();
  requestAnimationFrame(game.tick);
  return game;
}
