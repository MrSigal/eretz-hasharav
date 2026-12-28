// Game: rendering, player, combat, abilities, enemies, animals, quests, saving.
const cv = document.getElementById('game'); let G2 = cv.getContext('2d');
let VW = 480, VH = 270, SC = 4;
const IMG = {}, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => v < a ? a : v > b ? b : v, dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const INK = '#1e1422', CREAM = '#fff3d6', GOLD = '#ffc94a', TEAL = '#4fd3c4', RUST = '#e0633a';

// ---- sprites ----
let AT = {};
function joinAtlas(a, s) { // the heroine's sheet sits under the main one
  const c = document.createElement('canvas'); c.width = Math.max(a.width, s.width); c.height = a.height + s.height; const g = c.getContext('2d'); g.drawImage(a, 0, 0); g.drawImage(s, 0, a.height); for (const k in SCOUT) { const q = SCOUT[k].slice(); q[1] += a.height; if (/^h_s_(rest|walk|run)_5/.test(k)) q[8] = -1.02; ATLAS[k] = q; } return c;
}
// white, frozen and red: one small picture for each sprite that needs it, made the first time (a whole sheet for each took a lot of memory)
const tintM = new Map(), TINTC = {w: ['#fff', 1], i: ['#8fe3ff', .55], r: ['#ff3b2f', .45]};
function atSrc(m, f, x, y, w, h) { const I = AT[m + (f ? 'f' : '')]; if (I) return [I, x, y]; const T = TINTC[m]; if (!T) return [f ? AT.nf : AT.n, x, y]; const id = m + (f ? 'f' : '') + x + ',' + y; let c = tintM.get(id); if (!c || c.width !== w || c.height !== h) { c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(f ? AT.nf : AT.n, x, y, w, h, 0, 0, w, h); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = T[1]; g.fillStyle = T[0]; g.fillRect(0, 0, w, h); if (tintM.size > 700) tintM.clear(); tintM.set(id, c); } return [c, 0, 0]; }
function buildAtlas(img) {
  const W = img.width, H = img.height, mk = f => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); f(g); return c; };
  const flip = s => mk(g => { g.translate(W, 0); g.scale(-1, 1); g.drawImage(s, 0, 0); });
  AT.n = mk(g => g.drawImage(img, 0, 0)); tintM.clear();
  AT.nf = flip(AT.n); AT.W = W; AT.flip = flip; AT.a = null; AT.img = img;
}
const ARMC = [null, ['#4a3222', '#7d5a36', '#a88050', '#cfa872'], ['#3c3e4c', '#646676', '#8c909c', '#b8bcc0'], ['#7a3422', '#b8602e', '#e08a4a', '#ffc58a'], ['#4a5268', '#8490a8', '#b8c4d2', '#eef4f6'], ['#1c6a94', '#38a8c4', '#74dce4', '#d8fcf8']];
const plainC = c => { const q = document.createElement('canvas'); q.width = c.width; q.height = c.height; q.getContext('2d').drawImage(c, 0, 0); return q; }; // a copy the graphics card can keep
let armT = -1; function armorAtlas(t) { // recolours the hero's shirt to the armour metal
  if (armT === t) return; armT = t; if (!t) { AT.a = null; return; } const c = document.createElement('canvas'); c.width = AT.W; c.height = AT.n.height; const g = c.getContext('2d', {willReadFrequently: true}), P4 = ARMC[t].map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  for (const n in ATLAS) if (n.startsWith('h_s_')) { const [x, y, w, h] = ATLAS[n]; g.drawImage(AT.n, x, y, w, h, x, y, w, h); const im = g.getImageData(x, y, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { const R = d[i], G = d[i + 1], B = d[i + 2]; if (d[i + 3] && R > 58 && R < 140 && R > G * 1.25 && G >= B && i / 4 / w > h * .5) { const q = P4[R < 80 ? 1 : R < 112 ? 2 : 3]; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; } } g.putImageData(im, x, y); } else if (n.startsWith('h_')) { const [x, y, w, h] = ATLAS[n]; g.drawImage(AT.n, x, y, w, h, x, y, w, h); const im = g.getImageData(x, y, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { const R = d[i], G = d[i + 1], B = d[i + 2], M = Math.max(R, G, B), m = Math.min(R, G, B); if (d[i + 3] && M > 118 && (M - m) / M < .36 && R >= B && i / 4 / w > h * .3) { const L = (R + G + B) / 3, q = P4[L < 135 ? 0 : L < 172 ? 1 : L < 212 ? 2 : 3]; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; } } g.putImageData(im, x, y); }
  for (const n in ATLAS) if (n.startsWith('f_')) { const [x, y, w, h] = ATLAS[n]; g.drawImage(AT.n, x, y, w, h, x, y, w, h); } AT.a = c; AT.af = AT.flip(c);
}
function spr(name, x, y, o = {}) {
  const a = ATLAS[name]; if (!a) return; if (TINT && /^(h_|row_)/.test(name)) return sprTint(name, x, y, o); let [sx, sy, w, h, ax, ay] = a; if (o.flip) { sx = AT.W - sx - w; ax = w - ax; }
  const cut = o.sink || 0; if (o.a != null) G2.globalAlpha = o.a;
  const [im, u, v] = atSrc(o.m || 'n', o.flip, sx, sy, w, h); G2.drawImage(im, u, v, w, h - cut, Math.round(x - cam.x) - ax, Math.round(y - cam.y) - ay + cut, w, h - cut);
  if (o.a != null) G2.globalAlpha = 1;
}
const shCache = {};
function shadow(x, y, r) {
  r = Math.round(r); let c = shCache[r];
  if (!c) { c = shCache[r] = document.createElement('canvas'); const h = Math.max(3, Math.round(r * .42)); c.width = r * 2; c.height = h * 2; const g = c.getContext('2d'); g.fillStyle = 'rgba(24,14,34,.34)'; for (let j = 0; j < h * 2; j++) { const q = Math.round(r * Math.sqrt(1 - ((j + .5 - h) / h) ** 2)); g.fillRect(r - q, j, q * 2, 1); } }
  G2.drawImage(c, Math.round(x - cam.x) - r, Math.round(y - cam.y) - (c.height >> 1));
}
const DIG = {'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001111','+':'000010111010000','!':'010010010000010','-':'000000111000000'};
function num(s, x, y, col, big) {
  s = String(s); const k = big ? 2 : 1; x = Math.round(x - cam.x - s.length * 2 * k); y = Math.round(y - cam.y);
  for (const [c, dx, dy] of [[INK, -1, 0], [INK, 1, 0], [INK, 0, -1], [INK, 0, 1], [col, 0, 0]]) { G2.fillStyle = c; for (let i = 0; i < s.length; i++) { const d = DIG[s[i]]; if (d) for (let p = 0; p < 15; p++) if (d[p] === '1') G2.fillRect(x + dx + (i * 4 + p % 3) * k, y + dy + (p / 3 | 0) * k, k, k); } }
}

// ---- state ----
const cam = {x: 0, y: 0, shake: 0};
const S = { // everything saved
  x: 0, y: 0, lvl: 1, xp: 0, hp: 94, mp: 50, st: 100, v: 7, cl: {}, vw: {}, pw: {}, pg: 0, rain: 0, end: '', camps: {}, tm: null, coins: 20, slots: [{k: 'date', n: 4}, {k: 'oil', n: 2}].concat(Array(34).fill(null)), sel: 0, arm: null, food: 100, ed: {}, pl: {}, seen: {}, home: null, am: [null, null, null, null], fr: {}, gd: {}, sold: 0,
  up: {sword: 0, armor: 0, magic: 0}, ab: ['slash', 'dash'], disc: [], quest: 0, qn: 0, side: {}, chests: [], boss: [], fed: 0, kills: 0, day: 0, dun: {}, sh: null, book: {an: {}, fo: {}, cl: {}}, seals: 0, fishes: {}, pin: null, time: .27, whistle: false, pet: null, explored: ''};
const NEW = JSON.stringify(S);
let running = false, paused = true, P, foes, shots, zones, parts, texts, animals, fx, boats, camels, boss, respawn, explored, toastQ = [], now = 0, weather = {k: 'clear', t: 30, p: 0};
const wdmg = () => { const t = heldTool(); return (t && t.mx || 1) * (!t ? 0 : t.tool === 'sword' ? SWD[t.t] : t.tool === 'axe' ? SWD[t.t] * .7 : t.tool === 'spear' ? SWD[t.t] * .85 : t.tool === 'hammer' ? SWD[t.t] * 1.3 : t.tool === 'boom' ? 25 : t.tool === 'armor' ? 0 : (SWD[t.t] || 0) * .45); };
const pw = k => !!(S.pw && S.pw[k]), maxHp = () => 80 + 14 * S.lvl + (S.sg && S.sg.w ? 20 : 0) + lfHp() + (typeof wlHp === 'function' ? wlHp() : 0) + (typeof muHp === 'function' ? muHp() : 0) + S.up.armor * 22 + (pw('gem') ? 40 : 0) + (hasAm('n_red') ? 40 : 0) + (hasAm('rl_crown') ? 60 : 0) + 10 * Object.keys(S.vf || {}).length, maxMp = () => 40 + 7 * S.lvl + S.up.magic * 15 + 8 * Object.keys(S.rgd || {}).length, atk = () => (6 + 1.6 * S.lvl + wdmg() + atkBonus() + S.up.sword * 5) * (hasAm('amulet2') ? 1.15 : 1) * (hasAm('ring') ? 1.12 : 1) * (P && P.buff > 0 ? 1.4 : 1) * (1 + perk('might') * .08) * (pw('ember') ? 1.12 : 1) * (S.conf && S.fg === 0 ? 1.08 : 1), TOOLK = {sword: 1, spear: .95, hammer: 1.45, boom: 1.25, bow: 1, axe: .7, pick: .4, spade: .36, rod: .36, can: .36, hook: .7}, toolK = () => { const h = heldTool(); return h ? TOOLK[h.tool] ?? .4 : .4; }, need = () => Math.round(48 + Math.pow(S.lvl, 1.72) * 38);

const ABIL = {
  slash: {n: 'מכה', d: 'מכה עם מה שביד. המכה השלישית ברצף חזקה יותר ומעיפה את האויב.', cd: .28, mp: 0, i: 'i_slash', key: 'J'},
  dash: {n: 'גלגול', d: 'גלגול מהיר. באמצע הגלגול שום מכה לא פוגעת בך.', cd: .55, mp: 0, i: 'i_dash', key: 'רווח'},
  wave: {n: 'גל הים', d: 'גל שחותך דרך כל מה שבדרכו ודוחף אויבים.', cd: 2.2, mp: 11, i: 'i_wave', key: 'Z', from: 'ראש הנקרה'},
  heal: {n: 'שמן הזית', d: 'מרפא חלק גדול מהחיים.', cd: 12, mp: 20, i: 'i_heal', key: 'X', from: 'עכו'},
  spike: {n: 'שיני הסלע', d: 'סלעים פורצים מהאדמה בשורה ומהממים.', cd: 3.5, mp: 15, i: 'i_spike', key: 'V', from: 'צפת'},
  bolt: {n: 'ברק החולה', d: 'ברקים פוגעים בחמישה אויבים קרובים.', cd: 6, mp: 24, i: 'i_bolt', key: 'C', from: 'ניצחון על אם הביצה'},
  ice: {n: 'נשימת החרמון', d: 'טבעת קרח שמקפיאה את כל מי שסביבך.', cd: 8, mp: 22, i: 'i_ice', key: 'G', from: 'ניצחון על דוב החרמון'},
  storm: {n: 'סופת החול', d: 'טורנדו שרודף אחרי אויבים ושואב אותם.', cd: 10, mp: 28, i: 'i_storm', key: 'B', from: 'באר שבע'},
};
const ABORDER = ['slash', 'dash', 'wave', 'heal', 'spike', 'bolt', 'ice', 'storm'], cds = {};
const LMAB = {nikra: 'wave', akko: 'heal', safed: 'spike', beersheva: 'storm'};
// kinds that were merged into a close one: a save or a friend with an older version may still name them
const OLDK = {dust: 'flame', hyena: 'jackal', moonwolf: 'jackal', moonghost: 'ghost', lizard: 'golem', thorn: 'mud', frog: 'mud', eel: 'shark'}, kindOf = k => OLDK[k] || k;
const FOES = {
  crab: {n: 'סרטן שוניות', hp: 30, d: 8, sp: 42, xp: 9, r: 13, rng: 30}, golem: {n: 'גולם חול', hp: 52, d: 12, sp: 34, xp: 14, r: 13, rng: 32},
  scorp: {n: 'עקרב צללים', hp: 34, d: 9, sp: 48, xp: 13, r: 13, rng: 120, shot: '#b45cff'}, mud: {n: 'יצור בוץ', hp: 44, d: 9, sp: 30, xp: 12, r: 13, rng: 34, slow: 1},
  viper: {n: 'צפעון קרניים', hp: 26, d: 10, sp: 46, xp: 10, r: 11, rng: 70, lunge: 1},
  salt: {n: 'שדון מלח', hp: 40, d: 11, sp: 40, xp: 15, r: 12, rng: 130, shot: '#ff5fb8'}, bat: {n: 'עטלף מערות', hp: 20, d: 7, sp: 78, xp: 9, r: 11, rng: 26, fly: 1}, jackal: {n: 'תן צללים', hp: 38, d: 11, sp: 72, xp: 14, r: 12, rng: 74, lunge: 1}, spider: {n: 'עכביש גבישים', hp: 46, d: 12, sp: 54, xp: 17, r: 13, rng: 30}, jarman: {n: 'שומר החרס', hp: 70, d: 14, sp: 34, xp: 19, r: 13, rng: 34},
  dbat: {n: 'מלכת העטלפים', hp: 330, d: 13, sp: 70, xp: 90, r: 20, rng: 90, lunge: 1, fly: 1, big: 1}, djar: {n: 'מלך האמפורות', hp: 460, d: 17, sp: 36, xp: 100, r: 21, rng: 46, big: 1}, dspider: {n: 'מלכת הקורים', hp: 400, d: 15, sp: 50, xp: 100, r: 21, rng: 150, shot: '#5fe0e8', big: 1}, dlion: {n: 'אריה האבן', hp: 480, d: 18, sp: 52, xp: 110, r: 20, rng: 110, lunge: 1, big: 1},
  beetle: {n: 'חיפושית לבה', hp: 60, d: 13, sp: 36, xp: 16, r: 13, rng: 64, lunge: 1}};
const BOSS = {
  treant: {n: 'זקן היער', hp: 1000, d: 17, sp: 24, xp: 150, col: '#8fd14a', add: 'viper'}, swamp: {n: 'אם הביצה', hp: 1500, d: 21, sp: 26, xp: 210, col: '#c8d94a', add: 'mud'}, griffon: {n: 'נשר גמלא', hp: 1900, d: 25, sp: 40, xp: 900, col: '#f0dca8', add: 'bat'}, basalt: {n: 'ענק הבזלת', hp: 2700, d: 30, sp: 27, xp: 1050, col: '#6ac8ff', add: 'beetle'},
  bear: {n: 'דוב החרמון', hp: 3300, d: 34, sp: 32, xp: 1200, col: '#a8e8ff', add: 'jackal'}, crabking: {n: 'מלך הסרטנים', hp: 3800, d: 38, sp: 38, xp: 1800, col: '#ff8a6a', add: 'crab'}, guardian: {n: 'שומר לכיש', hp: 4700, d: 43, sp: 30, xp: 2500, col: '#ffd24a', add: 'jarman'}, king: {n: 'מלך המלח', hp: 5000, d: 44, sp: 34, xp: 2700, col: '#e79bff', add: 'salt'},
  worm: {n: 'תולעת החולות', hp: 5500, d: 45, sp: 26, xp: 3400, col: '#e8b35a', add: 'viper'}, leopard: {n: 'נמר המדבר', hp: 5800, d: 47, sp: 56, xp: 3700, col: '#7ac8ff', add: 'jackal'}, magma: {n: 'עקרב הלבה', hp: 6200, d: 50, sp: 36, xp: 4600, col: '#ff7a2c', add: 'scorp'}, sharav: {n: 'אדון השרב', hp: 12000, d: 63, sp: 46, xp: 5200, col: '#ff9a3c', add: 'flame'}};
const BKEYS = ['treant', 'swamp', 'griffon', 'basalt', 'bear', 'crabking', 'guardian', 'king', 'worm', 'leopard', 'magma', 'sharav'];
const ANIM = {ibex: ['יעל', 60, 10], gazelle: ['צבי', 78, 9], hyrax: ['שפן סלע', 46, 7], fox: ['שועל', 64, 8], boar: ['חזיר בר', 44, 10], hoopoe: ['דוכיפת', 50, 6], turtle: ['צב ים', 18, 9], dog: ['כלב כנעני', 60, 10]};

// ---- sound (synthesised) ----
let AC, master, musicOn = true, sfxOn = true, mNext = 0, mStep = 0;
function soundOut() { master = AC.createGain(); master.gain.value = .95; const h = AC.createBiquadFilter(), c = AC.createDynamicsCompressor(), o = AC.createGain(); h.type = 'highshelf'; h.frequency.value = 2200; h.gain.value = 5; c.threshold.value = -14; c.knee.value = 10; c.ratio.value = 6; c.attack.value = .004; c.release.value = .16; o.gain.value = .8; master.connect(h).connect(c).connect(o).connect(AC.destination); }
function initAudio() { if (AC) { AC.resume(); return; } try { AC = new (window.AudioContext || window.webkitAudioContext)(); soundOut(); setupMix(); } catch (e) {} }
function tone(f, t, d, ty, v, f2) { if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(); o.type = ty; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(OUT || busS || master); o.start(t); o.stop(t + d + .02); }
let nbuf; function noise(t, d, v, f) { if (!AC) return; if (!nbuf) { nbuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const b = nbuf.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; } const s = AC.createBufferSource(), g = AC.createGain(), q = AC.createBiquadFilter(); s.buffer = nbuf; q.type = 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(q).connect(g).connect(OUT || busS || master); s.start(t, Math.random() * .5); s.stop(t + d); }
function sfx(k) {
  if (!AC || !sfxOn) return; const t = AC.currentTime;
  ({slash: () => { noise(t, .12, .3, 2400); }, hit: () => { tone(190, t, .1, 'square', .16, 70); noise(t, .08, .3, 900); }, hurt: () => tone(300, t, .22, 'sawtooth', .18, 80), dash: () => noise(t, .2, .22, 1200),
    coin: () => { tone(988, t, .07, 'square', .08); tone(1319, t + .07, .16, 'square', .08); }, wave: () => { noise(t, .5, .4, 700); tone(300, t, .4, 'sine', .15, 900); }, heal: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * .07, .25, 'triangle', .14)),
    spike: () => { for (let i = 0; i < 5; i++) noise(t + i * .07, .12, .4, 300); }, bolt: () => { noise(t, .4, .6, 3000); tone(1200, t, .3, 'sawtooth', .15, 60); }, ice: () => [1600, 2100, 2600].forEach((f, i) => tone(f, t + i * .04, .4, 'triangle', .1, f * .6)),
    storm: () => { noise(t, 1.2, .35, 500); }, level: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * .09, .3, 'square', .1)), find: () => [440, 554, 659, 880].forEach((f, i) => tone(f, t + i * .12, .4, 'triangle', .16)),
    slam: () => { tone(110, t, .5, 'sine', .5, 30); noise(t, .35, .5, 200); }, die: () => tone(260, t, .3, 'square', .14, 40), ui: () => tone(700, t, .05, 'square', .05), splash: () => noise(t, .18, .15, 1500), place: () => { tone(220, t, .06, 'square', .12, 150); noise(t, .05, .25, 500); }, dig: () => noise(t, .1, .3, 420), clink: () => { tone(1500, t, .05, 'square', .06, 900); noise(t, .05, .25, 2600); }, eat: () => { noise(t, .06, .2, 1100); noise(t + .12, .06, .2, 900); }, chop: () => { noise(t, .07, .35, 600); tone(140, t, .08, 'square', .12, 90); }, over: () => [330, 294, 262, 196].forEach((f, i) => tone(f, t + i * .22, .4, 'triangle', .18))}[k] || (() => {}))();
}
// An original generative tune in a phrygian-dominant scale; tempo and bass follow the situation.
const SCALE = [0, 1, 4, 5, 7, 8, 10, 12, 13, 16]; let mel = 4, seedM = 1;
function music() {
  if (!AC || !musicOn || !running && !titleOn) return; const t = AC.currentTime; if (mNext < t) mNext = t + .05; OUT = busM;
  while (mNext < t + .25) {
    const b = !!boss, bar = mStep % 16, root = b ? 110 : [146.8, 146.8, 130.8, 164.8][(mStep >> 5) % 4], sp = b ? .135 : .2;
    const f = i => root * Math.pow(2, SCALE[i] / 12);
    if (bar % 8 === 0) tone(root / 2, mNext, sp * 6, 'triangle', .2); if (b && bar % 4 === 2) tone(root / 2, mNext, sp, 'square', .06);
    if (b ? bar % 4 === 0 : bar === 0 || bar === 6 || bar === 10) tone(120, mNext, .12, 'sine', .22, 45);
    if (bar % 4 === 2) noise(mNext, .04, b ? .1 : .045, 5000);
    if (h2(mStep % 64, mStep >> 7, seedM) < (bar % 2 ? .28 : .62)) { mel = clamp(mel + Math.round((h2(mStep, 5, seedM) - .5) * 5), 0, 9); tone(f(mel) * 2, mNext, sp * 2.2, 'triangle', .07); if (h2(mStep, 9, 3) > .8) tone(f(Math.min(9, mel + 1)) * 2, mNext - .0 + sp * .5, sp, 'triangle', .04); }
    mNext += sp; mStep++;
  } OUT = null;
}

// ---- helpers ----
function text(x, y, s, col, big) { if (!OPT.nums && /^[-\d]/.test(s)) return; for (let n = 0; n < 4 && texts.some(q => q.t < .35 && Math.abs(q.x - x) < 22 && Math.abs(q.y - q.t * 26 - y) < 11); n++) y -= 11; /* numbers never cover each other */ texts.push({x, y, s, col, big, t: 0}); }
function puff(x, y, n, col, sp = 60, up = 30, life = .5) { for (let i = 0; i < n && parts.length < 500; i++) { const a = rnd(0, 6.28), v = rnd(.2, 1) * sp; parts.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6 - up * Math.random(), g: up ? 110 : 0, t: rnd(life * .5, life), c: Array.isArray(col) ? pick(col) : col, s: Math.random() < .35 ? 2 : 1}); } }
function heal(n) { const v = Math.min(n, maxHp() - S.hp); S.hp += v; if (v > 0) text(P.x, P.y - 46, '+' + Math.round(v), '#8cf06a'); puff(P.x, P.y - 16, 14, ['#8cf06a', '#e6ffb0'], 40, 50); sfx('heal'); }
function gain(k, n = 1) { if (k === 'coin') S.coins += n; else { const l = give(k, n); if (l) { drop(P.x, P.y, k, l); drops[drops.length - 1].t = -4; if (l === n) { UI.toast('התיק מלא'); return; } } questHave(k); } UI.loot(k === 'coin' ? 'i_coin' : icn(k), k === 'coin' ? 'מטבעות' : ITEMS[k].n, n); sfx('coin'); sideTick('have'); UI.hot(); }
function addXp(n) { S.xp += n; while (S.xp >= need()) { S.xp -= need(); S.lvl++; S.hp = maxHp(); S.mp = maxMp(); UI.banner('עלית לרמה ' + S.lvl, 'יותר חיים, יותר כוח'); sfx('level'); puff(P.x, P.y - 20, 40, [GOLD, CREAM], 90, 80, .9); } }
function learn(k) { if (S.ab.includes(k)) return; S.ab.push(k); UI.ability(k); sfx('level'); }
let nearObjs = [], stumps = [];
function gatherObjs() { nearObjs = []; stumps = []; const x0 = Math.floor((cam.x - 60) / CH), x1 = Math.floor((cam.x + VW + 60) / CH), y0 = Math.floor((cam.y - 20) / CH), y1 = Math.floor((cam.y + VH + 135) / CH); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x >= 0 && y >= 0 && x * CH < MW * TS && y * CH < MT * TS) for (const o of getChunk(x, y).objs) if (!o.dead) nearObjs.push(o); else if (o.stump) stumps.push(o); }
function blocked(x, y, r, m = {}) {
  if (x < 24 || y < 40 || x > MW * TS - 24 || y > MT * TS - 24) return true; const under = y >= MH * TS;
  if (!under) { for (const [a, b] of [[-r, -2], [r, -2], [0, 4]]) { const i = Math.floor((y + b) / TS) * MW + Math.floor((x + a) / TS); if (inside[i] < 2) return true; } for (const p of POSTS) if (Math.abs(p.tx - x) < 17 + r && Math.abs(p.ty - 5 - y) < 9) return true; for (const d of GATES) if (Math.abs(d.ex - x) < 26 + r && y < d.ey - 2 && y > d.ey - 26) return true; }
  else if (dun && (dun.sub ? subHit(x, y, r) : dunBlock(x, y, r, m))) return true;
  for (const [a, b] of [[-r, -3], [r, -3], [-r, 3], [r, 3]]) { const t = tileAt(x + a, y + b); if (isCliff(t)) return !m.ghost; if (m.fly) continue; if (m.land && t === 0) return true; if (m.boat && !isWater(t)) return true; if (m.beach && t === 0) return true; }
  if (placed.size && !m.boat) for (const [a, b] of [[-r, -3], [r, -3], [-r, 3], [r, 3]]) { const q = pAt(Math.floor((x + a) / TS), Math.floor((y + b) / TS)); if (q && PSOLID[q.k] && !q.o && !(m.fly && q.k === 'fence')) return true; }
  if (!under && !m.fly && (sceneHit(x, y, r) || vHit(x, y, r) || placed.size && !m.boat && wideHit(x, y, r))) return true;
  if (!m.fly) for (const o of nearObjs) if (o.r && !o.dead && Math.abs(o.x - x) < o.r + r && Math.hypot(o.x - x, (o.y - 4 - y) * 1.7) < (TREES[o.k] ? 5 : o.r * .82) + r) return true;
  return false;
}
function move(e, dx, dy, r, m) { // slides along walls and rounds corners instead of catching on them
  let mx = false, my = false; if (dx && !blocked(e.x + dx, e.y, r, m)) { e.x += dx; mx = true; } if (dy && !blocked(e.x, e.y + dy, r, m)) { e.y += dy; my = true; }
  if (e === P && DR && DR.push > 0) return mx || my; // stay behind a heavy block instead of slipping around it
  if (dx && !mx && Math.abs(dx) >= Math.abs(dy) * .7) for (const s of dy < 0 ? [-1, 1] : [1, -1]) { let hit = 0; for (let k = 3; k <= 18; k += 3) { if (blocked(e.x, e.y + s * k, r, m)) break; if (!blocked(e.x + Math.sign(dx) * 2, e.y + s * k, r, m)) { hit = k; break; } } if (hit) { const v = Math.min(hit, Math.abs(dx) * .85); if (!blocked(e.x, e.y + s * v, r, m)) { e.y += s * v; my = true; } break; } }
  if (dy && !my && !mx || dy && !my && Math.abs(dy) > Math.abs(dx)) for (const s of dx < 0 ? [-1, 1] : [1, -1]) { let hit = 0; for (let k = 3; k <= 18; k += 3) { if (blocked(e.x + s * k, e.y, r, m)) break; if (!blocked(e.x + s * k, e.y + Math.sign(dy) * 2, r, m)) { hit = k; break; } } if (hit) { const v = Math.min(hit, Math.abs(dy) * .85); if (!blocked(e.x + s * v, e.y, r, m)) { e.x += s * v; mx = true; } break; } }
  return mx || my;
}
function unstick(e, r, m) { if (!blocked(e.x, e.y, r, m)) return; for (let d = 6; d < 420; d += 6) for (let a = 0; a < 6.28; a += .5) { const x = e.x + Math.cos(a) * d, y = e.y + Math.sin(a) * d; if (!blocked(x, y, r, m) && !isWater(tileAt(x, y))) { e.x = x; e.y = y; return; } } }
const levelAt = (x, y) => { const d = dunAt(x, y); if (d) { x = LM[d.k].x; y = LM[d.k].y; } return clamp(1 + Math.floor(Math.hypot(x - LM.nikra.x, y - LM.nikra.y) / (TS * 380)), 1, 22); };

// ---- quests ----
const MAIN = [
  {t: 'לדבר עם מנחם', id: 'wake', at: () => npcPos('fisher')},
  {t: 'לגרש את הסרטנים מהחוף', id: 'crabs', n: 3, foe: 'crab', at: () => shoreNear()},
  {t: 'לחזור למנחם', id: 'roll', at: () => npcPos('fisher')},
  {t: 'להציל את העגלון בדרך לעכו', id: 'amb'}, {opt: 1, t: 'להכין קרשים ואז שולחן עבודה. התיק נפתח עם E', have: 'bench', n: 1}, {opt: 1, t: 'להניח את השולחן, לפתוח אותו בקליק ימני ולהכין מכוש', have: 'pick1', n: 1}, {opt: 1, t: 'לחצוב 8 אבנים עם המכוש', have: 'stone', n: 8}, {opt: 1, t: 'ליצור חרב אבן בשולחן העבודה', have: 'sword2', n: 1},
  {t: 'ללכת לעכו', lm: 'akko'},
  {t: 'לדבר עם סמי הסוחר', id: 'run', at: () => npcPos('merchant')},
  {opt: 1, t: 'להתיך נחושת בתנור וליצור חרב נחושת', have: 'sword3', n: 1},
  {opt: 1, t: 'לרדת לקומה 5 במכרה שליד ראש הנקרה', chk: () => (S.mb || 0) >= 5, at: () => [MINE.ex, MINE.ey]},
  {t: 'לדבר עם סבתא רחל', id: 'safed', at: () => npcPos('granny')},
  {t: 'להרגיע את זקן היער', boss: 'treant'}, {t: 'להרגיע את אם הביצה', boss: 'swamp'}, {t: 'להרגיע את נשר גמלא', boss: 'griffon'}, {t: 'להרגיע את ענק הבזלת', boss: 'basalt'}, {t: 'להרגיע את דוב החרמון', boss: 'bear'},
  {opt: 1, t: 'להשיג 2 חותמות משליטי המבוכים', chk: () => S.seals >= 2, at: () => dunNear()},
  {t: 'להרגיע את מלך הסרטנים', boss: 'crabking'},
  {t: 'לדבר עם ד״ר אלון', id: 'archeo', at: () => npcPos('archeo')},
  {t: 'לגשת אל האיש עם הפנס', id: 'truth', at: () => truthPos()},
  {t: 'להרגיע את שומר לכיש', boss: 'guardian'}, {opt: 1, t: 'ליצור חרב ברזל ליד סדן', have: 'sword4', n: 1},
  {t: 'להרגיע את מלך המלח', boss: 'king'}, {t: 'להרגיע את תולעת החולות', boss: 'worm'},
  {t: 'להרגיע את נמר המדבר', boss: 'leopard'}, {t: 'להרגיע את עקרב הלבה', boss: 'magma'},
  {opt: 1, t: 'להשיג 5 חותמות משליטי המבוכים', chk: () => S.seals >= 5, at: () => dunNear()},
  {opt: 1, t: 'ליצור את חרב האור. היא דורשת רסיס אור', have: 'sword5', n: 1},
  {t: 'לרדת לקומה 25 במכרה, אל הדלת', id: 'rain', chk: () => S.rain, at: () => [MINE.ex, MINE.ey]},
  {t: 'להביא את האבן אל אדון השרב', boss: 'sharav'},
  {t: `המים חזרו! נשאר לגלות את כל ${LANDMARKS.length} האתרים ואת שמונת המבוכים`}];
const QROLL = MAIN.findIndex(q => q.id === 'roll'), QRUN = MAIN.findIndex(q => q.id === 'run');
const QEND = MAIN.length - 1, QARC = MAIN.findIndex(q => q.id === 'archeo'), dunNear = () => { const L = DUNG.filter(d => !(S.dun[d.i] || {}).b).sort((a, b) => Math.hypot(a.ex - P.x, a.ey - P.y) - Math.hypot(b.ex - P.x, b.ey - P.y))[0]; return L ? [L.ex, L.ey] : null; };
let shoreP = null; const shoreNear = () => shoreP ??= (() => { const y = LM.nikra.y + 330 >> 4; for (let x = LM.nikra.x >> 4; x > 5; x--) if (isWater(tid(x, y))) return [(x + 4) * TS, y * TS]; return [LM.nikra.x, LM.nikra.y + 330]; })();
const qTarget = () => { const q = MAIN[S.quest]; return q.at ? q.at() : q.lm ? [LM[q.lm].x, LM[q.lm].y + 20] : q.boss ? BOSSPOS[q.boss] : null; };
function nextQuest() { S.quest = Math.min(S.quest + 1, MAIN.length - 1); S.qn = 0; const q = MAIN[S.quest]; UI.quest(true); if (q.lm && S.disc.includes(q.lm)) nextQuest(); else if (q.boss && S.boss.includes(q.boss)) nextQuest(); else if (q.have) questHave(q.have); else if (q.chk && q.chk()) nextQuest(); save(); }
function questHave(k) { const q = MAIN[S.quest]; if (!q || q.have !== k && !(q.have === 'pick1' && k === 'pick2')) return; S.qn = Math.min(q.n, Math.max(count(k), q.n === 1 && (S.seen[k] || k === 'pick1' && S.seen.pick2) ? 1 : 0)); UI.quest(); if (S.qn >= q.n) { sfx('find'); nextQuest(); } }
const NPCS = [
  {k: 'fisher', at: 'nikra', dx: 22, dy: 52, n: 'מנחם הדייג'}, {k: 'merchant', at: 'akko', dx: -80, dy: 50, n: 'סמי סוחר התבלינים', shop: 1}, {k: 'granny', at: 'safed', dx: 22, dy: 50, n: 'סבתא רחל', side: 'orange'},
  {k: 'ranger', at: 'banias', dx: 22, dy: 50, n: 'נועה הפקחית', side: 'feed'}, {k: 'smith', at: 'jerusalem', dx: 0, dy: 54, n: 'ברוך הנפח', smith: 1}, {k: 'archeo', at: 'jerusalem', dx: -74, dy: 46, n: 'ד״ר אלון הארכאולוג'},
  {k: 'nomad', at: 'beersheva', dx: 16, dy: 50, n: 'סאלם מורה הדרך', side: 'scorp'}, {k: 'surfer', at: 'eilat', dx: 30, dy: 48, n: 'שיר הגולש', side: 'disc'},
  {k: 'merchant', at: 'telaviv', dx: -80, dy: 50, n: 'יוסי מהשוק', shop: 1}, {k: 'smith', at: 'village', dx: 20, dy: 50, n: 'דינה מהנפחייה בעמק', nm: 'אבי נפח העמק', smith: 1}, {k: 'fisher', at: 'kinneret', dx: 40, dy: 48, n: 'אבנר מהמזח', side: 'fish'}, {k: 'archeo', at: 'megiddo', dx: 10, dy: 50, n: 'פרופ׳ ליאורה מהחפירות', nm: 'ערן מהחפירות', side: 'seals'}, {k: 'merchant', at: 'nazareth', dx: -80, dy: 50, n: 'חנא מהשוק', shop: 1}, {k: 'ranger', at: 'haibar', dx: 20, dy: 50, n: 'טל מהחי-בר', say: ['ששש. יש ראם מאחורייך. אל תסתובבי מהר. לקח לו שנה להתרגל אליי.', 'אם את רואה יעל, אל תרוצי. הן בורחות, ואז הן לא חוזרות לשתות יומיים.']}, {k: 'granny', at: 'zichron', dx: 30, dy: 50, n: 'סבתא דבורה מהיקב', say: ['בעלי אמר שהיקב לא יחזיק שנה. זה היה לפני ארבעים ושתיים שנה.', 'אם את רעבה, קחי ענבים מהשורה הקרובה. את הרחוקה אני שומרת לבציר.']}, {k: 'smith', at: 'latrun', dx: 24, dy: 50, n: 'אמיר הנפח מלטרון', smith: 1}, {k: 'nomad', at: 'yeruham', dx: 20, dy: 50, n: 'עודה מהאגם', say: ['החסידה הזאת חוזרת לפה כל שנה. תמיד הן היו שתיים.', 'בלילה תישארי ליד האש. התנים יורדים לשתות באגם, והם עוברים בדיוק פה.']}, {k: 'merchant', at: 'beersheva', dx: -80, dy: 50, n: 'רוכל המדבר', shop: 1}];
for (const n of NPCS) { if (n.nm) n.n = n.nm; n.x = LM[n.at].x + n.dx; n.y = LM[n.at].y + n.dy; }
const npcPos = k => { const n = NPCS.find(n => n.k === k); return [n.x, n.y]; };
const SIDE = {
  orange: {t: 'להביא 6 תפוזים לסבתא רחל', n: 6, have: 'orange', ask: ['היא הייתה אוכלת אצלי ריבת תפוזים בכפית, ישר מהצנצנת. שלוש שנים לא הכנתי.', 'תביאי לי 6 תפוזים מהפרדסים ליד הים. אני רוצה להכין שוב.'], done: ['יצאו שתי צנצנות. אחת שלך ואחת שלה.', 'ועכשיו תאכלי. הפלאפל חם.'], aft: 'שבי. לפני שאת הולכת, תאכלי משהו.', give() { take('orange', 6); gain('falafel', 3); gain('coin', 60); }},
  fish: {t: 'לדוג 4 מינים שונים של דגים', n: 4, ask: ['קחי את החכה שלי. היא ישנה, אבל תופסים איתה.', 'תחזיקי אותה מול מים ותלחצי התקפה. כשהמצוף שוקע לוחצים מהר, מחזיקים כדי למשוך, ומשחררים כשהדג מושך!', 'גיסי אומר שנשארו רק שלושה מינים. עשר שנים אני רב איתו על זה. בכל ים יש דגים אחרים, תביאי לי ארבעה.'], done: ['ארבעה. ידעתי.', 'הוא שוכב חולה, גיסי. אני הולך להראות לו.', 'קחי את הקשת. היא סתם תלויה אצלי.'], aft: 'גיסי ספר אותם פעמיים. אחר כך הוא ביקש שאצלה לו אחד.', give() { gain('bow3', 1); gain('arrow', 20); gain('coin', 120); }},
  seals: {t: 'להשיג 8 חותמות ממבוכים', n: 8, ask: ['רגע, תעמדי על הקרש. מתחתייך יש רצפה שעוד לא ניקיתי.', 'מתחת לשמונה אתרים בארץ יש מבוכים. בכל אחד יש חידה, ושליט ששומר על חותם. ראיתי שם גם דפים קרועים מיומן, בכתב יד של מישהי צעירה.', 'בפעם האחרונה נפלה עליי שם תקרה, ואני כבר לא נכנס. תביאי לי את שמונת החותמות.'], done: ['חכי, אני צריך לשבת. ...שמונה.', 'שלושים שנה אמרו לי שהשמיני לא קיים.', 'קחי את הקשת. היא הייתה צריכה להיות במוזיאון, אבל אין מוזיאון.'], aft: 'כתבתי להם על השמיני. הם רוצים לבוא לראות בעצמם.', give() { gain('bow5', 1); gain('arrow', 40); gain('crystal', 10); gain('coin', 600); }},
  feed: {t: 'להאכיל 5 בעלי חיים בטבע', n: 5, ask: ['אתמול יעל עמדה מטר מהמים ולא שתתה. שעה שלמה. עמדתי רחוק וחיכיתי איתה.', 'הן לא סומכות על אף אחד עכשיו. תתקרבי לאט, עם תמר או תפוז ביד. אם תאכילי חמש חיות, אני חייבת לך.'], done: ['היא שתתה הבוקר. ראיתי מרחוק, לא העזתי לזוז.', 'קחי גבישים מהמעיין. זה מה שיש לי לתת.'], aft: 'היעל באה היום עם גדי. תדברי בשקט.', give() { gain('crystal', 4); gain('coin', 80); }},
  scorp: {t: 'לגרש 6 עקרבי צללים', n: 6, foe: 'scorp', ask: ['שתית? קודם תשתי.', 'הגמלים לא יוצאים כבר ארבעה ימים. יש עקרבי צללים מסביב למכלאה. אנשים בירוחם מחכים למשלוח שלי. תגרשי שישה.'], done: ['הגמלים יצאו הבוקר. אני כבר באיחור, אז בקיצור, תודה.', 'קחי את המשרוקית. את שורקת, וגמל בא.'], aft: 'המשלוח הגיע לירוחם. באיחור, אבל הגיע. שתית היום?', give() { S.whistle = true; UI.toast('קיבלת משרוקית! הגמל נמצא עכשיו בגלגל הכוחות. להחזיק ' + kl('Backquote') + ' ולבחור אותו'); gain('coin', 100); }},
  disc: {t: 'לגלות 25 אתרים ברחבי הארץ', n: 25, ask: ['ברגל? מהצפון?', 'שלוש שנים אני אומר שאני יוצא לראות את הארץ. עוד לא עברתי את הגבעה ההיא.', '@מה מחזיק אותך פה?', '...הגלים. לא היו גלים כבר שנה.', 'תעברי ב־25 אתרים, ותחזרי לספר לי.'], done: ['ספרי. לאט. גם על המקומות המשעממים.', 'טוב. אני יוצא ביום ראשון. כבר אמרתי לשכנים, אז אין לי ברירה.', 'קחי את אלה, הם מהשונית.'], aft: 'יצאתי. הגעתי עד תמנע וחזרתי. בפעם הבאה אני ממשיך.', give() { gain('crystal', 8); gain('coin', 300); }}};
function sideTick(ev, k) { for (const s in S.side) { const q = SIDE[s], v = S.side[s]; if (v < 0) continue; let n = v; if (ev === 'foe' && q.foe === k) n++; else if (ev === 'feed' && s === 'feed') n++; else if (q.have) n = count(q.have); else if (s === 'disc') n = S.disc.length; else if (s === 'fish') n = Object.keys(S.fishes).length; else if (s === 'seals') n = S.seals; n = Math.min(n, q.n); if (n !== v) { S.side[s] = n; if (n === q.n) UI.toast('משימה הושלמה: ' + q.t + '. אפשר לחזור לקבל פרס'); UI.quest(); } } }
function talk(n) {
  sfx('ui'); const say = (lines, cb) => UI.dialog(n.k + 'P', n.n, lines, cb);
  if (talkStory(n, say) || n.vil && vTalk(n, say)) return;
  if (n.say) return say(n.say); if (n.shop || n.smith) return UI.shop(n);
  if (n.boat) return say(['הסירה שלי קשורה ליד המזח. קחי אותה, היא תיקח אותך לכל מקום במים.', 'בסירה לא מתעייפים. בשחייה כן, אז שימי לב לפס הצהוב.']);
  if (n.side) {
    const q = SIDE[n.side], v = S.side[n.side];
    if (v === -1) return say([q.aft]);
    if (v === undefined) return say(q.ask, () => { if (n.side === 'fish') gain('rod', 1); S.side[n.side] = n.side === 'disc' ? S.disc.length : n.side === 'fish' ? Object.keys(S.fishes).length : n.side === 'seals' ? S.seals : q.have ? count(q.have) : 0; UI.toast('משימה חדשה: ' + q.t); UI.quest(); if (S.side[n.side] > q.n) S.side[n.side] = q.n; });
    if (v >= q.n && (!q.have || count(q.have) >= q.n)) return say(q.done, () => { S.side[n.side] = -1; q.give(); addXp(80 + S.lvl * 15); UI.quest(); save(); });
    return say([q.t + '. בינתיים ' + v + ' מתוך ' + q.n + '.']);
  }
}

// ---- save ----
const packFog = () => { const L = []; let c = 0, v = 0; for (let i = 0; i < explored.length; i++) { const q = explored[i] ? 1 : 0; if (q === v) c++; else { L.push(c.toString(36)); c = 1; v = q; } } L.push(c.toString(36)); return 'r' + L.join('.'); };
function pack() { S.hold = [...cg, cur].filter(Boolean); if (coop.solo) return coop.packSolo(); { const q = dun && dun.sub; S.x = q ? dun.ex : P.x; S.y = q ? dun.ey : P.y; } S.boats = boats.concat(P.mount === 'boat' ? [{x: P.x, y: P.y, d: P.bd}] : []).map(b => [Math.round(b.x), Math.round(b.y), b.d ?? 2]); S.pl = {}; for (const [i, p] of placed) S.pl[i] = p; S.explored = packFog(); return JSON.stringify(S); }
function save() { try { if (P && S.hp > 0) localStorage.setItem('sharav-save', pack()); } catch (e) { if (!save.w) { save.w = 1; UI.toast('השמירה נכשלה. אין מקום בדפדפן'); } } }
function loadSave() { try { return migrate(JSON.parse(localStorage.getItem('sharav-save'))); } catch (e) { return null; } }
const OLDLM = 'nikra 33.08 35.125,akko 32.925 35.105,haifa 32.79 35.03,caesarea 32.5 34.935,telaviv 32.1 34.82,jaffa 32.01 34.79,jerusalem 31.775 35.2,eingedi 31.47 35.36,masada 31.31 35.31,beersheva 31.25 34.8,ramon 30.67 34.8,timna 29.79 34.95,eilat 29.575 34.925,hermon 33.36 35.79,banias 33.24 35.7,safed 32.965 35.48,kinneret 32.79 35.505,village 32.63 35.26'.split(',').map(q => { const [k, a, o] = q.split(' '); return {k, x: (o - 34) * 245.7 * 16, y: (33.45 - a) * 288.6 * 16}; });
function toBig(x, y) { const o = OLDLM.reduce((b, l) => Math.hypot(l.x - x, l.y - y) < Math.hypot(b.x - x, b.y - y) ? l : b), l = LM[o.k], n = {x: (l.o[0] - 34) * 94.5 * 3.9 * 16, y: (33.45 - l.o[1]) * 111 * 3.9 * 16}; return [n.x + x - o.x, n.y + y - o.y]; } // keep each spot's place next to its nearest site
function migrate(d) { d = migrate2(d); if (!d || d.v !== 3) return d; // the land grew: keep every spot next to its nearest site
  const OX = 94.5 * 3.9 * 16, OY = 111 * 3.9 * 16, LL = LANDMARKS.filter(l => l.o).map(l => ({x: (l.o[0] - 34) * OX, y: (33.45 - l.o[1]) * OY, l})), big = (x, y) => { if (y > 1776 * 16) return [LM.nikra.sx, LM.nikra.sy + 24]; const q = LL.reduce((b, c) => Math.hypot(c.x - x, c.y - y) < Math.hypot(b.x - x, b.y - y) ? c : b); return [q.l.x + x - q.x, q.l.y + y - q.y]; }, mv = o => { const q = {}; for (const i in o || {}) { if (!/^\d+$/.test(i)) continue; const [x, y] = big(i % 737 * 16 + 8, Math.floor(i / 737) * 16 + 8), tx = Math.floor(x / 16), ty = Math.floor(y / 16); if (i / 737 < 1776 && tx > 0 && ty > 0 && tx < MW && ty < MH) q[ty * MW + tx] = o[i]; } return q; };
  d.ed = mv(d.ed); d.pl = mv(d.pl); d.gt = mv(d.gt); [d.x, d.y] = big(d.x, d.y); if (d.home) d.home = big(d.home[0], d.home[1]); if (Array.isArray(d.boats)) d.boats = d.boats.map(b => [...big(b[0], b[1]).map(Math.round), b[2]]); d.explored = ''; d.pin = null; d.chests = (d.chests || []).filter(i => i >= 7e6); d.quest = [0, 1, 2, 3, 4, 5, 6, 7, 10, 12, 14, 18, 21, 28, 29][d.quest | 0] ?? d.quest; if (d.qn) d.qn = 0; d.v = 4; d.nb = 1; return d; }
function migrate2(d) { d = migrate1(d); if (!d || d.v !== 2) return d; const mv = o => { const q = {}; for (const i in o || {}) { if (!/^\d+$/.test(i)) continue; const [x, y] = toBig(i % 492 * 16 + 8, Math.floor(i / 492) * 16 + 8), tx = Math.floor(x / 16), ty = Math.floor(y / 16); if (tx > 0 && ty > 0 && tx < 737 && ty < 1776) q[ty * 737 + tx] = o[i]; } return q; }; d.ed = mv(d.ed); d.pl = mv(d.pl); [d.x, d.y] = toBig(d.x, d.y); if (d.home) d.home = toBig(d.home[0], d.home[1]); d.explored = ''; d.day = 0; d.dun = {}; d.seals = 0; d.fishes = {}; d.pin = null; d.chests = []; d.v = 3; return d; }
function migrate1(d) { // saves from the first version keep their progress; old upgrades become real tools
  if (!d || d.v >= 2 || !d.lvl) return d; const sl = Array(36).fill(null); let i = 0; const sw = d.up ? d.up.sword : 0, t = clamp(1 + Math.ceil(sw / 2), 2, 4); for (const k of ['sword' + t, 'pick2', 'axe2']) sl[i++] = {k, n: 1, d: ITEMS[k].dur}; for (const k in d.inv || {}) if (d.inv[k] > 0) sl[i++] = {k, n: Math.min(99, d.inv[k])};
  d.slots = sl; delete d.inv; if (d.quest > 0) d.quest += 5; d.v = 2; return d; }
const EW = Math.ceil(MW / 8), EH = Math.ceil(MH / 8);
function start(data) {
  for (const k in S) delete S[k]; Object.assign(S, JSON.parse(NEW)); drops = []; cg.fill(null); cur = null; if (data) { for (const k in data) if (data[k] != null || S[k] === null || !(k in S)) S[k] = data[k]; S.quest = clamp(S.quest | 0, 0, MAIN.length - 1); for (const k of ['sh', 'arm']) if (S[k] && !ITEMS[S[k].k]) S[k] = null; while (S.slots.length < 36) S.slots.push(null); S.slots = S.slots.map(q => q && ITEMS[q.k] ? q : null); } else { S.x = LM.nikra.x + 40; S.y = LM.nikra.y + 95; S.hp = 94; }
  if (!(S.hp > 0)) S.hp = 40; resetWorld(S.ed, S.pl); armorAtlas(S.arm ? ITEMS[S.arm.k].t : 0);
  bombs = []; mouse = null; P = {me: 1, x: S.x, y: S.y, atkN: 0, eat: 0, hurt: 0, fx: 0, fy: 1, dir: 'd', flip: false, walk: 0, atkT: 0, combo: 0, comboT: 0, inv: 0, dash: 0, dx: 0, dy: 0, buff: 0, slow: 0, mount: null, moving: false, swim: false, step: 0, castT: 0}; if ((dunAt(P.x, P.y) || {}).mine) { P.x = MINE.ex; P.y = MINE.ey + 20; } // the mine is dug anew, so a game saved in it goes on at its mouth
  foes = []; shots = []; zones = []; parts = []; texts = []; animals = []; fx = []; boss = null; respawn = {};
  explored = new Uint8Array(EW * EH); if (S.explored && S.explored[0] === 'r') { let i = 0, v = 0; for (const c of S.explored.slice(1).split('.')) { const n = parseInt(c, 36) || 0; if (v) explored.fill(1, i, i + n); i += n; v ^= 1; } }
  boats = (S.boats || []).filter(b => Array.isArray(b) && Number.isFinite(b[0]) && Number.isFinite(b[1])).map(([x, y, d]) => ({x, y, d: d ?? 2})); if (isWater(tileAt(P.x, P.y))) { const i = boats.findIndex(b => dist(b, P) < 6); if (i >= 0) { P.mount = 'boat'; P.d8 = P.bd = boats[i].d; P.bv = [0, 0]; boats.splice(i, 1); } }
  camels = CAMEL0.map(([k, x, y]) => ({x: LM[k].x + x, y: LM[k].y + y, flip: false}));
  cam.x = P.x - VW / 2; cam.y = P.y - VH / 2; gatherObjs(); unstick(P, 7, {}); for (const c of camels) unstick(c, 9, {land: 1});
  if (S.pet) animals.push({k: S.pet, x: P.x + 20, y: P.y, pet: 1, t: 0, dx: 0, dy: 0, cd: 0});
  for (const k of S.disc) { const l = LM[k], X = Math.floor(l.x / 128), Y = Math.floor(l.y / 128); for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (a * a + b * b < 10 && Y + b >= 0 && X + a >= 0) explored[(Y + b) * EW + X + a] = 1; } for (const s of S.hold || []) if (s && ITEMS[s.k]) toBag(s); S.hold = []; seasonTick(true); { const D0 = dunAt(P.x, P.y); dun = null; if (D0 && D0.mine) { P.x = MINE.ex; P.y = MINE.ey + 20; cam.x = P.x - VW / 2; cam.y = P.y - VH / 2; gatherObjs(); unstick(P, 7, {}); } else if (D0) enterDun(D0, true); } brk = null; respawn = {}; running = true; paused = false; UI.refresh(true); UI.quest();
}

// ---- input ----
const keys = {}, joy = {x: 0, y: 0}; let mouse = null, atkHeld = false;
const KEYMAP = {Space: 'dash'};
addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA/.test(e.target.tagName) && e.code !== 'Escape' && e.target.type !== 'range') return;
  if (!running) { if (e.code === 'Escape' && panel) UI.close(); return; } if (e.target.type === 'range' && /^Arrow/.test(e.code)) return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
  if (e.ctrlKey && !e.metaKey && !/^(KeyC|KeyV|Digit|Minus|Equal)/.test(e.code)) e.preventDefault(); if (e.repeat) { return; } keys[e.code] = 1; if (e.code.startsWith('Control') && !paused) P.runL = true;
  if (UI.key(e)) return; if (paused) return; if (/^(Key[WASD]|Arrow)/.test(e.code)) { if (tapK === e.code && performance.now() - tapT < 280) P.runL = true; tapK = e.code; tapT = performance.now(); } // two quick taps start a sprint
  if (KEYMAP[e.code]) { if (mouse && performance.now() - mouse.t > 1500 && e.code !== 'Space') { mouse = null; P.la = null; } cast(KEYMAP[e.code]); }
  else if (e.code === 'Equal' || e.code === 'NumpadAdd') { setZoom(OPT.zoom - 10); UI.toast('מרחק המצלמה ' + OPT.zoom + '%'); } else if (e.code === 'Minus' || e.code === 'NumpadSubtract') { setZoom(OPT.zoom + 10); UI.toast('מרחק המצלמה ' + OPT.zoom + '%'); } else if (e.code === 'KeyF') interact(); else if (e.code === 'KeyH') special(); else if (e.code === 'KeyR') quickHeal(); else if (e.code === 'KeyQ') dropHeld(e.ctrlKey); else if (/^Digit[1-9]$/.test(e.code)) pickSlot(+e.code[5] - 1);
});
addEventListener('keyup', e => { keys[e.code] = 0; });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; atkHeld = false; if (P) P.rmb = P.runL = false; });
cv.addEventListener('mousedown', e => { if (running && !paused) { setMouse(e); look(true); if (e.button === 2) { const I = held() && ITEMS[held().k]; P.rmb = !!S.sh && !findPrompt() && !(I && (I.food || I.put || I.seed || I.use)); rightClick(e); return; } if (e.button === 1) { e.preventDefault(); pickTool(); return; } if (e.button) return; atkHeld = true; cast('slash'); } });
cv.addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); if (running && !paused) { const q = e.deltaY || e.deltaX; if (q) pickSlot((S.sel + (q > 0 ? 1 : 8)) % 9); } }, {passive: false});
let tapK = '', tapT = 0;
let aimP = null; const aimNear = (x, y) => !aimP || Math.hypot(x - aimP[0], (y - 16 - aimP[1]) * .7) < 38; // a right click must point at the thing, not only stand next to it
function rightClick(e) { // like any crafting game: use what is pointed at, otherwise use what is in hand
  if (P.dead) return; const h = held(), I = h && ITEMS[h.k], use = I && (I.food || I.seed || I.put || I.use || ['can', 'hook', 'charm', 'armor', 'rod', 'bow', 'spade', 'shield'].includes(I.tool)); if (P.mount && use) return useHeld();
  aimP = mouseW(); let p = findPrompt(); aimP = null; if (p && I && (I.put || I.seed) && !P.mount) { const c = cursor(); if ([...placed.values()].includes(p.o) && pAt(c.tx, c.ty) !== p.o) p = null; } if (!p && !use) p = findPrompt(); if (p) p.f(); else useHeld();
}
function dropHeld(all) { const h = held(); if (!h) return; const n = all ? h.n : 1; drop(P.x + P.fx * 34, P.y + P.fy * 30, h.k, n, h.d, h.e); drops[drops.length - 1].t = -1.2; h.n -= n; if (h.n <= 0) S.slots[S.sel] = null; sfx('dig'); UI.hot(); }
function pickTool() { // middle click: take out the tool that fits what is in front, or the sword
  const t = target(), k = foes.some(e => dist(e, P) < 120) || !t || !t.tool ? 'sword' : t.tool; let b = -1, bt = -1; S.slots.forEach((s, i) => { const I = s && ITEMS[s.k]; if (I && I.tool === k && I.t > bt) { b = i; bt = I.t; } });
  if (b < 0) return UI.toast({sword: 'אין לך חרב', axe: 'אין לך גרזן', pick: 'אין לך מכוש', spade: 'צריך כלי חפירה'}[k] || 'אין כלי מתאים'); if (b < 9) return pickSlot(b); [S.slots[S.sel], S.slots[b]] = [S.slots[b], S.slots[S.sel]]; pickSlot(S.sel);
}
function pickSlot(i) { S.sel = i; brk = null; sfx('ui'); UI.hot(true); }
addEventListener('mouseup', e => { if (e.button === 2) { if (P) P.rmb = false; } else atkHeld = false; });
function quickHeal() { if (P.dead) return; const m = maxHp() - S.hp; if (m < 5) return UI.toast('החיים שלך מלאים'); const L = Object.keys(ITEMS).filter(k => ITEMS[k].food && count(k)).sort((a, b) => Math.abs(ITEMS[a].hp - m) - Math.abs(ITEMS[b].hp - m)); if (!L.length) return UI.toast('אין לך אוכל. אפשר לקטוף פרי מעץ, או לאפות פיתה'); eat(L[0]); }
function eat(k) { if (P.eat > 0 || !count(k)) return; const I = ITEMS[k]; take(k, 1); P.eat = .5; sfx('eat'); if (I.mp) S.mp = Math.min(maxMp(), S.mp + I.mp); if (I.buff) P.buff = I.buff; if (I.spd) P.spd = I.spd; heal(I.hp); UI.refresh(true); }
// ---- building and digging ----
const PSOLID = {wall_wood: 1, wall_stone: 1, wall_lime: 1, wall_brick: 1, window: 1, door: 1, fence: 1, bench: 1, furnace: 1, anvil: 1, chest: 1, bed: 1, pot: 1}, PLIGHT = {torch: 74, fire: 84, lantern: 104, }, PSPR = {furnace: 'o_furnace_on', chest: 'chest', fire: 'fire'};
const PITEM = {fire: 'campfire', wheat: 'seeds', tree: 'sapling'}; let brk = null;
const LAY = {[T.GRASS]: ['dirt', T.DIRT], [T.MEADOW]: ['dirt', T.DIRT], [T.DRY]: ['dirt', T.DIRT], [T.FARM]: ['dirt', T.DIRT], [T.DIRT]: ['dirt', T.LIME], [T.MUD]: ['dirt', T.DIRT], [T.SNOW]: ['dirt', T.DIRT], [T.SAND]: ['sand', T.DIRT], [T.WET]: ['sand', T.DIRT], [T.RED]: ['sand', T.LIME], [T.SALT]: ['salt', T.LIME], [T.LIME]: ['stone', T.FLOOR, 1], [T.BASALT]: ['stone', T.FLOOR, 1], [T.COBBLE]: ['stone', T.DIRT, 1]};
let nearLm = (x, y, d = 0) => LANDMARKS.some(l => ((x - l.cx) / (l.rx + 14 + d)) ** 2 + ((y - l.cy) / (l.ry + 12 + d)) ** 2 < 1 || Math.hypot(l.sx - x, l.sy - y) < 24 + d) || NPCS.some(n => Math.hypot(n.x - x, n.y - y) < 18);
function cursor() { if (P.la != null && mouse) { const [mx, my] = mouseW(), r = Math.hypot(mx - P.x, my - P.y + 4), [ax, ay] = lookV(), d = Math.min(r, 42), x = r < 42 ? mx : P.x + ax * 22, y = r < 42 ? my : P.y - 4 + ay * 22; return {x, y, tx: Math.floor(x / TS), ty: Math.floor(y / TS)}; } const [ax, ay] = DIRV(), x = P.x + ax * 19, y = P.y - 4 + ay * (ay < 0 ? 15 : 19); return {x, y, tx: Math.floor(x / TS), ty: Math.floor(y / TS)}; } // the tile right in front of the hero
function target() { // what a swing would break
  const c = cursor(), T0 = heldTool(); let q = pAt(c.tx, c.ty), ty = c.ty; if (!q && pAt(c.tx, c.ty + 1) && PSOLID[pAt(c.tx, c.ty + 1).k]) { q = pAt(c.tx, c.ty + 1); ty++; }
  if (q) return {id: 'p' + ty + '_' + c.tx, kind: 'p', p: q, tx: c.tx, ty, x: c.tx * TS + 8, y: ty * TS + 8, need: 5, tool: CROP[q.k] ? '' : /wood|door|fence|bench|chest|bed|crate|scare/.test(q.k) ? 'axe' : 'pick', min: 0};
  const [ax, ay] = lookV(); let b = null, bd = 1e9; if (P.la != null && mouse) { const [mx, my] = mouseW(); for (const o of nearObjs) if (o.hits && !o.dead && Math.abs(o.x - mx) < o.r + 7 && my < o.y + 5 && my > o.y - 40 && Math.hypot(o.x - P.x, o.y - 4 - P.y) < 42 + o.r && Math.abs(o.x - mx) < bd) { bd = Math.abs(o.x - mx); b = o; } } if (!b) for (const o of nearObjs) if (o.hits && !o.dead) { const d0 = Math.hypot(o.x - P.x, o.y - 4 - P.y); if (d0 > 36 + o.r) continue; const f0 = (o.x - P.x) * ax + (o.y - 4 - P.y) * ay, d = d0 < 12 || f0 > d0 * .6 ? d0 + Math.abs((o.x - P.x) * ay - (o.y - 4 - P.y) * ax) * .8 : 1e9; if (d < bd) { bd = d; b = o; } }
  if (b) { const rk = b.k.startsWith('rock') || b.k === 'column'; return {id: 'o' + b.id, kind: 'o', o: b, x: b.x, y: b.y - 6, need: b.hits * (rk ? 2.4 : 2), tool: rk ? 'pick' : 'axe', min: rk ? OBJ[b.k][3] || 1 : 0}; }
  for (const q of [-8, 0, 9]) { const X = Math.floor((c.x + ax * q) / TS), Y = Math.floor((c.y + ay * q) / TS); if (isCliff(tid(X, Y))) { const o = oreAt(X, Y); return {id: 'c' + Y + '_' + X, kind: 'c', tx: X, ty: Y, ore: o, x: X * TS + 8, y: Y * TS + 8, need: [9, 13, 18, 9, 26][o] || 8, tool: 'pick', min: [1, 2, 3, 1, 4][o] || 1}; } }
  const t = tid(c.tx, c.ty), L = LAY[t]; if (L && T0 && (T0.tool === 'spade' && !L[2] || T0.tool === 'pick' && L[2])) return {id: 'g' + c.ty + '_' + c.tx, kind: 'g', tx: c.tx, ty: c.ty, L, x: c.tx * TS + 8, y: c.ty * TS + 8, need: 4, tool: T0.tool, min: 0};
  return null;
}
let warnT = 0;
function mine() {
  if (hitThing()) return true;
  const m = target(); if (!m || dun && !((dun.mine || dun.sub === 'cave') && (m.kind === 'o' || m.kind === 'c'))) return false; if (!dun && m.kind !== 'o' && inside[Math.floor(m.y / TS) * MW + Math.floor(m.x / TS)] < 7) { if (now - warnT > 3) { warnT = now; UI.toast('השומרים לא מרשים לחפור ליד הגבול'); } return true; } const T0 = heldTool(), right = T0 && T0.tool === m.tool, tier = right ? T0.t : 0;
  if ((m.kind === 'c' || m.kind === 'g') && nearLm(m.x, m.y, -8)) { return false; }
  if (tier < m.min) { sfx('clink'); if (now - warnT > 2) { warnT = now; UI.toast(m.min === 1 ? 'צריך מכוש. יוצרים אותו בשולחן עבודה' : 'צריך מכוש ' + TIER[m.min] + ' לפחות'); } return true; }
  if (!brk || brk.id !== m.id) brk = {id: m.id, p: m.o && m.o.dmg || 0}; brk.need = m.need; brk.x = m.x; brk.y = m.y; brk.t = 1.2; brk.p += [1, 2, 3, 4.4, 6.5, 10][tier] * 1.2 * (pw('dig') ? 1.35 : 1) * (1 + .25 * ((held() || {}).e || 0) * (tier ? 1 : 0)); const rock = m.tool === 'pick'; sfx(m.kind === 'g' ? 'dig' : rock ? 'clink' : 'chop'); puff(m.x, m.y - 4, 5, rock ? ['#cfc6b0', '#8d8678'] : m.kind === 'g' ? ['#a5794a', '#6d4a30'] : ['#7fae4a', '#b98a55'], 60, 40, .4); if (m.o) { m.o.shake = .22; m.o.dmg = brk.p; m.o.need = brk.need; m.o.side = P.x < m.o.x ? -1 : 1; hitChips(m.o); if (coop.on && coop.others().length) coop.ev({t: 'dm', i: m.o.id, p: +Math.min(1, brk.p / brk.need).toFixed(2)}); }
  if (T0) wear(right ? 1 : .5); if (brk.p < brk.need) return true; brk = null;
  if (m.kind === 'o') fell(m.o, T0); if (m.kind === 'p') unplace(m);
  if (m.kind === 'c') { setTile(m.tx, m.ty, dun ? T.FLOOR : T.LIME, dun ? {} : S.ed); const k = ['coal', 'rcopper', 'riron', 'salt', 'crystal'][m.ore]; if (k) { drop(m.x, m.y + 4, k, m.ore === 0 || m.ore === 3 ? 2 : 1 + (Math.random() < .3)); addXp([3, 6, 9, 3, 20][m.ore]); } drop(m.x, m.y, 'stone', 1); puff(m.x, m.y, 14, ['#cfc6b0', '#8d8678', '#5a5866'], 80, 50, .6); }
  if (m.kind === 'g') { const t = tid(m.tx, m.ty); setTile(m.tx, m.ty, m.L[1], S.ed); drop(m.x, m.y, m.L[0], 1); if (green(t) && Math.random() < .3) drop(m.x + 5, m.y, 'seeds', 1); puff(m.x, m.y, 10, ['#a5794a', '#6d4a30'], 60, 40, .5); }
  return true;
}
function unplace(m) { const p = m.p; if (coop.guest && p.lock && /chest|crate|ward|furnace|cook|hive/.test(p.k)) { if (p.own && SHARE[p.k]) return coop.ev({t: 'uq', i: m.ty * MW + m.tx}); return UI.toast('את זה בנה מישהו אחר'); } if (p.by && coop.by(p.by - 1)) return UI.toast('מישהו אחר פתח את זה עכשיו'); coop.ev({t: 'un', i: m.ty * MW + m.tx}); placed.delete(m.ty * MW + m.tx); if (CROP[p.k]) { const C = CROP[p.k]; drop(m.x, m.y, C.s, p.g > 1 ? 2 : 1); if (p.g >= 2) drop(m.x + 5, m.y, C.y, C.n); } else { drop(m.x, m.y, PITEM[p.k] || p.k, 1); for (const s of (p.inv || []).concat((p.an || []).map(k => ({k, n: 1})), p.f ? [...p.f.i, ...p.f.u, ...p.f.o] : [], p.cf ? [{k: p.cf.k, n: 1}] : [], p.h ? [{k: 'honey', n: p.h}] : [])) if (s) drop(m.x + rnd(-10, 10), m.y, s.k, s.n, s.d, s.e); } puff(m.x, m.y, 12, ['#c79a5e', '#8a5a34'], 70, 50); }
function useHeld() { // place, plant, till or eat what is in hand
  if (!running || paused || P.dead) return; const h = held(); if (!h) return interact(); const I = ITEMS[h.k]; if (I.use) return I.use(h); if (I.seed) return plant(h.k); if (I.tool === 'can') return pour(); if (I.tool === 'hook') return throwHook(); if (I.tool === 'charm') return wearCharm(S.sel); if (I.food) return S.hp > maxHp() - 1 && !I.buff && !I.spd && !(I.mp && S.mp < maxMp() - 1) ? UI.toast('החיים שלך מלאים') : eat(h.k); if (I.tool === 'armor') { const o = S.arm; S.arm = h; S.slots[S.sel] = o; armorAtlas(I.t); sfx('level'); UI.refresh(true); return; }
  if (I.tool === 'shield') { const o = S.sh; S.sh = h; S.slots[S.sel] = o; sfx('place'); UI.toast('המגן על היד. להחזיק Shift כדי לחסום'); UI.refresh(true); return; }
  if (I.tool === 'rod') return fishing(); if (I.tool === 'bow') return shootBow(); if (dun && I.tool) return;
  const c = cursor(), i = c.ty * MW + c.tx, t = tid(c.tx, c.ty), x = c.tx * TS + 8, y = c.ty * TS + 8;
  if (I.tool === 'spade') { if (P.mount) return; if (green(t) || t === T.DIRT) { if (nearLm(x, y)) return; setTile(c.tx, c.ty, T.FARM, S.ed); sfx('dig'); wear(); puff(x, y, 8, ['#a5794a', '#6d4a30']); if (Math.random() < .35) drop(x, y, pick(['seeds', 'seeds', 'tomatos', 'cucumbers', 'melons']), 1); } else UI.toast('חורשים רק עשב או אדמה'); return; }
  if (!I.put || P.mount) return; if (dun) return UI.toast('אי אפשר לבנות במבוך'); if (inside[i] < 7) return UI.toast('אסור לבנות ליד הגבול'); const bad = () => { UI.toast('אי אפשר להניח כאן'); }; if (placed.has(i) || isCliff(t) || nearLm(x, y) || nearObjs.some(o => !o.dead && o.r && Math.abs(o.x - x) < o.r + 6 && Math.abs(o.y - 4 - y) < 12)) return bad();
  const inMe = Math.abs(P.x - x) < 14 && Math.abs(P.y - y) < 11, k = I.put, solid = k === 'rock' || PSOLID[k]; if (solid && (inMe || foes.some(e => Math.abs(e.x - x) < 14 && Math.abs(e.y - y) < 12))) return;
  if (k === 'dirt' || k === 'sand' || k === 'rock') { const to = k === 'dirt' ? T.DIRT : k === 'sand' ? T.SAND : T.CL; if (t === to) return bad(); setTile(c.tx, c.ty, to, S.ed); }
  else if (isWater(t)) return bad(); else if (k === 'seeds') { if (t !== T.FARM) return UI.toast('זורעים רק על שדה חרוש. חורשים עם כלי החפירה'); placed.set(i, {k: 'wheat', g: 0, t: now}); } else if (k === 'sapling') { if (!green(t) && t !== T.DIRT) return UI.toast('שותלים על עשב או אדמה'); placed.set(i, {k: 'tree', t: now}); } else if (PWIDE[k] && [-1, 1].some(a => isCliff(tid(c.tx + a, c.ty)))) return bad(); else placed.set(i, k === 'chest' || k === 'crate' || k === 'ward' ? {k, inv: Array(18).fill(null)} : {k});
  if (PWIDE[k] && blocked(P.x, P.y, 7, {})) unstick(P, 7, {}); if (placed.has(i)) { const q = placed.get(i); coop.ev({t: 'pl', i, p: q.k}); if (coop.guest && SHARE[q.k]) { q.lock = q.own = 1; q.inv = undefined; } } take(h.k, 1); sfx('place'); puff(x, y, 6, ['#e9cf94', '#a5794a'], 40, 20, .3); UI.hot();
}
let growT = 0; function grow(dt) { if (coop.guest) return; growT -= dt; if (growT > 0) return; growT = 2; for (const [i, p] of placed) { if (CROP[p.k] && p.g < 2 && Math.random() < cropRate(i, p)) { p.g++; if (coop.on) coop.ev({t: 'gw', i, g: p.g}); } if (p.k === 'tree' && Math.random() < .02) { p.a = (p.a || 0) + 1; if (p.a > 1) { placed.delete(i); const x = (i % MW) * TS + 8, y = Math.floor(i / MW) * TS + 10, c = getChunk(x >> 8, y >> 8), id = 9e6 + i; const k = pick(['oak', 'olive', 'orange', 'pine']); (S.gt ??= {})[i] = k; if (coop.on) coop.ev({t: 'gt', i, k}); c.objs.push({k, x, y, r: 6, hits: 4, id, shake: 0, flip: i % 2 > 0}); } } } }
function whistle() { if (dun || P.dead) return; if (!S.whistle) return UI.toast('עוד אין לך גמל. אחרי דוב החרמון מחכה לך אחד, ואפשר לקבל גם מסאלם בבאר שבע'); const c = {x: P.x + 30, y: P.y + 4, flip: false}; if (P.mount) return; unstick(c, 9, {land: 1}); camels[0] = c; puff(c.x, c.y, 20, ['#e8c27a', '#fff3d6'], 60, 30); sfx('dash'); }

// ---- interaction ----
let prompt = null;
function findPrompt() {
  if (P.mount) return {t: P.mount === 'boat' ? 'לרדת מהסירה' : 'לרדת מהגמל', f: dismount}; { const q = coop.prompt(); if (q) return q; }
  if (dun) return dun.sub ? subPrompt() : dun.mine ? minePrompt() : dunPrompt(); let best = null, bd = aimP ? 26 : 34; let cx, cy; const c = (o, d, t, f) => { if (aimP) { if (d > 48) return; d = Math.hypot((o.ex ?? o.sx ?? o.x ?? cx) - aimP[0], ((o.ey ?? o.sy ?? o.y ?? cy) - 12 - aimP[1]) * .7); } if (d < bd) { bd = d; best = {t, f, o, x: o.ex ?? o.sx ?? o.x ?? cx, y: o.ey ?? o.sy ?? o.y ?? cy}; } };
  for (const D of GATES) c(D, Math.hypot(D.ex - P.x, D.ey + 6 - P.y) - 4, 'להיכנס אל ' + D.n, () => D.mine ? mineGate() : iris(() => enterDun(D))); for (const l of LANDMARKS) if (Math.abs(l.x - P.x) < 200) for (const q of SCENE[l.k]) if (q.read) c(q, dist(q, P) - 2, 'לקרוא את השלט', () => UI.dialog('sign', l.n, [l.f])); for (const g of POSTS) if (g.g) c(g, dist(g.g, P), 'לדבר עם השומר', () => guardTalk(g));
  for (const n of NPCS) { if (n.in) continue; const g = n.tk === S.day && giftable(n); c(n, dist(n, P) - 6, g ? 'לתת ' + ITEMS[g].n + ' ל' + n.n : 'לדבר עם ' + n.n, () => { if (g) return gift(n, g); n.tk = S.day; talk(n); }); }
  for (const l of LANDMARKS) c(l, Math.hypot(l.sx - P.x, l.sy - P.y) - 4, 'לנוח ולנסוע מכאן', () => rest(l));
  { const X = P.x >> 4, Y = P.y >> 4; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const p = pAt(X + i, Y + j); if (!p) continue; cx = (X + i) * TS + 8; cy = (Y + j) * TS + 14; const d = Math.hypot((X + i) * TS + 8 - P.x, (Y + j) * TS + 10 - P.y) + 4; if (p.k === 'door') c(p, d, p.o ? 'לסגור דלת' : 'לפתוח דלת', () => { p.o = !p.o; coop.ev({t: 'dr', i: (Y + j) * MW + X + i, o: p.o ? 1 : 0}); sfx('place'); }); if (p.k === 'chest' && p.lock) c(p, d, 'לפתוח תיבת אחסון', () => openShared((Y + j) * MW + X + i, p)); else if (p.k === 'chest') c(p, d, 'לפתוח תיבת אחסון', () => openStore(p)); placedPrompt(p, d, c, (Y + j) * MW + X + i); penPrompt(p, d, c, (Y + j) * MW + X + i); homePrompt(p, d, c); if (p.k === 'bed') c(p, d, 'לישון', () => sleep(X + i, Y + j)); if (CROP[p.k] && p.g >= 2) c(p, d - 4, 'לקטוף ' + ITEMS[CROP[p.k].y].n, () => harvest(p, (Y + j) * MW + X + i)); if (p.k === 'crate') c(p, d, 'לשים סחורה בארגז המשלוח', () => p.lock ? openShared((Y + j) * MW + X + i, p) : UI.bag(p)); } }
  for (const o of nearObjs) if (o.k === 'chest' && !o.open) c(o, dist(o, P), 'לפתוח תיבה', () => lootChest(o));
  for (const a of animals) if (!a.pet && !a.fed) c(a, dist(a, P) + 4, 'להאכיל ' + ANIM[a.k][0], () => feed(a));
  for (const m of camels) c(m, dist(m, P), 'לרכוב על הגמל', () => { if (coop.on) coop.ev({t: 'cm', x: Math.round(m.x), y: Math.round(m.y)}); P.mount = 'camel'; P.x = m.x; P.y = m.y; camels.splice(camels.indexOf(m), 1); sfx('dash'); });
  for (const b of boats) c(b, dist(b, P) - 14, 'לעלות לסירה', () => board(b));
  storyPrompt(c); villPrompt(c); boatPrompt(c);
  return best;
}
function interact() { if (P.dead) return; const p = findPrompt(); if (p) p.f(); }
function dismount() {
  const boat = P.mount === 'boat', o = {x: P.x, y: P.y, flip: P.flip, d: P.bd}; let ok = false; if (boat) P.fish = null;
  for (let d = 14; d < 70 && !ok; d += 6) for (let a = 0; a < 6.28; a += .4) { const x = P.x + Math.cos(a) * d, y = P.y + Math.sin(a) * d; if (!blocked(x, y, 7, {}) && !isWater(tileAt(x, y))) { P.x = x; P.y = y; ok = true; break; } }
  if (!ok && boat) return UI.toast('צריך להתקרב לחוף כדי לרדת'); P.mount = null; if (boat) P.hop = {t: .34, T: .34, x: o.x, y: o.y, out: 1}; (boat ? boats : camels).push(o);
}
function rest(l) { S.hp = maxHp(); S.mp = maxMp(); S.st = 100; if (S.time > .72) S.day++; S.time = S.time > .72 || S.time < .2 ? .28 : S.time; sfx('heal'); save(); UI.map(true); { const q = $('#mph'); if (q) q.textContent = 'נחת קצת. החיים מלאים והמשחק נשמר. ' + q.textContent; } }
function sleep(x, y) { S.home = [x * TS + 8, y * TS + 26]; if (!isNight()) { UI.toast('נקודת החזרה נקבעה. לישון אפשר רק בלילה'); save(); return; } if (foes.some(e => dist(e, P) < 160)) return UI.toast('יש מפלצות קרוב מדי'); if (raid()) return UI.toast('אי אפשר לישון בליל שרב'); if (S.time > .5) S.day++; S.time = .26; S.hp = maxHp(); S.mp = maxMp(); foes = []; if (P.home && P.home.cozy >= 4) { P.spd = 120; P.buff = 90; UI.toast('ישנת בבית נעים. הבוקר יש לך יותר מהירות וכוח'); } save(); UI.banner('בוקר טוב', 'ישנת טוב והחיים מלאים'); }
function openChest(o) { o.open = 1; S.chests.push(o.id); const L = levelAt(o.x, o.y); gain('coin', 15 + L * 9 + (Math.random() * 20 | 0)); const r = Math.random(); if (r < .35) gain('crystal', 1); else if (r < .7) gain(L > 4 ? 'riron' : 'rcopper', 2 + (Math.random() * 3 | 0)); else gain('falafel', 1); if (Math.random() < .5) gain('torch', 3); addXp(8 + L * 3); puff(o.x, o.y - 14, 26, [GOLD, CREAM], 70, 80, .8); }
function feed(a) {
  const f = (a.k === 'dog' ? ['pita', 'fish', 'tilapia', 'carp', 'bass', 'bream', 'falafel'] : []).concat(['date', 'orange', 'grape', 'wheat', 'sabra']).find(k => count(k)); if (!f) return UI.toast('אין לך פירות או חיטה. אפשר לקטוף מדקל, מעץ תפוז או מגפן');
  take(f, 1); a.fed = 1; S.fed++; addXp(12 + S.lvl * 2); sideTick('feed'); sfx('heal'); fx.push({k: 'heart', x: a.x, y: a.y - 30, t: 1.2}); UI.refresh(true);
  if (a.k !== 'turtle') { for (const o of animals) if (o.pet) { o.pet = 0; o.fed = 1; } a.pet = 1; a.cd = 0; if (S.pet !== a.k) UI.toast(ANIM[a.k][0] + ' מצטרף אלייך ויעזור לך בקרב'); S.pet = a.k; }
}

// ---- combat ----
const DIRV = () => P.dir === 'r' ? [P.flip ? -1 : 1, 0] : P.dir === 'u' ? [0, -1] : [0, 1];
const DIR8 = () => { const a = Math.PI / 2 - (P.d8 || 0) * Math.PI / 4; return [Math.round(Math.cos(a) * 1e3) / 1e3, Math.round(Math.sin(a) * 1e3) / 1e3]; }; // 0 south, then anticlockwise by eighths
function aim(noFoe) { // straight at the pointer; from the keyboard, ranged moves lean towards a foe that is already in front
  if (P.la != null) return lookV();
  const [fx, fy] = DIR8(); if (noFoe) return [fx, fy]; let b = null, bd = 230; for (const e of targets()) { const d = dist(e, P); if (d < bd && d > 1 && ((e.x - P.x) * fx + (e.y - P.y) * fy) / d > .72) { bd = d; b = e; } } return b ? [(b.x - P.x) / bd, (b.y - P.y) / bd] : [fx, fy];
}
function face(x, y) { const ax = Math.abs(x), ay = Math.abs(y); if (!ax && !ay) return; P.fx = x; P.fy = y; { const q = Math.atan2(y, x), c = Math.PI / 2 - (P.d8 || 0) * Math.PI / 4; let e = q - c; e = Math.atan2(Math.sin(e), Math.cos(e)); if (P.d8 == null || Math.abs(e) > .46) P.d8 = ((2 - Math.round(q / (Math.PI / 4))) % 8 + 8) % 8; } const side = P.dir === 'r' ? ax > ay * .72 : ax > ay * 1.38; if (side) { P.dir = 'r'; if (ax > .12) P.flip = x < 0; } else P.dir = y < 0 ? 'u' : 'd'; }
function cast(k) {
  if (scene) return; if (running && !paused && cds[k] > 0 && cds[k] < .2 && (k === 'slash' || k === 'dash')) P.buf = [k, .2]; if (running && !paused && !S.ab.includes(k) && ABIL[k]) return lockTip(k); if (!running || paused || !S.ab.includes(k) || cds[k] > 0 || P.dead) return; const A = ABIL[k];
  if (P.mount && k !== 'heal') { if (k === 'dash' || k === 'slash' && !(P.mount === 'boat' && (heldTool() || {}).tool === 'rod' && !P.hop)) return; }
  if (S.mp < A.mp) { UI.noMana(); return; }
  if ((P.swim || P.zip) && k === 'slash') return;
  if (k !== 'slash' && k !== 'dash') look(true); const [ax, ay] = k === 'slash' ? helpAim(...lookV()) : aim(), D = atk() * (k === 'slash' ? toolK() : 1); if (k === 'slash') { const h0 = heldTool(); if (h0 && h0.tool === 'bow') return shootBow(); if (h0 && h0.tool === 'rod') return fishing(); if (h0 && h0.tool === 'can') return pour(); if (h0 && h0.tool === 'hook') return throwHook(); }
  if (k === 'dash') { const dc = 18 - perk('lungs') * 4; if (S.st < dc) return; S.st -= dc; P.didD = 1; P.atkT = 0; P.strk = null; P.dashAt = now; P.chg = 0; let mx = moveV.x, my = moveV.y; if (!mx && !my) { mx = P.fx; my = P.fy; } const l = Math.hypot(mx, my) || 1; P.dash = .34; P.dashT = .34; P.dx = mx / l; P.dy = my / l; P.inv = Math.max(P.inv, .36); face(P.dx, P.dy); puff(P.x, P.y, 10, ['#e9d3a0', '#fff3d6'], 50, 10); }
  S.mp -= A.mp; cds[k] = A.cd; if (k !== 'slash') sfx(k);
  if (k === 'slash') { const WK = (heldTool() || {}).tool; if (WK === 'spear') return spearStab(ax, ay, D); if (WK === 'hammer') return hammerBlow(ax, ay, D); if (WK === 'boom') return throwBoom(ax, ay);
    P.didA = 1; P.combo = P.comboT > 0 ? P.combo % 3 + 1 : 1; P.comboT = .8; P.atkK = swingKind(); const chop = P.atkK === 'chop'; P.atkD = P.atkT = chop ? .4 : .3; cds.slash = chop ? .4 : .33; const run = P.sprint && P.moving; P.atkN = P.combo; const big = P.combo === 3, R = big ? 58 : 46; sfx('slash'); if (big) cds.slash = .48; if (run) { P.vx *= 1.6; P.vy *= 1.6; }
    P.strk = {t: chop ? .17 : .07, f: () => { const arc = {k: 'arc', a: Math.atan2(ay, ax), t: .18, T: .18, R, s: P.dir === 'u' ? -1 : P.flip && P.dir === 'r' ? -1 : 1, big}; if (big && !chop) fx.push(arc); if (targets().some(e => dist(e, P) < 90)) move(P, ax * 5, ay * 5, 7, {});
    mow(P.x + ax * 20, P.y + ay * 18, R * .62); let hit = false; for (const e of targets()) if (Math.hypot(e.x - P.x, clamp(P.y - 14, e.y - e.hh * 1.6, e.y) - (P.y - 14)) < R + (e.boss ? 18 : e.r) && ((e.x - P.x) * ax + (e.y - (e.boss ? 14 : e.hh) - P.y + 14) * ay > (e.boss ? -14 : -6)) && Math.abs((e.x - P.x) * ay - (e.y - P.y) * ax) < R * .85 + e.r) { { const cr = P.edge > 0 || Math.random() < perk('crit') * .1; hurtFoe(e, D * (big ? 1.7 : 1) * (run ? 1.4 : 1) * (cr ? 2 : 1) * rnd(.9, 1.1), ax, ay, big || run || cr ? 210 : 100, big || run || cr); } hit = true; } if (hit) P.edge = 0;
    if (hit) { wear(); hitS = big ? .07 : .045; cam.shake = Math.max(cam.shake, big ? 4 : 2); } else if (mine()) { P.combo = 0; hitS = .03; cam.shake = Math.max(cam.shake, 1.6); const i = fx.indexOf(arc); if (i >= 0) fx.splice(i, 1); }
    if (hit) S.mp = Math.min(maxMp(), S.mp + 1.5); }};
  }
  if (k === 'wave') { P.castT = .42; for (let i = -1; i <= 1; i++) { const a = Math.atan2(ay, ax) + i * .22; shots.push({k: 'wave', x: P.x + ax * 14, y: P.y + ay * 10, vx: Math.cos(a) * 190, vy: Math.sin(a) * 190, r: 15, d: D * 1.25, t: .85, hit: new Set()}); } }
  if (k === 'heal') heal(Math.round(maxHp() * .45));
  if (k === 'spike') { P.castT = .42; for (let i = 1; i <= 6; i++) zones.push({k: 'spike', x: P.x + ax * (12 + i * 24), y: P.y + ay * (10 + i * 22), r: 21, t: i * .07, d: D * 1.7, own: 1}); }
  if (k === 'ice') { P.castT = .42; cam.shake = 4; for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; fx.push({k: 'ice', x: P.x, y: P.y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 160, t: .42}); } for (const e of targets()) if (dist(e, P) < 100 + e.r) { hurtFoe(e, D * 1.3, 0, 0, 0); e.frz = e.boss ? .9 : 3; } }
  if (k === 'bolt') { P.castT = .42; const L = targets().filter(e => dist(e, P) < 200).sort((a, b) => dist(a, P) - dist(b, P)).slice(0, 5); cam.shake = 7; fx.push({k: 'flash', t: .12}); if (!L.length) fx.push({k: 'bolt', x: P.x + ax * 60, y: P.y + ay * 50, t: .3, s: Math.random() * 99}); for (const e of L) { fx.push({k: 'bolt', x: e.x, y: e.y, t: .3, s: Math.random() * 99}); hurtFoe(e, D * 2.3, 0, 0, 0, true); } }
  if (k === 'storm') { P.castT = .42; shots.push({k: 'storm', x: P.x + ax * 30, y: P.y + ay * 26, vx: ax * 80, vy: ay * 80, r: 34, d: D * .5, t: 4.5, tick: 0}); }
}
let targets = () => boss && !boss.dead ? foes.concat(boss) : foes;
let HC0 = 0; // the blow as it left her hand: rings, charms and surprise together never make it more than four times as strong
function hurtFoe(e, d, ax, ay, kb, crit) {
  if (e.pup) { if (e.dead) return; d = Math.max(1, Math.round(d * (e.boss && e.st === 'tired' ? 1.6 : 1))); coop.ev({t: 'hit', id: e.id, d}); e.fl = .1; text(e.x + rnd(-6, 6), e.y - e.h - 4, d, crit ? GOLD : CREAM, crit); sfx('hit'); puff(e.x, e.y - e.hh, 6, CREAM, 80, 40, .35); return; }
  if (e.dead || e.guard > 0 || e.calm) return; if (e.und > 0) return; if (!e.boss) d = foeArmor(e, d, ax, ay, HAM ? 'hammer' : ''); if (pw('eye') && (e.boss || FOES[e.k].big)) d *= 1.15; if (e.boss && e.st === 'tired') { d *= 1.6; crit = true; } if (HC0 > 0 && !ep.mv && d < 1e6) d = Math.min(d, HC0 * 4); d = Math.max(1, Math.round(d)); e.hp -= d; e.fl = .1; e.agro = 1; text(e.x + rnd(-6, 6), e.y - e.h - 4, d, crit ? GOLD : CREAM, crit); sfx('hit'); puff(e.x, e.y - e.hh, 6, [CREAM, e.boss ? BOSS[e.k].col : '#e8b35a'], 80, 40, .35);
  if (!e.boss) { const bg = FOES[e.k].big; e.kx = ax * kb * (bg ? .3 : 1); e.ky = ay * kb * (bg ? .3 : 1); if (!bg) { e.stn = crit ? .42 : .16; if (crit && e.st === 'wind') { e.st = 'chase'; e.cd = .8; } } e.sq = .16; }
  if (e.hp <= 0) killFoe(e);
}
function killFoe(e) {
  if (e.dunBoss) { !dun || dun.sub ? subWin(e) : dun.mine ? mineWin(e) : dunWin(e); }
  e.dead = 1; if (e.camp != null) campKill(e); sfx('die'); puff(e.x, e.y - e.hh, e.boss ? 120 : 22, ['#e8b35a', CREAM, '#7a4a5a'], e.boss ? 160 : 80, 60, e.boss ? 1.4 : .6);
  if (e.boss) {
    boss = null; S.boss.push(e.k); foes = []; shots = shots.filter(s => !s.foe); zones = zones.filter(z => z.own); pools = []; addXp(BOSS[e.k].xp); gain('coin', 120 + 60 * S.boss.length); gain('crystal', 2); for (const k in SCROLL) if (SCROLL[k][1]() && !S.ab.includes(k) && !(S.scn ??= {})[k]) { S.scn[k] = 1; setTimeout(() => UI.toast('נפתח מתכון: ' + ITEMS['sc_' + k].n), 9000); }
    gain('frag', e.k === 'sharav' ? 3 : 1); coop.ev({t: 'bk', b: e.k, h: e.heal ? 1 : 0}); calmed(e); save(); return;
  }
  if (coop.on) coop.ev({t: 'k', id: e.id, k: e.k, x: Math.round(e.x), y: Math.round(e.y), l: e.l}); S.kills++; { const B = (S.book ??= {an: {}, fo: {}, cl: {}}).fo; B[e.k] = (B[e.k] || 0) + 1; } fx.push({k: 'dead', n: e.k + '_wind', x: e.x, y: e.y, flip: e.flip, t: .42, T: .42}); orbs(e.x, e.y - e.hh, Math.round(FOES[e.k].xp * (1 + (e.l - 1) * .55)) * (raid() ? 2 : 1)); if (Math.random() < .75) drop(e.x, e.y, 'coin', 2 + (Math.random() * 4 | 0) + e.l); if (Math.random() < .12) drop(e.x + 8, e.y, pick(['date', 'oil', 'orange', 'fiber']), 1); if (Math.random() < (e.k === 'spider' ? .2 : .015)) drop(e.x - 8, e.y, 'crystal', 1); const L = {golem: 'stone', crab: 'fish', salt: 'salt', beetle: 'coal', jarman: 'brick', mud: 'fiber'}[e.k]; if (L && Math.random() < .6) drop(e.x, e.y + 6, L, 1); if (Math.random() < .018 && !count('tmap')) drop(e.x - 6, e.y + 4, 'tmap', 1); if (e.k === 'crab' && Math.random() < .4) drop(e.x + 6, e.y + 3, Math.random() < .12 ? 'pearl' : 'shell', 1); if (e.dunBoss) { const a = ['amulet4', 'amulet2', 'amulet1', 'amulet3'].find(k => !hasAm(k) && !count(k)); if (a) drop(e.x, e.y + 10, a, 1); }
  const q = MAIN[S.quest]; if (q.foe === e.k) { S.qn++; UI.quest(); if (S.qn >= q.n) nextQuest(); } sideTick('foe', e.k);
}
let drops = []; function drop(x, y, k, n, d, e) { drops.push({e, x: x + rnd(-3, 3), y: y + rnd(0, 4), k, n, d, t: 0, z: 0, vz: 90}); }
const TREES = {olive: 1, palm: 1, cypress: 1, pine: 1, euca: 1, oak: 1, acacia: 1, orange: 1, cedar: 1};
function fell(o, T0) {
  if (TREES[o.k]) { const d = -(o.side || (P.x < o.x ? -1 : 1)), L = ATLAS[vkey(o)][3]; o.stump = 1; addXp(3); fx.push({k: 'fall', o, t: 1.75, T: 1.75, d, land: () => { const at = q => o.x + d * L * q; drop(at(.35), o.y + 2, 'wood', o.k === 'oak' || o.k === 'cedar' ? 3 : 2); drop(at(.6), o.y - 2, 'wood', 1); if (Math.random() < .5) drop(at(.8), o.y, 'sapling', 1); if (Math.random() < .5) drop(at(.5), o.y + 5, 'stick', 2); } }); sfx('chop'); }
  else { if (dun && dun.mine) mineBroke(o); fx.push({k: 'shards', o, t: .55, T: .55, s: Math.random() * 99}); }
  if (coop.on) coop.ev({t: 'fe', i: o.id, s: o.side || 1}); if (o.k.startsWith('rock')) { drop(o.x - 6, o.y, 'stone', 2); if (Math.random() < .35) drop(o.x + 6, o.y, 'coal', 1); addXp(2); }
  if (perk('yield') && Math.random() < perk('yield') * .2) { const x = TREES[o.k] ? 'wood' : o.k.startsWith('rock') ? 'stone' : null; if (x) drop(o.x + 4, o.y + 6, x, 1); } o.dead = 1; if (planted(o.id)) { if (S.gt) delete S.gt[o.id - 9e6]; } else respawn[o.id] = now + 420; const d = OBJ[o.k][2]; puff(o.x, o.y - 14, 18, o.k.startsWith('rock') ? ['#cfc6b0', '#8d8678'] : ['#7fae4a', '#4d7a35', '#b98a55'], 90, 60, .6);
  if (d && !(d === 'wood' || TREES[o.k])) drop(o.x, o.y, d, d === 'coin' ? 4 + (Math.random() * 8 | 0) : d === 'crystal' ? 1 : 1 + (Math.random() * 2 | 0)); if (o.k === 'palm') drop(o.x + 10, o.y, 'date', 2); if (o.k === 'orange') drop(o.x + 10, o.y, 'orange', 2); if (o.k.startsWith('rock') && Math.random() < .02) drop(o.x - 9, o.y, 'crystal', 1); if (o.k === 'olive' && Math.random() < .35) drop(o.x + 10, o.y, 'oil', 1);
}
function hurtP(d, x, y) {
  if ((P.dash > 0 || now - (P.dashAt || -9) < .26 + perk('dodge') * .06) && !P.dead) perfectDodge(); if (P.inv > 0 || P.dead) return; d = guard(d, x, y); if (!d) return; d = Math.max(1, Math.round(d * (1 - Math.min(.65, S.up.armor * .05 + (S.arm ? ITEMS[S.arm.k].t * .09 : 0))) * (hasAm('amulet4') ? .85 : 1) * (pw('skin') ? .88 : 1))); S.hp -= d; P.inv = .7; P.fl = .15; P.hurt = .22; cam.shake = 5; sfx('hurt'); text(P.x, P.y - 48, '-' + d, '#ff6a55'); if (P.mount === 'camel' && d > 5) dismount();
  const l = Math.hypot(P.x - x, P.y - y) || 1; if (!P.mount) move(P, (P.x - x) / l * 9, (P.y - y) / l * 9, 7, {}); if (S.hp <= 0) { S.hp = 0; P.dead = 1; sfx('over'); setTimeout(() => UI.death(), 900); }
}
function revive() { if (P.saved) { P.saved = 0; P.dead = 0; return; } if (dun) { P.x = dun.ex; P.y = dun.ey; } if (S.home && S.home[0]) { S.hp = maxHp(); S.mp = maxMp(); S.st = 100; S.coins = Math.floor(S.coins * .75); travel({sx: S.home[0] + 6, sy: S.home[1] - 22}); P.dead = 0; return; } const L = S.disc.length ? S.disc.map(k => LM[k]).sort((a, b) => dist(a, P) - dist(b, P))[0] : LM.nikra; S.coins = Math.floor(S.coins * .75); S.hp = maxHp(); S.mp = maxMp(); S.st = 100; travel(L); P.dead = 0; }
function travel(l) { dun = null; P.fish = null; if (P.mount === 'boat') boats.push({x: P.x, y: P.y, d: P.bd ?? 2}); else if (P.mount === 'camel') camels.push({x: P.x, y: P.y, flip: P.flip}); P.x = l.sx - 6; P.y = l.sy + 22; P.mount = null; foes = []; shots = []; zones = []; boss = null; animals = animals.filter(a => a.pet); for (const a of animals) { a.x = P.x + 18; a.y = P.y; } cam.x = P.x - VW / 2; cam.y = P.y - VH / 2; P.inv = 2; gatherObjs(); unstick(P, 7, {}); save(); }

// ---- spawning ----
const PADJ = 0;
const SPAWN = {[T.FLOOR]: ['bat', 'bat', 'spider', 'jarman'], [T.SHALLOW]: ['crab'], [T.WET]: ['crab'], [T.MUD]: ['mud'], [T.LIME]: ['golem', 'viper'], [T.BASALT]: ['beetle'], [T.SNOW]: ['beetle'], [T.SALT]: ['salt'], [T.RED]: ['scorp', 'golem', 'beetle'], [T.DRY]: ['viper', 'golem'], [T.DIRT]: ['viper', 'scorp'], [T.GRASS]: ['viper', 'mud'], [T.MEADOW]: ['viper'], [T.FARM]: ['viper', 'golem']};
const SANDF = ['golem', 'scorp', 'viper']; let NIGHTK = () => pick(['jackal', 'jackal', 'bat', 'bat']), MILD = k => k, HAM = 0;
let foeId = 1 + (Math.random() * 1e6 | 0) * 1000;
function spawnFoe(k, x, y, l) { k = kindOf(k); const D = FOES[k]; const e = {id: foeId++, k, x, y, l, r: D.r, h: ATLAS[k + '_w0'][3], hh: 16, max: Math.round(D.hp * 1.15 * (1 + (l - 1) * .48) * DIF().hp * (coop.on ? 1 + coop.others().length * .25 : 1)), d: D.d * 1.1 * (1 + (l - 1) * .29) * DIF().d, st: 'idle', t: rnd(.5, 2), dx: 0, dy: 0, kx: 0, ky: 0, fl: 0, frz: 0, an: Math.random(), cd: 1, flip: false, born: now}; e.hp = e.max; foes.push(e); return e; }
let spT = 0;
function spawner(dt) {
  spT -= dt; if (spT > 0) return; spT = .7; const night = isNight(), far = Math.hypot(VW, VH) / 2 + 30;
  if (!dun) foes = foes.filter(e => !coop.far(e, far * 1.9)); animals = animals.filter(a => a.pet || dist(a, P) < far * 1.9);
  for (const id in respawn) if (respawn[id] < now) { delete respawn[id]; for (const c of chunks.values()) for (const o of c.objs) if (o.id == id && o.dead && dist(o, P) > far && !placed.has((o.y >> 4) * MW + (o.x >> 4))) { o.dead = 0; o.stump = 0; o.dmg = 0; o.hits = OBJ[o.k][1]; } }
  if (dun) return; const Q0 = coop.center(), a = rnd(0, 6.28), x = Q0.x + Math.cos(a) * far, y = Q0.y + Math.sin(a) * far, t = tileAt(x, y); if (!coop.far({x, y}, far * .92)) return; if (blocked(x, y, 14, {}) || inside[Math.floor(y / TS) * MW + Math.floor(x / TS)] < 9) return;
  let safe = LANDMARKS.some(l => Math.hypot(l.x - x, l.y - y) < 230) || !!inVill(x, y, 90); if (!safe) for (const [i, p] of placed) if ((PLIGHT[p.k] || p.k === 'scare') && Math.hypot(i % MW * TS - x, Math.floor(i / MW) * TS - y) < 190) { safe = true; break; }
  if (coop.linked) return; const early = S.quest < QRUN - 1 && !night, trek = !night && !raid() && S.quest >= QRUN && roadAt(P.x, P.y); // by day the road itself is quieter than the fields around it
  if (!early && !safe && !boss && foes.length < (raid() ? 13 : night || t === T.FLOOR ? 8 : 5) + (P.mount && !trek ? 2 : 0)) {
    let L = SPAWN[t]; if (t === T.SAND) { const la = latOf(y), c = la > 31.3 && (lonOf(x) - interp(COAST, la)) * KX < 30; L = c ? ['crab'] : SANDF; }
    if (S.quest === 6) { const q = shoreNear(); if (Math.hypot(q[0] - P.x, q[1] - P.y) < 640) L = [T.SAND, T.WET, T.SHALLOW].includes(t) ? ['crab'] : null; } // the first hunt: only what was asked for
    const calm = [T.GRASS, T.MEADOW, T.FARM].includes(t) ? .45 : 1; if (L && Math.random() < calm * (night ? 1.2 : trek ? .42 : .8)) { let k = pick(L); if (night && t !== T.FLOOR && Math.random() < .5) k = NIGHTK(x, y, t); const lv = levelAt(x, y), n = Math.random() < (k === 'locust' ? .6 : k === 'jackal' ? night ? lv >= 8 ? .4 : .3 : .6 : .25) ? 2 : 1; k = !night && lv < 3 && k === 'jackal' ? 'viper' : MILD(k, lv); for (let i = 0; i < n; i++) { const f = spawnFoe(k, x + i * 22, y + i * 8, lv + (night ? 1 : 0)); if (!i && S.lvl >= 4 && Math.random() < (night ? .03 : .014) && !foes.some(e => e.rare)) makeRare(f); } }
  }
  if (animals.length < 6 && Math.random() < .5) {
    let L = null; if ([T.GRASS, T.MEADOW, T.DRY, T.FARM].includes(t)) L = ['gazelle', 'gazelle', 'fox', 'boar', 'hoopoe', 'hoopoe']; else if ([T.LIME, T.RED, T.DIRT].includes(t)) L = ['ibex', 'ibex', 'hyrax', 'fox']; else if (t === T.WET) L = ['turtle']; else if (t === T.SAND) L = latOf(y) > 31.5 ? ['turtle', 'hoopoe'] : ['ibex', 'fox'];
    if (S.pet !== 'dog' && !animals.some(a => a.k === 'dog') && LANDMARKS.some(l => /farm|market|vines/.test(SITEK[l.k]) && Math.hypot(l.x - P.x, l.y - P.y) < 420) && Math.random() < .3) L = ['dog']; if (L) { const k = pick(L), n = k === 'gazelle' || k === 'ibex' || k === 'hyrax' ? 1 + (Math.random() * 3 | 0) : 1; for (let i = 0; i < n; i++) animals.push({k, x: x + rnd(-24, 24), y: y + rnd(-20, 20), t: 0, dx: 0, dy: 0, flip: false, an: Math.random()}); }
  }
}
const isNight = () => S.time > .78 || S.time < .2;

// ---- update ----
const moveV = {x: 0, y: 0};
function updPlayer(dt) {
  let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.x, y = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + joy.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } if (l < .15 || P.dead || P.zip || P.pass || scene) x = y = 0; moveV.x = x; moveV.y = y; const inp = !!(x || y); sprinting(dt, inp); look(); { const k = 1 - Math.exp(-dt * (inp ? 17 : 13)); P.vx = (P.vx || 0) + (x - (P.vx || 0)) * k; P.vy = (P.vy || 0) + (y - (P.vy || 0)) * k; if (!inp && Math.hypot(P.vx, P.vy) < .1) P.vx = P.vy = 0; } updIdle(dt); if (P.strk && (P.strk.t -= dt) <= 0) { const f = P.strk.f; P.strk = null; f(); } if (P.zip) updZip(dt);
  for (const k in cds) if (cds[k] > 0) cds[k] -= dt; grow(dt); if (brk && (brk.t -= dt) < 0) brk = null; updFish(dt); if (P.bowT > 0) { const b = P.bowT; P.bowT -= dt; if (b > .14 && P.bowT <= .14) looseArrow(); } for (const k of ['rodT', 'eat', 'hurt', 'atkT', 'comboT', 'spd', 'inv', 'buff', 'slow', 'castT', 'fl']) if (P[k] > 0) P[k] -= dt;
  const t = tileAt(P.x, P.y); P.swim = t === 0 && !P.mount && !P.zip && !P.pass; P.tile = t; P.moving = !P.zip && Math.hypot(P.vx, P.vy) > .2; if (!P.moving) P.walk = 0;
  if (P.dash > 0) { P.dash -= dt; P.vx = P.dx; P.vy = P.dy; const m = {}; { const q = P.dash / .34, v = 160 + 200 * Math.sin(Math.min(1, q * 1.15) * 1.6); move(P, P.dx * v * dt, P.dy * v * dt, 5, m); } if (Math.random() < .5) puff(P.x, P.y, 1, '#fff3d6', 20, 5); if (P.dash <= 0) { puff(P.x, P.y, 7, ['#e9d3a0', '#fff3d6'], 46, 10, .35); P.sqz = .1; } }
  else if (P.moving) {
    let sp = 98 * SPEED[t] * (P.slow > 0 && !pw('warm') ? .55 : 1) * (pw('paw') ? 1.1 : 1) * (setOn('scout') ? 1.1 : 1) * (P.atkT > 0 || P.bowT > 0 ? .5 : P.chg > .3 ? .62 : P.blk ? .45 : 1) * (1 + perk('swift') * .04) * (P.sprint ? 1.58 : 1) * (hasAm('amulet1') ? 1.12 : 1) * (P.spd > 0 ? 1.15 : 1) * palSp(), m = {}; if (P.mount === 'camel') { sp = (P.sprint ? 232 : 168) * Math.max(.8, SPEED[t]); m = {land: 1}; }
    const X0 = P.x, Y0 = P.y; if (P.mount !== 'boat') move(P, P.vx * sp * dt, P.vy * sp * dt, P.mount ? 7 : 5, m); if (P.mount !== 'boat' && blocked(P.x, P.y, P.mount ? 7 : 5, m)) { P.jam = (P.jam || 0) + dt; if (P.jam > .25) { unstick(P, P.mount ? 7 : 5, m); P.jam = 0; } } else P.jam = 0; if (P.atkT <= 0 && P.la == null) face(x, y); if (P.mount && Math.abs(x) > .2) P.flip = x < 0; const went = Math.hypot(P.x - X0, P.y - Y0); if (went < sp * dt * .12) P.moving = false; P.trav = (P.trav || 0) + went; P.walk += went / (P.sprint ? 14 : 10.5); if (P.sprint && P.moving && Math.random() < dt * 22) puff(P.x - P.vx * 8, P.y, 1, ['#e9d3a0', '#cbb58a'], 16, 16, .4); if (inp) P.fish = null;
    P.step -= sp * dt; if (P.step < 0) { P.step = 26; const c = isWater(t) ? ['#d8fbf4', '#8fe0dc'] : t === T.MUD ? ['#5a3b26', '#3d2718'] : t === T.SNOW ? ['#fff', '#d5e8f2'] : [T.SAND, T.RED, T.DIRT, T.SALT].includes(t) ? ['#e9cf94', '#d8a86a'] : null; if (c) puff(P.x, P.y, isWater(t) ? 5 : 3, c, 24, 22, .4); if (isWater(t) && !P.mount || t === T.MUD) sfx('splash'); else if (!P.mount) foot(t); }
  }
  if (P.mount === 'boat') { P.walk = 0; if (!P.hop) rowing(dt, x, y); }
  if (P.swim) { S.st -= P.sw > 0 ? 0 : dt * (P.moving ? 9 : 4) * (pw('swim') ? .6 : 3.4); if (S.st <= 0) { S.st = 0; P.dr = (P.dr || 0) + dt; if (P.dr > .8) { P.dr = 0; P.inv = 0; hurtP(maxHp() * .07, P.x, P.y); } } } else if (!P.sprint) S.st = Math.min(100, S.st + dt * 24);
  S.mp = Math.min(maxMp(), S.mp + dt * (1.6 + S.lvl * .12)); if (!foes.some(e => e.agro) && !boss && !P.dead) S.hp = Math.min(maxHp(), S.hp + dt * 1.6);
  if (P.pd > 0) P.pd -= dt; if (P.edge > 0) P.edge -= dt; if (P.buf) { P.buf[1] -= dt; const [k, q] = P.buf; if (!(cds[k] > 0)) { P.buf = null; cast(k); } else if (q < 0) P.buf = null; } if (!atkHeld) P.mineH = 0; else if (!P.chg && (!dun || dun.mine) && target()) P.mineH = 1; blocking(dt); const ch = charge(dt); ambience(dt);
  if (atkHeld && !ch && !P.blk && !(cds.slash > 0) && !(heldTool() || {}).tool?.startsWith('rod')) cast('slash');
  homeTick(dt); if (dun && dun.sub) { dun.t += dt; if (dun.tick) dun.tick(dt); return; } if (dun && dun.mine) return; if (dun) return updDungeon(dt);
  explored[Math.floor(P.y / 128) * EW + Math.floor(P.x / 128)] || reveal(); border(dt);
  if (P.mount !== 'ziz') for (const L of LANDMARKS) if (!S.disc.includes(L.k) && Math.hypot(L.x - P.x, L.y - 10 - P.y) < 135) { S.disc.push(L.k); if (coop.on) coop.ev({t: 'ds', k: L.k}); UI.banner(L.n, L.f, true); sfx('find'); addXp(30 + S.lvl * 8); if (LMAB[L.k] && !S.ab.includes(LMAB[L.k])) setTimeout(() => UI.toast('נפתח מתכון בשולחן העבודה: ' + ITEMS['sc_' + LMAB[L.k]].n), 3400); sideTick('disc'); const q = MAIN[S.quest]; if (q.lm === L.k) nextQuest(); save(); }
  if (!boss && !P.dead) for (const k of BKEYS) { const q = MAIN.findIndex(m => m.boss === k); if (!S.boss.includes(k) && dist(P, {x: BOSSPOS[k][0], y: BOSSPOS[k][1]}) < 150) { if (S.quest < q) { if (now - (P.warn || -99) > 12) { P.warn = now; UI.toast(gdWarn(k)); } } else startBoss(k); } }
}
function reveal() { const X = Math.floor(P.x / 128), Y = Math.floor(P.y / 128); for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y < 14 && X + x >= 0 && X + x < EW && Y + y >= 0 && Y + y < EH) explored[(Y + y) * EW + X + x] = 1; UI.fog = true; }
function shot(e, a, sp, col, r = 5, d = e.d) { shots.push({k: 'orb', foe: 1, x: e.x, y: e.y - (e.boss ? 30 : 14), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r, d, c: col, t: 3, arw: (FOES[e.k] || {}).bowm}); }
function updFoe(e, dt, P = coop.near(e)) { // P: whichever player is closest
  const D = FOES[e.k]; e.an += dt; if (e.fl > 0) e.fl -= dt; if (e.frz > 0) { e.frz -= dt; return; } if (e.sq > 0) e.sq -= dt; const m = {fly: D.fly, beach: 1};
  if (Math.abs(e.kx) + Math.abs(e.ky) > 4) { move(e, e.kx * dt, e.ky * dt, 8, m); e.kx *= 1 - 7 * dt; e.ky *= 1 - 7 * dt; }
  if (foeSpecial(e, dt, P)) return; if (e.stn > 0) { e.stn -= dt; return; } const d = dist(e, P), ux = (P.x - e.x) / (d || 1), uy = (P.y - e.y) / (d || 1); e.t -= dt; if (e.cd > 0) e.cd -= dt;
  if (e.st === 'idle') { if ((d < 135 || e.agro) && !P.dead) { e.st = 'chase'; if (!e.agro) { e.al = now; sfx('clink'); } e.agro = 1; e.cd = Math.max(e.cd, .45); } else { if (e.t < 0) { e.t = rnd(1, 2.6); const a = rnd(0, 6.28), s = Math.random() < .5; e.dx = s ? Math.cos(a) : 0; e.dy = s ? Math.sin(a) : 0; } const X0 = e.x, Y0 = e.y; move(e, e.dx * D.sp * .4 * dt, e.dy * D.sp * .4 * dt, 8, m); if (Math.abs(e.dx) > .12) e.flip = e.dx < 0; e.mt = Math.hypot(e.x - X0, e.y - Y0) > D.sp * dt * .06 ? .12 : (e.mt || 0) - dt; e.mv = (e.dx || e.dy) && e.mt > 0; } }
  else if (e.st === 'chase') {
    if (Math.abs(P.x - e.x) > 7) e.flip = ux < 0; e.mv = 1; if (P.dead || d > 300) { e.st = 'idle'; e.agro = 0; e.t = 1; return; }
    let sx = ux, sy = uy; if (!D.shot && d < e.r + 14) { const k = d < e.r + 8 ? -.5 : 0; sx = ux * k; sy = uy * k; } if (D.shot && d < 70) { sx = -ux * .7; sy = -uy * .7; } else if (D.shot && d < 100) { sx = -uy * .6; sy = ux * .6; } if (D.fly) { sx += Math.cos(e.an * 4) * .6; sy += Math.sin(e.an * 4) * .6; }
    const wait = !D.big && !D.shot && attackers(e) >= 2; if (wait && d < 78) { const s = e.id % 2 ? 1 : -1, k = d < 56 ? -.7 : .1; sx = -uy * s * .75 + ux * k; sy = ux * s * .75 + uy * k; }
    for (const o of foes) if (o !== e) { const q = dist(o, e); if (q < 24 && q > 0) { sx += (e.x - o.x) / q * .7; sy += (e.y - o.y) / q * .7; } }
    const kv = 1 - Math.exp(-dt * 10), X0 = e.x, Y0 = e.y; e.vx = (e.vx || 0) + (sx - (e.vx || 0)) * kv; e.vy = (e.vy || 0) + (sy - (e.vy || 0)) * kv; sx = e.vx; sy = e.vy; // turns are eased, so nobody trembles in place
    if (Math.hypot(sx, sy) > .08 && !move(e, sx * D.sp * dt, sy * D.sp * dt, 8, m)) { move(e, -uy * D.sp * dt, ux * D.sp * dt, 8, m); }
    e.mt = Math.hypot(e.x - X0, e.y - Y0) > D.sp * dt * .12 ? .12 : (e.mt || 0) - dt; e.mv = e.mt > 0; // feet move only when the body does
    if (D.big && e.cd <= 0 && (e.ring = (e.ring || 0) + dt) > 4.5) { e.ring = 0; const n = 10 + (e.hp < e.max / 2 ? 6 : 0); for (let i = 0; i < n; i++) shot(e, i / n * 6.283, 92, '#ffb35a', 5, e.d * .7); sfx('ice'); cam.shake = 5; }
    if (d < D.rng && e.cd <= 0 && !wait) { e.st = 'wind'; e.t = D.shot ? .55 : D.lunge ? .5 : .42; e.ax = ux; e.ay = uy; }
  } else if (e.st === 'wind') { if (e.t < 0) { e.st = 'strike'; e.t = D.lunge ? .3 : .22; e.did = 0; if (D.shot && !D.ring) { const a = Math.atan2(P.y - 14 - (e.y - 14), P.x - e.x); shot(e, a, 130, D.shot); if (e.l > 5) { shot(e, a - .3, 130, D.shot); shot(e, a + .3, 130, D.shot); } } } }
  else if (e.st === 'strike') { if (D.lunge) move(e, e.ax * 250 * dt, e.ay * 250 * dt, 8, m); else if (!D.shot && d > e.r + 7) move(e, e.ax * 60 * dt, e.ay * 60 * dt, 8, m); if (!D.shot && !e.did && d < e.r + 16) { e.did = 1; if (P.me) { const h0 = S.hp; hurtP(e.d, e.x, e.y); if (S.hp < h0) { if (D.slow || D.chill) P.slow = D.chill ? 2 : 1.6; if (D.steal) stole(e); } } } if (e.t < 0) { e.st = 'chase'; e.cd = rnd(.9, 1.7); } }
}
function updAnimal(a, dt) {
  const D = ANIM[a.k]; a.an = (a.an || 0) + dt; a.t -= dt; const d = dist(a, P), m = {land: 1};
  if (a.pet) return updPet(a, dt, d);
  const fast = Math.hypot(moveV.x, moveV.y) > .1 && (P.dash > 0 || P.mount || P.atkT > 0);
  if (!a.fed && a.k !== 'turtle' && d < 90 && fast) { a.t = 1.2; a.run = 1; a.dx = (a.x - P.x) / d; a.dy = (a.y - P.y) / d; }
  if (a.t < 0) { a.run = 0; a.t = rnd(1.2, 4); const s = Math.random() < .45, g = rnd(0, 6.28); a.dx = s ? Math.cos(g) : 0; a.dy = s ? Math.sin(g) * .7 : 0; }
  a.mv = !!(a.dx || a.dy); if (a.mv) { const X0 = a.x, Y0 = a.y, v = D[1] * (a.run ? 1.9 : .5) * dt; move(a, a.dx * v, a.dy * v, 6, m); if (Math.abs(a.dx) > .12) a.flip = a.dx < 0; a.jm = Math.hypot(a.x - X0, a.y - Y0) < v * .15 ? (a.jm || 0) + dt : 0; if (a.jm > .1) { a.mv = false; if (a.jm > .25) { a.jm = 0; a.t = Math.min(a.t, 0); } } }
}
function update(dt) {
  farmTick(dt);
  now += dt; if (!coop.guest) { S.time += dt / 420; if (S.time >= 1) { S.time -= 1; S.day++; } } seasonTick(); updPlayer(dt); spawner(dt); lifeTick(dt); craftTick(dt); villTick(dt); crewTick(dt); fightTick(dt); placeTick(dt);
  const wd = worldDt(dt); coop.tick(dt); for (const e of foes) if (!e.pup) updFoe(e, wd); foes = foes.filter(e => !e.dead); if (boss && !boss.pup) updBoss(boss, wd); for (const a of animals) updAnimal(a, dt);
  for (const s of shots) {
    const q = s.foe ? wd : dt; s.t -= q; s.x += s.vx * q; s.y += s.vy * q;
    if (s.foe) { if (dun && (isCliff(tileAt(s.x, s.y + 10)) || dunBlock(s.x, s.y + 12, 2, {fly: 1}))) { s.t = 0; puff(s.x, s.y, 4, s.c, 30, 10, .3); } else if (Math.hypot(s.x - P.x, s.y - (P.y - 12)) < s.r + 7) { hurtP(s.d, s.x, s.y); s.t = 0; puff(s.x, s.y, 6, s.c, 40, 10, .3); } }
    else if (s.k === 'arrow') { if (isCliff(tileAt(s.x, s.y + 10)) || dun && dunBlock(s.x, s.y + 12, 2, {fly: 1})) { s.t = 0; puff(s.x, s.y, 4, '#d8b98a', 30, 10, .3); } if (!s.ghost) for (const e of targets()) if (s.t > 0 && Math.hypot(e.x - s.x, e.y - e.hh - s.y) < e.r + 5) { s.t = 0; hurtFoe(e, s.d, s.vx / 340, s.vy / 340, 70, s.d > atk() * 1.4); if (s.ak && !e.dead) { arrowFx(e, s.ak); if (e.pup) coop.ev({t: 'afx', id: e.id, k: s.ak}); } } }
    else if (s.k === 'wave') { if (Math.random() < .7) puff(s.x, s.y, 1, ['#bff4ff', '#4aa8e0'], 26, 20, .4); if (!s.gh) for (const e of targets()) if (!s.hit.has(e) && Math.hypot(e.x - s.x, e.y - e.hh - (s.y - 10)) < s.r + e.r) { s.hit.add(e); hurtFoe(e, s.d, s.vx / 190, s.vy / 190, 230); } }
    else if (s.k === 'storm') { s.tick -= dt; let b = null, bd = 230; for (const e of targets()) { const q = dist(e, s); if (q < bd) { bd = q; b = e; } if (q < 80 && !e.boss && !s.gh) { e.x += (s.x - e.x) * 1.6 * dt; e.y += (s.y - e.y) * 1.6 * dt; } } if (b) { const l = bd || 1; s.vx += ((b.x - s.x) / l * 105 - s.vx) * 3 * dt; s.vy += ((b.y - s.y) / l * 105 - s.vy) * 3 * dt; } if (s.tick < 0) { s.tick = .3; for (const e of targets()) if (dist(e, s) < s.r + e.r && !s.gh) hurtFoe(e, s.d, 0, 0, 0); } puff(s.x + rnd(-16, 16), s.y, 1, ['#e9cf94', '#c08a4a'], 50, 60, .6); }
  } shots = shots.filter(s => s.t > 0);
  updPools(wd); for (const z of zones) { z.t -= z.own ? dt : wd; if (z.t <= 0 && !z.done) { z.done = 1; if (z.own) { fx.push({k: 'spike', x: z.x, y: z.y + 6, t: .6, T: .6}); cam.shake = 3; puff(z.x, z.y, 7, ['#8a5a34', '#c79a5e'], 60, 60); for (const e of targets()) if (Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.r) { hurtFoe(e, z.d, 0, 0, 0, true); if (!e.boss) e.frz = Math.max(e.frz, .8); } } else { puff(z.x, z.y, 16, [z.c, CREAM], 90, 60, .5); if (Math.hypot(P.x - z.x, (P.y - z.y) * 1.3) < z.r && z.d > 0 && !(z.slow && (P.slow = Math.max(P.slow, 1.3)) < 0)) hurtP(z.d, z.x, z.y); } } } zones = zones.filter(z => !z.done);
  for (const p of parts) { p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; } parts = parts.filter(p => p.t > 0);
  for (const t of texts) t.t += dt; texts = texts.filter(t => t.t < .8);
  for (const f of fx) { if (f.k === 'orb') updOrb(f, dt); f.t -= dt; if (f.vx) { f.x += f.vx * dt; f.y += f.vy * dt; } } fx = fx.filter(f => f.t > 0);
  for (const o of drops) { o.t += dt; if (o.z > 0 || o.vz > 0) { o.z += o.vz * dt; o.vz -= 320 * dt; if (o.z < 0) { o.z = 0; o.vz = 0; } } const d = dist(o, P); if (o.t > .35 && d < 86) { const v = (130 + (86 - d) * 3) * dt / (d || 1); o.x += (P.x - o.x) * v; o.y += (P.y - o.y) * v; } if (o.t > .35 && d < 14 && !P.dead && claimDrop(o)) { o.got = 1; if (o.d && ITEMS[o.k].dur) { if (give(o.k, 1, o.d, o.e)) o.got = 0; UI.hot(); } else gain(o.k, o.n); } } drops = drops.filter(o => !o.got && o.t < 180);
  for (const o of nearObjs) if (o.shake > 0) o.shake -= dt; if (cam.shake > 0) cam.shake -= dt * 22;
  weather.t -= dt; if (weather.t < 0) { const la = latOf(P.y); weather.k = weather.k === 'clear' ? (la > 31.6 ? (Math.random() < [.45, .05, .5, .95][SEASON] ? 'rain' : 'clear') : Math.random() < [.4, .85, .5, .15][SEASON] ? 'sand' : 'clear') : 'clear'; weather.t = weather.k === 'clear' ? rnd(60, 120) : rnd(25, 45); } weather.p += ((weather.k !== 'clear' ? 1 : 0) - weather.p) * dt * .6;
  if (weather.k !== 'clear') weather.last = weather.k;
}

// ---- draw ----
let caust, light; const lit = [];
const NFR = {};
function drawPlaced(i, p) {
  const x = i % MW * TS + 8, y = Math.floor(i / MW) * TS + 15; if (CROP[p.k]) return drawCrop(p, x, y); if (p.k === 'tree') return spr('o_sapling', x, y);
  if (drawFurn(p, x, y)) return; if (p.k === 'rug') return spr('o_rug', x, y + 18); const wl = /^wall|^window|^door/.test(p.k); if (!wl && p.k !== 'fence') shadow(x, y - 1, PWIDE[p.k] || (p.k === 'bench' ? 17 : 10)); if (p.k === 'chest') return spr(p.op ? 'store_' + chestF(p.op, 1) : p.cl ? 'store_' + chestF(p.cl, 0) : 'store', x, y); spr(p.k === 'door' ? (p.o ? 'o_door_o' : 'o_door') : PSPR[p.k] || 'o_' + p.k, x, y, {a: wl ? wallFade(x, y) : null}); if (p.k === 'torch' || p.k === 'fire' || p.k === 'furnace') if (Math.random() < .12) puff(x, y - (p.k === 'furnace' ? 30 : p.k === 'torch' ? 30 : 16), 1, p.k === 'furnace' ? ['#9a94a8', '#c4c0c8'] : ['#ffb03a', '#ff6a2a'], 8, 50, .7);
  if (PLIGHT[p.k]) lit.push([x, y - 16, PLIGHT[p.k] + Math.sin(now * 7 + x) * 2]);
}
function drawWorld() {
  frameNo++; let by; const sh = cam.shake > 0 ? Math.round(rnd(-cam.shake, cam.shake) * .5) : 0, bx = boss ? clamp((boss.x - P.x) * .5, -VW * .28, VW * .28) : P.sprint ? P.vx * 40 : 0; by = boss ? clamp((boss.y - (boss.k === 'sharav' ? 150 : 70) - P.y) * .5, -VH * .3, VH * .28) : P.sprint ? P.vy * 26 : 0;
  if (boss && !dun) by = Math.max(Math.min(by, boss.y - (boss.k === 'sharav' ? 196 : 104) - VH * .27 - (P.y - 14 - VH / 2)), 72 - VH / 2);
  cam.ox = (cam.ox || 0) + (bx - (cam.ox || 0)) * .06; cam.oy = (cam.oy || 0) + (by - (cam.oy || 0)) * .06;
  const sbx = dun && dun.sub, dx0 = sbx ? (SX0 - 2) * TS : dun ? dun.ox * TS : 0, dx1 = sbx ? (SX0 + dun.W + (dun.sub === 'cave' ? 11 : 2)) * TS : dun ? (dun.ox + (dun.mine ? MW0 + 9 : 80)) * TS : MW * TS, tx = dx1 - dx0 < VW ? (dx0 + dx1 - VW) / 2 : clamp(P.x - VW / 2 + cam.ox + (cam.bx || 0) + (cam.rx || 0), dx0, dx1 - VW), ty = sbx ? (VH > (dun.H + 4) * TS ? (SY0 + dun.H / 2) * TS - VH / 2 : clamp(P.y - 14 - VH / 2 + cam.oy, (SY0 - 2) * TS, (SY0 + dun.H + 5) * TS - VH)) : dun && dun.mine ? (VH > (MT - MY) * TS ? (MY + MT) / 2 * TS - VH / 2 : clamp(P.y - 14 - VH / 2 + cam.oy, MY * TS, MT * TS - VH)) : dun ? (VH > DH * TS ? DCY * TS - VH / 2 : clamp(P.y - 14 - VH / 2 + cam.oy, MH * TS, (MH + DH) * TS - VH)) : clamp(P.y - 14 - VH / 2 + cam.oy + (cam.by || 0) - (cam.fy || 0), 0, MH * TS - VH); cam.x = Math.round(P.x) + Math.round(tx - P.x) + sh; cam.y = Math.round(P.y) + Math.round(ty - P.y) + sh; gatherObjs(); lit.length = 0;
  // animated water below the chunks
  const wx = Math.round(Math.sin(now * .5) * 5 + now * 3), wy = Math.round(Math.cos(now * .4) * 4 + now * 2); 
  for (let y = -64 - ((cam.y + wy) % 64 + 64) % 64; y < VH; y += 64) for (let x = -64 - ((cam.x + wx) % 64 + 64) % 64; x < VW; x += 64) G2.drawImage(caust, x, y);
  for (let y = Math.floor(cam.y / CH); y * CH < cam.y + VH; y++) for (let x = Math.floor(cam.x / CH); x * CH < cam.x + VW; x++) if (x >= 0 && y >= 0) G2.drawImage(getChunk(x, y).img, x * CH - cam.x, y * CH - cam.y);
  if (dun) { const low = dun.sub || dun.mine, a = Math.round((low ? MY : MH) * TS - cam.y), b = Math.round((low ? MT : MH + DH) * TS - cam.y); G2.fillStyle = '#12101c'; if (a > 0) G2.fillRect(0, 0, VW, a); if (b < VH) G2.fillRect(0, b, VW, VH - b); } // on a tall screen the land above must not peek in
  if (dun && dun.floor) dun.floor(); if (!dun) drawBloom(); // water sparkles
  if (!dun) drawWake(frame.d || 1 / 60); G2.fillStyle = '#eafffb'; for (let i = 0; i < 40; i++) { const s = Math.floor(now * 1.5 + i * .37), x = Math.floor(cam.x / 40) * 40 + h2(i, s, 1) * (VW + 40), y = Math.floor(cam.y / 40) * 40 + h2(i, s, 2) * (VH + 40); if (isWater(tileAt(x, y)) && isWater(tileAt(x, y - 10))) G2.fillRect(Math.round(x - cam.x), Math.round(y - cam.y), 3, 1); }
  // ground telegraphs
  drawPools(); for (const z of zones) if (!z.own) { const k = clamp(1 - z.t / .8, 0, 1), X = Math.round(z.x - cam.x), Y = Math.round(z.y - cam.y); pEll(X, Y, z.r, z.r * .75, 'rgba(230,60,40,.28)'); pEll(X, Y, z.r * k, z.r * .75 * k, 'rgba(255,90,50,.5)'); }
  const L = [], add = (y, f) => L.push({y, f}), vis = (x, y, w, h) => x + w > cam.x && x - w < cam.x + VW && y > cam.y - 8 && y - h < cam.y + VH;
  if (sbx) dun.draw(add, vis); else if (dun && dun.mine) drawMine(add, vis); else if (dun) drawDungeon(add, vis); else drawBorder(add);
  for (const l of LANDMARKS) {
    if (dun) break; 
    if (vis(l.sx, l.sy, 30, 60)) { add(l.sy, () => { shadow(l.sx, l.sy - 2, 17); spr('shrine', l.sx, l.sy); if (S.disc.includes(l.k)) { G2.fillStyle = TEAL; for (let i = 0; i < 4; i++) { const p = (now * .5 + i / 4) % 1; G2.globalAlpha = 1 - p; G2.fillRect(Math.round(l.sx - cam.x + Math.sin(now * 2 + i * 2) * 11), Math.round(l.sy - cam.y - 10 - p * 44), 2, 2); } G2.globalAlpha = 1; } }); lit.push([l.sx, l.sy - 20, 58]); }
    if (vis(l.fx, l.fy, 40, 60)) { const fx0 = l.fx, fy = l.fy; add(fy, () => { spr('fire', fx0, fy); if (Math.random() < .2) puff(fx0, fy - 18, 1, ['#ffb03a', '#ff6a2a'], 8, 60, .6); }); lit.push([fx0, fy - 10, 74]); }
  }
  if (!dun) for (const D of GATES) if (vis(D.ex, D.ey, 40, 70)) { add(D.ey - 4, () => { spr(D.mine ? 'mine_ent' : 'd_enter', D.ex, D.ey); if (S.dun[D.i] && S.dun[D.i].b) star(D.ex, D.ey - 70); }); lit.push([D.ex, D.ey - 26, 46]); }
  for (const n of NPCS) if (!dun && !n.in && vis(n.x, n.y, 60, 70)) { if (n.roam) add(n.y - 1, () => { shadow(n.x + 40, n.y - 2, 24); spr(Math.floor(now * .5) % 4 ? 'camel_idle' : 'camel_graze', n.x + 40, n.y - 1); }); else if (n.shop) add(n.y - 8, () => { shadow(n.x - 60, n.y - 10, 36); spr(n.k === 'merchant' ? 'stall2' : 'stall', n.x - 60, n.y - 6); }); add(n.y, () => { shadow(n.x, n.y - 1, 13); { const NF = NFR[n.k] ??= [0, 1, 2, 3, 4, 5, 6, 7].filter(i => ATLAS[n.k + i]).length, c = (now * 7 + n.x * 3) % 34; const f = Math.min(NF - 1, c < 8 ? Math.floor(c) : 0); sprB(n.wk ? n.k + '_k' + Math.floor((n.ws || 0) / 3.4) % 8 : n.k + Math.max(0, f), n.x, n.y, {flip: n.wk ? n.wf : Math.abs(P.x - n.x) > 10 && dist(n, P) < 120 && P.x < n.x}, n.wk ? 0 : breath(n.x * .01)); } const q = MAIN[S.quest], sd = n.side && (S.side[n.side] === undefined || S.side[n.side] >= SIDE[n.side].n); if (q.at && (qTarget() || [])[0] === n.x || sd) bang(n.x, n.y - 72, q.at && (qTarget() || [])[0] === n.x ? GOLD : TEAL); }); }
  for (const o of nearObjs) if (vis(o.x, o.y, 70, 140)) add(o.y, () => { const tr = TREES[o.k], sk = o.shake > 0 ? Math.round(Math.sin(o.shake * 60) * 2) : 0, s = tr ? 0 : sk; if (o.r) shadow(o.x, o.y - 2, o.r + 5); const k = o.k === 'chest' && (o.open || S.chests.includes(o.id)) ? (o.open = 1, o.op ? 'chest_' + chestF(o.op, 1) : 'chest_o') : o.k; const fl0 = o.k === 'anemone' || o.k === 'mustard'; if (fl0 && (SEASON === 1 || SEASON === 2) && o.id % 3) return spr('shrub', o.x, o.y, {a: .8}); const hq = ATLAS[vkey(o)], hide = ATLAS[k][3] > 50 && (o.y > P.y && o.y - hq[3] < P.y - 30 && Math.abs(o.x - P.x) < hq[2] / 2 + 4 || boss && !boss.calm && o.y > boss.y && o.y - hq[3] < boss.y - 10 && Math.abs(o.x - boss.x) < hq[2] / 2 + 34); const sw = TREES[k] || k === 'reeds' || k === 'bush' ? Math.round(Math.sin(now * (weather.k === 'clear' ? 1.1 : 2.6) + o.x * .02 + o.y * .013) * (weather.k === 'clear' ? .8 : 1.6)) + (tr ? -sk * (o.side || 1) : 0) : 0; sprB(k.startsWith('chest') ? k : vkey(o), o.x + s, o.y, {flip: o.flip && !k.startsWith('chest'), a: hide ? .5 : null, m: AT.s && SEASN[k] ? 's' : 'n'}, 0, sw, k === 'palm' ? .5 : .42); if (o.dmg) drawDamage(o, s); });
  for (let j = Math.floor(cam.y / TS) - 1; j <= (cam.y + VH) / TS + 2; j++) for (let i = Math.floor(cam.x / TS) - 1; i <= (cam.x + VW) / TS + 1; i++) { const p = placed.size && pAt(i, j); if (p) add(p.k === 'rug' ? j * TS - 40 : j * TS + 13, () => drawPlaced(j * MW + i, p)); }
  if (!dun) { drawDeco(add); drawScenes(add); }
  for (const o of stumps) if (vis(o.x, o.y, 20, 20)) add(o.y - 6, () => drawStump(o));
  for (const c of camels) if (vis(c.x, c.y, 50, 70)) add(c.y, () => { shadow(c.x, c.y - 1, 24); spr(Math.floor(now * .5 + c.x) % 4 ? 'camel_idle' : 'camel_graze', c.x, c.y, {flip: c.flip}); });
  for (const b of boats) if (vis(b.x, b.y, 60, 60)) add(b.y, () => { const [n, f] = boatSpr(b.d ?? 2); spr(n, b.x + (b.sh > 0 ? Math.round(Math.sin(b.sh * 60) * 2) : 0), b.y + Math.round(Math.sin(now * 2 + b.x)), {flip: f}); });
  for (const a of animals) if (!(a.pet && P.mount === 'boat') && vis(a.x, a.y, 50, 70)) add(a.y, () => { if (a.pet) return drawPet(a); const F = Math.floor((a.an || 0) * (bird0(a) ? (a.run ? 13 : 7) : a.run ? 20 : 11)), bird = a.k === 'hoopoe'; let n, up = 0; if (a.mv) { if (bird && (a.run || a.pet)) { n = 'fly' + F % 2; up = 14; } else n = 'w' + F % (bird ? 2 : 8); if (bird && !up && F % 2) up = 1; } else n = !a.pet && (a.an * .22 + a.x) % 2 > 1.1 ? 'graze' : 'idle'; shadow(a.x, a.y - 1, ATLAS[a.k + '_w0'][2] * .36); sprB(a.k + '_' + n, a.x, a.y - up, {flip: a.flip, sink: !up && isWater(tileAt(a.x, a.y)) ? tileAt(a.x, a.y) ? 5 : 12 : 0}, a.mv ? 0 : breath(a.x * .01)); if (a.pet && a.hrt > 0) heart(a.x, a.y - ATLAS[a.k + '_idle'][3] - 7 - up); });
  for (const e of foes) if (vis(e.x, e.y, 40, 60)) add(e.y, () => drawFoe(e));
  if (boss) add(boss.y, () => drawBoss(boss));
  for (const o of drops) add(o.y, () => { shadow(o.x, o.y, 6); spr('m_' + o.k, o.x, o.y - o.z - (Math.sin(now * 5 + o.x) > 0 ? 1 : 0)); });
  for (const s of shots) add(s.y + 4, () => { if (s.sp && ATLAS[s.sp]) { shadow(s.x, s.y + 14, 6); spr(s.sp, s.x, s.y + (ATLAS[s.sp][3] >> 1), {flip: s.vx < 0}); lit.push([s.x, s.y, 26]); } else if (s.k === 'orb' && !s.arw) { const X = Math.round(s.x - cam.x), Y = Math.round(s.y - cam.y); pEll(X, Y, s.r + 1, s.r + 1, INK); pEll(X, Y, s.r, s.r, s.c); G2.fillStyle = '#fff'; G2.fillRect(X - 2, Y - 2, 2, 2); lit.push([s.x, s.y, 26]); } else if (s.k === 'arrow' || s.arw) { const L0 = Math.hypot(s.vx, s.vy), ux = s.vx / L0, uy = s.vy / L0, X = s.x - cam.x, Y = s.y - cam.y; if (s.ak) { const q = {arrowf: ['#ffb03a', '#ff6a2a'], arrowi: ['#bfe6ff', '#8fd8ff'], arrowp: ['#b6f04a', '#6ea82a']}[s.ak]; if (Math.random() < .7) puff(s.x, s.y, 1, q, 14, 10, .35); if (s.ak === 'arrowf') lit.push([s.x, s.y, 30]); } for (const [c, w] of [[INK, 1], ['#c99a5e', 0]]) for (let i = -8; i <= 5; i++) { G2.fillStyle = !w && i > 2 ? '#e8eef2' : !w && i < -5 ? '#fff3d6' : c; G2.fillRect(Math.round(X + ux * i) - w, Math.round(Y + uy * i) - w, 1 + w * 2, 1 + w * 2); } } else if (s.k === 'wave') { spr('i_wave', s.x, s.y + 6, {flip: s.vx < 0, a: Math.min(1, s.t * 4)}); lit.push([s.x, s.y, 30]); } else { spr('dust_w' + (Math.floor(now * 12) % 4), s.x, s.y + 10, {flip: Math.floor(now * 9) % 2, a: Math.min(1, s.t)}); } });
  for (const f of fx) if (f.k === 'spike') add(f.y, () => { const q = f.t > .5 ? .5 : f.t < .15 ? .5 : 0; spr('i_spike', f.x, f.y + 2, {sink: q ? 12 : 0}); });
  if (!dun) { drawCrit(add); drawStory(add, vis); drawVill(add, vis); } drawBombs(add); coop.draw(add, vis); add(P.y + (P.pass ? .4 : 0), drawPlayer); if (P.fish) add(P.y + 1, drawFishing); L.sort((a, b) => a.y - b.y); for (const o of L) o.f(); lit.push([P.x, P.y - 14, hasAm('helmet') ? 168 : hasAm('amulet2') ? 124 : 82]);
  for (const f of fx) drawFx(f); drawMotes(frame.d || 1 / 60);
  for (const p of parts) { G2.fillStyle = p.c; G2.fillRect(Math.round(p.x - cam.x), Math.round(p.y - cam.y), p.s, p.s); }
  drawSky(); drawScene();
  for (const t of texts) num(t.s, t.x, t.y - Math.round(t.t * 26), t.col, t.big);
  { const h = held(), c = h && !paused && !P.dead && ITEMS[h.k].put ? cursor() : null; if (c) { const x = c.tx * TS - cam.x, y = c.ty * TS - cam.y; G2.fillStyle = 'rgba(255,243,214,.85)'; for (const [a, b, w, q] of [[0, 0, 5, 1], [0, 0, 1, 5], [11, 0, 5, 1], [15, 0, 1, 5], [0, 15, 5, 1], [0, 11, 1, 5], [11, 15, 5, 1], [15, 11, 1, 5]]) G2.fillRect(x + a, y + b, w, q); } }
  if (brk) { const X = Math.round(brk.x - cam.x), Y = Math.round(brk.y - cam.y) - 16, k = brk.p / brk.need; G2.fillStyle = INK; G2.fillRect(X - 11, Y - 1, 22, 5); G2.fillStyle = '#5a4a3a'; G2.fillRect(X - 10, Y, 20, 3); G2.fillStyle = GOLD; G2.fillRect(X - 10, Y, Math.round(20 * k), 3); G2.fillStyle = 'rgba(27,18,34,.75)'; for (let i = 0; i < k * 9; i++) { const a = h2(i, 1, 9) * 6.28, d = 2 + h2(i, 2, 9) * 6; G2.fillRect(Math.round(X + Math.cos(a) * d), Math.round(Y + 16 + Math.sin(a) * d), 2, 1); } }
  drawArrow(); drawSel();
}
const HEART = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
function heart(x, y) { G2.fillStyle = '#ff5d6c'; HEART.forEach((r, j) => { for (let i = 0; i < 7; i++) if (r[i] === '1') G2.fillRect(Math.round(x - cam.x) - 3 + i, Math.round(y - cam.y) + j, 1, 1); }); }
function star(x, y) { const X = Math.round(x - cam.x), Y = Math.round(y - cam.y); G2.fillStyle = GOLD; G2.fillRect(X - 2, Y, 5, 1); G2.fillRect(X, Y - 2, 1, 5); }
function bang(x, y, c) { const X = Math.round(x - cam.x), Y = Math.round(y - cam.y) - 3 + (Math.sin(now * 5) > 0 ? 1 : 0), R = [[-3, 0, 6, 5], [-2, 5, 4, 4], [-2, 12, 4, 3]]; G2.fillStyle = INK; for (const [a, b, w, h] of R) G2.fillRect(X + a - 1, Y + b - 1, w + 2, h + 2); G2.fillStyle = c; for (const [a, b, w, h] of R) G2.fillRect(X + a, Y + b, w, h); G2.fillStyle = '#fff6dc'; G2.fillRect(X - 2, Y + 1, 2, 3); }
function pEll(x, y, rx, ry, c) { G2.fillStyle = c; ry = Math.round(ry); if (ry < 1) return; for (let j = -ry; j < ry; j++) { const q = Math.round(rx * Math.sqrt(1 - ((j + .5) / ry) ** 2)); G2.fillRect(x - q, y + j, q * 2, 1); } }
const FW = {}, bird0 = a => a.k === 'hoopoe';
function foeAct(e) { if (e.ps !== e.st) { e.ps = e.st; e.sa = now; } const w = e.st === 'wind'; if (!ATLAS[e.k + '_a0']) return w ? 'wind' : 'atk'; const q = now - e.sa; return 'a' + (w ? Math.min(4, Math.floor(q / .1)) : Math.min(7, 5 + Math.floor(q / .07))); }
const FACE4 = {}; // the ones that are drawn from the front, the side and the back
function foeView(e) { if (FACE4[e.k] ??= ATLAS[e.k + '_s_w0'] ? 1 : 2, FACE4[e.k] === 2) return ''; const act = e.st === 'wind' || e.st === 'strike', T = coop.near(e); let x, y; if (act && (e.ax || e.ay) && !e.pup) { x = e.ax; y = e.ay; } else if (act || e.agro && Math.hypot(T.x - e.x, T.y - e.y) < 110) { x = T.x - e.x; y = T.y - e.y; } else { x = e.x - (e.ox ?? e.x); y = e.y - (e.oy ?? e.y); } if (e.ox == null || Math.hypot(e.x - e.ox, e.y - e.oy) > 5) { e.ox = e.x; e.oy = e.y; } if (Math.hypot(x, y) < .8) return e.v4 || '_s'; const side = e.v4 === '_e' ? Math.abs(x) > Math.abs(y) * .75 : Math.abs(x) > Math.abs(y) * 1.2; if (side) e.flip = x < 0; return e.v4 = side ? '_e' : y < 0 ? '_n' : '_s'; }
function foeLean(e) { // the body goes back before a blow and forward with it
  if (e.st !== 'wind' && e.st !== 'strike' || FOES[e.k].big && e.k !== 'chief') return [0, 0]; const q = now - (e.sa ?? now), x = e.ax ?? (e.flip ? -1 : 1), y = e.ay ?? 0, k = e.st === 'wind' ? -4 * Math.min(1, q / .3) : FOES[e.k].shot ? -2 : 6 * Math.max(0, 1 - q / .22); return [Math.round(x * k), Math.round(y * k * .7)]; }
function drawFoe(e) {
  if (e.und > 0) { if (Math.random() < .5) puff(e.x + rnd(-8, 8), e.y, 1, ['#e9cf94', '#c79a5e'], 20, 40, .4); G2.fillStyle = 'rgba(120,80,40,.5)'; for (let i = -9; i <= 9; i += 3) G2.fillRect(Math.round(e.x - cam.x) + i, Math.round(e.y - cam.y) - 3 + Math.round(Math.sin(now * 20 + i) * 1.5), 3, 4); return; }
  const D = FOES[e.k], nw = FW[e.k] ??= [0, 1, 2, 3, 4, 5, 6, 7].filter(i => ATLAS[e.k + '_w' + i]).length, f = e.shl > 0 ? 'a4' : e.st === 'wind' || e.st === 'strike' ? foeAct(e) : 'w' + (e.mv ? Math.floor(e.an * 11) % nw : 0), fly = e.k === 'bat' || e.k === 'dbat' || !!D.up, born = e.born ? clamp((now - e.born) / .4, 0, 1) : 1, up = fly ? Math.round((D.up || 12) + Math.sin(e.an * 6) * (D.up < 8 ? 2 : 4)) : 0, sh = e.st === 'wind' ? Math.round(rnd(-1, 1)) : 0, t = tileAt(e.x, e.y); shadow(e.x, e.y - 1, D.big ? 26 : fly ? 9 : ATLAS[e.k + '_w0'][2] * .4);
  const fv = foeView(e), lg = foeLean(e); sprB(e.k + fv + '_' + f, e.x + sh + lg[0], e.y - up + lg[1], {flip: fv === '_s' || fv === '_n' ? false : e.flip, sink: born < 1 ? Math.round((1 - born) * e.h) : t === 1 && !fly ? 6 : 0, m: e.fl > 0 ? 'w' : e.frz > 0 ? 'i' : e.st === 'wind' && e.t < .16 ? 'r' : 'n'}, e.mv || fly || e.st === 'wind' ? 0 : e.sq > 0 ? 2 : breath(e.id * .3)); if (e.al && now - e.al < .6) bang(e.x, e.y - e.h - 20, '#ff6a55');
  if (e.hp < e.max && !D.big) { const X = Math.round(e.x - cam.x) - 12, Y = Math.round(e.y - cam.y) - e.h - 7; G2.fillStyle = INK; G2.fillRect(X - 1, Y - 1, 26, 5); G2.fillStyle = '#5a2a34'; G2.fillRect(X, Y, 24, 3); G2.fillStyle = '#ff6a55'; G2.fillRect(X, Y, Math.ceil(24 * e.hp / e.max), 3); }
}
function drawFx(f) {
  if (f.k === 'dead') { const a = ATLAS[f.n] || ATLAS[f.n.replace('wind', 'w0')]; if (!a) return; const q = 1 - f.t / f.T, h = Math.max(2, Math.round(a[3] * (1 - q * q * .85))), w = Math.round(a[2] * (1 + q * .3)); G2.globalAlpha = q < .25 ? 1 : 1 - q * .8; const S9 = atSrc(q < .25 ? 'w' : 'n', f.flip, f.flip ? AT.W - a[0] - a[2] : a[0], a[1], a[2], a[3]); G2.drawImage(S9[0], S9[1], S9[2], a[2], a[3], Math.round(f.x - cam.x - w / 2), Math.round(f.y - cam.y - h), w, h); G2.globalAlpha = 1; return; }
  if (f.k === 'orb') { const X = Math.round(f.x - cam.x), Y = Math.round(f.y - cam.y), b = Math.floor(now * 8 + f.s) % 2; G2.fillStyle = INK; G2.fillRect(X - 2, Y - 3, 5, 7); G2.fillRect(X - 3, Y - 2, 7, 5); G2.fillStyle = b ? '#d9ffb0' : '#8fd14a'; G2.fillRect(X - 2, Y - 1, 5, 3); G2.fillRect(X - 1, Y - 2, 3, 5); G2.fillStyle = '#fff'; G2.fillRect(X - 1, Y - 1, 1, 1); return; }
  if (f.k === 'fall') return drawFall(f); if (f.k === 'shards') return drawShards(f); if (f.k === 'ringo') return drawRing(f); if (f.k === 'jump') return drawJump(f);
  if (f.k === 'arc') { const k = 1 - f.t / f.T, X = (f.o || P).x - cam.x, Y = (f.o || P).y - 14 - cam.y; for (let i = 0; i < 26; i++) { const q = i / 26, a = f.a + f.s * (-1.35 + 2.7 * q); if (q > k * 1.6 || q < k * 1.6 - .75) continue; const w = f.big ? 11 : 7; for (let r = f.R - w * Math.sin(q * 3.14); r < f.R; r += 2) { G2.fillStyle = r > f.R - 3 ? '#fff' : f.big ? GOLD : '#ffe3a8'; G2.fillRect(Math.round(X + Math.cos(a) * r), Math.round(Y + Math.sin(a) * r * .85), 2, 2); } } }
  if (f.k === 'ice') spr('i_ice', f.x, f.y + 8, {a: Math.min(1, f.t * 4)});
  if (f.k === 'bolt') { let x = Math.round(f.x - cam.x), y = Math.round(f.y - cam.y), i = 0; const s = Math.floor(f.t * 20); lit.push([f.x, f.y, 90]); while (y > -10) { const nx = x + Math.round((h2(i, s, f.s | 0) - .5) * 22), ny = y - 14; for (let j = 0; j <= 14; j++) { const X = Math.round(x + (nx - x) * j / 14); G2.fillStyle = '#7fd4ff'; G2.fillRect(X - 2, y - j, 5, 1); G2.fillStyle = '#fff'; G2.fillRect(X - 1, y - j, 3, 1); } x = nx; y = ny; i++; } }
  if (f.k === 'flash') { G2.fillStyle = 'rgba(230,245,255,.2)'; G2.fillRect(0, 0, VW, VH); }
  if (f.k === 'catch') { const k = 1 - f.t / f.T, X = f.x + (P.x - f.x) * k, Y = f.y + (P.y - 24 - f.y) * k - Math.sin(k * 3.14) * 34, a = ATLAS[f.i]; G2.drawImage(AT.n, a[0], a[1], a[2], a[3], Math.round(X - cam.x - a[2] / 2), Math.round(Y - cam.y - a[3] / 2), a[2], a[3]); }
  if (f.k === 'heart') heart(f.x, f.y - (1.2 - f.t) * 18);
}
// the colour of the hour: lilac before sunrise, pink, gold, plain day, a long golden hour, a red evening that turns violet. And a breath of the season
const SKYC = [[0, 0, 0, 0, 0], [.17, 96, 84, 190, 0], [.21, 120, 96, 200, .42], [.245, 255, 128, 150, .55], [.29, 255, 206, 120, .42], [.37, 255, 220, 150, 0], [.58, 255, 200, 90, 0], [.66, 255, 184, 66, .46], [.72, 255, 118, 44, .62], [.765, 214, 72, 110, .55], [.81, 110, 60, 170, .4], [.86, 60, 50, 140, 0], [1.01, 0, 0, 0, 0]], SKYS = [[150, 235, 150, .1], [255, 214, 110, .15], [255, 150, 60, .17], [120, 165, 255, .2]];
function skyTint(t, w) { let i = 0; while (i < SKYC.length - 2 && t >= SKYC[i + 1][0]) i++; const A = SKYC[i], B = SKYC[i + 1], q = clamp((t - A[0]) / (B[0] - A[0]), 0, 1), m = j => A[j] + (B[j] - A[j]) * q, a = m(4) * (1 - w * .6), s = SKYS[SEASON], d = s[3] * clamp(1 - m(4) * 1.6, 0, 1) * (isNight() ? .4 : 1); if (a < .02 && d < .02) return; const o = G2.globalCompositeOperation; G2.globalCompositeOperation = 'soft-light'; if (a >= .02) { G2.fillStyle = `rgba(${m(1) | 0},${m(2) | 0},${m(3) | 0},${a.toFixed(3)})`; G2.fillRect(0, 0, VW, VH); } if (d >= .02) { G2.fillStyle = `rgba(${s[0]},${s[1]},${s[2]},${d.toFixed(3)})`; G2.fillRect(0, 0, VW, VH); } G2.globalCompositeOperation = o; }
function drawSky() {
  if (dun) { if (dun.over) dun.over(); drawDark(P.nv > 0 ? .35 : dun.dark ?? .74); G2.save(); if (dun.room) { G2.beginPath(); G2.rect(Math.round(SX0 * TS - cam.x), Math.round(SY0 * TS - cam.y), 256, 256); G2.clip(); } G2.globalCompositeOperation = 'lighter'; G2.globalAlpha = .17; for (const [x, y, r] of lit) if (r > 80 && r < 90) { const R = Math.round(r / 2) * 2; G2.drawImage(lampC(R, 1), Math.round(x - cam.x) - R, Math.round(y - cam.y) - R); } G2.globalAlpha = 1; G2.restore(); return; }
  const lat = latOf(P.y), w = weather.p, n = now; const snow = S.time !== null && tileAt(P.x, P.y) === T.SNOW || Math.hypot((lonOf(P.x) - 35.84) * .85, lat - 33.4) < .12;
  if (snow) { G2.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { const x = ((h2(i, 1) * VW + Math.sin(n + i) * 8 - cam.x * .9 + n * 12) % VW + VW) % VW, y = ((h2(i, 2) * 999 + n * (24 + i % 20) - cam.y * .9) % VH + VH) % VH; G2.fillRect(x | 0, y | 0, i % 4 ? 1 : 2, i % 4 ? 1 : 2); } }
  else if (w > .05 && weather.last === 'rain') { G2.fillStyle = `rgba(34,48,84,${.22 * w})`; G2.fillRect(0, 0, VW, VH); G2.fillStyle = 'rgba(200,228,255,.7)'; for (let i = 0; i < 130 * w; i++) { const x = ((h2(i, 1) * VW - n * 90 - cam.x) % VW + VW) % VW, y = ((h2(i, 2) * 999 + n * 380 - cam.y) % VH + VH) % VH; G2.fillRect(x | 0, y | 0, 1, 5); G2.fillRect((x | 0) - 1, (y | 0) + 5, 1, 3); } }
  else if (w > .05 && weather.last === 'sand') { G2.fillStyle = `rgba(214,140,66,${.3 * w})`; G2.fillRect(0, 0, VW, VH); for (let i = 0; i < 170 * w; i++) { G2.fillStyle = i % 3 ? '#f0cd8c' : '#c98a4a'; const x = ((h2(i, 1) * VW + n * (260 + i % 90) - cam.x) % VW + VW) % VW, y = ((h2(i, 2) * 999 + Math.sin(n * 2 + i) * 14 + n * 20 - cam.y) % VH + VH) % VH; G2.fillRect(x | 0, y | 0, 3 + i % 5, 1); } }
  const t = S.time, dk = t < .17 ? 1 : t < .25 ? 1 - (t - .17) / .08 : t < .72 ? 0 : t < .82 ? (t - .72) / .1 : 1;
  const dusk = Math.max(0, 1 - Math.abs(t - .74) / .06), dawn = Math.max(0, 1 - Math.abs(t - .235) / .045); skyTint(t, w); if (dusk + dawn > .02) { G2.fillStyle = `rgba(255,120,50,${.09 * Math.max(dusk, dawn)})`; G2.fillRect(0, 0, VW, VH); }
  if (dk > .02) drawDark(.68 * dk * (P.nv > 0 ? .3 : 1));
}
const lampQ = {}; function lampC(r, warm) { return lampQ[r + (warm ? 'w' : '')] ??= (() => { // a pool of light that fades out softly, made once for each size
  const c = document.createElement('canvas'); c.width = c.height = r * 2; const g = c.getContext('2d'), im = g.createImageData(r * 2, r * 2), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) { const d = Math.hypot(x + .5 - r, y + .5 - r) / r; if (d >= 1) continue; const k = Math.min(1, (1 - d) * 1.45), v = k * k * (3 - 2 * k) * 18; if (warm) { im.data[(y * r * 2 + x) * 4] = 255; im.data[(y * r * 2 + x) * 4 + 1] = 140; im.data[(y * r * 2 + x) * 4 + 2] = 50; } im.data[(y * r * 2 + x) * 4 + 3] = Math.min(255, Math.floor(v + (B[(y & 3) * 4 + (x & 3)] + .5) / 16) / 18 * 246); } g.putImageData(im, 0, 0); return c; })(); }
function drawDark(al0) {
  {
    if (!light || light.width !== VW || light.height !== VH) { light = document.createElement('canvas'); light.width = VW; light.height = VH; } const g = light.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, VW, VH); g.fillStyle = `rgba(18,16,${dun ? 34 : 58},${al0})`; const n = now; g.fillRect(0, 0, VW, VH); g.globalCompositeOperation = 'destination-out';
    for (const [x, y, r] of lit) { const R = Math.max(8, Math.round((r + Math.sin(now * 6 + x) * .9) / 2) * 2); g.drawImage(lampC(R), Math.round(x - cam.x) - R, Math.round(y - cam.y) - R); }
    G2.drawImage(light, 0, 0);
  }
}
function drawArrow() {
  const q = S.pin || qTarget(); if (!q || !q.length || boss || dun) return; const x = q[0] - P.x, y = q[1] - P.y, d = Math.hypot(x, y); if (d < 90) return; const a = Math.atan2(y, x), b = Math.sin(now * 5) > 0 ? 1 : 0, R = 40 + b, X = P.x - cam.x + Math.cos(a) * R, Y = P.y - 14 - cam.y + Math.sin(a) * R * .85;
  for (const [c, o] of [[INK, 1], [GOLD, 0]]) { G2.fillStyle = c; for (let i = 0; i < 9; i++) { const w = (8 - i) * .6 + o; for (let j = -w; j <= w; j++) G2.fillRect(Math.round(X + Math.cos(a) * i - Math.sin(a) * j), Math.round(Y + Math.sin(a) * i + Math.cos(a) * j), 1 + o, 1 + o); } }
}

// ---- loop ----
let CAMD = 1; try { CAMD = +(localStorage.getItem('sharav-cam') ?? 1); } catch (e) {} // 0 near, 1 normal, 2 far
// whole-pixel zoom; when rounding would hide the step between two camera settings, go half a step down
function camScale(m) { let s = Math.max(1, Math.round(m / 262)); for (let i = 1; i <= CAMD; i++) { const n = Math.max(1, Math.round(m / [0, 325, 440][i])); s = Math.max(1, n < s ? n : s - .5); } return s; }
function resize() { const d = devicePixelRatio || 1, W = Math.max(1, Math.round(innerWidth * d)), H = Math.max(1, Math.round(innerHeight * d)); SC = zoomScale(Math.min(W, H)); VW = Math.ceil(W / SC); VH = Math.ceil(H / SC); cv.width = VW; cv.height = VH; cv.style.width = VW * SC / d + 'px'; cv.style.height = VH * SC / d + 'px'; G2.imageSmoothingEnabled = false; viewSetup(); if (P) { drawWorld(); viewBlit(); } }
addEventListener('resize', resize);
let last = 0, uiT = 0, saveT = 0;
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - last) / 1000 || 0, dt = evenDt(clamp(raw, 0, .04)); last = t; frame.d = dt; const f0 = performance.now(); document.body.classList.toggle('play', running && !paused && !dlg); document.body.classList.toggle('bossing', !!boss && !boss.calm || !!dun && foes.some(e => e.dunBoss && e.agro && !e.dead && dist(e, P) < 380) || !!dun && dun.sub === 'cart' || typeof KQ !== 'undefined' && !!KQ); document.body.classList.toggle('grab', !!cur); if (!running) return; music(); if (FU && panel === 'bag') { if (paused && !coop.on) stationTick(dt); UI.live(); } if (paused && !coop.on) return; let dg = dt; if (hitS > 0) { hitS -= dt; dg = dt * .15; } if (slowT > 0) slowT -= dt; if (!OPT.shake) cam.shake = 0; uiFeel(dt); storyTick(dt);
  update(dg); drawWorld(); viewBlit(); uiT -= dt; if (uiT < 0) { uiT = .1; UI.refresh(); } saveT += dt; if (saveT > 15) { saveT = 0; const w = S.wid; (window.requestIdleCallback || setTimeout)(() => { if (running && S.wid === w && P && !P.dead) save(); }); } spare(raw, performance.now() - f0);
}
