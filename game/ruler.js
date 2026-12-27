// The rulers of the dungeons and of every fifth floor in the mine: two blows of their own, always marked first, and faster when they are hurt.
const RUL = {dbat: ['swoop', 'cry'], djar: ['shards', 'smash'], dspider: ['web', 'brood'], dlion: ['leap', 'roar']}, RULC = {dbat: '#b48ae0', djar: '#e8935a', dspider: '#5fe0e8', dlion: '#d8d2c0'};
const RULS = {swoop: 'צוללת!', cry: 'צורחת!', shards: 'שברים!', smash: 'מרים את הזרועות!', web: 'קורים!', brood: 'קוראת לבנות!', leap: 'קופץ!', roar: 'שואג!'}, RULT = {cry: 'גלגול דרך הגל', smash: 'לצאת הצידה מהמניפה', roar: 'להתקרב אליו, ממש צמוד', swoop: 'להמשיך לזוז', leap: 'לצאת מהעיגול', web: 'לזוז הצידה מהקו', shards: 'לצאת מהעיגולים'};
const rz = (e, x, y, r, t, m = 1, o = {}) => zones.push({x, y, r, t, d: e.d * m, c: RULC[e.k], ...o});
function rulerTick(dt) {
  if (!dun || dun.sub || P.dead || dun.kid) return; for (const e of foes) { if (!RUL[e.k] || e.dead || e.calm || e.frz > 0) continue; if (!e.agro && !e.pup) continue; const d = dist(e, P); if (d > 300) continue;
    if (e.rlp) { e.rlp.t -= dt; e.stn = Math.max(e.stn || 0, .06); const q = clamp(1 - e.rlp.t / e.rlp.T, 0, 1); if (!e.pup) { e.x = e.rlp.x0 + (e.rlp.x1 - e.rlp.x0) * q; e.y = e.rlp.y0 + (e.rlp.y1 - e.rlp.y0) * q; } if (e.rlp.t <= 0) { e.rlp = null; e.stn = .7; cam.shake = 8; sfx('slam'); puff(e.x, e.y, 26, ['#8d8678', '#cfc6b0'], 110, 30, .5); } continue; }
    if (e.rh > 0) { e.rh -= dt; e.stn = Math.max(e.stn || 0, .06); if (e.rh <= 0 && e.rf) { const f = e.rf; e.rf = null; f(); } continue; }
    e.rt = (e.rt ?? 3) - dt; if (e.rt > 0 || e.st === 'wind' || e.st === 'strike') continue; const hard = e.hp < e.max * .5; e.rt = hard ? 3.6 : 5.2; let m = RUL[e.k][e.rn = ((e.rn | 0) + 1) % 2]; if (m === 'brood' && (foes.length > 4 || e.pup)) m = 'web'; const a = Math.atan2(P.y - e.y, P.x - e.x), hold = (t, f) => { e.rh = t; e.rf = f; };
    text(e.x, e.y - e.h - 12, RULS[m], '#ffd98a', true); sfx('storm'); { const B = S.rlt ??= {}; if (RULT[m] && (B[m] | 0) < 2) { B[m] = (B[m] | 0) + 1; text(P.x, P.y - 74, RULT[m], '#8fe3ff', true); } }
    if (m === 'swoop') { for (let i = 0; i < (hard ? 5 : 3); i++) rz(e, P.x + moveV.x * 34 * i, P.y + moveV.y * 34 * i, 27, .85 + i * .32, .9); hold(1.2); }
    if (m === 'cry') { hold(.7, () => { for (let i = 0; i < (hard ? 2 : 1); i++) BZ.push({k: 'rip', x: e.x, y: e.y, r: 12 - i * 70, sp: 118, R: 190, d: e.d * .9, t: 4, T: 4, e, try: 1}); }); }
    if (m === 'shards') { for (let i = 0; i < (hard ? 7 : 5); i++) { const q = rnd(0, 6.28), r = i ? rnd(24, 78) : 0; rz(e, P.x + Math.cos(q) * r, P.y + Math.sin(q) * r * .8, 21, .8 + i * .12, .9); } hold(1); }
    if (m === 'smash') { const T = hard ? .85 : 1.05; BZ.push({k: 'cone', x: e.x, y: e.y, a, w: .85, r: 118, t: T, T, d: e.d * 1.2, e, try: 1}); hold(T + .5); }
    if (m === 'web') { for (const o of hard ? [-.5, 0, .5] : [-.3, .3]) for (let i = 1; i < 8; i++) rz(e, e.x + Math.cos(a + o) * i * 25, e.y + Math.sin(a + o) * i * 21, 14, .75 + i * .05, .8, {slow: 1}); hold(1.1); }
    if (m === 'brood') { for (let i = 0; i < 2; i++) { const f = spawnFoe('spider', e.x + (i ? 40 : -40), e.y + 20, Math.max(1, levelAt(P.x, P.y) - 1)); f.agro = 1; unstick(f, 8, {}); puff(f.x, f.y - 10, 14, ['#8d8678', '#cfc6b0'], 60, 40); } hold(.8); }
    if (m === 'leap') { const x1 = P.x, y1 = P.y; rz(e, x1, y1, 42, 1.02, 1.25); hold(.5, () => { e.rlp = {x0: e.x, y0: e.y, x1, y1, t: .5, T: .5}; }); }
    if (m === 'roar') { const T = hard ? 1.05 : 1.3; BZ.push({k: 'nova', x: e.x, y: e.y, r0: 52, r: 165, t: T, T, d: e.d * 1.1, e, try: 1}); hold(T + .4); } } }
{ const u0 = updPools; updPools = function (dt) { u0(dt); rulerTick(dt); }; }
{ const d0 = drawPools; drawPools = function () { d0(); if (dun && !dun.sub) for (const e of foes) if (RUL[e.k] && !e.dead) lit.push([e.x, e.y - 26, 96]); }; }
// ---- the eight of them, in the journal ----
const dgLvl = D => { const l = LM[D.k]; return clamp(1 + Math.floor(Math.hypot(l.x - LM.nikra.x, l.y - LM.nikra.y) / (TS * 380)), 1, 22) + 2; };
function dgList() { if (S.quest <= QRUN) return ''; const L = DUNG.map((D, i) => ({D, i, q: (S.dun || {})[i] || {}, l: dgLvl(D)})).sort((a, b) => a.l - b.l), n = L.filter(o => o.q.b).length; return `<h3>המבוכים (${n} מתוך 8 חותמות)</h3><div class="rows gl">${L.map(o => `<div class="row px ${o.q.b ? 'ok' : 'un'}"><div class="ic px">${ic('i_seal', 1)}</div><div><b>${o.D.n}</b><span>${LM[o.D.k].n}</span></div><em>${o.q.b ? 'יש חותם' : 'רמה ' + o.l}</em><button class="btn px dgm" data-dg="${o.i}" aria-label="לסמן במפה">במפה</button></div>`).join('')}</div>`; }
JPARTS.way.push([25, dgList, v => v.querySelectorAll('[data-dg]').forEach(b => b.onclick = () => { const D = DUNG[+b.dataset.dg]; S.pin = [D.ex, D.ey + 24, '']; UI.close(); UI.map(); })]);
{ const st = document.createElement('style'); st.textContent = '.dgm{padding:2px 8px!important;font-size:17px!important;margin:0!important;min-width:0!important}'; document.head.append(st); }
