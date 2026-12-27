// Robbers that fight like people: they spread around you, aim before the blow, step back after it, and keep the bows far away.
Object.assign(FOES.bandit, {sp: 84, rng: 40, r: 12}); Object.assign(FOES.archer, {sp: 62, rng: 230}); Object.assign(FOES.chief, {r: 17, sp: 58}); Object.assign(FOES.cactus, {r: 12}); Object.assign(FOES.stsold, {r: 13}); Object.assign(FOES.spiky, {r: 14}); Object.assign(FOES.locust, {r: 11}); Object.assign(FOES.kraken, {r: 32});
const BCRY = ['היי! העגלה!', 'הארנק, ולאט', 'מאחורייך!', 'סגור עליה!', 'תשאירי את התיק', 'משמאל!', 'אל תיתנו לה לברוח'], turn2 = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
function bGo(e, tx, ty, sp, dt) { const dx = tx - e.x, dy = ty - e.y, l = Math.hypot(dx, dy) || 1; let sx = dx / l, sy = dy / l; for (const o of foes) if (o !== e && !o.pup) { const q = dist(o, e); if (q < 26 && q > 0) { sx += (e.x - o.x) / q * .8; sy += (e.y - o.y) / q * .8; } }
  const k = 1 - Math.exp(-dt * 11), s = Math.min(1, l / 14); e.vx = (e.vx || 0) + (sx * s - (e.vx || 0)) * k; e.vy = (e.vy || 0) + (sy * s - (e.vy || 0)) * k; const x0 = e.x, y0 = e.y; if (Math.hypot(e.vx, e.vy) > .1 && !move(e, e.vx * sp * dt, e.vy * sp * dt, 8, {})) { e.sd = e.sd || (Math.random() < .5 ? 1 : -1); if (!move(e, -e.vy * sp * dt * e.sd, e.vx * sp * dt * e.sd, 8, {})) e.sd *= -1; } e.mt = Math.hypot(e.x - x0, e.y - y0) > sp * dt * .12 ? .12 : (e.mt || 0) - dt; e.mv = e.mt > 0; }
function bWake(e, P, dt) { const d = dist(e, P); if (e.st === 'idle') { if (P.dead || d > 205 && !e.agro) return 0; e.st = 'chase'; e.al = now; e.agro = 1; e.cd = rnd(.3, .8); sfx('clink'); if (now - (bWake.t || -9) > 7) { bWake.t = now; say2(e, pick(BCRY)); } for (const o of foes) if (o !== e && !o.pup && /bandit|archer/.test(o.k) && dist(o, e) < 170) o.agro = 1; } if (P.dead || d > 340 && !e.raid) { e.st = 'idle'; e.agro = 0; e.t = 1; return 0; } return 1; }
const say2 = (e, t) => text(e.x, e.y - e.h - 14, t, CREAM);
const sideOf = e => { const L = foes.filter(o => !o.pup && !o.dead && o.k === 'bandit' && o.agro); return [L.indexOf(e), L.length]; };
const FIGHT = {
  bandit(e, dt, P) {
    const d = dist(e, P), ux = (P.x - e.x) / (d || 1), uy = (P.y - e.y) / (d || 1); e.dc = (e.dc || 0) - dt;
    if (e.hop > 0) { e.hop -= dt; move(e, e.hx * 190 * dt, e.hy * 190 * dt, 8, {}); e.mv = 1; if (Math.random() < .5) puff(e.x, e.y, 1, '#e9cf94', 20, 20, .3); return; }
    if (e.st === 'chase') {
      if (P.me && P.atkT > 0 && d < 54 && e.dc < 0 && Math.random() < dt * 9) { const s = Math.random() < .5 ? 1 : -1; e.hx = -ux * .6 - uy * s * .8; e.hy = -uy * .6 + ux * s * .8; e.hop = .2; e.dc = rnd(2.2, 4); return; } // slips away from a swing
      const [i, n] = sideOf(e), busy = attackers(e) >= (n > 4 ? 3 : 2), base = Math.atan2(e.y - P.y, e.x - P.x), want = n > 1 ? Math.floor(now * .12) * .9 + i / n * 6.283 : base, a = base + clamp(turn2(base, want), -.9, .9), R = e.cd > 0 || busy ? e.bk > 0 ? 92 : 62 : 24; e.bk = (e.bk || 0) - dt; if (d < 46 && e.cd > 0) bGo(e, e.x - ux * 40 - uy * 20, e.y - uy * 40 + ux * 20, FOES.bandit.sp * .8, dt); else bGo(e, P.x + Math.cos(a) * R, P.y + Math.sin(a) * R, FOES.bandit.sp * (R > 40 && d < 90 ? .72 : 1), dt);
      if (d < 46 && e.cd <= 0 && !busy) { e.st = 'wind'; e.t = e.combo ? .24 : .4; const lead = P.me ? .14 * 90 : 0, x = P.x + (P.me ? moveV.x * lead : 0) - e.x, y = P.y + (P.me ? moveV.y * lead : 0) - e.y, l = Math.hypot(x, y) || 1; e.ax = x / l; e.ay = y / l; e.vx = e.vy = 0; }
      return; }
    if (e.st === 'wind') { e.mv = 0; if (e.t < 0) { e.st = 'strike'; e.t = .26; e.did = 0; sfx('slash'); } return; }
    if (e.st === 'strike') { if (e.t > .1 && d > 15) move(e, e.ax * 215 * dt, e.ay * 215 * dt, 8, {}); if (!e.did && d < 33 && (ux * e.ax + uy * e.ay > .3 || d < 14)) { e.did = 1; if (P.me) { const h0 = S.hp; hurtP(e.d, e.x, e.y); if (S.hp < h0) { shove(P, e.ax, e.ay, 26); stole(e); } } } if (e.t < 0) { e.st = 'chase'; if (!e.did && !e.combo && Math.random() < .45) { e.combo = 1; e.cd = 0; } else { e.combo = 0; e.cd = rnd(1, 1.9); e.bk = .8; } } } },
  archer(e, dt, P) {
    const d = dist(e, P), ux = (P.x - e.x) / (d || 1), uy = (P.y - e.y) / (d || 1);
    if (e.st === 'chase') { e.sd = e.sd || (Math.random() < .5 ? 1 : -1); e.sw = (e.sw || 1) - dt; if (e.sw < 0) { e.sw = rnd(1, 2.4); e.sd *= -1; } if (d < 96) bGo(e, e.x - ux * 60 - uy * 24 * e.sd, e.y - uy * 60 + ux * 24 * e.sd, 78, dt); else if (d > 178) bGo(e, P.x, P.y, 66, dt); else bGo(e, e.x - uy * 40 * e.sd, e.y + ux * 40 * e.sd, 40, dt);
      if (d < 225 && (d > 60 || e.cd < -1.2) && e.cd <= 0) { e.st = 'wind'; e.t = .62; e.ax = ux; e.ay = uy; e.mv = 0; e.vx = e.vy = 0; } return; }
    if (e.st === 'wind') { e.mv = 0; if (e.t > .2) { e.ax = ux; e.ay = uy; } if (e.t < 0) { e.st = 'strike'; e.t = .28; const T = d / 190, x = P.x + (P.me ? moveV.x * 70 * T : 0) - e.x, y = P.y + (P.me ? moveV.y * 70 * T : 0) - e.y, a = Math.atan2(y, x); shot(e, a, 190, FOES.archer.shot, 5); sfx('slash'); if (e.l > 7 && !e.two) { e.two = 1; } else e.two = 0; } return; }
    if (e.st === 'strike' && e.t < 0) { e.st = 'chase'; e.cd = e.two ? .15 : rnd(1.3, 2.3); } }};
function shove(P, x, y, n) { if (!P.mount) P.shv = [x * n, y * n]; } // a push that is spread over a few frames
{ const u0 = updPools; updPools = function (dt) { u0(dt); if (P.shv) { const k = Math.min(1, dt * 12), [x, y] = P.shv; move(P, x * k, y * k, 7, {}); P.shv = Math.hypot(x, y) < 1 ? null : [x * (1 - k), y * (1 - k)]; } }; }
{ const f0 = foeSpecial; foeSpecial = function (e, dt, P) {
    if (!FIGHT[e.k] || e.und > 0 || e.raid && RAID && dist(e, P) > 150 && !(e.hit > now)) return f0(e, dt, P); if (e.burn > 0 && f0(e, dt, P)) return true; if (e.stn > 0) { e.stn -= dt; e.mv = 0; return true; } e.t -= dt; if (e.cd > -5) e.cd -= dt; if (!bWake(e, P, dt)) { e.t += dt; if (e.cd > 0) e.cd += dt; return false; } FIGHT[e.k](e, dt, P); return true; };
  const h0 = hurtFoe; hurtFoe = function (e, ...r) { if (e.raid) e.hit = now + 5; return h0(e, ...r); }; }
