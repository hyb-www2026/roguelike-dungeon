// ===== 绘制（手绘墨线风） =====
var DPR = 1;

function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
function wobblyCircle(cx, cy, r, seed, amp) {
  var n = 10; ctx.beginPath();
  for (var i = 0; i < n; i++) {
    var a = i / n * Math.PI * 2;
    var rr = r * (1 + jitter(seed || 0, i) * (amp === undefined ? 0.06 : amp));
    var x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}
function inkCircle(cx, cy, r, seed, fill, stroke, lw, amp) {
  wobblyCircle(cx, cy, r, seed, amp);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke !== false) { ctx.strokeStyle = stroke || INK; ctx.lineWidth = lw || 2.5; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function inkRect(x, y, w, h, seed, fill, stroke, lw) {
  var pts = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  ctx.beginPath();
  for (var i = 0; i < 4; i++) {
    var px = pts[i][0] + jitter(seed || 0, i) * 2.5, py = pts[i][1] + jitter(seed || 0, i + 5) * 2.5;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke !== false) { ctx.strokeStyle = stroke || INK; ctx.lineWidth = lw || 2.5; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function inkLine(x1, y1, x2, y2, seed, color, lw) {
  ctx.beginPath(); ctx.moveTo(x1, y1);
  var mx = (x1 + x2) / 2 + jitter(seed || 0, 1) * 4, my = (y1 + y2) / 2 + jitter(seed || 0, 2) * 4;
  ctx.quadraticCurveTo(mx, my, x2, y2);
  ctx.strokeStyle = color || INK; ctx.lineWidth = lw || 2.5; ctx.lineCap = 'round'; ctx.stroke();
}
function inkText(txt, x, y, size, color, align, stroke) {
  ctx.font = 'bold ' + (size || 14) + 'px "KaiTi","STKaiti","Kaiti SC",serif';
  ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineWidth = 3; ctx.strokeStyle = stroke; ctx.strokeText(txt, x, y); }
  ctx.fillStyle = color || INK; ctx.fillText(txt, x, y);
}
function drawEyes(x, y, r, face, angry) {
  var ex = r * 0.34, ey = -r * 0.12;
  for (var s = -1; s <= 1; s += 2) {
    ctx.fillStyle = '#f5ecd8'; wobblyCircle(x + s * ex, y + ey, r * 0.2, s + r, 0.02); ctx.fill();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + s * ex + face * r * 0.06, y + ey, r * 0.09, 0, Math.PI * 2); ctx.fill();
    if (angry) { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + s * ex - r * 0.2, y + ey - r * 0.26); ctx.lineTo(x + s * ex + r * 0.2, y + ey - r * 0.14); ctx.stroke(); }
  }
}

function buildBg() {
  var c = document.createElement('canvas'); c.width = WORLD_W; c.height = WORLD_H;
  var g = c.getContext('2d');
  g.fillStyle = PAPER; g.fillRect(0, 0, WORLD_W, WORLD_H);
  var grd = g.createRadialGradient(WORLD_W / 2, WORLD_H / 2, 120, WORLD_W / 2, WORLD_H / 2, 900);
  grd.addColorStop(0, 'rgba(255,246,220,.35)'); grd.addColorStop(1, 'rgba(120,95,60,.30)');
  g.fillStyle = grd; g.fillRect(0, 0, WORLD_W, WORLD_H);
  // 笔记本网格
  g.strokeStyle = 'rgba(70,55,35,.07)'; g.lineWidth = 1;
  for (var x = 0; x <= WORLD_W; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, WORLD_H); g.stroke(); }
  for (var y = 0; y <= WORLD_H; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(WORLD_W, y); g.stroke(); }
  // 纸纹 / 污渍 / 墨点
  for (var i = 0; i < 260; i++) {
    g.fillStyle = 'rgba(90,70,45,' + (0.03 + Math.random() * 0.05) + ')';
    g.beginPath(); g.ellipse(Math.random() * WORLD_W, Math.random() * WORLD_H, 10 + Math.random() * 70, 6 + Math.random() * 40, Math.random() * 3, 0, Math.PI * 2); g.fill();
  }
  for (var k = 0; k < 26; k++) {
    g.strokeStyle = 'rgba(30,24,18,.10)'; g.lineWidth = 1.2 + Math.random() * 2;
    g.beginPath(); g.arc(Math.random() * WORLD_W, Math.random() * WORLD_H, 18 + Math.random() * 40, 0, Math.PI * 2); g.stroke();
  }
  for (var b = 0; b < 90; b++) {
    g.fillStyle = 'rgba(30,24,18,' + (0.05 + Math.random() * 0.1) + ')';
    g.beginPath(); g.arc(Math.random() * WORLD_W, Math.random() * WORLD_H, 1 + Math.random() * 3.5, 0, Math.PI * 2); g.fill();
  }
  // 边框
  g.strokeStyle = 'rgba(30,24,18,.35)'; g.lineWidth = 6; g.strokeRect(12, 12, WORLD_W - 24, WORLD_H - 24);
  g.strokeStyle = 'rgba(30,24,18,.18)'; g.lineWidth = 2; g.strokeRect(24, 24, WORLD_W - 48, WORLD_H - 48);
  bgCanvas = c;
}

function drawPlayer() {
  var p = player; if (p.hp <= 0) return;
  var bob = p.moving ? Math.sin(p.walkT * 12) * 2 : Math.sin(gameTime * 3) * 1.2;
  ctx.save();
  if (p.invuln > 0 && Math.floor(gameTime * 20) % 2 === 0) ctx.globalAlpha = 0.5;
  // 影子
  ctx.fillStyle = 'rgba(20,15,10,.28)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + p.r + 4, p.r * 0.95, 5, 0, 0, Math.PI * 2); ctx.fill();
  // 书包
  inkRect(p.x - p.face * 16 - 6, p.y - 10 + bob, 12, 20, 7, '#6a5a3a', INK, 2.2);
  // 身体
  inkCircle(p.x, p.y + bob, p.r, 11, '#f1e7cd', INK, 3);
  // 头发
  ctx.fillStyle = INK; ctx.beginPath();
  ctx.arc(p.x, p.y - 4 + bob, p.r * 0.92, Math.PI * 1.05, Math.PI * 1.95); ctx.lineTo(p.x + p.r * 0.8, p.y - 2 + bob); ctx.quadraticCurveTo(p.x, p.y - 12 + bob, p.x - p.r * 0.8, p.y - 2 + bob); ctx.closePath(); ctx.fill();
  // 眼睛
  drawEyes(p.x, p.y + 2 + bob, p.r * 0.9, p.face, false);
  // 嘴
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y + 7 + bob, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  // 武器
  var v = verbOf();
  if (v === 'ranged') { inkLine(p.x + p.face * 14, p.y + 2, p.x + p.face * 26, p.y - 6, 3, INK, 3); }
  else if (v === 'melee') { inkLine(p.x + p.face * 14, p.y + 4, p.x + p.face * 32, p.y - 14, 3, '#8a8a8a', 4); }
  else if (v === 'charge') { inkCircle(p.x + p.face * 20, p.y + 2, 7, 5, '#8a2b1f', INK, 2.5); }
  // 蓄力环
  if (p.charging) {
    var cr = 24 + p.chargeT * 22;
    ctx.strokeStyle = p.chargeT >= 1 ? '#8a2b1f' : 'rgba(30,24,18,.7)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y, cr, 0, Math.PI * 2 * p.chargeT); ctx.stroke();
    if (p.chargeT >= 1) { ctx.strokeStyle = 'rgba(138,43,31,.45)'; ctx.beginPath(); ctx.arc(p.x, p.y, cr + 4, 0, Math.PI * 2); ctx.stroke(); }
  }
  // 护盾
  if (p.shield > 0) {
    ctx.strokeStyle = 'rgba(90,106,138,.85)'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 9, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawEnemy(e) {
  var x = e.x, y = e.y, r = e.r, seed = e.seed;
  ctx.save();
  // 影子
  ctx.fillStyle = 'rgba(20,15,10,.22)'; ctx.beginPath(); ctx.ellipse(x, y + r + 3, r * 0.9, 4, 0, 0, Math.PI * 2); ctx.fill();
  // 聚拢光环
  if (e.gatherT > 0) {
    ctx.strokeStyle = 'rgba(120,80,160,.85)'; ctx.lineWidth = 3; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.arc(x, y, r + 7, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }
  // 减速 / 冰冻
  if (e.slowT > 0 || e.stunT > 0) { ctx.fillStyle = 'rgba(90,106,138,.28)'; wobblyCircle(x, y, r + 3, seed, 0.05); ctx.fill(); }
  if (e.burnT > 0) { ctx.fillStyle = 'rgba(200,90,40,.20)'; wobblyCircle(x, y, r + 4, seed, 0.05); ctx.fill(); }
  var bodyColor = e.color;
  if (e.kind === 'boss') {
    if (e.enraged) { ctx.fillStyle = 'rgba(138,43,31,.22)'; wobblyCircle(x, y, r + 16 + Math.sin(gameTime * 6) * 3, seed, 0.05); ctx.fill(); }
    // 王冠
    ctx.fillStyle = GOLDC; ctx.beginPath();
    ctx.moveTo(x - r * 0.7, y - r * 0.72); ctx.lineTo(x - r * 0.6, y - r * 1.25); ctx.lineTo(x - r * 0.25, y - r * 0.95);
    ctx.lineTo(x, y - r * 1.4); ctx.lineTo(x + r * 0.25, y - r * 0.95); ctx.lineTo(x + r * 0.6, y - r * 1.25); ctx.lineTo(x + r * 0.7, y - r * 0.72);
    ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    inkCircle(x, y, r, seed, bodyColor, INK, 3.5);
    drawEyes(x, y, r, e.face, true);
    // 大嘴
    ctx.strokeStyle = '#f0e2c4'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y + r * 0.25, r * 0.45, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    for (var t = -2; t <= 2; t++) { ctx.beginPath(); ctx.moveTo(x + t * r * 0.15, y + r * 0.45); ctx.lineTo(x + t * r * 0.15, y + r * 0.68); ctx.stroke(); }
  } else if (e.kind === 'charger') {
    // 三角冲锋怪
    var dir = e.state === 1 || e.state === 2 ? e.dashDir : Math.atan2(player.y - y, player.x - x);
    ctx.save(); ctx.translate(x, y); ctx.rotate(dir);
    ctx.beginPath(); ctx.moveTo(r * 1.15, 0); ctx.lineTo(-r * 0.8, -r * 0.9); ctx.lineTo(-r * 0.5, 0); ctx.lineTo(-r * 0.8, r * 0.9); ctx.closePath();
    ctx.fillStyle = bodyColor; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.fillStyle = '#f5ecd8'; ctx.beginPath(); ctx.arc(r * 0.35, -r * 0.3, r * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.35, r * 0.3, r * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(r * 0.42, -r * 0.3, r * 0.08, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.42, r * 0.3, r * 0.08, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (e.state === 1) {
      ctx.strokeStyle = 'rgba(138,43,31,.75)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(e.dashDir) * 240, y + Math.sin(e.dashDir) * 240); ctx.stroke(); ctx.setLineDash([]);
    }
  } else if (e.kind === 'shooter') {
    inkRect(x - r, y - r * 0.85, r * 2, r * 1.7, seed, bodyColor, INK, 3);
    ctx.strokeStyle = 'rgba(240,226,196,.55)'; ctx.lineWidth = 2;
    for (var ln = -1; ln <= 1; ln++) { ctx.beginPath(); ctx.moveTo(x - r * 0.6, y + ln * r * 0.38); ctx.lineTo(x + r * 0.6, y + ln * r * 0.38); ctx.stroke(); }
    drawEyes(x, y - r * 0.1, r * 0.8, e.face, false);
  } else if (e.kind === 'caller') {
    ctx.beginPath(); ctx.arc(x, y - r * 0.1, r * 0.95, Math.PI, 0); ctx.lineTo(x + r * 0.9, y + r * 0.75); ctx.lineTo(x - r * 0.9, y + r * 0.75); ctx.closePath();
    ctx.fillStyle = bodyColor; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
    inkCircle(x, y + r * 0.95, r * 0.22, seed, INK, INK, 2);
    drawEyes(x, y + r * 0.1, r * 0.7, e.face, false);
  } else if (e.kind === 'teleporter') {
    ctx.beginPath(); ctx.arc(x, y - r * 0.2, r, Math.PI, 0); ctx.lineTo(x + r, y + r * 0.5);
    for (var w = 0; w < 4; w++) { ctx.quadraticCurveTo(x + r * (0.75 - w * 0.5), y + r * (w % 2 ? 0.2 : 0.9), x + r * (0.5 - w * 0.5), y + r * 0.5); }
    ctx.lineTo(x - r, y + r * 0.5); ctx.closePath();
    ctx.fillStyle = bodyColor; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
    drawEyes(x, y - r * 0.1, r * 0.8, e.face, false);
  } else if (e.kind === 'thief') {
    inkCircle(x, y, r, seed, bodyColor, INK, 2.8);
    // 面罩
    ctx.fillStyle = INK; ctx.fillRect(x - r * 0.85, y - r * 0.35, r * 1.7, r * 0.34);
    ctx.fillStyle = '#f5ecd8'; ctx.beginPath(); ctx.arc(x - r * 0.3 + e.face * 2, y - r * 0.18, r * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + r * 0.3 + e.face * 2, y - r * 0.18, r * 0.12, 0, Math.PI * 2); ctx.fill();
    // 赃物袋
    inkCircle(x + r * 0.7, y + r * 0.55, r * 0.42, seed + 3, '#c9b790', INK, 2);
  } else if (e.kind === 'splitter') {
    inkCircle(x - r * 0.35, y - r * 0.2, r * 0.72, seed, bodyColor, INK, 2.8);
    inkCircle(x + r * 0.45, y + r * 0.15, r * 0.62, seed + 2, bodyColor, INK, 2.8);
    drawEyes(x - r * 0.35, y - r * 0.25, r * 0.6, e.face, false);
  } else if (e.type === 'zuoye') {
    inkRect(x - r * 0.85, y - r, r * 1.7, r * 2, seed, bodyColor, INK, 3);
    ctx.strokeStyle = 'rgba(30,24,18,.5)'; ctx.lineWidth = 2;
    for (var q = -2; q <= 2; q++) { ctx.beginPath(); ctx.moveTo(x - r * 0.5, y + q * r * 0.32); ctx.lineTo(x + r * 0.5, y + q * r * 0.32); ctx.stroke(); }
    drawEyes(x, y - r * 0.55, r * 0.7, e.face, false);
  } else {
    inkCircle(x, y, r, seed, bodyColor, INK, 3);
    drawEyes(x, y, r, e.face, false);
  }
  // 受击闪白
  if (e.hitFlash > 0) { ctx.fillStyle = 'rgba(255,250,235,' + (e.hitFlash / 0.12 * 0.6) + ')'; wobblyCircle(x, y, r + 2, seed, 0.05); ctx.fill(); }
  // 状态标记
  if (e.weakT > 0) inkText('破', x - r - 8, y - r - 4, 14, '#8a2b1f', 'center', PAPER_L);
  if (e.gatherT > 0) inkText('聚', x, y - r - 12, 14, '#5a3a7a', 'center', PAPER_L);
  if (e.brandT > 0) inkText('烙', x + r + 8, y - r - 4, 14, '#b08a3e', 'center', PAPER_L);
  if (e.stunT > 0) inkText('冻', x, y + r + 12, 13, '#3a4a6a', 'center', PAPER_L);
  // 血条
  if (e.hp < e.maxhp && e.kind !== 'boss') {
    var bw = Math.max(20, r * 2);
    ctx.fillStyle = 'rgba(30,24,18,.75)'; ctx.fillRect(x - bw / 2, y - r - 10, bw, 4);
    ctx.fillStyle = '#b3422e'; ctx.fillRect(x - bw / 2, y - r - 10, bw * clamp(e.hp / e.maxhp, 0, 1), 4);
  }
  ctx.restore();
}

function draw() {
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.fillStyle = '#1a150f'; ctx.fillRect(0, 0, W, H);
  var sx = cam.shake > 0 ? rand(-cam.shake, cam.shake) : 0, sy = cam.shake > 0 ? rand(-cam.shake, cam.shake) : 0;
  ctx.save(); ctx.translate(-cam.x + sx, -cam.y + sy);
  if (bgCanvas) ctx.drawImage(bgCanvas, 0, 0);
  var i;
  // 点名圈
  for (i = 0; i < zones.length; i++) {
    var z = zones[i], k = clamp(z.t / z.max, 0, 1);
    ctx.fillStyle = 'rgba(138,43,31,.12)'; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(138,43,31,.8)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#8a2b1f'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(z.x, z.y, z.r - 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - k)); ctx.stroke();
    inkText('点名', z.x, z.y, 14, '#8a2b1f', 'center', PAPER_L);
  }
  // 金币
  for (i = 0; i < coins.length; i++) {
    var c = coins[i];
    inkCircle(c.x, c.y, 6, i, GOLDC, INK, 2, 0.1);
    inkText('¥', c.x, c.y + 0.5, 9, INK, 'center');
  }
  // 聚拢连线
  for (i = 0; i < enemies.length; i++) {
    var a = enemies[i]; if (a.gatherT <= 0) continue;
    for (var j = i + 1; j < enemies.length; j++) {
      var b = enemies[j]; if (b.gatherT <= 0) continue;
      if (dist(a.x, a.y, b.x, b.y) < 320) {
        ctx.strokeStyle = 'rgba(120,80,160,.45)'; ctx.lineWidth = 2; ctx.setLineDash([4, 5]);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
      }
    }
  }
  // 敌人
  for (i = 0; i < enemies.length; i++) if (!enemies[i].dead) drawEnemy(enemies[i]);
  // 环绕飞刃
  if (verbOf() === 'orbit' && state !== 'menu') {
    var f = attackForm();
    var n = f.blades + (hasMod('mod_split') ? 2 : 0);
    var radius = f.radius * (hasMod('mod_wide') ? 1.2 : 1) * stats.orbitRadiusMul;
    for (var bIdx = 0; bIdx < n; bIdx++) {
      var ang = orbitAngle + bIdx / n * Math.PI * 2;
      var bx = player.x + Math.cos(ang) * radius, by = player.y + Math.sin(ang) * radius;
      ctx.save(); ctx.translate(bx, by); ctx.rotate(ang + Math.PI / 2);
      ctx.beginPath(); ctx.arc(0, 0, 15, -1.0, 1.0); ctx.quadraticCurveTo(-6, 0, 15 * Math.cos(-1.0), 15 * Math.sin(-1.0)); ctx.closePath();
      ctx.fillStyle = 'rgba(240,232,212,.9)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(30,24,18,.14)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 6]);
    ctx.beginPath(); ctx.arc(player.x, player.y, radius, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  }
  // 剑气
  for (i = 0; i < slashes.length; i++) {
    var s = slashes[i], al = clamp(s.t / s.max, 0, 1);
    ctx.save(); ctx.globalAlpha = al * 0.9;
    ctx.fillStyle = 'rgba(241,231,205,.45)'; ctx.beginPath(); ctx.moveTo(s.x, s.y);
    ctx.arc(s.x, s.y, s.range, s.a - s.arc / 2, s.a + s.arc / 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(s.x, s.y, s.range, s.a - s.arc / 2, s.a + s.arc / 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(30,24,18,.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x, s.y, s.range * 0.62, s.a - s.arc * 0.4, s.a + s.arc * 0.4); ctx.stroke();
    ctx.restore();
  }
  // 弹体
  for (i = 0; i < projectiles.length; i++) {
    var p = projectiles[i];
    var pl = Math.sqrt(p.vx * p.vx + p.vy * p.vy) || 1;
    ctx.strokeStyle = 'rgba(30,24,18,.35)'; ctx.lineWidth = Math.max(2, p.r * 0.7); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx / pl * (p.r * 2.4), p.y - p.vy / pl * (p.r * 2.4)); ctx.stroke();
    inkCircle(p.x, p.y, p.r, i, p.charge > 0 ? '#c9a23a' : '#f1e7cd', INK, 2.4, 0.08);
    if (p.charge > 0) { ctx.strokeStyle = 'rgba(138,43,31,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x, p.y, p.r + 4 + p.charge * 4, 0, Math.PI * 2); ctx.stroke(); }
  }
  // 敌弹
  for (i = 0; i < ebullets.length; i++) {
    var eb = ebullets[i];
    inkCircle(eb.x, eb.y, eb.r, i, eb.color || '#7a2a4a', INK, 2, 0.1);
    ctx.strokeStyle = 'rgba(30,24,18,.4)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(eb.x, eb.y, eb.r + 3, 0, Math.PI * 2); ctx.stroke();
  }
  // 光束
  for (i = 0; i < beams.length; i++) {
    var bm = beams[i], ba = clamp(bm.t / 0.1, 0, 1);
    ctx.save(); ctx.globalAlpha = ba;
    ctx.strokeStyle = INK; ctx.lineWidth = bm.w + 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(bm.x + Math.cos(bm.a) * bm.len, bm.y + Math.sin(bm.a) * bm.len); ctx.stroke();
    ctx.strokeStyle = '#f1e7cd'; ctx.lineWidth = bm.w; ctx.beginPath(); ctx.moveTo(bm.x, bm.y); ctx.lineTo(bm.x + Math.cos(bm.a) * bm.len, bm.y + Math.sin(bm.a) * bm.len); ctx.stroke();
    ctx.restore();
  }
  // 粒子
  for (i = 0; i < particles.length; i++) {
    var pt = particles[i], pa = clamp(pt.life / pt.max, 0, 1);
    ctx.save(); ctx.globalAlpha = pa;
    if (pt.line) { ctx.strokeStyle = pt.color || INK; ctx.lineWidth = pt.bolt ? 3 : 2.5; ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pt.tx, pt.ty); ctx.stroke(); }
    else if (pt.ring) { ctx.strokeStyle = pt.color || INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r * (1.15 - pa * 0.35), 0, Math.PI * 2); ctx.stroke(); }
    else { ctx.fillStyle = pt.color || INK; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r || 3, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  drawPlayer();
  // 飘字
  for (i = 0; i < floaters.length; i++) {
    var fl = floaters[i], fa = clamp(fl.t / 0.7, 0, 1);
    ctx.save(); ctx.globalAlpha = Math.min(1, fa * 1.6);
    inkText(fl.text, fl.x, fl.y, fl.size, fl.color, 'center', PAPER_L);
    ctx.restore();
  }
  ctx.restore();
}

// ===== HUD / 链条 =====
function renderHUD() {
  var p = player;
  var hf = document.getElementById('hpfill'), ht = document.getElementById('hptext');
  if (hf) hf.style.width = clamp(p.hp / p.maxhp * 100, 0, 100) + '%';
  if (ht) ht.textContent = Math.ceil(p.hp) + ' / ' + Math.round(p.maxhp);
  var def = WEEKS[Math.min(run.week, WEEKS.length - 1)];
  var wt = document.getElementById('weekText'); if (wt) wt.textContent = def ? def.name : '';
  var tt = document.getElementById('timeText');
  if (tt) tt.textContent = (wave.def && wave.def.boss) ? 'BOSS' : fmtTime(Math.max(0, (wave.duration || 0) - wave.time));
  var gt = document.getElementById('goldText'); if (gt) gt.textContent = Math.floor(run.gold);
  var kt = document.getElementById('killText'); if (kt) kt.textContent = '击杀 ' + run.kills;
  var bb = document.getElementById('bossbar'), bf = document.getElementById('bossfill'), bn = document.getElementById('bossName');
  if (bb) {
    if (wave.boss && !wave.boss.dead && state === 'playing') {
      bb.classList.remove('hidden');
      if (bf) bf.style.width = clamp(wave.boss.hp / wave.boss.maxhp * 100, 0, 100) + '%';
      if (bn) bn.textContent = '期末大魔王' + (wave.boss.enraged ? '（狂暴）' : '');
    } else bb.classList.add('hidden');
  }
}
function renderChainBar() {
  var el = document.getElementById('chainbar'); if (!el) return;
  var html = '';
  var f = FORMS[run.formId];
  if (chain.form) html += '<div class="chain-slot on"><b>形态槽</b><span class="mod">' + MOD_BY_ID[chain.form].name + '</span></div>';
  else html += '<div class="chain-slot"><b>形态槽</b><span class="mod">' + f.name + '</span></div>';
  for (var i = 0; i < 3; i++) {
    var mid = chain.mods[i];
    if (mid) html += '<div class="chain-slot on"><b>改造 ' + (i + 1) + '</b><span class="mod">' + MOD_BY_ID[mid].name + '</span></div>';
    else html += '<div class="chain-slot empty"><b>改造 ' + (i + 1) + '</b><span class="mod">空</span></div>';
  }
  var rs = activeRecipes();
  if (rs.length) {
    html += '<div id="chain-recipes">';
    for (var r = 0; r < rs.length; r++) html += '<span class="recipe-tag">' + rs[r].name + '</span>';
    html += '</div>';
  }
  el.innerHTML = html;
}

// ===== 覆盖层（菜单 / 课间 / 暂停 / 结算） =====
function hideOverlay() { var o = document.getElementById('overlay'); if (o) { o.classList.remove('show'); o.innerHTML = ''; } }
function showOverlay(html) { var o = document.getElementById('overlay'); if (!o) return; o.innerHTML = html; o.classList.add('show'); o.scrollTop = 0; }

var KIND_NAME = { module: '模块', curio: '奇物', stat: '强化', law: '校规', meme: '梗卡' };
var RARITY_NAME = { silver: '银', gold: '金', prism: '棱彩' };
function cardTag(c) {
  if (c.kind === 'module') return (c.slot === 'form' ? '形态模块' : '改造模块') + ' · ' + (RARITY_NAME[c.rarity] || '');
  return (KIND_NAME[c.kind] || '') + ' · ' + (RARITY_NAME[c.rarity] || '');
}
function cardHTML(c, clickAttr, extraCls, priceText) {
  return '<div class="card ' + (c.rarity || 'silver') + ' ' + (extraCls || '') + '" ' + (clickAttr || '') + '>' +
    '<div class="icon">' + c.icon + '</div>' +
    '<div class="name">' + c.name + '</div>' +
    '<div class="tag">' + cardTag(c) + '</div>' +
    '<div class="desc">' + c.desc + '</div>' +
    (c.cost ? '<div class="hint">代价：' + c.cost + '</div>' : '') +
    (priceText ? '<div class="price">' + priceText + '</div>' : '') +
    '</div>';
}
function chainText() {
  var s = chain.form ? MOD_BY_ID[chain.form].name : FORMS[run.formId].name;
  var mods = [];
  for (var i = 0; i < 3; i++) if (chain.mods[i]) mods.push(MOD_BY_ID[chain.mods[i]].name);
  if (mods.length) s += ' → ' + mods.join(' → ');
  var rs = activeRecipes();
  if (rs.length) s += '（' + rs.map(function (r) { return r.name; }).join('、') + '）';
  return s;
}
function renderOverlay() {
  if (state === 'menu') {
    var html = '<div class="title">大学四年：别挂科</div>';
    html += '<div class="subtitle">改 造 你 的 攻 击 方 式 · 顺 利 毕 业</div>';
    html += '<div class="section-title">① 选身份（决定基础攻击形态）</div><div class="row">';
    for (var i = 0; i < FORM_ORDER.length; i++) {
      var f = FORMS[FORM_ORDER[i]];
      html += '<div class="card ' + (menuForm === f.id ? 'selected' : '') + '" data-form="' + f.id + '">' +
        '<div class="icon">' + f.icon + '</div><div class="name">' + f.name + '</div>' +
        '<div class="tag">基础形态</div><div class="desc">' + f.desc + '</div></div>';
    }
    html += '</div>';
    html += '<button class="big-btn" data-action="start">开 学</button>';
    html += '<div class="hint-line">WASD / 方向键移动 · 自动瞄准 · 按住 空格 / 鼠标左键 攻击<br>' +
      '每周末进入课间：免费选卡 + 商店 + 编程台（调整改造顺序、拆卸/装配）<br>' +
      '同一改造槽按顺序结算：聚拢→弹射=磁暴，破绽→引信=瘟疫引信，烙印→雷链=连锁<br>' +
      (best.week ? '最高记录：' + (best.week >= WEEKS.length ? '已毕业' : '第 ' + best.week + ' 周') + ' · 毕业 ' + (best.wins || 0) + ' 次' : '还没开过学，试试看') +
      '</div>';
    showOverlay(html);
    return;
  }
  if (state === 'break' && run.brk) {
    var brk = run.brk;
    var html2 = '<div class="break-head">' + WEEKS[run.week - 1].name + ' 结束 <span>金币 ¥' + Math.floor(run.gold) + '</span></div>';
    html2 += '<div class="week-stats">生命 ' + Math.ceil(player.hp) + ' / ' + player.maxhp + ' · 本局击杀 ' + run.kills + ' · 已修 ' + (run.week - 1) + ' / ' + WEEKS.length + ' 周</div>';
    html2 += '<div class="section-title">① 免费选一张（三选一）</div><div class="row">';
    for (var j = 0; j < brk.free.length; j++) {
      var c = CARD_BY_ID[brk.free[j]];
      html2 += cardHTML(c, 'data-card="' + c.id + '"', 'brk ' + (brk.pickedFree ? 'picked' : ''));
    }
    html2 += '</div>';
    html2 += '<div class="section-title">② 商店（用金币购买）</div><div class="row">';
    for (var k = 0; k < brk.shop.length; k++) {
      var it = brk.shop[k], sc = CARD_BY_ID[it.id];
      var affordable = run.gold >= it.price && !it.bought;
      html2 += cardHTML(sc, 'data-shop="' + k + '"', 'brk ' + (it.bought ? 'picked' : (affordable ? '' : 'picked')), it.bought ? '已购买' : '¥ ' + it.price);
    }
    html2 += '</div>';
    html2 += '<div class="row" style="margin-top:10px">';
    html2 += '<button class="small-btn" data-heal="1" ' + (run.gold < brk.healCost || player.hp >= player.maxhp ? 'disabled' : '') + '>回复 30 生命（¥' + brk.healCost + '）</button>';
    html2 += '<button class="small-btn" data-reroll="1" ' + (run.gold < (stats.freeReroll ? 0 : brk.rerollCost) ? 'disabled' : '') + '>刷新商品（' + (stats.freeReroll ? '免费' : '¥' + brk.rerollCost) + '）</button>';
    html2 += '</div>';
    // 编程台
    html2 += '<div class="bench"><div class="bench-title">③ 编程台：点击槽位可拆下，点击背包模块可装回（顺序即逻辑）</div><div class="bench-slots">';
    html2 += '<button class="slot-btn ' + (chain.form ? 'filled' : '') + '" data-slot="form"><b>形态槽</b>' + (chain.form ? MOD_BY_ID[chain.form].name : '空') + '</button>';
    for (var s = 0; s < 3; s++) {
      var sm = chain.mods[s];
      html2 += '<button class="slot-btn ' + (sm ? 'filled' : '') + '" data-slot="' + s + '"><b>改造 ' + (s + 1) + '</b>' + (sm ? MOD_BY_ID[sm].name : '空') + '</button>';
    }
    html2 += '</div><div class="bag"><span class="bag-label">背包：</span>';
    if (!modBag.length) html2 += '<span class="bag-label">（空）</span>';
    for (var b = 0; b < modBag.length; b++) {
      var bm = MOD_BY_ID[modBag[b]];
      html2 += '<button class="bag-btn" data-bag="' + bm.id + '">' + bm.name + '</button>';
    }
    html2 += '</div><div class="recipes-line">';
    for (var r = 0; r < RECIPES.length; r++) {
      var rc = RECIPES[r], on = hasRecipe(rc.id);
      html2 += '<span class="' + (on ? '' : 'off') + '">' + rc.name + '（' + rc.mods.map(function (m) { return MOD_BY_ID[m].name; }).join('→') + '）' + (on ? '✔ ' : '') + '</span>　';
    }
    html2 += '</div></div>';
    // 下周预告
    var next = WEEKS[run.week];
    if (next) {
      html2 += '<div class="week-preview"><b>下周：' + next.name + '</b><ul>';
      for (var t = 0; t < next.tips.length; t++) html2 += '<li>' + next.tips[t] + '</li>';
      html2 += '</ul>出没：' + next.pool.map(function (p) { return ENEMY_TYPES[p[0]].name; }).filter(function (v, idx, arr) { return arr.indexOf(v) === idx; }).join('、') + '</div>';
    }
    html2 += '<button class="big-btn" data-action="next">进 入 下 周</button>';
    showOverlay(html2);
    return;
  }
  if (state === 'paused') {
    showOverlay('<div class="title" style="font-size:40px">暂 停</div>' +
      '<div class="stats-list">当前：' + WEEKS[run.week].name + ' · 击杀 ' + run.kills + ' · 金币 ' + Math.floor(run.gold) + '<br>攻击链：' + chainText() + '</div>' +
      '<button class="big-btn" data-action="resume">继 续</button>' +
      '<button class="small-btn" style="margin-top:10px" data-action="menu">回到标题</button>');
    return;
  }
  if (state === 'dead' || state === 'win') {
    var win = state === 'win';
    var st = '<div class="' + (win ? 'win-title' : 'dead-title') + '">' + (win ? '顺 利 毕 业 ！' : '挂 科 了 …') + '</div>';
    st += '<div class="stats-list">' +
      (win ? '你撑过了期末周，学分到手。' : '倒在了 ' + WEEKS[run.week].name + '。') + '<br>' +
      '到达：<b>' + WEEKS[run.week].name + '</b> · 击杀：<b>' + run.kills + '</b> · 金币：<b>' + Math.floor(run.gold) + '</b><br>' +
      '最终攻击链：<b>' + chainText() + '</b><br>' +
      '本局获得：' + (Object.keys(owned).map(function (id) { return CARD_BY_ID[id] ? CARD_BY_ID[id].name : id; }).join('、') || '（无）') +
      '</div>';
    st += '<button class="big-btn" data-action="restart">再 来 一 局</button>';
    showOverlay(st);
    return;
  }
}

// ===== 流程 =====
function freshPlayer() {
  return { x: WORLD_W / 2, y: WORLD_H / 2, r: 15, hp: 100, maxhp: 100, speed: 300, invuln: 0, face: 1, walkT: 0, charging: false, chargeT: 0, dashT: 0, dashVx: 0, dashVy: 0, dashHit: new Set(), dashMul: 1, dashLeft: 0, shield: 0, hitFlash: 0, moving: false, seed: 3 };
}
function startRun(formId) {
  run = { week: 0, gold: 0, kills: 0, formId: formId || 'ranged', brk: null };
  player = freshPlayer();
  chain = { form: null, mods: [null, null, null] };
  modBag = []; owned = {}; counts = {}; stats = null;
  recalcStats();
  player.maxhp = 100 + stats.maxhp; player.hp = player.maxhp;
  var starter = STARTER_MODS[irand(0, STARTER_MODS.length - 1)];
  addModule(starter);
  recalcStats();
  player.maxhp = 100 + stats.maxhp; player.hp = player.maxhp;
  cam.x = clamp(player.x - W / 2, 0, WORLD_W - W); cam.y = clamp(player.y - H / 2, 0, WORLD_H - H);
  gameTime = 0; winTimer = -1;
  startWeek();
}
function togglePause() {
  if (state === 'playing') { state = 'paused'; renderOverlay(); }
  else if (state === 'paused') { state = 'playing'; hideOverlay(); }
}
function update(dt) {
  if (state !== 'playing') return;
  gameTime += dt;
  if (winTimer > 0) { winTimer -= dt; if (winTimer <= 0) { win(); return; } }
  wave.time += dt;
  if (wave.active) {
    wave.spawnT -= dt;
    if (wave.spawnT <= 0) {
      var cap = wave.def.cap * (stats ? stats.enemyCountMul : 1);
      if (enemies.length < cap) spawnBatch();
      wave.spawnT = wave.def.interval * rand(0.8, 1.2);
    }
    if (!wave.def.boss && wave.time >= wave.duration) { endWeek(); return; }
  }
  updatePlayer(dt);
  if (state !== 'playing') return;
  updateAttack(dt);
  updateOrbit(dt);
  updateEnemies(dt);
  updateProjectiles(dt);
  updateEbullets(dt);
  updateCoins(dt);
  updateBooms(dt);
  updateZones(dt);
  updateFx(dt);
  updateCamera(dt);
  if (state === 'playing') renderHUD();
}

// ===== 输入 =====
function bindInput() {
  window.addEventListener('keydown', function (e) {
    var k = e.key.toLowerCase();
    if (k === ' ' || k.indexOf('arrow') === 0) e.preventDefault();
    keys[k] = true;
    if (k === 'escape') togglePause();
  });
  window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener('mousedown', function (e) { if (e.button === 0) mouse.down = true; });
  window.addEventListener('mouseup', function () { mouse.down = false; });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  // 触屏：左半屏摇杆，右半屏攻击
  function touchXY(t) { var r = canvas.getBoundingClientRect(); return { x: (t.clientX - r.left) / r.width * W, y: (t.clientY - r.top) / r.height * H }; }
  canvas.addEventListener('touchstart', function (e) {
    e.preventDefault();
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i], p = touchXY(t);
      if (p.x < W * 0.45 && !joy.active) { joy.active = true; joy.id = t.identifier; joy.ox = p.x; joy.oy = p.y; joy.dx = 0; joy.dy = 0; }
      else atkTouch = true;
    }
  }, { passive: false });
  canvas.addEventListener('touchmove', function (e) {
    e.preventDefault();
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (joy.active && t.identifier === joy.id) {
        var p = touchXY(t), dx = p.x - joy.ox, dy = p.y - joy.oy, d = Math.sqrt(dx * dx + dy * dy) || 1;
        var m = Math.min(1, d / 48);
        joy.dx = dx / d * m; joy.dy = dy / d * m;
      }
    }
  }, { passive: false });
  function touchEnd(e) {
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (joy.active && t.identifier === joy.id) { joy.active = false; joy.dx = 0; joy.dy = 0; }
      else atkTouch = false;
    }
  }
  canvas.addEventListener('touchend', touchEnd);
  canvas.addEventListener('touchcancel', touchEnd);
  var pb = document.getElementById('pauseBtn'); if (pb) pb.addEventListener('click', togglePause);
  var ov = document.getElementById('overlay');
  ov.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-form],[data-card],[data-shop],[data-slot],[data-bag],[data-heal],[data-reroll],[data-action]') : null;
    if (!el) return;
    if (el.hasAttribute('disabled')) return;
    if (el.hasAttribute('data-form')) { menuForm = el.getAttribute('data-form'); renderOverlay(); return; }
    var act = el.getAttribute('data-action');
    if (act === 'start') { ensureAudio(); startRun(menuForm); return; }
    if (act === 'next') { startWeek(); return; }
    if (act === 'resume') { state = 'playing'; hideOverlay(); return; }
    if (act === 'restart') { ensureAudio(); state = 'menu'; renderOverlay(); return; }
    if (act === 'menu') { state = 'menu'; renderOverlay(); return; }
    if (state !== 'break' || !run.brk) return;
    var brk = run.brk;
    if (el.hasAttribute('data-card')) {
      if (brk.pickedFree) return;
      var id = el.getAttribute('data-card');
      if (!CARD_BY_ID[id]) return;
      brk.pickedFree = true;
      applyCard(id);
      renderOverlay();
      return;
    }
    if (el.hasAttribute('data-shop')) {
      var idx = +el.getAttribute('data-shop');
      var it = brk.shop[idx];
      if (!it || it.bought || run.gold < it.price) return;
      run.gold -= it.price; it.bought = true;
      applyCard(it.id);
      renderOverlay();
      return;
    }
    if (el.hasAttribute('data-heal')) {
      if (run.gold < brk.healCost || player.hp >= player.maxhp) return;
      run.gold -= brk.healCost; brk.healCost += 8; healPlayer(30);
      sfx('buy'); renderOverlay();
      return;
    }
    if (el.hasAttribute('data-reroll')) {
      var cost = stats.freeReroll ? 0 : brk.rerollCost;
      if (run.gold < cost) return;
      run.gold -= cost;
      if (!stats.freeReroll) brk.rerollCost += 6;
      brk.shop = rollShop(2).map(function (c) { return { id: c.id, price: cardPrice(c), bought: false }; });
      sfx('click'); renderOverlay();
      return;
    }
    if (el.hasAttribute('data-slot')) {
      removeChainMod(el.getAttribute('data-slot'));
      renderOverlay();
      return;
    }
    if (el.hasAttribute('data-bag')) {
      placeBagMod(el.getAttribute('data-bag'));
      renderOverlay();
      return;
    }
  });
}

// ===== 主循环 =====
var lastT = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (!lastT) lastT = now;
  var dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  if (state === 'playing') update(dt);
  else if (state !== 'menu' && state !== 'break' && state !== 'paused' && state !== 'dead' && state !== 'win') { /* noop */ }
  draw();
}
function init() {
  loadBest();
  resize();
  buildBg();
  bindInput();
  recalcStats();
  state = 'menu';
  renderOverlay();
  requestAnimationFrame(loop);
}
window.addEventListener('resize', function () { resize(); });
init();
