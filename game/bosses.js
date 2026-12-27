// Twelve guardians. Each has its own set of moves; the frames come from their own sheet.
const BIMG = new Image(); BIMG.src = 'assets/boss.webp';
// frames of the attack strip: [wind from, to], [strike from, to], [tired from, to], native facing (1 right, -1 left)
const BF = {
  swamp: {s: [[1, 5], [6, 8], [10, 11], 1], e: [[2, 6], [7, 8], [9, 11], 1], n: [[0, 4], [5, 6], [9, 11], 1]}, basalt: {s: [[1, 4], [5, 6], [7, 11], 1], e: [[1, 3], [4, 5], [6, 10], 1], n: [[1, 3], [4, 5], [6, 9], 1]},
  king: {s: [[2, 5], [6, 7], [8, 11], 1], e: [[1, 3], [4, 5], [7, 9], 1], n: [[0, 4], [5, 6], [6, 9], 1]}, sharav: {s: [[0, 5], [6, 7], [8, 11], 1], e: [[1, 6], [7, 8], [9, 11], 1], n: [[2, 6], [7, 8], [9, 11], 1]},
  griffon: {e: [[1, 2], [3, 4], [4, 5], 1], s: [[2, 4], [5, 6], [7, 9], -1], n: [[2, 4], [5, 6], [7, 9], 1]}, crabking: {s: [[1, 2], [3, 5], [6, 11], -1], e: [[0, 2], [3, 4], [5, 9], -1], n: [[1, 3], [4, 5], [6, 10], 1]},
  guardian: {s: [[1, 4], [5, 6], [7, 9], 1], e: [[0, 2], [3, 4], [5, 8], 1], n: [[0, 3], [4, 5], [6, 8], 1]}, worm: {e: [[0, 3], [4, 5], [7, 11], 1], s: [[0, 3], [4, 5], [6, 8], 1], n: [[0, 2], [4, 6], [6, 9], 1]},
  leopard: {e: [[2, 4], [5, 7], [8, 11], -1], s: [[1, 3], [4, 6], [9, 11], 1], n: [[1, 4], [5, 8], [9, 11], -1]}, treant: {s: [[1, 4], [5, 6], [7, 9], 1], e: [[1, 4], [5, 6], [7, 9], 1], n: [[1, 4], [5, 6], [7, 9], 1]},
  bear: {s: [[0, 3], [4, 5], [6, 9], 1], e: [[1, 4], [5, 6], [7, 9], 1], n: [[1, 4], [5, 6], [7, 9], 1]}, magma: {e: [[2, 4], [5, 7], [10, 11], -1], s: [[1, 5], [6, 7], [8, 9], 1], n: [[1, 4], [7, 9], [10, 11], 1]}};
function bossView(e) {
  if (e.st === 'intro' || e.st === 'rest' || e.fr) { e.fc = BF[e.k].s[3]; return e.vw = 's'; } // front, back or side: follows the way it walks or strikes, and holds still while a blow lasts
  if (e.pup) return e.vw || 's'; const T = coop.near(e), lock = e.st === 'act' || e.st === 'wind'; let x = T.x - e.x, y = T.y - e.y; if (lock && e.st === 'act' && /charge|triple|hop|dive|pounce/.test(e.mvk) && (e.ax || e.ay)) { x = e.x1 != null && /hop|dive|pounce/.test(e.mvk) ? e.x1 - e.x : e.ax; y = e.x1 != null && /hop|dive|pounce/.test(e.mvk) ? e.y1 - e.y : e.ay; } else if (lock && e.vw || e.st === 'tired' && e.vw) return e.vw;
  if (Math.hypot(x, y) < 2) return e.vw || 's'; const side = e.vw === 'e' ? Math.abs(x) > Math.abs(y) * .75 : Math.abs(x) > Math.abs(y) * 1.2; if (Math.abs(x) > 6 || side) e.fc = x < 0 ? -1 : 1; return e.vw = side ? 'e' : y < 0 ? 'n' : 's';
}
const BMOVES = { // openers, then what joins below half life
  swamp: [['hop', 'spit', 'tongue', 'call'], ['pools']], treant: [['roots', 'leaves', 'slam', 'call'], ['cage']], griffon: [['dive', 'feathers', 'gust'], ['dive3']], basalt: [['slam', 'quake', 'charge'], ['pillars', 'call']], bear: [['spikes', 'charge', 'freeze'], ['blizzard']], crabking: [['sweep', 'bubbles', 'slam', 'call'], ['waves']],
  guardian: [['cross', 'charge', 'quake'], ['runes']], king: [['crystals', 'ring', 'slam', 'call'], ['cage']], worm: [['burrow', 'spit', 'sandfall'], ['burrow3']], leopard: [['pounce', 'triple', 'claws'], ['pounce3']], magma: [['tail', 'lava', 'spiral'], ['rain', 'call']], sharav: [['spiral', 'rain', 'charge', 'claws'], ['pools', 'runes', 'call', 'ring']]};
const BSAY = {hop: 'קופץ!', burrow: 'נעלם בחול!', dive: 'צולל!', freeze: 'קור מקפיא!', charge: 'מסתער!'};
let pools = [];
function startBoss(k) {
  const D = BOSS[k], [x, y] = BOSSPOS[k], q = DIF(); if (P.mount) dismount(); foes = []; pools = []; const a = BATLAS[k + '_s_w0'], hp = Math.round(D.hp * q.hp * (coop.on ? 1 + coop.others().length * .6 : 1));
  boss = {id: foeId++, boss: 1, k, x, y, hx: x, hy: y, r: 27, h: a[3], hh: Math.round(a[3] * .42), max: hp, hp, d: D.d * q.d, st: 'intro', t: 1.7, T: 1.7, fl: 0, frz: 0, an: 0, cd: 0, n: 0, z: 0, sk: 0, last: ''}; cam.shake = 10; sfx('slam'); UI.banner(D.n, 'להתכונן לקרב!');
}
const zone = (e, x, y, r, t, m = 1, o = {}) => zones.push({x, y, r, t, d: e.d * m, c: BOSS[e.k].col, ...o}), lineZ = (e, x, y, a, n, gap, r, t0, dt, m = 1, o) => { for (let i = 0; i < n; i++) zone(e, x + Math.cos(a) * gap * (i + 1), y + Math.sin(a) * gap * (i + 1) * .85, r, t0 + i * dt, m, o); };
const fan = (e, a, n, w, sp, r = 6, m = .8) => { for (let i = 0; i < n; i++) shot(e, a + (n > 1 ? (i / (n - 1) - .5) * w : 0), sp, BOSS[e.k].col, r, e.d * m); };
const land = (e, r, m = 1.2) => { cam.shake = 10; sfx('slam'); puff(e.x, e.y, 34, ['#e9cf94', '#fff3d6', BOSS[e.k].col], 130, 30, .6); fx.push({k: 'ringo', x: e.x, y: e.y - 6, t: .4, T: .4, r}); if (P.me && Math.hypot(P.x - e.x, (P.y - e.y) * 1.25) < r) hurtP(e.d * m, e.x, e.y); };
const setSt = (e, s, t) => { e.st = s; e.t = e.T = t; };
function bWind(e, P, a) { // the warning: marks on the ground
  setSt(e, 'wind', {charge: .75, triple: .55, tongue: .6, sweep: .6, claws: .5, tail: .55, spiral: .8, call: .7}[e.mvk] || .65);
    if (e.mvk === 'slam') zone(e, P.x, P.y, 54, .8, 1.2); if (e.mvk === 'tongue') lineZ(e, e.x, e.y, a, 7, 24, 17, .62, .02, 1.1); if (e.mvk === 'charge' || e.mvk === 'triple') lineZ(e, e.x, e.y, a, 6, 30, 14, .75, 0, 0);
    if (e.mvk === 'sweep' || e.mvk === 'claws') for (const o of [-.75, -.25, .25, .75]) zone(e, e.x + Math.cos(a + o) * 58, e.y + Math.sin(a + o) * 50, 24, e.T + .02, 1); if (e.mvk === 'tail') zone(e, P.x, P.y, 34, e.T + .03, 1.4);
}
function bAct(e, P, a) { // the blow itself
  const D = BOSS[e.k], hard = e.hp < e.max * .5 ? 1 : 0; const m = e.mvk; e.tick = 0; e.w = 0; e.did = 0;
    const T = {slam: .45, tongue: .4, hop: 2.1, dive: 1.15, dive3: 3.3, pounce: .85, pounce3: 2.4, burrow: 1.5, burrow3: 4.4, spit: .7, bubbles: 1.2, feathers: .8, leaves: 1.3, gust: 1.1, roots: .7, spikes: .7, crystals: .9, quake: .9, cross: 1, pillars: 1, cage: .8, runes: 1.3, charge: .75, triple: 2.1, sweep: .4, claws: .75, tail: .5, lava: .8, pools: .7, spiral: 1.8, ring: 1.3, rain: 1.5, sandfall: 1.5, blizzard: 1.8, freeze: .7, waves: 1.5, call: .5}[m]; setSt(e, 'act', T);
    if (m === 'slam') { cam.shake = 10; sfx('slam'); if (hard) fan(e, 0, 13, 5.8, 110, 5, .7); } if (m === 'tongue' || m === 'sweep' || m === 'claws' || m === 'tail') { sfx('slash'); cam.shake = 5; }
    if (m === 'call' && !e.pup) { for (let i = 0; i < 2 + hard; i++) { const q = rnd(0, 6.28), f = spawnFoe(D.add, e.x + Math.cos(q) * 60, e.y + Math.sin(q) * 50, 3 + BKEYS.indexOf(e.k) * 1.6 | 0); f.agro = 1; f.st = 'chase'; puff(f.x, f.y - 10, 16, D.col, 60, 40); if (f.k === 'flame') f.d *= .67; } sfx('storm'); }
    if (m === 'freeze') { for (const [r, t] of [[46, .5], [84, .9], [122, 1.3]]) for (let i = 0; i < r / 8; i++) { const q = i / (r / 8 | 0) * 6.283; zone(e, e.x + Math.cos(q) * r, e.y + Math.sin(q) * r * .85, 15, t, .8, {slow: 1}); } sfx('ice'); }
    if (m === 'quake') { for (const [r, t] of [[40, .45], [76, .8], [112, 1.15]].slice(0, 2 + hard)) for (let i = 0; i < r / 9; i++) { const q = i / (r / 9 | 0) * 6.283; zone(e, e.x + Math.cos(q) * r, e.y + Math.sin(q) * r * .85, 16, t, .9); } cam.shake = 11; sfx('slam'); }
    if (m === 'cross') { for (let i = 0; i < 4; i++) { lineZ(e, e.x, e.y, i * 1.571, 6, 26, 15, .55, .03); if (hard) lineZ(e, e.x, e.y, i * 1.571 + .785, 6, 26, 15, 1.15, .03); } sfx('ice'); }
    if (m === 'roots' || m === 'spikes' || m === 'crystals') { for (const o of hard ? [-.45, 0, .45] : m === 'crystals' ? [-.25, .25] : [0]) lineZ(e, e.x, e.y, a + o, 8, 24, 16, .35, .07, 1, {sp: m}); sfx('spike'); }
    if (m === 'cage') { for (let i = 0; i < 12; i++) { const q = i / 12 * 6.283; zone(e, P.x + Math.cos(q) * 52, P.y + Math.sin(q) * 44, 17, .55, .8, {sp: 1}); } zone(e, P.x, P.y, 30, 1.2, 1.3); sfx('spike'); }
    if (m === 'lava' || m === 'pools') { for (let i = 0; i < 4 + hard * 2; i++) { const q = rnd(0, 6.28), r = i ? rnd(35, 100) : 0; pools.push({x: P.x + Math.cos(q) * r, y: P.y + Math.sin(q) * r * .85, r: 26, t: 6, w: .7, d: e.d * .45, c: D.col}); } sfx('storm'); }
    if (m === 'charge' || m === 'triple') sfx('dash');
}
function bTick(e, dt, P) { // what goes on while the blow lasts
  const D = BOSS[e.k], hard = e.hp < e.max * .5 ? 1 : 0, d = dist(e, P), ux = (P.x - e.x) / (d || 1), uy = (P.y - e.y) / (d || 1), a = Math.atan2(P.y - e.y, P.x - e.x), every = q => { e.tick -= dt; if (e.tick > 0) return false; e.tick = q; e.w++; return true; }; const m = e.mvk.replace(/\d/, ''), N = +(e.mvk.match(/\d/) || [1])[0], q = 1 - e.t / e.T;
    if (m === 'spit') { if (every(.22)) { fan(e, a, 3 + hard * 2, .7, 135, 6); sfx('wave'); } } else if (m === 'bubbles') { if (every(.12)) shot(e, a + rnd(-.6, .6), rnd(55, 115), D.col, 8, e.d * .8); } else if (m === 'feathers') { if (every(.26)) { fan(e, a, 5, 1.1 - e.w * .15, 170, 4, .7); sfx('slash'); } } else if (m === 'leaves') { if (every(.09)) { shot(e, e.w * .55, 90, D.col, 4, e.d * .6); shot(e, e.w * .55 + 3.14, 90, D.col, 4, e.d * .6); } }
    else if (m === 'spiral') { if (every(hard ? .07 : .1)) { for (let i = 0; i < 2 + hard; i++) shot(e, e.w * .33 + i * 6.283 / (2 + hard), 105, D.col, 5, e.d * .7); if (e.w % 4 === 0) sfx('ice'); } } else if (m === 'ring') { if (every(.38)) { fan(e, e.w * .25, 14 + hard * 4, 5.85, 95, 5, .8); sfx('ice'); } }
    else if (m === 'rain' || m === 'sandfall' || m === 'blizzard') { if (every(hard ? .13 : .2)) zone(e, P.x + rnd(-80, 80) + (P.me ? moveV.x * 44 : 0), P.y + rnd(-62, 62) + (P.me ? moveV.y * 44 : 0), 24, .8, .9, {slow: m === 'blizzard'}); }
    else if (m === 'waves') { if (every(.45)) { const o = e.w % 2 ? 0 : .13; for (let i = -4; i <= 4; i++) shot(e, a + (i + o * 4) * .16, 120, D.col, 7, e.d * .8); sfx('wave'); } } else if (m === 'runes' || m === 'pillars') { if (every(.28)) { zone(e, P.x, P.y, 27, .62, 1.1, {sp: 1}); sfx('spike'); } }
    else if (m === 'gust') { if (P.me && !P.dead) move(P, ux * 95 * dt, uy * 95 * dt, 7, {}); if (Math.random() < .6) puff(e.x + ux * 40 + rnd(-30, 30), e.y - 20 + uy * 30 + rnd(-20, 20), 2, ['#fff', '#dfe8ee'], 160, 5, .4); if (every(.3)) shot(e, a + rnd(-.25, .25), 150, D.col, 4, e.d * .6); }
    else if (m === 'charge' || m === 'triple') { const n = m === 'triple' ? 3 : 1, i = Math.min(n - 1, Math.floor(q * n)), f = q * n - i; if (i !== e.did2) { e.did2 = i; e.did = 0; const b = Math.atan2(P.y - e.y, P.x - e.x); e.ax = Math.cos(b); e.ay = Math.sin(b); sfx('dash'); } if (f > (n > 1 ? .28 : 0)) { move(e, e.ax * 275 * dt, e.ay * 275 * dt, 18, {fly: 1}); puff(e.x, e.y, 2, '#e9cf94', 40, 20); if (!e.did && d < 40) { e.did = 1; P.me && hurtP(e.d * 1.2, e.x, e.y); } } }
    else if (m === 'hop' || m === 'dive' || m === 'pounce') { const n = m === 'hop' ? 3 : N, i = Math.min(n - 1, Math.floor(q * n)), f = q * n - i, H = m === 'dive' ? 170 : m === 'hop' ? 64 : 46; if (i !== e.did2) { if (e.did2 != null && e.z > 0) land(e, m === 'dive' ? 52 : 44); e.did2 = i; e.x0 = e.x; e.y0 = e.y; const r = m === 'pounce' ? 1.12 : 1; e.x1 = e.x + clamp((P.x - e.x) * r, -230, 230); e.y1 = e.y + clamp((P.y - e.y) * r, -190, 190); zone(e, e.x1, e.y1, m === 'dive' ? 46 : 38, e.T / n * .98, 0); sfx('dash'); } e.x = e.x0 + (e.x1 - e.x0) * Math.min(1, f * 1.15); e.y = e.y0 + (e.y1 - e.y0) * Math.min(1, f * 1.15); e.z = Math.sin(f * 3.14) * H; e.guard = e.z > 26 ? 1 : 0; }
    else if (m === 'burrow') { const i = Math.min(N - 1, Math.floor(q * N)), f = q * N - i; if (i !== e.did2) { e.did2 = i; e.up = 0; } if (f < .25) { e.sk = f / .25; puff(e.x + rnd(-20, 20), e.y, 2, ['#e9cf94', '#c79a5e'], 50, 40); } else if (f < .72) { e.sk = 1; move(e, ux * 210 * dt, uy * 210 * dt, 10, {fly: 1}); if (Math.random() < .7) puff(e.x + rnd(-14, 14), e.y, 2, ['#e9cf94', '#c79a5e'], 40, 40); } else { if (!e.up) { e.up = 1; zone(e, e.x, e.y, 46, e.T / N * .16, 0); } if (f > .88) { if (e.up === 1) { e.up = 2; land(e, 50, 1.3); if (hard) fan(e, 0, 11, 5.7, 110, 6, .7); } e.sk = Math.max(0, e.sk - dt * 8); } } e.guard = e.sk > .5 ? 1 : 0; }
    if (e.t < 0 && !e.pup) { if (e.z > 0 && /hop|dive|pounce/.test(m)) land(e, m === 'dive' ? 52 : 44); e.z = e.sk = 0; e.guard = 0; e.did2 = null; const tired = /slam|charge|triple|hop|dive|pounce|burrow|quake|tail/.test(m); setSt(e, tired ? 'tired' : 'walk', tired ? 1.5 - hard * .45 : rnd(.7, 1.5) - hard * .3); }
    }
function updBoss(e, dt, P = coop.near(e)) {
  const D = BOSS[e.k], hard = e.hp < e.max * .5 ? 1 : 0, d = dist(e, P), ux = (P.x - e.x) / (d || 1), uy = (P.y - e.y) / (d || 1), a = Math.atan2(P.y - e.y, P.x - e.x); e.an += dt; if (e.fl > 0) e.fl -= dt; if (e.frz > 0) { e.frz -= dt; return; } e.t -= dt;
  if (P.dead || P.dd) return; if (dist(P, {x: e.hx, y: e.hy}) > 460) { boss = null; foes = []; pools = []; UI.toast(D.n + ' חזר לישון, והחיים שלו התמלאו'); return; }
  if (hard && !e.rage) { e.rage = 1; e.z = e.sk = e.guard = 0; setSt(e, 'roar', 1); cam.shake = 12; sfx('slam'); sfx('storm'); text(e.x, e.y - e.h - 14, 'משתולל!', '#ff6a55', true); for (let i = 0; i < 16; i++) shot(e, i / 16 * 6.283, 80, D.col, 5, e.d * .6); return; }
  if (e.st === 'intro' && scene) return; if (e.st === 'intro' || e.st === 'roar') { if (e.t < 0) setSt(e, 'walk', .8); return; }
  if (e.st === 'walk') {
    const sp = D.sp * (1 + hard * .35); e.mv = d > 34; if (e.mv) move(e, ux * sp * dt, uy * sp * dt, 18, {fly: 1}); if (d < 30) P.me && hurtP(e.d * .6, e.x, e.y); if (e.t > 0) return;
    const [A, B] = BMOVES[e.k], L = A.concat(hard ? B.concat(B) : []).filter(m => m !== e.last && (m !== 'call' || foes.length < 3) && (m !== 'sweep' && m !== 'tail' && m !== 'claws' || d < 110)); e.mvk = e.last = pick(L.length ? L : A); e.ax = ux; e.ay = uy; e.a = a; e.w = 0; e.tick = 0; if (BSAY[e.mvk.replace(/\d/, '')]) text(e.x, e.y - e.h - 10, BSAY[e.mvk.replace(/\d/, '')], '#ffd98a'); bWind(e, P, a); return;
  }
  if (e.st === 'wind') { if (e.t > 0) return; bAct(e, P, a); return;
  }
  if (e.st === 'act') return bTick(e, dt, P);
  if (e.st === 'tired' && e.t < 0) setSt(e, 'walk', rnd(.5, 1.2));
}
const bossTmp = document.createElement('canvas'); bossTmp.width = bossTmp.height = 160;
function bossFrame(e) {
  if (e.roar) return 'a' + (BF[e.k].s[0][1] - (Math.floor(now * 14) % 2)); const [W, A, Z] = BF[e.k][e.vw || 's'], at = ([a, b], q) => 'a' + Math.min(b, a + Math.floor(clamp(q, 0, .999) * (b - a + 1))), q = e.T ? 1 - e.t / e.T : 0, m = e.mvk || '';
  if (e.st === 'wind' || e.st === 'roar') return at(W, q * 1.15); if (e.st === 'tired') { const n = Z[1] - Z[0] + 1; return 'a' + (Z[0] + Math.floor(e.an * 5) % n); }
  if (e.st === 'act') { if (/hop|dive|pounce|burrow/.test(m)) return e.z > 8 ? at(W, .99) : at(A, .3); if (/charge/.test(m)) return 'w' + Math.floor(e.an * 16) % 8; if (/triple/.test(m)) return at(A, (q * 3) % 1); if (/spit|bubbles|feathers|waves|runes|pillars|ring/.test(m)) return Math.floor(e.an * 7) % 2 ? at(A, .4) : at(W, .9); if (/spiral|rain|sandfall|blizzard|leaves|gust|call/.test(m)) return Math.floor(e.an * 6) % 2 ? at(W, .99) : at(W, .7); return at(A, q * 1.4); }
  return 'w' + (e.st === 'walk' && e.mv === false ? Math.floor(e.an * 4) % 2 : Math.floor(e.an * (e.st === 'intro' ? 5 : 8.5)) % 8);
}
function drawBoss(e) {
  const vw = bossView(e), f = bossFrame(e), sc = e.fr && SATLAS[e.k + '_' + e.fr], IM = sc ? SIMG : BIMG, a = sc || BATLAS[e.k + '_' + vw + '_' + f]; if (!a || !IM.complete || !IM.naturalWidth) return; const flip = (e.fc || 1) !== BF[e.k][vw][3], [sx, sy, w, h, ax, ay] = a, z = Math.round(e.z || 0), cut = Math.round((e.sk || 0) * (h - 8)), jig = e.st === 'wind' && e.t < .25 || e.st === 'roar' ? Math.round(rnd(-1, 1)) : 0;
  shadow(e.x, e.y - 2, Math.round((vw === 'e' && !/swamp|griffon|worm|leopard|magma/.test(e.k) ? 28 : 38) * (1 - Math.min(.6, z / 260)))); const X = Math.round(e.x - cam.x) + jig - (flip ? w - ax : ax), Y = Math.round(e.y - cam.y) - ay - z + cut, hh = h - cut; if (hh < 4) return;
  const white = e.fl > 0, ice = e.frz > 0 || e.calm, red = e.st === 'wind' && e.t < .12, tnt = !e.calm && !e.dead && e.tnt; let src = IM, u = sx, v = sy; if (white || ice || red || flip || tnt) { const g = bossTmp.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 160, 160); if (flip) g.setTransform(-1, 0, 0, 1, w, 0); g.drawImage(IM, sx, sy, w, h, 0, 0, w, h); g.setTransform(1, 0, 0, 1, 0, 0); if (white || ice || red || tnt) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = white ? '#fff' : ice ? (e.calm && e.k !== 'sharav' ? 'rgba(170,230,255,.24)' : 'rgba(130,210,255,.55)') : red ? 'rgba(255,80,60,.45)' : tnt; g.fillRect(0, 0, w, h); } src = bossTmp; u = v = 0; }
  if (e.al != null) G2.globalAlpha = e.al; G2.drawImage(src, u, v, w, hh, X, Y, w, hh); G2.globalAlpha = 1; if (e.rage && !e.calm && !e.dead && Math.random() < .25) puff(e.x + rnd(-26, 26), e.y - rnd(10, h), 1, [BOSS[e.k].col, '#fff3d6'], 14, 50, .6);
  if (e.st === 'tired') for (let i = 0; i < 3; i++) star(e.x + Math.cos(now * 4 + i * 2.1) * 24, e.y - h - 2 + Math.sin(now * 4 + i * 2.1) * 6); lit.push([e.x, e.y - 44 - z, 104]);
}
function updPools(dt) { for (const q of pools) { q.t -= dt; if (q.w > 0) { q.w -= dt; continue; } q.k = (q.k || 0) - dt; if (q.k <= 0 && !P.dead && P.dash <= 0 && Math.hypot(P.x - q.x, (P.y - q.y) * 1.3) < q.r) { q.k = .6; hurtP(q.d, q.x, q.y); } if (Math.random() < .12) puff(q.x + rnd(-q.r, q.r) * .7, q.y, 1, [q.c, '#fff3d6'], 10, 46, .5); } pools = pools.filter(q => q.t > 0); }
function drawPools() { for (const q of pools) { const X = Math.round(q.x - cam.x), Y = Math.round(q.y - cam.y), k = Math.min(1, q.t * 2); if (q.w > 0) { pEll(X, Y, q.r, q.r * .75, 'rgba(230,60,40,.28)'); continue; } const r = Math.round(q.r * k); pEll(X, Y, r + 1, r * .75 + 1, INK); pEll(X, Y, r, r * .75, q.c); pEll(X - 3, Y - 2, r * .6, r * .4, 'rgba(255,243,214,.45)'); const b = Math.floor(now * 3 + q.x) % 4; G2.fillStyle = '#fff3d6'; G2.fillRect(X - 9 + b * 5, Y + (b % 2 ? 4 : -4), 2, 2); lit.push([q.x, q.y, 34]); } }
// ---- difficulty ----
const DIFS = [['רגיל', {hp: .8, d: .75}], ['קשה', {hp: 1, d: 1}], ['סיוט', {hp: 1.35, d: 1.35}]], DIF = () => DIFS[myDif()][1];
// ---- powers are earned: a scroll has to be made ----
ITEMS.frag = {n: 'רסיס אור', d: 'נשאר אחרי ניצחון על שומר גדול. למגילות ולציוד הטוב ביותר'}; for (const p of ['i_', 'm_']) ATLAS[p + 'frag'] = ATLAS[p + 'crystal'];
const SCROLL = {wave: [['shell', 'shell', 'cloth'], () => S.disc.includes('nikra')], heal: [['oil', 'oil', 'cloth', 'crystal'], () => S.disc.includes('akko')], spike: [['cut', 'cut', 'cut', 'crystal', 'cloth'], () => S.disc.includes('safed')], storm: [['sand', 'sand', 'crystal', 'crystal', 'ame', 'cloth'], () => S.disc.includes('beersheva')], bolt: [['frag', 'frag', 'copper', 'copper', 'crystal', 'cloth'], () => S.boss.includes('swamp')], ice: [['frag', 'frag', 'frag', 'sapph', 'crystal', 'cloth'], () => S.boss.includes('bear')]};
for (const k in SCROLL) {
  const id = 'sc_' + k, [m, need] = SCROLL[k]; ITEMS[id] = {n: 'מגילת ' + ABIL[k].n, d: 'קליק ימני כדי ללמוד. ' + ABIL[k].d, max: 1, use: h => { if (S.ab.includes(k)) return UI.toast('כבר למדת את הכוח הזה'); take(h.k, 1); learn(k); save(); }}; ATLAS['i_' + id] = ATLAS[ABIL[k].i]; ATLAS['m_' + id] = ATLAS.m_tablet;
  const nd = {}; for (const q of m) nd[q] = (nd[q] || 0) + 1; const r = [id, 1, nd, 'bench']; r.cells = m.map((q, i) => [i % 3, i / 3 | 0, q]); r.w = 3; r.h = Math.ceil(m.length / 3); r.free = 1; r.need = () => need() && !S.ab.includes(k); RECIPES.push(r);
}
