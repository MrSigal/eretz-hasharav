// After a defeat: where to get up is her choice, and against a guardian there is no walk back.
const RTIP = () => { const k = (boss || {}).k, q = gdQ(), L = []; if (k && q.boss === k) { const w = gdWeak(), g = gwNext(); if (w) L.push(w + '. מפלצות ומשימות בכפרים נותנות ניסיון.'); if (g && !gwOk(g)) L.push(`${ITEMS['sword' + g.t].n} תקצר את הקרב. מה חסר לך כתוב ביומן.`); const r = READY[k], s = (S.rdy || {})[k]; if (r && (!s || s.n < 3)) L.push('אפשר להתכונן לפני הקרב, וזה מקל מאוד. ההסבר ביומן.'); }
  if (!L.length) L.push(pick(['כל מכה מסומנת על האדמה לפני שהיא נוחתת. קודם לזוז, ואז להכות.', `גלגול (${kl('Space')}) ברגע הנכון עובר דרך המכה.`, `אוכל מחזיר חיים גם באמצע קרב (${kl('KeyR')}).`])); return L.slice(0, 2); };
{ const d0 = UI.death; UI.death = function () {
    const b = boss, can = b && !b.pup && !b.hard && !b.el && !dun && !coop.on && BOSSPOS[b.k] && S.quest >= MAIN.findIndex(m => m.boss === b.k), pct = b && b.max > 1 ? Math.max(1, Math.round(b.hp / b.max * 100)) : 0, tip = RTIP(); let T = null;
    if (can) { T = (S.bt ??= {})[b.k] ??= {n: 0, m: 100}; T.n++; T.was = T.m; T.m = Math.min(T.m, pct); }
    d0.call(this); const a = $('#rv'); if (!a || panel !== 'dead') return; const w = a.closest('.pan') || document, p = w.querySelector('p'), act = a.parentElement;
    if (can) p.innerHTML = `ל${BOSS[b.k].n} נשארו <b>${pct}%</b> מהחיים.${T.n > 1 ? ` זה ניסיון ${T.n}${pct < T.was ? ', והכי רחוק שהגעת עד עכשיו' : `. הכי קרוב היה ${T.m}%`}.` : ''} איבדת רבע מהמטבעות, וכל השאר נשאר אצלך.`;
    else if (!coop.on) p.innerHTML = 'איבדת רבע מהמטבעות, וכל השאר נשאר אצלך.';
    p.insertAdjacentHTML('afterend', tip.map(t => `<p class="rtp">${t}</p>`).join('')); const near = S.disc.length ? S.disc.map(k => LM[k]).sort((x, y) => dist(x, P) - dist(y, P))[0] : LM.nikra, go = f => () => { panel = 'x'; f(); this.close(); };
    if (coop.on) return; a.textContent = `לקום באבן האור (${near.n})`; a.onclick = go(() => rvStone());
    if (S.home && S.home[0]) { const h = document.createElement('button'); h.className = 'btn px alt'; h.id = 'rvh'; h.textContent = 'לקום במיטה שלי'; h.onclick = go(() => revive()); act.append(h); }
    if (can) { const r = document.createElement('button'); r.className = 'btn px gold'; r.id = 'rvb'; r.textContent = 'לנסות שוב'; const k = b.k; r.onclick = go(() => rvBoss(k)); act.prepend(r); } }; }
function rvStone() { const h = S.home; S.home = null; try { revive(); } finally { S.home = h; } save(); }
function rvBoss(k) { // on the edge of the arena, rested, and he is rested too
  const [x, y] = BOSSPOS[k]; boss = null; foes = []; shots = []; zones = []; pools = []; if (scene) closeScene(); let s = null; for (const [a, b] of [[0, 230], [-230, 60], [230, 60], [0, -230], [-190, 190], [190, 190]]) { const q = spotNear(x + a, y + b); if (q && Math.hypot(q[0] - x, q[1] - y) > 175 && Math.hypot(q[0] - x, q[1] - y) < 330) { s = q; break; } } if (!s) return rvStone();
  S.coins = Math.floor(S.coins * .75); S.hp = maxHp(); S.mp = maxMp(); S.st = 100; travel({sx: s[0], sy: s[1] - 22}); P.dead = 0; save(); }
{ const st = document.createElement('style'); st.textContent = '.rtp{margin:.5em 0 0;padding:8px 12px;background:#fbe3bd;box-shadow:inset 0 0 0 2px #c98f5c;color:#43210f;font-size:19px}'; document.head.append(st); }
