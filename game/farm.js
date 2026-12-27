// Farming, shipping, cooking, gifts, charms, the hook, tool upgrades and the night of the Sharav.
// Loaded after items.js and game.js; adds to their tables.
Object.assign(ITEMS, {
  tomatos: {n: 'זרעי עגבנייה', d: 'לזרוע על שדה חרוש. אוהבת אביב וקיץ', seed: 'c_tomato'}, cucumbers: {n: 'זרעי מלפפון', d: 'לזרוע על שדה חרוש. גדל מהר', seed: 'c_cucumber'}, melons: {n: 'זרעי אבטיח', d: 'לזרוע על שדה חרוש. גדל לאט, שווה הרבה', seed: 'c_melon'},
  tomato: {n: 'עגבנייה', d: 'מחזירה 20 חיים. לסלט או למכירה', food: 14, hp: 20}, cucumber: {n: 'מלפפון', d: 'מחזיר 16 חיים. לסלט או למכירה', food: 14, hp: 16}, melon: {n: 'אבטיח', d: 'מחזיר 45 חיים. מרענן בשרב', food: 30, hp: 45, mp: 10}, salad: {n: 'סלט ירקות', d: 'משביע, 80 חיים והליכה מהירה לדקה', food: 60, hp: 80, spd: 60},
  crate: {n: 'ארגז משלוח', d: 'מה ששמים בו נמכר כל בוקר', put: 'crate'}, scare: {n: 'דחליל', d: 'מפלצות לא מופיעות לידו, והיבול גדל מהר יותר', put: 'scare'}, cook: {n: 'סיר בישול', d: 'מבשלים בו מרקים, סלטים ושיקויים', put: 'cook'},
  can: {n: 'משפך', d: 'משקה את השדה שמולך. ממלאים אותו ליד מים', tool: 'can', t: 1, max: 1, dur: 24}, hook: {n: 'אנקול', d: 'זורקים אותו, והוא מושך אותך אל עץ, סלע או קיר, גם מעל מים', tool: 'hook', t: 3, max: 1, dur: 260},
  amulet1: {n: 'קמע הנוצה', d: 'הליכה מהירה ב-12%', tool: 'charm', max: 1}, amulet2: {n: 'קמע השמש', d: '15% יותר נזק ואור גדול יותר בחושך', tool: 'charm', max: 1}, amulet3: {n: 'טבעת הזית', d: 'מחזירה חיים כל הזמן', tool: 'charm', max: 1}, amulet4: {n: 'העין הכחולה', d: '15% פחות נזק מאויבים', tool: 'charm', max: 1}});
RECIPES.push(['cook', 1, {iron: 2, coal: 2}, 'bench'], ['can', 1, {copper: 3}, 'bench'], ['crate', 1, {plank: 6, copper: 1}, 'bench'], ['scare', 1, {wood: 1, fiber: 4, cloth: 1}, 'bench'], ['hook', 1, {iron: 2, rope: 3}, 'anvil'],
  ['salad', 1, {tomato: 1, cucumber: 1, oil: 1}, 'cook'], ['hummus', 2, {wheat: 1, oil: 1, salt: 1}, 'cook'], ['falafel', 2, {pita: 1, salt: 1, oil: 1}, 'cook'], ['fish', 1, {tilapia: 1}, 'cook'], ['fish', 1, {bass: 1}, 'cook'], ['fish', 1, {bream: 1}, 'cook'], ['fish', 1, {carp: 1}, 'cook'], ['fish', 1, {parrot: 1}, 'cook'],
  ['amulet1', 1, {crystal: 4, fiber: 10, rope: 2}, 'anvil'], ['amulet3', 1, {crystal: 6, wood: 10, oil: 5}, 'anvil']);
Object.assign(PSOLID, {crate: 1, cook: 1, scare: 1}); PLIGHT.cook = 58;
const CROP = {wheat: {s: 'seeds', y: 'wheat', n: 2, r: .03, se: [1.7, 1, .8, .5]}, c_tomato: {s: 'tomatos', y: 'tomato', n: 3, r: .024, se: [1.5, 1.3, .7, .2], re: 1}, c_cucumber: {s: 'cucumbers', y: 'cucumber', n: 3, r: .034, se: [1.3, 1.3, .9, .2], re: 1}, c_melon: {s: 'melons', y: 'melon', n: 2, r: .014, se: [1, 1.8, .6, .1]}};
const okPl = k => typeof k === 'string' && (/^w_lf_[a-z]+$/.test(k) || Object.hasOwn({...PSOLID, ...PLIGHT, ...CROP, tree: 1, rug: 1, chair: 1}, k));
const PRICE = {oldcoin: 80, boot: 1, pearl: 140, shell: 12, tomato: 14, cucumber: 11, melon: 42, salad: 40, wheat: 6, pita: 16, hummus: 40, falafel: 55, goldfish: 155, parrot: 18, bream: 15, bass: 13, tilapia: 12, carp: 10, fish: 16, grape: 6, orange: 7, date: 5, sabra: 6, oil: 16, fiber: 2, wood: 2, stone: 1, plank: 1, rcopper: 8, riron: 13, copper: 14, iron: 24, salt: 6, crystal: 60, cloth: 14, boot: 3, coal: 4};
const clock = () => S.day + S.time, hasAm = k => (S.am || []).includes(k), near8 = (i, k, r) => { const x = i % MW, y = Math.floor(i / MW); for (const [j, p] of placed) if (p.k === k && Math.abs(j % MW - x) <= r && Math.abs(Math.floor(j / MW) - y) <= r) return true; return false; };
const wet = p => p.w > clock() || weather.k === 'rain', cropRate = (i, p) => { const C = CROP[p.k]; return C.r * C.se[SEASON] * (wet(p) ? 2.2 : .7) * (near8(i, 'scare', 8) ? 1.3 : 1); };
function plant(k) {
  if (dun || P.mount) return; const c = cursor(), i = c.ty * MW + c.tx, I = ITEMS[k]; if (inside[i] < 7) return UI.toast('אסור לשתול ליד הגבול'); if (tid(c.tx, c.ty) !== T.FARM) return UI.toast('זורעים רק על שדה חרוש. חורשים עם כלי החפירה'); if (placed.has(i)) return UI.toast('כבר צומח כאן משהו');
  placed.set(i, {k: I.seed, g: 0, t: now}); coop.ev({t: 'pl', i, p: I.seed}); take(k, 1); sfx('dig'); puff(c.tx * TS + 8, c.ty * TS + 8, 6, ['#a5794a', '#6d4a30'], 40, 20, .3); UI.hot();
}
function harvest(p, i) { const C = CROP[p.k], q = C.n + (Math.random() < .35 ? 1 : 0); gain(C.y, q); if (Math.random() < (p.k === 'wheat' ? 1 : .4)) gain(C.s, 1); addXp(4); const x = i % MW * TS + 8, y = Math.floor(i / MW) * TS + 8; puff(x, y - 8, 12, ['#8fd14a', '#4d7a35', CREAM], 60, 50); if (p.k === 'wheat' || C.re) { p.g = p.k === 'wheat' ? 0 : 1; if (coop.on) coop.ev({t: 'gw', i, g: p.g}); } else { placed.delete(i); coop.ev({t: 'un', i}); } }
function drawCrop(p, x, y) {
  if (wet(p) && p.w) { G2.fillStyle = 'rgba(40,20,30,.34)'; G2.fillRect(Math.round(x - cam.x) - 7, Math.round(y - cam.y) - 14, 14, 13); } const s = Math.round(Math.sin(now * 1.6 + x * .05) * .9);
  sprB(p.k === 'wheat' ? 'o_wheat' + p.g : 'o_' + p.k.slice(2) + p.g, x, y, {}, 0, p.g ? s : 0, .5); if (p.g >= 2 && (now + x * .1) % 2 < .3) star(x + 5, y - 20);
}
function pour() {
  if (P.pourT > now || dun) return; const h = held(), c = cursor(), [ax, ay] = DIRV(); P.pourT = now + .5; cds.slash = .5;
  for (const d of [18, 30]) if (isWater(tileAt(P.x + ax * d, P.y + ay * d))) { h.d = ITEMS.can.dur; sfx('splash'); puff(P.x + ax * 20, P.y + ay * 18, 10, ['#d8fbf4', '#8fe0dc'], 40, 40, .4); UI.hot(); return; }
  if (!h.d || h.d < 1) { h.d = 0; return UI.toast('המשפך ריק. ממלאים אותו ליד מים'); } h.d--; sfx('splash'); let n = 0;
  for (let j = 0; j < 2; j++) for (let s = -1; s <= 1; s++) { const X = c.tx + Math.round(ax * j) + (ay ? s : 0), Y = c.ty + Math.round(ay * j) + (ax ? s : 0), p = pAt(X, Y); for (let q = 0; q < 4; q++) parts.push({x: P.x + ax * 16 + (ay ? s * 5 : 0), y: P.y - 16 + ay * 6, vx: (X * TS + 8 - P.x) * 2.2 + rnd(-8, 8), vy: (Y * TS + 4 - P.y) * 1.6 - rnd(20, 50), g: 190, t: rnd(.3, .45), c: pick(['#8fe0ff', '#3aa5e0', '#d8fbf4']), s: 1}); if (p && CROP[p.k]) { p.w = clock() + .6; n++; if (coop.on) coop.ev({t: 'wt', i: Y * MW + X}); } } if (n && !S.gd.w) { S.gd.w = 1; UI.toast('השדה רטוב. היבול יגדל פי שלושה יותר מהר'); } UI.hot();
}
// ---- the hook ----
function throwHook() {
  if (P.zip || P.mount || cds.hook > 0) return; const [ax, ay] = lookV(); cds.hook = .7; cds.slash = .4; sfx('dash');
  for (let d = 12; d < 176; d += 5) { const x = P.x + ax * d, y = P.y + ay * d; const e = targets().find(e => !e.boss && !e.dunBoss && Math.hypot(e.x - x, e.y - y) < e.r + 5);
    if (e) { fx.push({k: 'rope', x: e.x, y: e.y - 14, t: .2, T: .2}); hurtFoe(e, atk() * .5, 0, 0, 0); if (!e.dead && !e.pup) { const l = dist(e, P) || 1, D = Math.max(0, l - 30); for (let i = 0; i < 12; i++) move(e, (P.x - e.x) / l * D / 12, (P.y - e.y) / l * D / 12, 8, {fly: 1}); e.frz = Math.max(e.frz, .4); } wear(); return; }
    if (d > 26 && blocked(x, y, 4, {})) { P.zip = {x, y: y - 6, px: P.x + ax * (d - 14), py: P.y + ay * (d - 14), t: d / 420 + .1}; P.inv = Math.max(P.inv, .5); wear(); sfx('clink'); return; } }
  fx.push({k: 'rope', x: P.x + ax * 170, y: P.y + ay * 170 - 10, t: .18, T: .18}); UI.toast('האנקול לא נתפס בכלום');
}
function updZip(dt) { const Z = P.zip, l = Math.hypot(Z.px - P.x, Z.py - P.y), s = 430 * dt; Z.t -= dt; if (l < 8 || Z.t < 0 || !move(P, (Z.px - P.x) / l * Math.min(s, l), (Z.py - P.y) / l * Math.min(s, l), 6, {})) { P.zip = null; puff(P.x, P.y, 8, ['#e9d3a0', CREAM], 40, 20, .4); } else if (Math.random() < .6) puff(P.x, P.y - 10, 1, CREAM, 10, 5, .3); }
{ const d0 = drawFx; drawFx = f => f.k === 'rope' ? rope(P.x - cam.x, P.y - cam.y - 20, f.x - cam.x, f.y - cam.y) : d0(f); }
// ---- experience motes ----
function orbs(x, y, n) { const c = Math.min(6, 1 + Math.floor(n / 6)); for (let i = 0; i < c; i++) fx.push({k: 'orb', x, y, vx: rnd(-70, 70), vy: rnd(-90, 10), n: i ? Math.floor(n / c) : n - Math.floor(n / c) * (c - 1), t: 20, T: 20, a: 0, s: Math.random() * 9}); }
function updOrb(f, dt) { f.a += dt; const d = Math.hypot(P.x - f.x, P.y - 14 - f.y); if (f.a > .45 || f.t < 1) { const v = Math.min(420, 90 + f.a * 260); f.vx = (P.x - f.x) / (d || 1) * v; f.vy = (P.y - 14 - f.y) / (d || 1) * v; } else { f.vx *= 1 - 3 * dt; f.vy = f.vy * (1 - 3 * dt) + 60 * dt; } if (f.a > .45 && d < 10 || f.t < .1) { f.t = 0; addXp(f.n); if (AC && sfxOn) tone(900 + Math.random() * 500, AC.currentTime, .07, 'triangle', .06); } }
// ---- charms and tool upgrades ----
function wearCharm(i) { const s = S.slots[i]; if (!s) return; if (hasAm(s.k)) return UI.toast('הקמע הזה כבר עלייך'); let j = S.am.indexOf(null); const old = j < 0 ? S.am[j = 0] : null; S.am[j] = s.k; S.slots[i] = old ? {k: old, n: 1} : null; sfx('level'); UI.toast('ענדת: ' + ITEMS[s.k].n); UI.refresh(true); }
const atkBonus = () => { const h = held(); return h && ['sword', 'axe', 'spear', 'hammer'].includes(ITEMS[h.k].tool) ? (h.e || 0) * 5 : 0; };
const enchCost = s => ({crystal: 2 + (s.e || 0) * 2, iron: 1 + (s.e || 0)});
function enchant() { const s = held(), I = s && ITEMS[s.k]; if (!I || !['sword', 'pick', 'axe', 'spade', 'spear', 'hammer'].includes(I.tool)) return 'צריך להחזיק ביד חרב, מכוש, גרזן או כלי חפירה'; if ((s.e || 0) >= 3) return 'הכלי כבר מחושל עד הסוף'; const c = enchCost(s); if (Object.keys(c).some(k => count(k) < c[k])) return 'חסרים חומרים'; for (const k in c) take(k, c[k]); s.e = (s.e || 0) + 1; s.d = I.dur; sfx('level'); puff(P.x, P.y - 20, 30, [GOLD, '#8fe3ff', CREAM], 80, 70, .8); return ''; }
// ---- gifts ----
const NFAV = {fisher: ['tilapia', 'bass', 'fish'], merchant: ['melon', 'oil'], granny: ['tomato', 'orange', 'salad'], ranger: ['sabra', 'melon'], smith: ['iron', 'falafel'], archeo: ['seal', 'hummus'], nomad: ['date', 'pita'], surfer: ['melon', 'salad']}, nid = n => n.k + '_' + n.at;
function giftable(n) { const h = held(), q0 = n.side && SIDE[n.side], v0 = q0 && S.side[n.side]; if (n.k === 'fisher' && n.at === 'nikra' && (!S.quest || S.quest === QROLL || S.quest === QROLL - 1) || n.k === 'merchant' && n.at === 'akko' && S.quest === QRUN || n.k === 'archeo' && n.at === 'jerusalem' && S.quest === QARC || q0 && v0 !== -1 && (v0 === undefined || v0 >= q0.n || q0.have && h && h.k === q0.have)) return null; if (!h || S.gd[nid(n)] === S.day || (S.fr[nid(n)] || 0) >= 10) return null; const I = ITEMS[h.k]; return I.food || h.k === 'pot' || (NFAV[n.k] || []).includes(h.k) && h.k !== 'seal' ? h.k : null; }
function gift(n, k) { const id = nid(n), fav = (NFAV[n.k] || []).includes(k); take(k, 1); S.gd[id] = S.day; const was = S.fr[id] || 0, v = S.fr[id] = Math.min(10, was + (fav ? 2 : 1)); sfx('heal'); fx.push({k: 'heart', x: n.x, y: n.y - 56, t: 1.4}); addXp(10); UI.hot();
  UI.dialog(n.k + 'P', n.n, [fav ? 'איזה כיף! איך ידעת מה להביא?' : 'איזה יופי, תודה רבה!', 'ידידות: ' + v + ' מתוך 10.' + (v < 5 ? ' אפשר להביא מתנה אחת ביום.' : '')], () => { if (was < 5 && v >= 5) { gain('crystal', 3); UI.banner(n.n + ' הוא כבר חבר שלך', n.shop || n.smith ? 'מעכשיו יש לך כאן הנחה של 15%' : 'קיבלת 3 גבישי אור'); } if (was < 10 && v >= 10) { const a = ['amulet1', 'amulet2', 'amulet3', 'amulet4'].find(k => !hasAm(k) && !count(k)); if (a) gain(a, 1); UI.banner('חברות אמיתית', n.n + ' נתן לך מתנה מיוחדת'); } save(); }); }
let discount = n => (S.fr[nid(n)] || 0) >= 5 ? .85 : 1;
// ---- days, shipping and the night of the Sharav ----
const nightId = () => S.time > .5 ? S.day : S.day - 1, raid = () => isNight() && nightId() > 0 && nightId() % 5 === 4 && nightId() % 12 !== 10 && !dun;
let wasN = null, raidOn = false;
function farmTick(dt) {
  if (hasAm('amulet3') && !P.dead) S.hp = Math.min(maxHp(), S.hp + dt * 1.3); const n = isNight(); if (wasN === null) { wasN = n; raidOn = raid(); return; }
  if (!raidOn && raid()) { raidOn = true; S.gd.rk = S.kills; UI.banner('ליל שרב', 'יש יותר מפלצות מהרגיל, והן נותנות ניסיון כפול. צריך להחזיק מעמד עד הבוקר'); sfx('slam'); cam.shake = 8; }
  if (wasN && !n) { ship(); if (raidOn) { raidOn = false; const k = S.kills - (S.gd.rk ?? S.kills); if (k > 2) { gain('crystal', Math.min(8, 1 + Math.floor(k / 4))); gain('coin', k * 6); UI.banner('שרדת את ליל השרב', 'ניצחת ' + k + ' מפלצות וקיבלת גבישים'); } } } wasN = n;
}
function ship() { let sum = 0, c = 0; for (const p of placed.values()) if (p.k === 'crate' && p.inv && !p.lock) p.inv.forEach((s, i) => { if (s && PRICE[s.k]) { sum += PRICE[s.k] * s.n; c += s.n; p.inv[i] = null; } }); if (!sum) return; S.coins += sum; S.sold = (S.sold || 0) + sum; UI.banner('המשלוח נמכר', c + ' פריטים ב-' + sum + ' מטבעות'); sfx('coin'); UI.refresh(); save(); }
