// ===== 敌人 =====
function spawnEnemy(type, x, y) {
  var def = ENEMY_TYPES[type]; if (!def) return null;
  var hpMul = (stats ? stats.enemyHpMul : 1) * (1 + 0.06 * run.week);
  var e = {
    id: eid++, type: type, name: def.name, kind: def.kind, color: def.color,
    x: clamp(x, 30, WORLD_W - 30), y: clamp(y, 30, WORLD_H - 30),
    r: def.r, hp: def.hp * hpMul, maxhp: def.hp * hpMul,
    speed: def.speed * (stats ? stats.enemySpeedMul : 1), dmg: def.dmg,
    orbitCd: 0, hitFlash: 0, gatherT: 0, weakT: 0, brandT: 0, burnT: 0, slowT: 0, freeze: 0, stunT: 0,
    emberCd: 0, burnTick: 0, kx: 0, ky: 0, hurtCd: 0, state: 0, stateT: 0, vx: 0, vy: 0,
    shootCd: rand(1.2, 2.2), callCd: rand(1.8, 3), tpCd: rand(2, 3.4), dashCd: rand(1.5, 3),
    enraged: false, stolen: 0, dead: false, seed: Math.random() * 100, face: 1
  };
  enemies.push(e);
  return e;
}
function spawnPos() {
  for (var tries = 0; tries < 20; tries++) {
    var a = Math.random() * Math.PI * 2;
    var d = rand(250, 360);
    var x = clamp(player.x + Math.cos(a) * d, 30, WORLD_W - 30);
    var y = clamp(player.y + Math.sin(a) * d, 30, WORLD_H - 30);
    if (dist(x, y, player.x, player.y) > 160) return { x: x, y: y };
  }
  return { x: clamp(player.x + 300, 30, WORLD_W - 30), y: clamp(player.y, 30, WORLD_H - 30) };
}
function pickWeighted(pool) {
  var total = 0, i;
  for (i = 0; i < pool.length; i++) total += pool[i][1];
  var r = Math.random() * total;
  for (i = 0; i < pool.length; i++) { r -= pool[i][1]; if (r <= 0) return pool[i][0]; }
  return pool[0][0];
}
function spawnBatch() {
  var def = wave.def; if (!def) return;
  var n = (Math.random() < 0.3 ? 2 : 1);
  if (stats && stats.enemyCountMul > 1 && Math.random() < 0.5) n++;
  for (var i = 0; i < n; i++) {
    var p = spawnPos();
    spawnEnemy(pickWeighted(def.pool), p.x, p.y);
  }
}
function updateEnemies(dt) {
  for (var i = 0; i < enemies.length; i++) {
    var e = enemies[i];
    if (e.dead) continue;
    e.hitFlash = Math.max(0, e.hitFlash - dt);
    e.orbitCd = Math.max(0, e.orbitCd - dt);
    e.emberCd = Math.max(0, e.emberCd - dt);
    e.hurtCd = Math.max(0, e.hurtCd - dt);
    e.weakT = Math.max(0, e.weakT - dt);
    e.gatherT = Math.max(0, e.gatherT - dt);
    e.brandT = Math.max(0, e.brandT - dt);
    e.slowT = Math.max(0, e.slowT - dt);
    e.stunT = Math.max(0, e.stunT - dt);
    if (e.burnT > 0) {
      e.burnT -= dt;
      e.burnTick -= dt;
      if (e.burnTick <= 0) { e.burnTick = 0.5; damageEnemy(e, 5 * stats.dmgMul, {}); if (e.dead) continue; }
    }
    // 击退
    e.x += e.kx * dt; e.y += e.ky * dt;
    e.kx *= Math.pow(0.0008, dt); e.ky *= Math.pow(0.0008, dt);
    // 聚拢：向其他带聚拢标记的敌人中心靠拢
    if (e.gatherT > 0) {
      var cx = 0, cy = 0, cn = 0;
      for (var g = 0; g < enemies.length; g++) {
        var o = enemies[g];
        if (o.hp > 0 && o.gatherT > 0 && dist(o.x, o.y, e.x, e.y) < 300) { cx += o.x; cy += o.y; cn++; }
      }
      if (cn > 1) {
        cx /= cn; cy /= cn;
        var gd = dist(e.x, e.y, cx, cy);
        if (gd > 6) { e.x += (cx - e.x) / gd * 80 * dt; e.y += (cy - e.y) / gd * 80 * dt; }
      }
    }
    var frozen = e.stunT > 0;
    var sp = e.speed * (e.slowT > 0 ? 0.7 : 1) * (e.enraged ? 1.25 : 1);
    var dx = player.x - e.x, dy = player.y - e.y, pd = Math.sqrt(dx * dx + dy * dy) || 1;
    e.face = dx >= 0 ? 1 : -1;

    if (e.kind === 'boss') {
      if (!e.enraged && e.hp < e.maxhp * 0.5) {
        e.enraged = true; toast('期末大魔王 狂暴了！'); cam.shake = 10; sfx('boss');
      }
      e.summonCd = (e.summonCd === undefined ? 3 : e.summonCd) - dt;
      e.ringCd = (e.ringCd === undefined ? 4.5 : e.ringCd) - dt;
      e.dashCd = (e.dashCd === undefined ? 6 : e.dashCd) - dt;
      if (e.state === 0) {
        if (!frozen && pd > player.r + e.r - 2) { e.x += dx / pd * sp * dt; e.y += dy / pd * sp * dt; }
        if (e.dashCd <= 0) { e.state = 1; e.stateT = 0.85; e.dashDir = Math.atan2(dy, dx); e.dashCd = 6.5; }
        if (e.summonCd <= 0) {
          e.summonCd = 5.5;
          spawnEnemy('zaoba', e.x + rand(-70, 70), e.y + rand(-70, 70));
          if (Math.random() < 0.35) spawnEnemy('zaoba', e.x + rand(-70, 70), e.y + rand(-70, 70));
          floater(e.x, e.y - e.r - 14, '召唤早八怪！', '#c04a34', 14);
        }
        if (e.ringCd <= 0) {
          e.ringCd = 5.2;
          var nRing = e.enraged ? 12 : 8;
          for (var k = 0; k < nRing; k++) {
            var a = k / nRing * Math.PI * 2 + Math.random() * 0.2;
            ebullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, r: 7, dmg: 8, life: 3.4, color: '#7a2a4a' });
          }
          sfx('ring');
        }
      } else if (e.state === 1) {
        e.stateT -= dt;
        if (e.stateT <= 0) { e.state = 2; e.stateT = 0.5; e.dashVx = Math.cos(e.dashDir) * 560; e.dashVy = Math.sin(e.dashDir) * 560; }
      } else {
        e.x += e.dashVx * dt; e.y += e.dashVy * dt; e.stateT -= dt;
        if (e.stateT <= 0) { e.state = 0; }
      }
    } else if (e.kind === 'charger') {
      if (e.state === 0) {
        if (!frozen && pd > player.r + e.r - 2) { e.x += dx / pd * sp * dt; e.y += dy / pd * sp * dt; }
        if (pd < 230 && e.dashCd <= 0) { e.state = 1; e.stateT = 0.65; e.dashDir = Math.atan2(dy, dx); }
        e.dashCd = Math.max(0, e.dashCd - dt);
      } else if (e.state === 1) {
        e.stateT -= dt;
        if (e.stateT <= 0) { e.state = 2; e.stateT = 0.32; e.dashVx = Math.cos(e.dashDir) * 420; e.dashVy = Math.sin(e.dashDir) * 420; }
      } else if (e.state === 2) {
        e.x += e.dashVx * dt; e.y += e.dashVy * dt; e.stateT -= dt;
        if (e.stateT <= 0) { e.state = 0; e.dashCd = 1.6; }
      }
    } else if (e.kind === 'shooter') {
      if (pd > 300) { if (!frozen) { e.x += dx / pd * sp * dt; e.y += dy / pd * sp * dt; } }
      else if (pd < 220) { if (!frozen) { e.x -= dx / pd * sp * dt; e.y -= dy / pd * sp * dt; } }
      else if (!frozen) { e.x += -dy / pd * sp * 0.6 * dt; e.y += dx / pd * sp * 0.6 * dt; }
      e.shootCd -= dt;
      if (e.shootCd <= 0 && !frozen) {
        e.shootCd = rand(1.6, 2.4);
        var sa = Math.atan2(dy, dx);
        ebullets.push({ x: e.x, y: e.y, vx: Math.cos(sa) * 230, vy: Math.sin(sa) * 230, r: 5, dmg: e.dmg * 0.8, life: 3, color: '#5a6a8a' });
      }
    } else if (e.kind === 'caller') {
      if (pd > 240) { if (!frozen) { e.x += dx / pd * sp * dt; e.y += dy / pd * sp * dt; } }
      else if (pd < 170) { if (!frozen) { e.x -= dx / pd * sp * dt; e.y -= dy / pd * sp * dt; } }
      e.callCd -= dt;
      if (e.callCd <= 0 && !frozen) {
        e.callCd = rand(2.6, 3.6);
        zones.push({ x: player.x, y: player.y, r: 60, t: 1.15, max: 1.15, dmg: e.dmg * 1.2 });
        sfx('call');
      }
    } else if (e.kind === 'teleporter') {
      if (!frozen && pd > player.r + e.r - 2) { e.x += dx / pd * sp * dt; e.y += dy / pd * sp * dt; }
      e.tpCd -= dt;
      if (e.tpCd <= 0 && !frozen && pd > 90) {
        e.tpCd = rand(3.2, 4.6);
        var ta = Math.random() * Math.PI * 2;
        for (var p = 0; p < 8; p++) { var pa = Math.random() * Math.PI * 2; particles.push({ x: e.x, y: e.y, vx: Math.cos(pa) * 90, vy: Math.sin(pa) * 90, life: 0.3, max: 0.3, r: 2.5, color: '#4a5a5a' }); }
        e.x = clamp(player.x + Math.cos(ta) * 72, 30, WORLD_W - 30);
        e.y = clamp(player.y + Math.sin(ta) * 72, 30, WORLD_H - 30);
        sfx('tp');
      }
    } else if (e.kind === 'thief') {
      if (e.fleeT > 0) {
        e.fleeT -= dt;
        if (!frozen) { e.x -= dx / pd * sp * 1.15 * dt; e.y -= dy / pd * sp * 1.15 * dt; }
      } else {
        if (!frozen && pd > player.r + e.r - 2) { e.x += dx / pd * sp * dt; e.y += dy / pd * sp * dt; }
        if (pd < 26 && e.hurtCd <= 0 && run.gold > 0) {
          var steal = Math.min(3, run.gold);
          run.gold -= steal; e.stolen += steal; e.fleeT = 2.6; e.hurtCd = 1.2;
          floater(e.x, e.y - e.r - 10, '偷了 ¥' + steal + '！', '#8a2b1f', 13); sfx('steal');
        }
      }
    } else {
      // chase / splitter
      if (!frozen && pd > player.r + e.r - 2) { e.x += dx / pd * sp * dt; e.y += dy / pd * sp * dt; }
    }
    // 接触伤害
    if (e.hurtCd <= 0 && dist(player.x, player.y, e.x, e.y) < player.r + e.r) {
      hurtPlayer(e.dmg);
      e.hurtCd = e.kind === 'boss' ? 0.9 : 0.95;
    }
    // 互相挤开，避免完全重叠
    for (var q = 0; q < enemies.length; q++) {
      var o2 = enemies[q]; if (o2 === e || o2.dead) continue;
      var ddx = e.x - o2.x, ddy = e.y - o2.y, dd = Math.sqrt(ddx * ddx + ddy * ddy);
      var minD = (e.r + o2.r) * 0.85;
      if (dd > 0.01 && dd < minD) { var push = (minD - dd) * 0.5; e.x += ddx / dd * push; e.y += ddy / dd * push; }
    }
    e.x = clamp(e.x, 20, WORLD_W - 20); e.y = clamp(e.y, 20, WORLD_H - 20);
  }
  enemies = enemies.filter(function (e) { return !e.dead; });
}

// ===== 弹体 / 敌弹 / 金币 / 爆炸 / 点名圈 / 特效 =====
function updateProjectiles(dt) {
  for (var i = 0; i < projectiles.length; i++) {
    var p = projectiles[i];
    p.life -= dt; if (p.life <= 0) continue;
    if (p.homing) {
      var t = null, bd = 420 * 420;
      for (var j = 0; j < enemies.length; j++) {
        var en = enemies[j]; if (en.hp <= 0 || p.hitSet.has(en.id)) continue;
        var d2 = dist2(p.x, p.y, en.x, en.y);
        if (d2 < bd) { bd = d2; t = en; }
      }
      if (t) {
        var cur = Math.atan2(p.vy, p.vx), want = Math.atan2(t.y - p.y, t.x - p.x);
        var sp = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
        var na = cur + clamp(angDiff(want, cur), -6 * dt, 6 * dt);
        p.vx = Math.cos(na) * sp; p.vy = Math.sin(na) * sp;
      }
    }
    var psp = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
    var steps = Math.max(1, Math.min(8, Math.ceil(psp * dt / 12)));
    for (var st = 0; st < steps && p.life > 0; st++) {
      p.x += p.vx * dt / steps; p.y += p.vy * dt / steps;
      if (p.x < -40 || p.x > WORLD_W + 40 || p.y < -40 || p.y > WORLD_H + 40) { p.life = 0; break; }
      for (var k = 0; k < enemies.length; k++) {
        var e = enemies[k]; if (e.hp <= 0 || p.hitSet.has(e.id)) continue;
        if (dist(p.x, p.y, e.x, e.y) < p.r + e.r) {
          p.hitSet.add(e.id);
          hitEnemy(e, p.dmg, { hitSet: p.hitSet, canBounce: true });
          if (p.explodeOnHit) {
            p.explodeOnHit = false;
            explode(p.x, p.y, p.dmg * 0.6 * stats.explodeD, (58 + 34 * p.charge) * stats.explodeR, {});
          }
          if (p.pierce > 0) p.pierce--; else { p.life = 0; }
          break;
        }
      }
    }
  }
  projectiles = projectiles.filter(function (p) { return p.life > 0; });
}
function updateEbullets(dt) {
  for (var i = 0; i < ebullets.length; i++) {
    var b = ebullets[i];
    b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.life <= 0) continue;
    if (dist(b.x, b.y, player.x, player.y) < b.r + player.r - 3) {
      hurtPlayer(b.dmg); b.life = 0;
    }
  }
  ebullets = ebullets.filter(function (b) { return b.life > 0; });
}
function updateCoins(dt) {
  for (var i = 0; i < coins.length; i++) {
    var c = coins[i];
    c.t -= dt;
    c.x += c.vx * dt; c.y += c.vy * dt;
    c.vx *= Math.pow(0.02, dt); c.vy *= Math.pow(0.02, dt);
    var d = dist(c.x, c.y, player.x, player.y);
    if (d < (stats ? stats.pickup : 70)) {
      var pull = Math.min(1, dt * 14);
      c.x += (player.x - c.x) * pull; c.y += (player.y - c.y) * pull;
    }
    if (d < player.r + 10) { run.gold += c.v * (stats ? stats.goldMul : 1); c.t = 0; sfx('pick'); }
    c.x = clamp(c.x, 10, WORLD_W - 10); c.y = clamp(c.y, 10, WORLD_H - 10);
  }
  coins = coins.filter(function (c) { return c.t > 0; });
}
function updateBooms(dt) {
  for (var i = 0; i < booms.length; i++) {
    var b = booms[i];
    b.t -= dt;
    if (b.t <= 0) { explode(b.x, b.y, b.dmg, b.r, {}); b.done = true; }
  }
  booms = booms.filter(function (b) { return !b.done; });
}
function updateZones(dt) {
  for (var i = 0; i < zones.length; i++) {
    var z = zones[i];
    z.t -= dt;
    if (z.t <= 0) {
      if (dist(player.x, player.y, z.x, z.y) < z.r + player.r * 0.4) hurtPlayer(z.dmg);
      for (var k = 0; k < 8; k++) { var a = Math.random() * Math.PI * 2; particles.push({ x: z.x + Math.cos(a) * z.r * 0.7, y: z.y + Math.sin(a) * z.r * 0.7, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60, life: 0.3, max: 0.3, r: 3, color: '#7a5a6a' }); }
      z.done = true;
    }
  }
  zones = zones.filter(function (z) { return !z.done; });
}
function updateFx(dt) {
  for (var i = 0; i < particles.length; i++) {
    var p = particles[i];
    p.life -= dt;
    if (p.line) continue;
    p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt;
    if (!p.ring) p.vy = (p.vy || 0) + 160 * dt;
  }
  particles = particles.filter(function (p) { return p.life > 0; });
  for (var f = 0; f < floaters.length; f++) {
    var fl = floaters[f];
    fl.t -= dt; fl.y += fl.vy * dt; fl.vy *= Math.pow(0.1, dt);
  }
  floaters = floaters.filter(function (fl) { return fl.t > 0; });
  for (var b = 0; b < beams.length; b++) beams[b].t -= dt;
  beams = beams.filter(function (b) { return b.t > 0; });
  for (var s = 0; s < slashes.length; s++) slashes[s].t -= dt;
  slashes = slashes.filter(function (s) { return s.t > 0; });
}

// ===== 波次 =====
function startWeek() {
  var def = WEEKS[run.week];
  enemies = []; projectiles = []; ebullets = []; zones = []; booms = []; beams = []; slashes = []; particles = []; floaters = []; coins = [];
  wave = { time: 0, duration: def.duration, spawnT: 0.8, kills: 0, active: true, boss: null, def: def };
  atkCd = 0; winTimer = -1;
  if (def.boss) {
    wave.boss = spawnEnemy('boss', clamp(player.x + 260, 100, WORLD_W - 100), clamp(player.y - 200, 100, WORLD_H - 100));
  }
  if (stats && stats.waveHeal) healPlayer(player.maxhp * stats.waveHeal);
  if (owned.curio_key) { player.shield++; floater(player.x, player.y - 40, '护盾 +1', '#5a6a8a', 13); }
  player.invuln = 1.0;
  state = 'playing';
  hideOverlay();
  renderChainBar(); renderHUD();
  if (def.boss) { toast('期末周：期末大魔王来了！'); sfx('boss'); }
  else toast(def.name + ' 开始');
}
function endWeek() {
  wave.active = false;
  if (wave.def && wave.def.boss) { win(); return; }
  for (var ci = 0; ci < coins.length; ci++) run.gold += coins[ci].v * (stats ? stats.goldMul : 1);
  coins = [];
  run.week++;
  state = 'break';
  var free = rollCards(3);
  if (!chain.form && run.week >= 2) {
    var fm = MODULES.filter(function (m) { return m.slot === 'form' && !owned[m.id]; });
    if (fm.length) {
      var cand = fm[(Math.random() * fm.length) | 0];
      var hasIt = false;
      for (var fi = 0; fi < free.length; fi++) if (free[fi].id === cand.id) hasIt = true;
      if (!hasIt) free[2] = cand;
    }
  }
  var shop = rollShop(2).map(function (c) { return { id: c.id, price: cardPrice(c), bought: false }; });
  run.brk = { free: free.map(function (c) { return c.id; }), shop: shop, pickedFree: false, healCost: 18, rerollCost: 12 };
  renderOverlay();
}
function win() {
  if (state === 'win') return;
  state = 'win';
  best.wins = (best.wins || 0) + 1;
  best.week = Math.max(best.week || 0, WEEKS.length);
  best.kills = Math.max(best.kills || 0, run.kills);
  saveBest();
  renderOverlay();
}
function die() {
  if (state === 'dead') return;
  state = 'dead';
  best.week = Math.max(best.week || 0, run.week + 1);
  best.kills = Math.max(best.kills || 0, run.kills);
  saveBest();
  cam.shake = 14; sfx('hurt');
  renderOverlay();
}
function saveBest() { try { localStorage.setItem('daxue_best_v1', JSON.stringify(best)); } catch (e) { } }
function loadBest() { try { var s = localStorage.getItem('daxue_best_v1'); if (s) best = JSON.parse(s); } catch (e) { } }

// ===== 选卡 =====
function cardWeight(c) {
  if (c.kind === 'module' && c.slot === 'form') return 40;
  if (c.rarity === 'prism') return 7;
  if (c.rarity === 'gold') return 24;
  return 58;
}
function cardPool() {
  var pool = [];
  MODULES.forEach(function (m) { if (!owned[m.id]) pool.push(m); });
  CURIOS.forEach(function (c) { if (!owned[c.id]) pool.push(c); });
  LAWS.forEach(function (l) { if (!owned[l.id]) pool.push(l); });
  MEMES.forEach(function (m) { if (!owned[m.id]) pool.push(m); });
  STAT_CARDS.forEach(function (s) { pool.push(s); });
  return pool;
}
function rollCards(n) {
  var pool = cardPool(), out = [];
  for (var i = 0; i < n && pool.length; i++) {
    var total = 0, j;
    for (j = 0; j < pool.length; j++) total += cardWeight(pool[j]);
    var r = Math.random() * total, idx = 0;
    for (j = 0; j < pool.length; j++) { r -= cardWeight(pool[j]); if (r <= 0) { idx = j; break; } }
    out.push(pool[idx]); pool.splice(idx, 1);
  }
  return out;
}
function rollShop(n) { return rollCards(n); }
function cardPrice(c) {
  var base = c.rarity === 'prism' ? 66 : (c.rarity === 'gold' ? 42 : 24);
  return Math.round(base * (stats ? stats.priceMul : 1));
}
function applyCard(id) {
  var c = CARD_BY_ID[id]; if (!c) return;
  if (c.kind === 'module') { addModule(id); }
  else if (c.kind === 'stat') { counts[id] = (counts[id] || 0) + 1; }
  else {
    owned[id] = true;
    if (id === 'meme_tuike') { run.gold += 45; floater(player.x, player.y - 40, '退课 +¥45', '#b08a3e', 15); }
  }
  recalcStats();
  if (id === 'st_hp') healPlayer(20);
  renderChainBar();
  sfx('buy');
}
