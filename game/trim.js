// The shorter item list. What left the game, what stands in its place, and how old worlds, rewards and friends' messages are translated.
// GONE_ITEMS: old id -> the item that replaces it, or a number: its worth in coins.
const GONE_ITEMS = {
  spade1: 'spade3', spade2: 'spade3', spade4: 'spade3', spade5: 'spade3',
  ring: 'amulet2', r_moon: 'amulet2', r_fire: 'amulet2', r_snake: 'amulet2', n_claw: 'amulet2', r_green: 'amulet3', n_leaf: 'amulet3', n_sun: 'amulet4', n_star: 'r_blue',
  p_night: 'p_speed', p_swim: 'p_speed', bandage: 'p_heal',
  omelet: 'shak', reggp: 'shak', soup: 'psoup', csalad: 'salad', scake: 'hcake', bread: 'pita', eggplant: 'tomato', eggplants: 'tomatos', bream: 'bass', carp: 'tilapia',
  ward: 'chest', plant: 'pot', medal1: 100, medal2: 200, medal3: 400, trophy: 400};
// precious stones stay as swords only. Tools turn into the ordinary ones, spears and hammers into the nearest ordinary one that is not weaker
for (const m in MATS) { const [, t, , x] = MATS[m], w = [3, 4, 5].find(q => SWD[q] >= SWD[t] * x) || 5; for (const k of ['pick', 'axe']) GONE_ITEMS[k + '_' + m] = k + (t > 4 ? 5 : 4); GONE_ITEMS['spade_' + m] = 'spade3'; for (const k of ['spear', 'hammer']) GONE_ITEMS[k + '_' + m] = k + w; }
const GONE_PUT = {ward: 'chest', plant: 'pot', c_eggp: 'c_tomato'}, TRIMC = ['amulet2', 'amulet3', 'amulet4', 'amulet1', 'r_blue', 'n_red', 'n_drop', 'helmet']; // jewellery that stays
const isGone = k => typeof k === 'string' && Object.hasOwn(GONE_ITEMS, k), WASI = {}, WASW = {spade4: 30, spade5: 300, ward: 22}, NOWW = {spade3: 15, chest: 8, spear3: 15, spear4: 26, spear5: 62, hammer3: 72, hammer4: 122, hammer5: 302};
for (const k in GONE_ITEMS) if (Object.hasOwn(ITEMS, k)) { WASI[k] = {dur: ITEMS[k].dur || 0, c: ITEMS[k].tool === 'charm', w: PRICE[k] ?? WASW[k] ?? 0}; delete ITEMS[k]; delete PRICE[k]; } else delete GONE_ITEMS[k];
// an old name still answers with the thing that replaced it, but no list shows it
for (const k in GONE_ITEMS) { const v = GONE_ITEMS[k]; Object.defineProperty(ITEMS, k, {enumerable: false, configurable: true, get: () => typeof v === 'number' ? {n: 'מטבעות', d: ''} : ITEMS[v]}); }
// ---- one shovel, from the workbench, as good as the copper one was and longer lasting ----
Object.assign(ITEMS.spade3, {n: 'את חפירה', dur: DUR[4]});
{ const r = RECIPES.find(q => q[0] === 'spade2'), L = RECIPES.filter(q => q !== r && (q[0] === 'spade3' || isGone(q[0]))); r[0] = 'spade3'; for (const q of L) RECIPES.splice(RECIPES.indexOf(q), 1); }
// ---- the tables ----
for (let i = POT.length; i--;) if (isGone(POT[i][0]) || POT[i][2].some(isGone)) POT.splice(i, 1);
for (const k in SMELT) if (isGone(k) || isGone(SMELT[k])) delete SMELT[k];
for (const k in FISH) if (isGone(k)) delete FISH[k]; for (const w in CATCH) CATCH[w] = CATCH[w].map(k => isGone(k) ? GONE_ITEMS[k] : k);
delete CROP.c_eggp; for (let i = DECO.length; i--;) if (isGone(DECO[i])) DECO.splice(i, 1);
{ const f = r => { if (Array.isArray(r)) for (let i = 0; i < r.length; i++) if (isGone(r[i]) && typeof r[i + 1] === 'number') { const v = GONE_ITEMS[r[i]]; if (typeof v === 'number') { r[i] = 'coin'; r[i + 1] *= v; } else r[i] = v; } if (r && typeof r === 'object') for (const k in r) if (r[k] && typeof r[k] === 'object') f(r[k]); }; for (const t of [FS, CHOG, TL, TRAV, PASS, OPTQ, LGIFT, STM, WISH, JB, HARDR, LEAG]) f(t); }
['r_blue', 'amulet1', 'amulet3', 'a_leaf', 'n_red', 'amulet2', 'a_scale', 'amulet4', 'bow_fire', 'n_drop', 'a_lion', 'bow_ice', 'helmet', 'a_lava'].forEach((k, i) => CLOOT[i] = k); // the chests in the caves
{ const done = new Map(), cut = f => { if (!f) return f; if (!done.has(f)) { const g = () => f().filter(w => !isGone(w[0])); done.set(f, g); done.set(g, g); } return done.get(f); }; for (const k in WARES) WARES[k] = cut(WARES[k]); for (const n of NPCS) if (n.wares) n.wares = cut(n.wares); }
TIPS[TIPS.findIndex(t => t.startsWith('שיקוי ראיית לילה'))] = 'שיקוי מהירות עושים מבקבוק מים ותפוז.';
// ---- no path hands out something that is gone ----
const hasCh = k => hasAm(k) || count(k) || cur && cur.k === k, trimTo = (k, n = 1) => { // [id, how many] for a reward, a drop or a message
  if (!isGone(k)) return [k, n]; const v = GONE_ITEMS[k]; if (typeof v === 'number') return ['coin', v * n]; if (!WASI[k].c) return [v, n]; const q = [v, ...TRIMC].find(c => !hasCh(c)); return q ? [q, 1] : ['crystal', 3]; }, trimD = (k, v, d) => d && WASI[k].dur && ITEMS[v].dur ? Math.max(1, Math.round(d / WASI[k].dur * ITEMS[v].dur)) : d;
{ const g0 = gain; gain = function (k, n = 1, ...a) { return g0.call(this, ...trimTo(k, n), ...a); };
  const v0 = give; give = function (k, n = 1, d, e) { if (!isGone(k)) return v0(k, n, d, e); const [q, m] = trimTo(k, n); if (q === 'coin') { S.coins += m; return 0; } return v0(q, m, trimD(k, q, d), e); };
  const d0 = drop; drop = function (x, y, k, n, d, e) { if (!isGone(k)) return d0(x, y, k, n, d, e); const [q, m] = trimTo(k, n); return d0(x, y, q, m, q === 'coin' ? undefined : trimD(k, q, d), e); };
  const t0 = take; take = (k, n) => t0(isGone(k) && typeof GONE_ITEMS[k] === 'string' ? GONE_ITEMS[k] : k, n); }
// ---- old worlds ----
const trimPl = pl => { for (const i in pl || {}) { const p = pl[i]; if (p && Object.hasOwn(GONE_PUT, p.k)) { p.k = GONE_PUT[p.k]; if (p.k === 'chest') p.inv ??= Array(18).fill(null); } } };
function trimSave(d) { // everything that left turns into its like, and what is still missing of its worth comes as coins
  let hit = 0, coins = 0; const own = new Set((d.am || []).filter(Boolean)), find = o => { if (!o || typeof o !== 'object') return; if (typeof o.k === 'string' && !isGone(o.k)) own.add(o.k); for (const k in o) if (o[k] && typeof o[k] === 'object') find(o[k]); }, skip = {ed: 1, explored: 1, jobs: 1, seen: 1};
  const charm = k => { const q = [GONE_ITEMS[k], ...TRIMC].find(c => !own.has(c)); if (q) own.add(q); else coins += 300; return q || null; };
  const turn = s => { hit = 1; const k = s.k, v = GONE_ITEMS[k], n = s.n > 0 ? s.n : 1, W = WASI[k]; if (typeof v === 'number') { coins += v * n; return null; } if (W.c) { const q = charm(k); return q ? {k: q, n: 1} : null; } const m = Math.min(n, stackOf(v)), now0 = PRICE[v] ?? NOWW[v] ?? W.w; coins += Math.max(0, W.w - now0) * m + (n - m) * Math.max(W.w, now0); const r = {...s, k: v, n: m}, D = ITEMS[v].dur; if (D) r.d = trimD(k, v, s.d) || D; return r; };
  const walk = o => { for (const i in o) { const s = o[i]; if (!s || typeof s !== 'object' || o === d && skip[i]) continue; if (isGone(s.k) && (s.n > 0 || o === d && (i === 'sh' || i === 'arm'))) o[i] = turn(s); else walk(s); } };
  const pl = d.pl || {}; for (const i in pl) if (pl[i] && isGone(pl[i].k)) hit = 1; else if (pl[i] && pl[i].k === 'c_eggp') hit = 1; trimPl(pl); for (const k of ['slots', 'hold', 'sh', 'arm', 'pl']) if (d[k]) find({x: d[k]}); walk(d);
  if (Array.isArray(d.am)) d.am = d.am.map(k => isGone(k) ? (hit = 1, charm(k)) : k); for (const o of d.jobs || []) if (o && isGone(o.k) && typeof GONE_ITEMS[o.k] === 'string') o.k = GONE_ITEMS[o.k];
  for (const k in d.fishes || {}) if (isGone(k)) { d.fishes[GONE_ITEMS[k]] = 1; delete d.fishes[k]; } for (const k in d.seen || {}) if (isGone(k)) { if (typeof GONE_ITEMS[k] === 'string') d.seen[GONE_ITEMS[k]] = 1; delete d.seen[k]; }
  d.coins = (d.coins || 0) + Math.round(coins); return hit; }
{ const s0 = start; start = function (d, ...a) { const hit = d && trimSave(d); const r = s0.call(this, d, ...a); if (hit) setTimeout(() => running && UI.toast('חפצים שהוצאו מהמשחק הוחלפו בדומים או במטבעות'), 1600); return r; };
  const w0 = resetWorld; resetWorld = function (ed, pl) { trimPl(pl); return w0(ed, pl); }; }
// ---- a friend with an older copy may still name what is gone ----
{ const sl = a => { if (!Array.isArray(a) || !isGone(a[0])) return a; const v = GONE_ITEMS[a[0]]; if (typeof v === 'number') return ['gold', Math.min(99, Math.ceil(v * (a[1] || 1) / PRICE.gold)), 0, 0]; return [v, a[1], trimD(a[0], v, a[2]) || 0, a[3]]; }, bx = o => { if (Array.isArray(o.v)) o.v = o.v.map(sl); if (Array.isArray(o.f)) o.f = o.f.map(q => Array.isArray(q) ? q.map(sl) : q); };
  const a0 = coop.apply; coop.apply = function (o, p) { if (o && typeof o === 'object') { if (o.t === 'pl' && Object.hasOwn(GONE_PUT, o.p)) o = {...o, p: GONE_PUT[o.p]}; if ((o.t === 'ci' || o.t === 'cs') && (o.v || o.f)) bx(o = {...o}); if (o.t === 'gv' && isGone(o.k)) { const [k, c] = trimTo(o.k, o.c); o = {...o, k, c, d: k === 'coin' ? 0 : trimD(o.k, k, o.d)}; if (k === 'coin') { if (this.num(o.x, 0, 1e6) !== null && Math.hypot(o.x - P.x, o.y - P.y) < 40 && c > 0 && c < 1e5) gain('coin', c); return; } } } return a0.call(this, o, p); };
  const r0 = coop.readExtra; coop.readExtra = function (p, s) { r0.call(this, p, s); if (isGone(p.it)) p.it = typeof GONE_ITEMS[p.it] === 'string' ? GONE_ITEMS[p.it] : null; }; }

// what every pick opens, said on the pick itself
for (const [k, d] of [['pick1', 'לאבן ולפחם. חלש בקרב'], ['pick2', 'פותח גם עפרת נחושת בצוקים. חלש בקרב'], ['pick3', 'פותח גם עפרת ברזל בצוקים. חלש בקרב'], ['pick4', 'פותח גם גבישים בצוקים, זהב ואבני חן. חלש בקרב'], ['pick5', 'פותח הכול, והכי מהר. חלש בקרב']]) if (ITEMS[k]) ITEMS[k].d = d; if (ITEMS.horn) ITEMS.horn.d = 'על ניצחון בגרסה הקשה של שומר';
for (const [k, v] of [['pita', 12], ['hummus', 38], ['p_heal', 47], ['p_speed', 38], ['wool', 20], ['tea', 20], ['fig', 8]]) if (PRICE[k] > v) PRICE[k] = v; // nothing is sold back for more than the best friend's price
