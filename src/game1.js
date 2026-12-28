// ===== 画布 & 基础工具 =====
var canvas = document.getElementById('game');
var ctx = canvas.getContext('2d');
var W = 960, H = 600, DPR = 1;
var WORLD_W = 1600, WORLD_H = 1000;

function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function rand(a, b) { return a + Math.random() * (b - a); }
function irand(a, b) { return Math.floor(rand(a, b + 1)); }
function dist(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }
function angDiff(a, b) { var d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function fmtTime(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
function distToSegment(px, py, ax, ay, bx, by) {
  var dx = bx - ax, dy = by - ay; var l2 = dx * dx + dy * dy;
  if (l2 === 0) return dist(px, py, ax, ay);
  var t = clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1);
  return dist(px, py, ax + dx * t, ay + dy * t);
}
function jitter(seed, i) { var x = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; }

// ===== 音效 =====
var audioCtx = null, lastBeep = 0;
function ensureAudio() { if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } } }
function beep(freq, dur, type, vol, slide) {
  if (!audioCtx) return;
  try {
    var now = audioCtx.currentTime;
    var o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, now);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), now + dur);
    g.gain.setValueAtTime(vol || 0.03, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(now); o.stop(now + dur + 0.02);
  } catch (e) { }
}
function sfx(name) {
  var now = performance.now(); if (now - lastBeep < 25) return; lastBeep = now;
  switch (name) {
    case 'shoot': beep(520, 0.05, 'square', 0.015, 0.7); break;
    case 'slash': beep(300, 0.08, 'sawtooth', 0.02, 0.5); break;
    case 'beam': beep(880, 0.04, 'sine', 0.012, 1.05); break;
    case 'dash': beep(200, 0.1, 'sawtooth', 0.025, 1.8); break;
    case 'charge': beep(140, 0.22, 'sawtooth', 0.04, 0.5); break;
    case 'hit': beep(180, 0.04, 'square', 0.018, 0.6); break;
    case 'kill': beep(120, 0.1, 'sawtooth', 0.03, 0.4); break;
    case 'boom': beep(70, 0.25, 'sawtooth', 0.05, 0.3); break;
    case 'hurt': beep(110, 0.18, 'square', 0.05, 0.5); break;
    case 'pick': beep(880, 0.06, 'sine', 0.03, 1.3); break;
    case 'buy': beep(660, 0.08, 'triangle', 0.035, 1.2); break;
    case 'click': beep(440, 0.04, 'triangle', 0.025, 1); break;
    case 'call': beep(400, 0.15, 'triangle', 0.03, 0.6); break;
    case 'tp': beep(700, 0.08, 'sine', 0.02, 0.4); break;
    case 'steal': beep(500, 0.1, 'square', 0.03, 0.5); break;
    case 'boss': beep(90, 0.3, 'sawtooth', 0.05, 0.6); break;
    case 'ring': beep(240, 0.12, 'square', 0.03, 0.8); break;
    case 'bossdie': beep(60, 0.6, 'sawtooth', 0.07, 0.2); break;
    case 'recipe': beep(990, 0.12, 'triangle', 0.05, 1.5); break;
  }
}

// ===== 游戏状态 =====
var state = 'menu';
var menuForm = 'ranged';
var run = { week: 1, gold: 0, kills: 0, formId: 'ranged', brk: null, freePicked: false };
var player = { x: 800, y: 500, r: 15, hp: 100, maxhp: 100, speed: 300, invuln: 0, face: 1, walkT: 0, charging: false, chargeT: 0, dashT: 0, dashVx: 0, dashVy: 0, dashHit: new Set(), dashMul: 1, dashLeft: 0, shield: 0, hitFlash: 0, moving: false, seed: 3 };
var chain = { form: null, mods: [null, null, null] };
var modBag = [];
var owned = {};
var counts = {};
var stats = null;
var enemies = [], projectiles = [], ebullets = [], particles = [], floaters = [], coins = [], booms = [], zones = [], beams = [], slashes = [];
var wave = { time: 0, duration: 0, spawnT: 0, kills: 0, active: false, boss: null, def: null };
var atkCd = 0, orbitAngle = 0, gameTime = 0, eid = 1, winTimer = -1;
var keys = {}, mouse = { down: false }, atkTouch = false;
var joy = { active: false, id: null, ox: 0, oy: 0, dx: 0, dy: 0 };
var cam = { x: 0, y: 0, shake: 0 };
var bgCanvas = null;
var best = { week: 0, kills: 0, wins: 0 };
var toastTimer = null, lastRecipeToast = 0;

function hasMod(id) { return chain.mods.indexOf(id) >= 0 || chain.form === id; }
function verbOf() { if (chain.form) { var m = MOD_BY_ID[chain.form]; if (m && m.verb) return m.verb; } return FORMS[run.formId].verb; }
function attackForm() {
  var v = verbOf();
  if (v === 'orbit') return FORMS.orbit;
  if (v === 'charge') return FORMS.charge;
  if (v === 'melee') return FORMS.melee;
  if (v === 'ranged') return FORMS.ranged;
  if (v === 'beam') return { dmg: 15, interval: 0.34 };
  if (v === 'dash') return { dmg: 24, interval: 0.6 };
  return FORMS.ranged;
}
function attacking() { return !!keys[' '] || mouse.down || atkTouch; }
function nearestEnemy(x, y, maxD, exclude) {
  var bestE = null, bd = maxD * maxD;
  for (var i = 0; i < enemies.length; i++) {
    var e = enemies[i]; if (e.hp <= 0) continue;
    if (exclude && exclude.has(e.id)) continue;
    var d2 = dist2(x, y, e.x, e.y);
    if (d2 < bd) { bd = d2; bestE = e; }
  }
  return bestE;
}
function dist2(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }

function hasRecipe(id) {
  var r = null; for (var i = 0; i < RECIPES.length; i++) if (RECIPES[i].id === id) { r = RECIPES[i]; break; }
  if (!r) return false;
  var k = 0;
  for (var j = 0; j < chain.mods.length && k < r.mods.length; j++) { if (chain.mods[j] === r.mods[k]) k++; }
  return k === r.mods.length;
}
function activeRecipes() { return RECIPES.filter(function (r) { return hasRecipe(r.id); }); }

function recalcStats() {
  var s = { dmgMul: 1, rateMul: 1, moveMul: 1, crit: 0.10, critMul: 1.8, leech: 0, maxhp: 0, pickup: 140, goldMul: 1, priceMul: 1, explodeR: 1, explodeD: 1, projSpeedMul: 1, bounceRangeMul: 1, orbitDmgMul: 1, orbitRadiusMul: 1, hurtMul: 1, shieldStart: 0, lowHpDmg: 0, killHeal: 0, regen: 0, waveHeal: 0, enemySpeedMul: 1, enemyHpMul: 1, enemyCountMul: 1, lastSecDmg: 0, freeReroll: false };
  s.dmgMul *= Math.pow(1.15, counts.st_dmg || 0);
  s.rateMul *= Math.pow(1.12, counts.st_rate || 0);
  s.moveMul *= Math.pow(1.08, counts.st_speed || 0);
  s.crit += 0.08 * (counts.st_crit || 0);
  s.leech += 0.02 * (counts.st_leech || 0);
  s.pickup += 45 * (counts.st_pickup || 0);
  s.goldMul *= Math.pow(1.25, counts.st_gold || 0);
  s.maxhp += 20 * (counts.st_hp || 0);
  if (owned.curio_card) { s.pickup += 90; s.goldMul *= 1.2; }
  if (owned.curio_milktea) { s.maxhp += 30; s.regen += 1; }
  if (owned.curio_headphone) { s.projSpeedMul *= 1.2; s.bounceRangeMul *= 1.3; }
  if (owned.curio_seat) { s.orbitRadiusMul *= 1.3; s.orbitDmgMul *= 1.15; }
  if (owned.curio_coupon) s.priceMul *= 0.75;
  if (owned.curio_key) s.shieldStart += 1;
  if (owned.curio_math) { s.explodeR *= 1.35; s.explodeD *= 1.2; }
  if (owned.curio_idcard) s.crit += 0.12;
  if (owned.law_zaoba) { s.enemySpeedMul *= 1.15; s.goldMul *= 1.35; }
  if (owned.law_xideng) { s.rateMul *= 1.2; s.maxhp -= 15; }
  if (owned.law_dianming) { s.enemyCountMul *= 1.2; s.goldMul *= 1.25; }
  if (owned.law_tice) { s.moveMul *= 1.15; s.hurtMul *= 1.1; }
  if (owned.law_kaoshi) { s.crit += 0.15; s.enemyHpMul *= 1.15; }
  if (owned.law_chaqin) { s.waveHeal += 0.12; s.enemyCountMul *= 1.1; }
  if (owned.meme_60) s.lowHpDmg = 0.45;
  if (owned.meme_tongxiao) { s.rateMul *= 1.3; s.maxhp -= 20; }
  if (owned.meme_naicha) s.killHeal += 1;
  if (owned.meme_qiangke) s.freeReroll = true;
  if (owned.meme_baofo) s.lastSecDmg = 0.6;
  stats = s;
  if (player) { player.maxhp = Math.max(30, 100 + s.maxhp); player.hp = Math.min(player.hp, player.maxhp); }
}

function addModule(id) {
  if (!MOD_BY_ID[id] || owned[id]) return false;
  owned[id] = true;
  var m = MOD_BY_ID[id];
  if (m.slot === 'form') {
    if (chain.form) modBag.push(chain.form);
    chain.form = id;
  } else {
    var idx = chain.mods.indexOf(null);
    if (idx >= 0) chain.mods[idx] = id; else modBag.push(id);
  }
  recalcStats(); renderChainBar();
  return true;
}
function removeChainMod(key) {
  if (key === 'form') { if (chain.form) { modBag.push(chain.form); chain.form = null; } }
  else { var i = +key; if (chain.mods[i]) { modBag.push(chain.mods[i]); chain.mods[i] = null; } }
  renderChainBar();
}
function placeBagMod(id) {
  var m = MOD_BY_ID[id]; if (!m) return;
  if (m.slot === 'form') {
    if (chain.form) modBag.push(chain.form);
    chain.form = id;
  } else {
    var idx = chain.mods.indexOf(null); if (idx < 0) return;
    chain.mods[idx] = id;
  }
  modBag = modBag.filter(function (x) { return x !== id; });
  renderChainBar();
}

function healPlayer(n) { if (player.hp > 0) player.hp = Math.min(player.maxhp, player.hp + n); }
function hurtPlayer(dmg) {
  if (state !== 'playing' || player.invuln > 0) return;
  if (player.shield > 0) { player.shield--; player.invuln = 0.6; floater(player.x, player.y - 34, '护盾挡下', '#5a6a8a', 13); return; }
  var d = dmg * stats.hurtMul;
  player.hp -= d; player.invuln = 0.55; player.hitFlash = 0.25;
  cam.shake = Math.max(cam.shake, 6); sfx('hurt');
  floater(player.x, player.y - 34, '-' + Math.round(d), BLOOD, 15);
  if (player.hp <= 0) { player.hp = 0; die(); }
}

// ===== 攻击 =====
function aimAngle() {
  var t = nearestEnemy(player.x, player.y, 1000);
  if (t) return Math.atan2(t.y - player.y, t.x - player.x);
  return player.face >= 0 ? 0 : Math.PI;
}
function spawnProj(o) {
  projectiles.push({ id: eid++, x: o.x, y: o.y, vx: Math.cos(o.a) * o.speed, vy: Math.sin(o.a) * o.speed, r: o.r, dmg: o.dmg, life: o.life, pierce: o.pierce || 0, homing: !!o.homing, hitSet: new Set(), depth: 0, charge: o.charge || 0, explodeOnHit: !!o.explodeOnHit });
}
function fireRanged() {
  var f = attackForm();
  var a = aimAngle();
  var n = hasMod('mod_split') ? 3 : 1;
  var mul = (n > 1 ? 0.55 : 1) * (hasMod('mod_wide') ? 0.92 : 1);
  for (var i = 0; i < n; i++) {
    var aa = a + (i - (n - 1) / 2) * 0.2;
    spawnProj({ x: player.x + Math.cos(aa) * 18, y: player.y + Math.sin(aa) * 18, a: aa, speed: f.projSpeed * stats.projSpeedMul * (hasMod('mod_homing') ? 0.9 : 1), life: f.projLife, dmg: f.dmg * stats.dmgMul * mul, r: f.projR * (hasMod('mod_wide') ? 1.35 : 1), pierce: f.pierce + (hasMod('mod_pierce') ? 2 : 0), homing: hasMod('mod_homing') });
  }
  sfx('shoot');
}
function swingMelee() {
  var f = attackForm();
  var a = aimAngle();
  var range = f.range * (hasMod('mod_pierce') ? 1.22 : 1) * (hasMod('mod_wide') ? 1.2 : 1);
  var arc = f.arc * (hasMod('mod_wide') ? 1.35 : 1);
  var n = hasMod('mod_split') ? 3 : 1;
  var mul = (n > 1 ? 0.55 : 1) * (hasMod('mod_wide') ? 0.92 : 1);
  for (var k = 0; k < n; k++) {
    var off = (k - (n - 1) / 2) * 0.45;
    var aa = a + off;
    slashes.push({ x: player.x, y: player.y, a: aa, arc: arc, range: range, t: 0.2, max: 0.2, seed: Math.random() * 100 });
    var hitSet = new Set();
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i]; if (e.hp <= 0) continue;
      var dx = e.x - player.x, dy = e.y - player.y; var d = Math.sqrt(dx * dx + dy * dy);
      if (d > range + e.r) continue;
      if (Math.abs(angDiff(Math.atan2(dy, dx), aa)) > arc / 2) continue;
      hitSet.add(e.id);
      hitEnemy(e, f.dmg * stats.dmgMul * mul, { hitSet: hitSet, canBounce: true });
    }
  }
  sfx('slash');
}
function beamTick() {
  var f = attackForm();
  var a = aimAngle();
  var n = hasMod('mod_split') ? 3 : 1;
  var mul = n > 1 ? 0.6 : 1;
  var len = 380 * (hasMod('mod_pierce') ? 1.18 : 1);
  var w = 15 * (hasMod('mod_wide') ? 1.6 : 1);
  var dmg = f.dmg * 0.36 * stats.dmgMul * mul * (hasMod('mod_wide') ? 0.92 : 1);
  for (var k = 0; k < n; k++) {
    var aa = a + (k - (n - 1) / 2) * 0.14;
    beams.push({ a: aa, len: len, w: w, t: 0.1, x: player.x, y: player.y, seed: Math.random() * 100 });
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i]; if (e.hp <= 0) continue;
      if (distToSegment(e.x, e.y, player.x, player.y, player.x + Math.cos(aa) * len, player.y + Math.sin(aa) * len) < w / 2 + e.r) {
        hitEnemy(e, dmg, { hitSet: new Set([e.id]), canBounce: true });
      }
    }
  }
  sfx('beam');
}
function startDash(left, mul) {
  var t = nearestEnemy(player.x, player.y, 420);
  var a = t ? Math.atan2(t.y - player.y, t.x - player.x) : aimAngle();
  var d = t ? Math.min(210, dist(player.x, player.y, t.x, t.y)) : 160;
  player.dashT = 0.14; player.dashVx = Math.cos(a) * d / 0.14; player.dashVy = Math.sin(a) * d / 0.14;
  player.dashHit = new Set(); player.dashMul = mul || 1; player.dashLeft = left || 0;
  player.invuln = Math.max(player.invuln, 0.2);
  player.face = Math.cos(a) >= 0 ? 1 : -1;
  sfx('dash');
}
function fireCharge(chargeT) {
  var f = attackForm();
  var a = aimAngle();
  var n = hasMod('mod_split') ? 3 : 1;
  var mul = n > 1 ? 0.55 : 1;
  mul *= (hasMod('mod_wide') ? 0.92 : 1);
  for (var k = 0; k < n; k++) {
    var aa = a + (k - (n - 1) / 2) * 0.18;
    spawnProj({ x: player.x + Math.cos(aa) * 20, y: player.y + Math.sin(aa) * 20, a: aa, speed: f.projSpeed * stats.projSpeedMul * (hasMod('mod_homing') ? 0.9 : 1), life: 1.3, dmg: f.dmg * stats.dmgMul * (0.55 + 0.75 * chargeT) * mul, r: (f.projR + 9 * chargeT) * (hasMod('mod_wide') ? 1.35 : 1), pierce: 2 + (hasMod('mod_pierce') ? 2 : 0), homing: hasMod('mod_homing'), charge: chargeT, explodeOnHit: true });
  }
  cam.shake = Math.max(cam.shake, 2 + 4 * chargeT);
  sfx('charge');
}
function updateAttack(dt) {
  atkCd -= dt;
  var v = verbOf();
  if (v === 'charge') {
    if (attacking()) { player.charging = true; player.chargeT = Math.min(1, player.chargeT + dt / 0.9); }
    else if (player.charging) {
      player.charging = false;
      if (atkCd <= 0 && player.chargeT > 0.12) { fireCharge(player.chargeT); atkCd = attackForm().interval / stats.rateMul; }
      player.chargeT = 0;
    }
  } else if (attacking() && atkCd <= 0) {
    var f = attackForm();
    if (v === 'ranged') { fireRanged(); atkCd = f.interval / stats.rateMul; }
    else if (v === 'melee') { swingMelee(); atkCd = f.interval / stats.rateMul; }
    else if (v === 'beam') { beamTick(); atkCd = 0.1 / stats.rateMul; }
    else if (v === 'dash') { startDash(hasMod('mod_split') ? 2 : 0, 1); atkCd = f.interval / stats.rateMul * 1.15; }
    else if (v === 'orbit') { atkCd = 0; }
  }
}
function updateOrbit(dt) {
  if (verbOf() !== 'orbit') return;
  orbitAngle += dt * 3.4;
  var f = attackForm();
  var n = f.blades + (hasMod('mod_split') ? 2 : 0);
  var radius = f.radius * (hasMod('mod_wide') ? 1.2 : 1) * stats.orbitRadiusMul;
  var dmg = f.dmg * stats.dmgMul * (hasMod('mod_split') ? 0.55 : 1) * (hasMod('mod_wide') ? 0.92 : 1) * stats.orbitDmgMul;
  for (var b = 0; b < n; b++) {
    var a = orbitAngle + b / n * Math.PI * 2;
    var bx = player.x + Math.cos(a) * radius, by = player.y + Math.sin(a) * radius;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i]; if (e.hp <= 0 || e.orbitCd > 0) continue;
      if (dist(bx, by, e.x, e.y) < 26 + e.r) {
        e.orbitCd = 0.3;
        hitEnemy(e, dmg, { hitSet: new Set([e.id]), canBounce: true });
        var pdx = e.x - player.x, pdy = e.y - player.y, pdl = Math.sqrt(pdx * pdx + pdy * pdy) || 1;
        if (e.kind !== 'boss') { e.kx += pdx / pdl * 280; e.ky += pdy / pdl * 280; }
      }
    }
  }
}

// ===== 命中结算（核心：按槽位顺序执行） =====
function hitEnemy(en, dmg, opts) {
  if (!en || en.hp <= 0) return;
  opts = opts || {};
  var d = dmg;
  var crit = Math.random() < stats.crit;
  if (crit) d *= stats.critMul;
  if (en.weakT > 0) d *= 1.25;
  if (stats.lowHpDmg && player.hp / player.maxhp < 0.35) d *= (1 + stats.lowHpDmg);
  if (stats.lastSecDmg && wave.def && !wave.def.boss && wave.time > wave.duration - 6) d *= (1 + stats.lastSecDmg);
  damageEnemy(en, d, { crit: crit });
  if (stats.leech > 0) healPlayer(d * stats.leech);
  var ctx = { en: en, dmg: d, hitSet: opts.hitSet || new Set([en.id]), depth: opts.depth || 0, canBounce: opts.canBounce !== false };
  for (var i = 0; i < chain.mods.length; i++) {
    var mid = chain.mods[i];
    if (mid) applyChainMod(mid, ctx);
  }
}
function applyChainMod(mid, ctx) {
  switch (mid) {
    case 'mod_gather': applyGather(ctx.en); break;
    case 'mod_weak': ctx.en.weakT = 3; break;
    case 'mod_brand': ctx.en.brandT = 4; break;
    case 'mod_ricochet': doRicochet(ctx); break;
    case 'mod_fuse': doFuse(ctx); break;
    case 'mod_thunder': doThunder(ctx); break;
    case 'mod_ember': doEmber(ctx); break;
    case 'elem_fire': applyElem(ctx.en, 'fire', ctx.dmg); break;
    case 'elem_ice': applyElem(ctx.en, 'ice', ctx.dmg); break;
    case 'elem_volt': applyElem(ctx.en, 'volt', ctx.dmg); break;
  }
}
function applyGather(en) {
  en.gatherT = 2.6; en.gatherAt = gameTime;
  var list = enemies.filter(function (e) { return e.hp > 0 && e.gatherT > 0; });
  if (list.length > 4) {
    list.sort(function (a, b) { return (a.gatherAt || 0) - (b.gatherAt || 0); });
    while (list.length > 4) { var old = list.shift(); if (old !== en) old.gatherT = 0; else { list.push(old); break; } }
  }
}
function doRicochet(ctx) {
  if (!ctx.canBounce || ctx.depth >= 3) return;
  var en = ctx.en;
  var range = 230 * stats.bounceRangeMul, mul = 0.55, jumps = 1, tag = null;
  if (en.gatherT > 0) { en.gatherT = 0; range = 520 * stats.bounceRangeMul; mul = 0.75; jumps = 3; tag = '磁暴'; }
  if (hasMod('mod_split')) jumps += 1;
  var cur = en;
  for (var j = 0; j < jumps; j++) {
    var t = nearestEnemy(cur.x, cur.y, range, ctx.hitSet);
    if (!t) break;
    ctx.hitSet.add(t.id);
    particles.push({ x: cur.x, y: cur.y, tx: t.x, ty: t.y, life: 0.18, max: 0.18, line: true, color: '#2a2218' });
    hitEnemy(t, ctx.dmg * mul, { canBounce: false, depth: ctx.depth + 1, hitSet: ctx.hitSet, quiet: true });
    cur = t;
  }
  if (tag) announceRecipe(tag);
}
function doFuse(ctx) {
  var en = ctx.en;
  if (en.weakT <= 0) return;
  var plague = hasRecipe('plague');
  var disaster = hasRecipe('disaster');
  en.weakT = 0;
  var r = 72 * stats.explodeR, d = (ctx.dmg * 0.9 + 6) * stats.explodeD;
  if (plague) { r *= 1.35; d *= 1.15; }
  if (disaster) { r *= 1.6; d *= 1.5; }
  explode(en.x, en.y, d, r, { label: disaster ? '天灾' : (plague ? '瘟疫引信' : null) });
  if (plague) {
    for (var i = 0; i < enemies.length; i++) { var e = enemies[i]; if (e !== en && e.hp > 0 && dist(e.x, e.y, en.x, en.y) < r) e.weakT = 3; }
  }
  if (disaster) announceRecipe('天灾');
  else if (plague) announceRecipe('瘟疫引信');
}
function doThunder(ctx) {
  var en = ctx.en;
  if (en.brandT <= 0 || ctx.depth >= 3) return;
  en.brandT = 0;
  var jumps = hasRecipe('chain') ? 5 : 3;
  var hit = new Set([en.id]);
  var cur = en;
  for (var j = 0; j < jumps; j++) {
    var t = null, bd = 280 * 280;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i]; if (e.hp <= 0 || hit.has(e.id)) continue;
      var d2 = dist2(cur.x, cur.y, e.x, e.y);
      if (d2 < bd) { bd = d2; t = e; }
    }
    if (!t) break;
    hit.add(t.id);
    particles.push({ x: cur.x, y: cur.y, tx: t.x, ty: t.y, life: 0.2, max: 0.2, line: true, color: '#c9a23a', bolt: true });
    hitEnemy(t, ctx.dmg * 0.6, { canBounce: false, depth: ctx.depth + 1, hitSet: ctx.hitSet, quiet: true });
    cur = t;
  }
  if (hasRecipe('chain')) announceRecipe('连锁');
}
function doEmber(ctx) {
  if (ctx.en.emberCd > 0) return;
  ctx.en.emberCd = 0.4;
  booms.push({ t: 0.28, x: ctx.en.x, y: ctx.en.y, dmg: ctx.dmg * 0.5 * stats.explodeD, r: 46 * stats.explodeR });
}
function applyElem(en, type, dmg) {
  if (type === 'fire') {
    if (en.slowT > 0 || en.freeze > 0) { en.slowT = 0; en.freeze = 0; damageEnemy(en, dmg * 0.35, {}); floater(en.x, en.y - en.r - 10, '融化', '#b08a3e', 13); }
    en.burnT = 3;
  } else if (type === 'ice') {
    if (en.burnT > 0) { en.burnT = 0; damageEnemy(en, dmg * 0.35, {}); floater(en.x, en.y - en.r - 10, '融化', '#b08a3e', 13); }
    en.slowT = 2.5; en.freeze = (en.freeze || 0) + 1;
    if (en.freeze >= 3) { en.freeze = 0; en.stunT = 1; floater(en.x, en.y - en.r - 10, '冻结', '#5a6a8a', 13); }
  } else if (type === 'volt') {
    if (en.slowT > 0) { en.slowT = 0; damageEnemy(en, dmg * 0.4, {}); for (var i = 0; i < enemies.length; i++) { var e = enemies[i]; if (e !== en && e.hp > 0 && dist(e.x, e.y, en.x, en.y) < 90) damageEnemy(e, dmg * 0.3, {}); } floater(en.x, en.y - en.r - 10, '超导', '#5a6a8a', 13); }
    else if (en.burnT > 0) { en.burnT = 0; explode(en.x, en.y, dmg * 0.5, 62 * stats.explodeR, {}); floater(en.x, en.y - en.r - 10, '过载', '#b08a3e', 13); }
    if (Math.random() < 0.35) {
      var n = 0;
      for (var k = 0; k < enemies.length && n < 2; k++) {
        var t = enemies[k]; if (t === en || t.hp <= 0) continue;
        if (dist(t.x, t.y, en.x, en.y) < 190) {
          particles.push({ x: en.x, y: en.y, tx: t.x, ty: t.y, life: 0.16, max: 0.16, line: true, color: '#c9a23a', bolt: true });
          damageEnemy(t, dmg * 0.4, {}); n++;
        }
      }
    }
  }
}
function explode(x, y, dmg, r, opts) {
  opts = opts || {};
  for (var i = 0; i < enemies.length; i++) {
    var e = enemies[i]; if (e.hp <= 0) continue;
    var d = dist(e.x, e.y, x, y);
    if (d < r + e.r) {
      var falloff = 1 - 0.3 * (d / r);
      damageEnemy(e, dmg * falloff, {});
    }
  }
  particles.push({ x: x, y: y, ring: true, r: r, life: 0.3, max: 0.3, color: '#2a2218' });
  for (var k = 0; k < 10; k++) { var a = Math.random() * Math.PI * 2, sp = rand(60, 220); particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.25, 0.5), max: 0.5, r: rand(2, 5), color: '#2a2218' }); }
  cam.shake = Math.max(cam.shake, 4);
  sfx('boom');
}
function damageEnemy(e, dmg, opts) {
  if (!e || e.hp <= 0) return;
  opts = opts || {};
  e.hp -= dmg; e.hitFlash = 0.12;
  floaters.push({ x: e.x + rand(-8, 8), y: e.y - e.r - 6, text: Math.round(dmg), color: opts.crit ? '#b03a2a' : '#1e1812', size: opts.crit ? 17 : 13, t: 0.7, vy: -42 });
  for (var k = 0; k < 3; k++) { var a = Math.random() * Math.PI * 2, sp = rand(30, 120); particles.push({ x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.25, max: 0.25, r: rand(1.5, 3), color: '#2a2218' }); }
  if (e.hp <= 0) killEnemy(e);
}
function killEnemy(e) {
  if (e.dead) return;
  e.dead = true; e.hp = 0;
  run.kills++; wave.kills++;
  if (e.kind === 'boss') {
    for (var b = 0; b < 12; b++) coins.push({ x: e.x + rand(-20, 20), y: e.y + rand(-20, 20), vx: rand(-140, 140), vy: rand(-180, -60), v: 1, t: 14 });
    winTimer = 1.4; cam.shake = 14; sfx('bossdie');
  } else {
    var n = 1 + (Math.random() < 0.3 ? 1 : 0);
    for (var i = 0; i < n; i++) coins.push({ x: e.x + rand(-6, 6), y: e.y + rand(-6, 6), vx: rand(-70, 70), vy: rand(-110, -30), v: 1, t: 12 });
  }
  if (e.kind === 'thief' && e.stolen > 0) { for (var s = 0; s < e.stolen; s++) coins.push({ x: e.x, y: e.y, vx: rand(-100, 100), vy: rand(-140, -40), v: 1, t: 12 }); }
  if (e.kind === 'splitter') {
    for (var c = 0; c < 2; c++) { var ch = spawnEnemy('xiaozu_small', e.x + rand(-14, 14), e.y + rand(-14, 14)); if (ch) { ch.kx = rand(-140, 140); ch.ky = rand(-140, 140); } }
  }
  for (var k = 0; k < 10; k++) { var a = Math.random() * Math.PI * 2, sp = rand(40, 180); particles.push({ x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rand(0.2, 0.45), max: 0.45, r: rand(2, 4.5), color: '#2a2218' }); }
  if (stats.killHeal) healPlayer(stats.killHeal);
  sfx('kill');
}
function announceRecipe(name) {
  var now = performance.now(); if (now - lastRecipeToast < 1800) return; lastRecipeToast = now;
  toast(name + '！'); sfx('recipe');
}
function floater(x, y, text, color, size) { floaters.push({ x: x, y: y, text: text, color: color || '#1e1812', size: size || 13, t: 0.7, vy: -42 }); }
function toast(msg) {
  var el = document.getElementById('toast'); if (!el) return;
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1400);
}

// ===== 玩家更新 =====
function updatePlayer(dt) {
  player.invuln = Math.max(0, player.invuln - dt);
  player.hitFlash = Math.max(0, player.hitFlash - dt);
  if (player.dashT > 0) {
    player.dashT -= dt;
    player.x += player.dashVx * dt; player.y += player.dashVy * dt;
    var f = attackForm();
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i]; if (e.hp <= 0 || player.dashHit.has(e.id)) continue;
      if (dist(player.x, player.y, e.x, e.y) < 46 + e.r) {
        player.dashHit.add(e.id);
        hitEnemy(e, f.dmg * stats.dmgMul * player.dashMul, { hitSet: new Set([e.id]), canBounce: true });
      }
    }
    if (player.dashT <= 0 && player.dashLeft > 0) { var l = player.dashLeft - 1; startDash(l, 0.55); }
  } else {
    var mx = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
    var my = (keys['s'] || keys['arrowdown'] ? 1 : 0) - (keys['w'] || keys['arrowup'] ? 1 : 0);
    if (joy.active) { mx += joy.dx; my += joy.dy; }
    var len = Math.sqrt(mx * mx + my * my);
    if (len > 0.01) {
      mx /= len; my /= len;
      var sp = player.speed * stats.moveMul * (player.charging ? 0.6 : 1);
      player.x += mx * sp * dt; player.y += my * sp * dt;
      player.walkT += dt; player.face = mx >= 0 ? 1 : -1; player.moving = true;
    } else { player.moving = false; }
  }
  player.x = clamp(player.x, 20, WORLD_W - 20);
  player.y = clamp(player.y, 20, WORLD_H - 20);
  if (stats.regen) healPlayer(stats.regen * dt);
}
function updateCamera(dt) {
  var tx = clamp(player.x - W / 2, 0, WORLD_W - W), ty = clamp(player.y - H / 2, 0, WORLD_H - H);
  cam.x += (tx - cam.x) * Math.min(1, dt * 8); cam.y += (ty - cam.y) * Math.min(1, dt * 8);
  cam.shake *= Math.pow(0.02, dt);
  if (cam.shake < 0.2) cam.shake = 0;
}
