// The hero: poses, grip, idle life, sprinting and the feel of a swing.
const PIN = {can: [.42, .5, 0], tool: [.2, .8, -Math.PI / 4]}, rotH = {};
const TSCL = {sword: .88, pick: .8, axe: .8, spade: .8, bow: .8, rod: .95, hook: .7, can: .7};
function bakeHeld(k, st) { // turns a tool cleanly: every pixel takes the colour most of its area shows
  const a = ATLAS[icn(k)], T0 = ITEMS[k].tool, sc = TSCL[T0] || .8, src = bakeHeld.s[k] ??= (() => { const c = document.createElement('canvas'); c.width = a[2]; c.height = a[3]; const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(AT.n, a[0], a[1], a[2], a[3], 0, 0, a[2], a[3]); return new Uint32Array(g.getImageData(0, 0, a[2], a[3]).data.buffer); })();
  const p = T0 === 'can' ? PIN.can : PIN.tool, px = a[2] * p[0], py = a[3] * p[1], ang = st * Math.PI / 16 - p[2], ca = Math.cos(ang), sa = Math.sin(ang), c = document.createElement('canvas'); c.width = c.height = 72; const g = c.getContext('2d'), im = g.createImageData(72, 72), out = new Uint32Array(im.data.buffer);
  for (let y = 0; y < 72; y++) for (let x = 0; x < 72; x++) { const du = (x - 35.5) / sc, dv = (y - 35.5) / sc, UX = du * ca + dv * sa + px, UY = -du * sa + dv * ca + py; if (UX < -2 || UY < -2 || UX > a[2] + 2 || UY > a[3] + 2) continue; let m = null, best = 0, bn = 0, solid = 0; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const u = (x - 36 + (i + .5) / 3) / sc, v = (y - 36 + (j + .5) / 3) / sc, X = Math.floor(u * ca + v * sa + px), Y = Math.floor(-u * sa + v * ca + py); if (X < 0 || Y < 0 || X >= a[2] || Y >= a[3]) continue; const q = src[Y * a[2] + X]; if (!(q >>> 24)) continue; solid++; const n = ((m ??= new Map()).get(q) || 0) + 1; m.set(q, n); if (n > bn) { bn = n; best = q; } } if (solid > 4) out[y * 72 + x] = best; }
  g.putImageData(im, 0, 0); return c;
}
bakeHeld.s = {};
function drawHeld(k, x, y, ang, flip) {
  const T0 = ITEMS[k].tool, a = ATLAS[icn(k)]; if (!T0 || T0 === 'armor' || T0 === 'charm') { const m = ATLAS['m_' + k]; if (m) G2.drawImage(AT.n, m[0], m[1], m[2], m[3], Math.round(x) - (m[2] >> 1), Math.round(y) - m[3] + 5, m[2], m[3]); return; }
  if (T0 === 'can') ang = P.pourT > now + .08 ? .55 : 0; const st = ((Math.round(ang / (Math.PI / 16)) % 32) + 32) % 32, id = k + st; let c = rotH[id] ??= bakeHeld(k, st); if (flip) { const f = id + 'f'; c = rotH[f] ??= (() => { const q = document.createElement('canvas'); q.width = q.height = 72; const g = q.getContext('2d'); g.translate(72, 0); g.scale(-1, 1); g.drawImage(rotH[id], 0, 0); return q; })(); }
  G2.drawImage(c, Math.round(x) - 36, Math.round(y) - 36);
}
// a sprite whose upper part sits lower by b (breathing) or leans by s (wind)
function sprB(name, x, y, o = {}, b = 0, s = 0, cut = .6) {
  if (!b && !s || TINT) return spr(name, x, y, o); const a = ATLAS[name]; if (!a) return; let [sx, sy, w, h, ax, ay] = a; if (o.flip) { sx = AT.W - sx - w; ax = w - ax; } const [im, u, v] = atSrc(o.m || 'n', o.flip, sx, sy, w, h), c = Math.round(h * cut), k = o.sink || 0, X = Math.round(x - cam.x) - ax, Y = Math.round(y - cam.y) - ay + k; if (o.a != null) G2.globalAlpha = o.a;
  if (h - c - k > 0) G2.drawImage(im, u, v + c, w, h - c - k, X, Y + c, w, h - c - k); G2.drawImage(im, u, v, w, c, X + s, Y + b, w, c); if (o.a != null) G2.globalAlpha = 1;
}
const breath = (k = 0) => (now * .55 + k) % 1 < .5 ? 0 : 1;
// ---- which pose ----
// names: s_<move>_<direction>_<frame>; directions run 0 south, 1 south-east, 2 east ... 7 south-west
const THR = {slash: [0, .12, .24, .4, .62], chop: [0, .12, .26, .42, .62], atk: [0, .12, .24, .4, .62]};
const swingKind = () => { const h = held(); return !h ? 'atk' : ITEMS[h.k].tool === 'sword' || !ITEMS[h.k].tool ? 'slash' : 'chop'; };
const IDLES = {str: ['stretch_0_0', 'stretch_0_1', 'stretch_0_2', 'stretch_0_3', 'stretch_0_3', 'stretch_0_2', 'stretch_0_1', 'stretch_0_4'], look: ['rest_7_0', 'rest_6_0', 'rest_6_0', 'rest_6_0', 'rest_7_0', 'rest_0_0', 'rest_1_0', 'rest_2_0', 'rest_2_0', 'rest_2_0', 'rest_1_0'], yawn: ['eat_0_0', 'eat_0_1', 'eat_0_2', 'eat_0_2', 'eat_0_2', 'eat_0_1', 'eat_0_0']};
function updIdle(dt) {
  const busy = moveV.x || moveV.y || P.atkT > 0 || P.fish || P.rodT > 0 || P.castT > 0 || P.eat > 0 || P.bowT > 0 || P.hurt > 0 || P.mount || P.swim || P.blk || P.pourT > now || P.dead || P.dash > 0 || P.zip || boss || foes.some(e => e.agro && dist(e, P) < 260);
  if (busy) { P.idT = 0; P.idl = null; P.idN = 8; return; } P.idT = (P.idT || 0) + dt; const t = P.idT;
  if (t > 48) { const q = t - 48; P.idl = q < .5 ? 'sit_0_' + Math.floor(q * 4) : q < 22 ? 'sit_0_2' : 'sit_0_3'; P.sleepy = q > 22; return; }
  P.sleepy = false; if (P.ida) { P.idF += dt / .26; const L = IDLES[P.ida]; if (P.idF >= L.length) { P.ida = null; P.idl = null; P.idN = t + rnd(4, 9); } else P.idl = L[Math.floor(P.idF)]; } else { P.idl = null; if (t > (P.idN || 8)) { const L = Object.keys(IDLES).filter(k => k !== P.idLast); P.ida = P.idLast = isNight() && Math.random() < .5 ? 'yawn' : pick(L); P.idF = 0; } }
}
function heroName() {
  const d = P.d8 || 0, at = (T, q) => { let i = 0; while (i < T.length - 1 && q >= T[i + 1]) i++; return i; };
  if (P.dead) return 's_die_2_' + Math.min(4, Math.floor((P.dt || 0) * 6)); if (P.mount === 'camel') return `s_ride_${P.flip ? 6 : 2}_${P.moving ? Math.floor(P.walk * .7) % 4 : 0}`; if (P.mount === 'boat') return `s_rest_${d}_0`;
  if (P.swim) return `s_walk_${d}_${P.moving ? Math.floor(now * 8) % 8 : 0}`; if (P.dash > 0) return `s_roll_${d}_${(d === 4 ? [0, 1, 2, 5, 5, 6, 7, 7] : [0, 1, 2, 3, 4, 5, 6, 7])[clamp(Math.floor((.34 - P.dash) / .34 * 8), 0, 7)]}`;
  if (P.bowT > 0) return `s_bow_${d}_${P.bowT > .3 ? 1 : P.bowT > .14 ? 2 : 3}`; if (P.fish) return P.fish.st === 'cast' ? `s_chop_${d}_2` : `s_rest_${d}_0`; if (P.rodT > 0) return `s_chop_${d}_1`;
  if (P.castT > 0) return `s_cast_${d}_${clamp(Math.floor((1 - P.castT / .42) * 7) + 1, 1, 7)}`; if (P.hurt > 0) return `s_hurt_${[0, 2, 2, 2, 4, 6, 6, 6][d]}_1`; if (P.eat > 0) return 's_eat_0_' + (1 + Math.floor(P.eat * 8) % 2);
  if (P.atkT > 0) return `s_${P.atkK === 'chop' ? 'chop' : 'slash'}_${d}_${P.atkK === 'stab' ? P.atkT / P.atkD > .75 ? 1 : 3 : at(THR[P.atkK] || THR.atk, 1 - P.atkT / P.atkD)}`;
  if (P.zip) return `s_run_${d}_1`; if (P.moving) return P.sprint ? `s_run_${d}_${Math.floor(P.walk * .8) % 6}` : `s_walk_${d}_${Math.floor(P.walk * 1.25) % 8}`;
  return P.idl ? 's_' + P.idl : `s_rest_${d}_0`;
}
// body, then the tool, then the fist that closes over the handle
const BOWC = {1: ['#8a5a2c', '#c08a4a'], 3: ['#646676', '#b8bcc0'], 5: ['#38a8c4', '#d8fcf8']};
const rodA = d => { const a = Math.PI / 2 - d * Math.PI / 4; return Math.atan2(Math.sin(a) * 20 - 31, Math.cos(a) * 51); };
function drawBow(x, y, a, t, pull) { // stave across the aim, string back to the drawing hand
  const c = Math.cos(a), s = Math.sin(a) * .85, C = BOWC[t] || BOWC[1], pt = []; for (let i = -12; i <= 12; i++) { const b = 3 - i * i / 144 * (6 + pull * 3); pt.push([Math.round(x - s * i + c * b), Math.round(y + c * i + s * b)]); }
  const L = pt[0], R = pt[24], M = [x - c * (3 + pull * 9), y - s * (3 + pull * 9)]; G2.fillStyle = INK; for (const [X, Y] of pt) G2.fillRect(X - 1, Y - 1, 3, 3);
  G2.fillStyle = '#f3ead2'; for (const E of [L, R]) for (let i = 0; i <= 14; i++) G2.fillRect(Math.round(E[0] + (M[0] - E[0]) * i / 14), Math.round(E[1] + (M[1] - E[1]) * i / 14), 1, 1);
  pt.forEach(([X, Y], i) => { G2.fillStyle = C[Math.abs(i - 12) < 3 ? 1 : i & 2 ? 0 : 1]; G2.fillRect(X, Y, 1, 1); });
  if (pull) { G2.fillStyle = '#d8b27a'; for (let i = 0; i < 20; i++) G2.fillRect(Math.round(M[0] + c * i), Math.round(M[1] + s * i), 1, 1); G2.fillStyle = '#eef4f6'; G2.fillRect(Math.round(M[0] + c * 20) - 1, Math.round(M[1] + s * 20) - 1, 2, 2); }
}
let STAB = [0, 0];
function drawBody(n, x, y, fl, o, k, ang, br) {
  const A = ATLAS['h_' + n], [, mv, D] = n.split('_'), d = +D, opt = {...o, flip: fl}, I = k && ITEMS[k], off = !I ? 0 : mv === 'bow' ? [0, 0, 0, 9, 0, 0, 0, -9][d] : mv !== 'slash' && mv !== 'chop' && (!I.tool || ['bow', 'armor', 'charm'].includes(I.tool)) ? [0, 0, 0, 0, 7, 9, -9, 0][d] : 0, hx = x - cam.x + (A[6] || 0) + off, hy = y - cam.y + (A[7] || 0) + (o.sink || 0) + br; let beh = d > 3 && d < 7 || d === 3 && mv === 'bow', tool = null;
  if (I && A.length > 8 && mv !== 'eat') {
    if (I.tool === 'bow') { const a = Math.PI / 2 - d * Math.PI / 4; tool = mv === 'kneel' ? () => drawBow(hx, hy, -Math.PI / 2 + Math.cos(a) * .55, I.t, +n.slice(-1) < 4 ? 1 : 0) : mv === 'bow' ? () => drawBow(hx, hy, a, I.t, +n.slice(-1) < 3 ? 1 : 0) : () => drawBow(hx, hy, d > 4 ? Math.PI * .9 : .1 * Math.PI, I.t, 0); }
    else if (mv !== 'bow') { const [sx, sy] = STAB; const rod = I.tool === 'rod' && mv === 'rest' && o.line; tool = () => drawHeld(k, hx + sx, hy + sy, rod ? rodA(d) : ang ?? A[8], false); if (I.tool === 'rod') { const a = rod ? rodA(d) : A[8]; P.tip = [A[6] + Math.cos(a) * 24, A[7] + Math.sin(a) * 24]; } }
  }
  if (tool && beh) tool(); sprB('h_' + n, x, y, opt, br); if (tool && !beh) { tool(); if (ATLAS['f_' + n]) spr('f_' + n, x, y + br, opt); }
}
let trail = [];
function drawPlayer() {
  const t = P.tile, hm = P.fl > 0 ? 'w' : AT.a ? 'a' : 'n', a = P.inv > 0 && P.dash <= 0 && !P.zip && !P.dead && P.fl <= 0 && Math.floor(now * 16) % 2 ? .45 : null;
  const n = heroName(), d = P.d8 || 0;
  if (P.dead) { P.dt = (P.dt || 0) + (paused ? 0 : 1.32 * (frame.d || .0167)); shadow(P.x, P.y, 18); spr('h_' + n, P.x, P.y, {flip: P.flip, m: hm}); return; } P.dt = 0;
  if (P.mount === 'camel') { const f = P.moving ? 'w' + Math.floor(P.walk * 1.3) % 8 : 'idle', b = P.moving ? Math.round(Math.abs(Math.sin(P.walk * .7 * 1.57)) * 2) : 0; shadow(P.x, P.y - 1, 25); spr('h_' + n, P.x - (P.flip ? -4 : 4), P.y - 42 - b, {a, m: hm}); spr('camel_' + f, P.x, P.y - b, {flip: P.flip, a}); return; }
  if (P.mount === 'boat') return drawInBoat(a, hm); if (P.hop) { const q = 1 - P.hop.t / P.hop.T; spr(ATLAS['h_s_walk_' + d + '_2'] ? 'h_s_walk_' + d + '_2' : 'h_' + n, P.hop.x + (P.x - P.hop.x) * q, P.hop.y + (P.y - P.hop.y) * q - Math.sin(q * 3.14) * 18, {m: hm}); return; } drawShield(true);
  if (P.swim) { const b = Math.round(Math.sin(now * 5)), X = Math.round(P.x - cam.x), Y = Math.round(P.y - cam.y), w = 13 + (Math.floor(now * 4) % 2) * 3; spr('h_' + n, P.x, P.y + b, {sink: 21, a, m: hm}); G2.fillStyle = '#d8fbf4'; G2.fillRect(X - w, Y + b, w * 2, 1); G2.fillRect(X - w + 5, Y + 3 + b, w * 2 - 10, 1); return; }
  const sink = P.zip ? 0 : t === 1 ? 7 : t === T.MUD ? 5 : t === T.SNOW ? 3 : 0; if (!isWater(t) || P.zip) shadow(P.x, P.y - 1, 13); else { G2.fillStyle = '#eafffb'; G2.fillRect(Math.round(P.x - cam.x) - 12, Math.round(P.y - cam.y), 24, 1); }
  if (P.dash > 0) { spr('h_' + n, P.x, P.y, {m: hm}); return; }
  if (P.zip) { const Z = P.zip, x0 = P.x - cam.x, y0 = P.y - cam.y - 20; rope(x0, y0, Z.x - cam.x, Z.y - cam.y); }
  const fl = false, h = held(), A = ATLAS['h_' + n]; let ang = A[8];
  if (h && A.length > 8) { if (P.pose || P.spin > 0) { ang = poseAng(n, ang); const I = ITEMS[h.k], f = +n.slice(-1); if (I.tool && !['can', 'bow', 'rod', 'armor', 'charm'].includes(I.tool) && (P.spin > 0 || P.pose && (P.pose.spin || f > 2 && f < 5) && /slash|hook|leap|smash|sweep|rise|chop/.test(n))) trail.push({x: P.x + A[6], y: P.y + A[7], a: ang, s: 1, t: now}); } else if (P.atkT > 0 && P.atkK === 'stab') { const q = 1 - P.atkT / P.atkD, o = q < .25 ? -7 * q * 4 : q < .5 ? -7 + 25 * (q - .25) * 4 : 18 * (1 - (q - .5) * 2); ang = P.stA; STAB = [Math.cos(ang) * o, Math.sin(ang) * o]; } else if (P.atkT > 0) { const q = 1 - P.atkT / P.atkD, L = THR[P.atkK], i = +n.slice(-1), B = ATLAS['h_' + n.slice(0, -1) + (i + 1)]; if (B && i < L.length - 1) { let da = B[8] - ang; if (da > Math.PI) da -= 6.283; if (da < -Math.PI) da += 6.283; ang += da * clamp((q - L[i]) / (L[i + 1] - L[i]), 0, 1) * .75; }
      const I = ITEMS[h.k], X = P.x + A[6], Y = P.y + A[7]; if (I.tool && I.tool !== 'can' && I.tool !== 'bow' && q > .2 && q < .72) trail.push({x: X, y: Y, a: ang, s: 1, t: now}); }
    else ang += Math.sin(P.moving ? P.walk * 2.1 : now * 3.4) * (P.sprint ? .1 : .05); }
  trail = trail.filter(q => now - q.t < .13); if (trail.length > 1) drawTrail();
  const still = !P.moving && P.atkT <= 0; drawBody(n, P.x, P.y, fl, {sink, m: hm, a, line: P.fish}, h && h.k, ang, still && !/stretch|hurt|bow|chop/.test(n) ? breath() : 0); STAB = [0, 0]; drawShield(false);
  if (P.sleepy) for (let i = 0; i < 3; i++) { const q = (now * .5 + i / 3) % 1; G2.globalAlpha = 1 - q; const X = Math.round(P.x - cam.x + 12 + q * 12 + Math.sin(now * 2 + i) * 2), Y = Math.round(P.y - cam.y - 34 - q * 20), z = i === 1 ? 5 : 4; G2.fillStyle = '#fff'; G2.fillRect(X, Y, z, 1); G2.fillRect(X, Y + z - 1, z, 1); for (let j = 1; j < z - 1; j++) G2.fillRect(X + z - 1 - j, Y + j, 1, 1); G2.globalAlpha = 1; }
  if (P.buff > 0 && Math.random() < .3) puff(P.x, P.y - 10, 1, GOLD, 20, 50, .5);
}
function drawTrail() { // a crisp ribbon behind the tool head
  const R1 = 25; for (let i = 1; i < trail.length; i++) { const p = trail[i - 1], q = trail[i], k = (now - q.t) / .13; let da = q.a - p.a; if (Math.abs(da) > 3) continue; const N = Math.max(4, Math.ceil((Math.abs(da) * R1 + Math.hypot(q.x - p.x, q.y - p.y)) / 1.1)); for (let j = 0; j < N; j++) { const f = j / N, a = p.a + da * f, X = p.x + (q.x - p.x) * f, Y = p.y + (q.y - p.y) * f; for (let r = R1 - 6 * (1 - k); r < R1 + 1; r += 1.5) { G2.fillStyle = r > R1 - 2.5 ? `rgba(255,255,255,${.85 - k * .5})` : `rgba(255,232,180,${.45 - k * .3})`; G2.fillRect(Math.round(X - cam.x + q.s * Math.cos(a) * r), Math.round(Y - cam.y + Math.sin(a) * r), 2, 2); } } } }
function rope(x0, y0, x1, y1) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 2); for (let i = 0; i <= n; i++) { const X = Math.round(x0 + (x1 - x0) * i / n), Y = Math.round(y0 + (y1 - y0) * i / n); G2.fillStyle = INK; G2.fillRect(X - 1, Y - 1, 3, 3); } for (let i = 0; i <= n; i++) { G2.fillStyle = i % 4 < 2 ? '#d8a86a' : '#a5794a'; G2.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1); } }
// ---- sprint ----
let hitS = 0; // a few frames of near-freeze when a blow lands
const ctrlDown = () => keys.ControlLeft || keys.ControlRight;
// on the road, with nobody after her, running costs much less than in a fight
const runCalm = () => !boss && !dun && !foes.some(e => e.agro && dist(e, P) < 320);
function sprinting(dt, mov) {
  if (!mov) { P.stopT = (P.stopT || 0) + dt; if (P.stopT > .14) P.runL = false; } else P.stopT = 0; if (S.st <= 0) P.tired = true; if (P.tired && S.st > 28) P.tired = false;
  const want = mov && (ctrlDown() || P.runL || joy.run) && !P.swim && P.mount !== 'boat' && !P.fish && !P.dead && true; if (want && P.tired && (S.tired1 || 0) < 3 && now - (P.tm || -99) > 60) { P.tm = now; S.tired1 = (S.tired1 || 0) + 1; UI.toast('נגמר הכוח. רגע לנשום'); }
  P.sprint = want && !P.tired; if (P.sprint) { S.st = Math.max(0, S.st - dt * (P.mount ? 9 : 13) * (runCalm() ? .4 : 1) * (1 - perk('lungs') * .2) * (pw('run') ? .8 : 1)); } return P.sprint;
}
addEventListener('beforeunload', e => { if (running && !coop.on) save(); if (running && (ctrlDown() || P && P.runL)) { e.preventDefault(); e.returnValue = ''; } }); // Ctrl+W would close the tab in the middle of a run
