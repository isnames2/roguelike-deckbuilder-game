// render.js — draws every screen of Glimmerdeep Delve on one canvas.
// Each draw function also records the clickable zones of that screen into
// game.ui.hot, so game.js can hit-test mouse clicks against the same rects.
'use strict';

const W = 1024;
const H = 640;

const PALETTE = {
  bg: '#141021', panel: '#241d3a', panel2: '#2e2450', line: '#4a3f7d',
  gold: '#e7c65a', cyan: '#6fd3e7', red: '#e05a4e', green: '#7ec850',
  text: '#f2ead8', dim: '#a89ec7', card: '#2b2350', cardEdge: '#6b5aa8',
  hp: '#d84a4a', block: '#5a9bd8', energy: '#e7c65a',
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align, weight) {
  ctx.fillStyle = color || PALETTE.text;
  ctx.font = (weight || '') + ' ' + size + 'px Georgia, "Times New Roman", serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function centerText(ctx, s, x, y, size, color, weight) {
  text(ctx, s, x, y, size, color, 'center', weight);
}

function button(ctx, hot, x, y, w, h, label, enabled, accent) {
  ctx.fillStyle = enabled ? (accent || PALETTE.panel2) : '#1a1530';
  rr(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = enabled ? PALETTE.line : '#332a55';
  ctx.lineWidth = 2;
  ctx.stroke();
  centerText(ctx, label, x + w / 2, y + h / 2 + 1, 17, enabled ? PALETTE.text : PALETTE.dim, 'bold');
  if (enabled) hot.push({ x, y, w, h, action: label });
  return { x, y, w, h };
}

function hpBar(ctx, x, y, w, hp, maxHp, block) {
  ctx.fillStyle = '#0d0a1a';
  rr(ctx, x, y, w, 18, 9);
  ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  ctx.fillStyle = PALETTE.hp;
  rr(ctx, x, y, Math.max(0, w * frac), 18, 9);
  ctx.fill();
  if (block > 0) {
    ctx.fillStyle = PALETTE.block;
    rr(ctx, x, y, Math.min(w, (block / maxHp) * w), 18, 9);
    ctx.fill();
  }
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 1;
  rr(ctx, x, y, w, 18, 9);
  ctx.stroke();
  centerText(ctx, hp + ' / ' + maxHp + (block > 0 ? '  +' + block + ' Block' : ''), x + w / 2, y + 10, 12, '#fff', 'bold');
}

// --- enemies: small original vector creatures, one shape each ---

function drawCreature(ctx, shape, cx, cy, s, color, flash) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = flash > 0 ? '#ffffff' : color;
  ctx.strokeStyle = flash > 0 ? '#ffffff' : color;
  ctx.lineWidth = 3;
  if (shape === 'mite') {
    ctx.beginPath(); ctx.arc(0, 0, s * 0.42, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.1 + i * s * 0.12);
      ctx.lineTo(-s * 0.7, -s * 0.25 + i * s * 0.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.3, -s * 0.1 + i * s * 0.12);
      ctx.lineTo(s * 0.7, -s * 0.25 + i * s * 0.2); ctx.stroke();
    }
  } else if (shape === 'bat') {
    ctx.beginPath(); ctx.moveTo(0, -s * 0.1);
    ctx.quadraticCurveTo(-s * 0.5, -s * 0.55, -s * 0.85, -s * 0.1);
    ctx.quadraticCurveTo(-s * 0.5, s * 0.05, -s * 0.35, s * 0.15);
    ctx.quadraticCurveTo(0, s * 0.05, 0, -s * 0.1);
    ctx.quadraticCurveTo(s * 0.35, s * 0.15, s * 0.5, s * 0.05);
    ctx.quadraticCurveTo(s * 0.85, -s * 0.1, s * 0.5, -s * 0.55);
    ctx.quadraticCurveTo(0, -s * 0.1, 0, -s * 0.1); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -s * 0.18, s * 0.2, 0, Math.PI * 2); ctx.fill();
  } else if (shape === 'cap') {
    ctx.beginPath(); ctx.arc(0, -s * 0.1, s * 0.45, Math.PI, 0); ctx.fill();
    ctx.fillRect(-s * 0.16, -s * 0.1, s * 0.32, s * 0.45);
  } else if (shape === 'wisp') {
    ctx.globalAlpha = 0.35;
    ctx.beginPath(); ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.beginPath(); ctx.arc(0, -s * 0.05, s * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-s * 0.12, s * 0.15);
    ctx.quadraticCurveTo(0, s * 0.5, s * 0.12, s * 0.15); ctx.fill();
  } else if (shape === 'troll') {
    rr(ctx, -s * 0.35, -s * 0.35, s * 0.7, s * 0.8, s * 0.15); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -s * 0.45, s * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-s * 0.55, -s * 0.2, s * 0.18, s * 0.55);
    ctx.fillRect(s * 0.37, -s * 0.2, s * 0.18, s * 0.55);
  } else if (shape === 'golem') {
    ctx.fillRect(-s * 0.35, -s * 0.5, s * 0.7, s * 0.5);
    ctx.fillRect(-s * 0.28, 0, s * 0.56, s * 0.5);
    ctx.fillRect(-s * 0.5, -s * 0.4, s * 0.16, s * 0.5);
    ctx.fillRect(s * 0.34, -s * 0.4, s * 0.16, s * 0.5);
  } else { // king
    ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.15);
    ctx.lineTo(-s * 0.3, -s * 0.55); ctx.lineTo(-s * 0.15, -s * 0.35);
    ctx.lineTo(0, -s * 0.6); ctx.lineTo(s * 0.15, -s * 0.35);
    ctx.lineTo(s * 0.3, -s * 0.55); ctx.lineTo(s * 0.3, -s * 0.15); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-s * 0.4, s * 0.45);
    ctx.lineTo(-s * 0.25, -s * 0.15); ctx.lineTo(s * 0.25, -s * 0.15);
    ctx.lineTo(s * 0.4, s * 0.45); ctx.closePath(); ctx.fill();
  }
  // eyes
  ctx.fillStyle = '#141021';
  ctx.beginPath(); ctx.arc(-s * 0.12, -s * 0.08, s * 0.05, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.12, -s * 0.08, s * 0.05, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function intentLabel(intent) {
  if (!intent) return '';
  switch (intent.kind) {
    case 'attack': return '⚔ ' + intent.value;
    case 'attackBlock': return '⚔ ' + intent.value + ' 🛡' + intent.block;
    case 'block': return '🛡 ' + intent.value;
    case 'buff': return '▲ +' + intent.value + ' Str';
    case 'weak': return 'Weak ' + intent.value;
    case 'vulnerable': return 'Vuln ' + intent.value;
    case 'heal': return '✚ ' + intent.value;
    default: return '?';
  }
}

// --- cards ---

function drawCard(ctx, hot, inst, x, y, w, h, opts) {
  const o = opts || {};
  const stats = cardStats(inst);
  const selected = o.selected;
  const yOff = selected ? -22 : 0;
  ctx.save();
  ctx.translate(0, yOff);
  ctx.fillStyle = inst.upgraded ? '#3d2f66' : PALETTE.card;
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = selected ? PALETTE.gold : PALETTE.cardEdge;
  ctx.lineWidth = selected ? 3 : 2;
  ctx.stroke();
  // cost orb
  ctx.fillStyle = PALETTE.energy;
  ctx.beginPath(); ctx.arc(x + 18, y + 18, 13, 0, Math.PI * 2); ctx.fill();
  centerText(ctx, String(stats.cost), x + 18, y + 19, 15, '#141021', 'bold');
  // name
  centerText(ctx, stats.name + (inst.upgraded ? '+' : ''), x + w / 2, y + 22, 15, PALETTE.text, 'bold');
  // art glyph: a small crystal
  ctx.fillStyle = stats.target === 'enemy' || stats.target === 'all' ? '#e05a4e' : '#6fd3e7';
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + 44); ctx.lineTo(x + w / 2 + 16, y + 66);
  ctx.lineTo(x + w / 2, y + 88); ctx.lineTo(x + w / 2 - 16, y + 66);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + 44); ctx.lineTo(x + w / 2 + 8, y + 66);
  ctx.lineTo(x + w / 2, y + 66); ctx.closePath(); ctx.fill();
  // rules text, wrapped to two lines
  ctx.fillStyle = PALETTE.text;
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const words = stats.text.split(' ');
  let line = '';
  let ly = y + 108;
  for (const word of words) {
    if ((line + ' ' + word).trim().length > 20 && line) {
      ctx.fillText(line.trim(), x + w / 2, ly);
      ly += 16;
      line = word;
    } else line += ' ' + word;
  }
  if (line.trim()) ctx.fillText(line.trim(), x + w / 2, ly);
  // type + rarity
  centerText(ctx, (stats.target === 'self' ? 'Skill' : 'Attack') + ' · ' + stats.rarity, x + w / 2, y + h - 16, 11, PALETTE.dim);
  ctx.restore();
  if (o.clickable !== false) {
    hot.push({ x, y: y + yOff, w, h, action: o.action || 'card', index: o.index, price: o.price });
  }
  return { x, y: y + yOff, w, h };
}

// --- screens ---

function drawTopBar(ctx, game) {
  const p = game.run.player;
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, W, 44);
  ctx.fillStyle = PALETTE.line;
  ctx.fillRect(0, 44, W, 2);
  text(ctx, '❤ ' + p.hp + '/' + p.maxHp, 16, 23, 16, '#ff8a7a', 'left', 'bold');
  text(ctx, '◆ ' + p.gold + ' gold', 150, 23, 16, PALETTE.gold, 'left', 'bold');
  text(ctx, 'Floor ' + (game.run.map.floor + 1) + ' / 9', 300, 23, 16, PALETTE.dim);
  text(ctx, 'Deck: ' + game.run.deck.length + ' cards', 430, 23, 16, PALETTE.dim);
  const mute = game.run.audio.muted ? '🔇 muted (M)' : '🔊 sound (M)';
  text(ctx, mute, W - 16, 23, 14, PALETTE.dim, 'right');
}

function drawTitle(ctx, game) {
  const hot = game.ui.hot;
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, W, H);
  // cavern glow
  const g = ctx.createRadialGradient(W / 2, 200, 40, W / 2, 200, 420);
  g.addColorStop(0, 'rgba(231,198,90,0.20)');
  g.addColorStop(1, 'rgba(20,16,33,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  centerText(ctx, '✦ GLIMMERDEEP DELVE ✦', W / 2, 150, 52, PALETTE.gold, 'bold');
  centerText(ctx, 'A roguelike deckbuilder in the crystal Hollow', W / 2, 205, 20, PALETTE.dim);
  centerText(ctx, 'Fight. Draft. Descend. Slay the Hollow King.', W / 2, 235, 17, PALETTE.cyan);
  button(ctx, hot, W / 2 - 130, 300, 260, 54, 'Begin the Delve', true, PALETTE.panel2);
  centerText(ctx, 'Click cards to play · 1-7 keys play cards · E ends turn', W / 2, 400, 15, PALETTE.dim);
  centerText(ctx, 'Enemies show their intent — plan around it. Rest, shop and', W / 2, 428, 15, PALETTE.dim);
  centerText(ctx, 'draft new cards as you descend. 9 floors, then the King.', W / 2, 452, 15, PALETTE.dim);
  centerText(ctx, 'An original game — no borrowed art, music or names.', W / 2, 520, 13, '#6f6590');
  centerText(ctx, 'v1.0 · make.fun bounty entry', W / 2, 545, 13, '#6f6590');
}

function drawMap(ctx, game) {
  const hot = game.ui.hot;
  drawTopBar(ctx, game);
  centerText(ctx, 'Choose your road', W / 2, 76, 26, PALETTE.text, 'bold');
  const map = game.run.map;
  const floorH = 52;
  const topY = 108;
  // edges
  ctx.strokeStyle = '#3a2f66';
  ctx.lineWidth = 2;
  for (let f = 0; f < map.floors.length - 1; f++) {
    for (const node of map.floors[f]) {
      const x1 = 200 + node.col * 312;
      const y1 = topY + f * floorH;
      for (const n2 of node.next) {
        const x2 = 200 + n2.col * 312;
        const y2 = topY + (f + 1) * floorH;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }
    }
  }
  // nodes
  const glyph = { battle: '⚔', elite: '💀', rest: '▲', treasure: '◆', shop: '◈', boss: '♛' };
  const color = { battle: '#e05a4e', elite: '#c46a3d', rest: '#7ec850', treasure: '#e7c65a', shop: '#6fd3e7', boss: '#e7c65a' };
  for (let f = 0; f < map.floors.length; f++) {
    for (const node of map.floors[f]) {
      const x = 200 + node.col * 312;
      const y = topY + f * floorH;
      const isCurrent = map.current === node;
      const isAvail = map.available.indexOf(node) >= 0;
      const isDone = node.cleared;
      ctx.beginPath();
      ctx.arc(x, y, node.type === 'boss' ? 26 : 19, 0, Math.PI * 2);
      ctx.fillStyle = isCurrent ? '#3d2f66' : isAvail ? color[node.type] : '#241d3a';
      ctx.fill();
      ctx.strokeStyle = isAvail ? '#f2ead8' : isDone ? '#7ec850' : PALETTE.line;
      ctx.lineWidth = isAvail ? 3 : 2;
      ctx.stroke();
      centerText(ctx, glyph[node.type], x, y + 1, node.type === 'boss' ? 22 : 16, isAvail || isCurrent ? '#141021' : PALETTE.dim, 'bold');
      if (isCurrent) centerText(ctx, 'YOU', x, y + 34, 11, PALETTE.gold, 'bold');
      if (isAvail) hot.push({ x: x - 22, y: y - 22, w: 44, h: 44, action: 'map-node', node });
    }
  }
  // legend
  const legend = '⚔ Battle   💀 Elite   ▲ Rest   ◆ Treasure   ◈ Shop   ♛ Boss';
  centerText(ctx, legend, W / 2, H - 26, 14, PALETTE.dim);
  if (map.floor === -1) centerText(ctx, 'Pick a room to begin the descent.', W / 2, H - 52, 15, PALETTE.cyan);
}

function drawBattle(ctx, game) {
  const hot = game.ui.hot;
  const battle = game.run.battle;
  const player = game.run.player;
  drawTopBar(ctx, game);
  // enemies
  const alive = battle.enemies.filter((e) => e.hp > 0);
  const n = battle.enemies.length;
  battle.enemies.forEach((e, i) => {
    const cx = W / 2 + (i - (n - 1) / 2) * 220;
    const cy = 190;
    if (e.hp <= 0) {
      ctx.globalAlpha = 0.35;
      drawCreature(ctx, e.shape, cx, cy, 70, e.color, 0);
      ctx.globalAlpha = 1;
      centerText(ctx, '☠ ' + e.name, cx, cy + 78, 15, PALETTE.dim);
      return;
    }
    // intent bubble
    const label = intentLabel(e.intent);
    ctx.fillStyle = '#0d0a1a';
    rr(ctx, cx - 62, cy - 118, 124, 26, 13);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    centerText(ctx, label, cx, cy - 104, 14, PALETTE.gold, 'bold');
    drawCreature(ctx, e.shape, cx, cy, 80, e.color, e.flash);
    // hp bar
    hpBar(ctx, cx - 70, cy + 52, 140, e.hp, e.maxHp, e.block);
    centerText(ctx, e.name, cx, cy + 84, 15, PALETTE.text, 'bold');
    // statuses
    const st = [];
    if (e.strength > 0) st.push('Str +' + e.strength);
    if (e.vulnerable > 0) st.push('Vuln ' + e.vulnerable);
    if (e.weak > 0) st.push('Weak ' + e.weak);
    if (st.length) centerText(ctx, st.join('  '), cx, cy + 102, 12, PALETTE.cyan);
    if (battle.selected >= 0) {
      const stats = cardStats(battle.deck.hand[battle.selected]);
      if (stats.target === 'enemy') hot.push({ x: cx - 70, y: cy - 90, w: 140, h: 180, action: 'enemy', index: i });
    }
  });
  // player block: HP, block, energy, statuses
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, 16, 300, 240, 120, 10);
  ctx.fill();
  text(ctx, 'YOU — the Delver', 30, 322, 16, PALETTE.text, 'left', 'bold');
  hpBar(ctx, 30, 336, 212, player.hp, player.maxHp, player.block);
  const pst = [];
  if (player.strength > 0) pst.push('Str +' + player.strength);
  if (player.vulnerable > 0) pst.push('Vuln ' + player.vulnerable);
  if (player.weak > 0) pst.push('Weak ' + player.weak);
  text(ctx, pst.length ? pst.join('  ') : 'No statuses', 30, 372, 13, PALETTE.cyan);
  // energy orbs
  for (let i = 0; i < battle.maxEnergy; i++) {
    ctx.beginPath();
    ctx.arc(44 + i * 34, 398, 13, 0, Math.PI * 2);
    ctx.fillStyle = i < battle.energy ? PALETTE.energy : '#3a2f66';
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  text(ctx, battle.energy + ' / ' + battle.maxEnergy + ' Energy', 130, 398, 14, PALETTE.gold, 'left', 'bold');
  // piles
  text(ctx, 'Draw: ' + battle.deck.counts().draw, 30, 440, 13, PALETTE.dim);
  text(ctx, 'Discard: ' + battle.deck.counts().discard, 130, 440, 13, PALETTE.dim);
  text(ctx, 'Turn ' + battle.turn, 30, 462, 13, PALETTE.dim);
  // battle log (right side)
  ctx.fillStyle = 'rgba(13,10,26,0.75)';
  rr(ctx, 768, 300, 240, 120, 10);
  ctx.fill();
  const lines = battle.log.slice(-6);
  lines.forEach((line, i) => text(ctx, line, 780, 318 + i * 17, 12, PALETTE.dim));
  // end turn button
  const canEnd = !battle.over;
  button(ctx, hot, W - 170, 440, 154, 44, 'End Turn (E)', canEnd, '#3d2f66');
  // hand
  const hand = battle.deck.hand;
  const cw = 140, ch = 190;
  const totalW = hand.length * cw - (hand.length - 1) * 18;
  let hx = (W - totalW) / 2;
  const hy = H - ch - 12;
  hand.forEach((inst, i) => {
    const stats = cardStats(inst);
    const afford = stats.cost <= battle.energy && !battle.over;
    drawCard(ctx, hot, inst, hx, hy, cw, ch, {
      selected: battle.selected === i, index: i, action: 'card', clickable: afford,
    });
    hx += cw - 18;
  });
  if (battle.selected >= 0) {
    const stats = cardStats(hand[battle.selected]);
    const hint = stats.target === 'enemy' ? 'Click an enemy to strike it — or click the card again to cancel.'
      : 'Click the card again to play it, or another card to switch.';
    centerText(ctx, hint, W / 2, H - ch - 32, 13, PALETTE.cyan);
  }
}

function drawReward(ctx, game) {
  const hot = game.ui.hot;
  const reward = game.run.battle.reward;
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, W, H);
  centerText(ctx, '⚔ Victory! ⚔', W / 2, 110, 40, PALETTE.gold, 'bold');
  centerText(ctx, 'Spoils: +' + reward.gold + ' gold', W / 2, 160, 20, PALETTE.gold);
  if (reward.cards.length === 0) {
    centerText(ctx, 'The Hollow King is slain. The delve is won.', W / 2, 220, 18, PALETTE.text);
    button(ctx, hot, W / 2 - 110, 280, 220, 50, 'Claim the Crown', true, PALETTE.panel2);
    return;
  }
  centerText(ctx, 'Choose a card to add to your deck', W / 2, 210, 20, PALETTE.text);
  const cw = 150, ch = 200;
  const totalW = 3 * cw + 2 * 30;
  let x = (W - totalW) / 2;
  reward.cards.forEach((inst, i) => {
    drawCard(ctx, hot, inst, x, 250, cw, ch, { index: i, action: 'reward-card' });
    x += cw + 30;
  });
  button(ctx, hot, W / 2 - 90, 490, 180, 46, 'Skip', true, PALETTE.panel2);
}

function drawRest(ctx, game) {
  const hot = game.ui.hot;
  const rest = game.run.rest;
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, W, H);
  centerText(ctx, '▲ Campfire ▲', W / 2, 110, 38, PALETTE.green, 'bold');
  centerText(ctx, 'A warm fire in the dark. Catch your breath.', W / 2, 155, 18, PALETTE.dim);
  if (rest.mode === 'upgrade-pick') {
    centerText(ctx, 'Choose a card to upgrade', W / 2, 210, 20, PALETTE.text);
    const cw = 140, ch = 190;
    const totalW = 3 * cw + 2 * 30;
    let x = (W - totalW) / 2;
    rest.choices.forEach((inst, i) => {
      drawCard(ctx, hot, inst, x, 250, cw, ch, { index: i, action: 'rest-upgrade', clickable: true });
      x += cw + 30;
    });
    return;
  }
  button(ctx, hot, W / 2 - 260, 260, 240, 56, 'Heal 18 HP', true, PALETTE.panel2);
  button(ctx, hot, W / 2 + 20, 260, 240, 56, 'Upgrade a Card', true, PALETTE.panel2);
  centerText(ctx, 'HP: ' + game.run.player.hp + ' / ' + game.run.player.maxHp, W / 2, 360, 18, PALETTE.text);
  button(ctx, hot, W / 2 - 90, 420, 180, 46, 'Move On', true, PALETTE.panel2);
}

function drawShop(ctx, game) {
  const hot = game.ui.hot;
  const shop = game.run.shop;
  const player = game.run.player;
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, W, H);
  centerText(ctx, '◈ The Lantern Market ◈', W / 2, 100, 36, PALETTE.cyan, 'bold');
  centerText(ctx, 'Your gold: ' + player.gold, W / 2, 145, 20, PALETTE.gold, 'bold');
  const cw = 150, ch = 200;
  const totalW = 3 * cw + 2 * 30;
  let x = (W - totalW) / 2;
  shop.items.forEach((item, i) => {
    if (!item.sold) {
      drawCard(ctx, hot, item.card, x, 190, cw, ch, { index: i, action: 'shop-card', price: item.price, clickable: player.gold >= item.price });
      centerText(ctx, item.price + ' gold', x + cw / 2, 415, 16, player.gold >= item.price ? PALETTE.gold : PALETTE.dim, 'bold');
    } else {
      ctx.fillStyle = '#1a1530';
      rr(ctx, x, 190, cw, ch, 10);
      ctx.fill();
      centerText(ctx, 'SOLD', x + cw / 2, 290, 18, PALETTE.dim, 'bold');
    }
    x += cw + 30;
  });
  button(ctx, hot, W / 2 - 260, 470, 240, 48, 'Remove a Card (50g)', player.gold >= 50 && !shop.removed, '#3d2f66');
  button(ctx, hot, W / 2 + 20, 470, 240, 48, 'Leave', true, PALETTE.panel2);
  if (shop.removed) centerText(ctx, 'A card was removed from your deck.', W / 2, 545, 14, PALETTE.dim);
}

function drawEnd(ctx, game, won) {
  const hot = game.ui.hot;
  const s = game.run.stats;
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, 200, 40, W / 2, 200, 420);
  g.addColorStop(0, won ? 'rgba(231,198,90,0.22)' : 'rgba(224,90,78,0.16)');
  g.addColorStop(1, 'rgba(20,16,33,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  centerText(ctx, won ? '♛ THE HOLLOW KING FALLS ♛' : '☠ THE DELVE ENDS ☠', W / 2, 160, 40, won ? PALETTE.gold : PALETTE.red, 'bold');
  centerText(ctx, won ? 'The crystal Hollow is yours. The crown is claimed.' : 'The dark keeps what it takes.', W / 2, 210, 19, PALETTE.dim);
  const rows = [
    'Floors descended: ' + s.floors,
    'Battles won: ' + s.battlesWon,
    'Cards played: ' + s.cardsPlayed,
    'Gold gathered: ' + s.goldEarned,
    'Cards drafted: ' + s.cardsDrafted,
  ];
  rows.forEach((row, i) => centerText(ctx, row, W / 2, 280 + i * 30, 18, PALETTE.text));
  button(ctx, hot, W / 2 - 120, 470, 240, 54, won ? 'Delve Again' : 'Try Again', true, PALETTE.panel2);
}

function drawFrame(ctx, game) {
  game.ui.hot = [];
  switch (game.screen) {
    case 'title': drawTitle(ctx, game); break;
    case 'map': drawMap(ctx, game); break;
    case 'battle': drawBattle(ctx, game); break;
    case 'reward': drawReward(ctx, game); break;
    case 'rest': drawRest(ctx, game); break;
    case 'shop': drawShop(ctx, game); break;
    case 'victory': drawEnd(ctx, game, true); break;
    case 'defeat': drawEnd(ctx, game, false); break;
    default: drawTitle(ctx, game);
  }
}
