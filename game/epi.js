// After the end: the five who were in the tunnel with Tamar. She walks along, they are found one by one, and everybody goes in once more and comes out.
// S.e5 = {s: step, b: what she has already said on the way}. s: -1 not now, 0-3 whom to visit next, 4 everyone at the gate, 5 done
const E5 = [
  {k: 'potter', n: 'דורית', at: 'akko', w: 'בעכו', aft: ['אני סוגרת פה בעוד יומיים. לכו, אני אגיע.']},
  {k: 'vguard', n: 'עומרי', at: 'gamla', w: 'ליד גמלא, ברמת הגולן', aft: ['אמרתי שאני צריך לחשוב. אני חושב.']},
  {k: 'herbal', n: 'נעמה', at: 'jerusalem', w: 'בירושלים', aft: ['אני אורזת. שמן כבר יש לי.']},
  {k: 'shepherd', n: 'ראמי', at: 'lachish', w: 'ליד לכיש, בשפלה', aft: ['אני רק מחכה שהשכן יבוא לקחת את הכבשים.']},
  {k: 'miner', n: 'שמוליק', at: 'nikra', w: 'ליד המכרה, בראש הנקרה', aft: []}];
const e5S = () => S.e5 ? S.e5.s : null, e5On = () => !!S.e5 && S.e5.s >= 0 && S.e5.s < 5 && !(coop.on && coop.guest), e5Back = () => (S.song || S.end === 'heal') && !(coop.on && coop.guest);
let E5N = [], TF = null;
function e5Spot(i) { const g = [MINE.ex, MINE.ey]; if (S.e5.s === 4) return spotNear(g[0] + [-84, -46, 44, 84, -6][i], g[1] + [44, 70, 72, 40, 92][i]); if (S.e5.s === 5) return spotNear(LM.nikra.x + [-96, -40, 30, 96, 150][i], LM.nikra.y + [150, 178, 182, 158, 120][i]); const l = LM[E5[i].at]; return spotNear(l.x + 150, l.y + 120); }
function e5Place() { // who stands where at this stage
  for (const n of E5N) { const i = NPCS.indexOf(n); if (i >= 0) NPCS.splice(i, 1); } E5N = []; tamarHome(); if (!S.e5 || S.e5.s < 0 || coop.on && coop.guest) { TF = null; return; }
  for (let i = 0; i < 5; i++) { if (S.e5.s < 4 && i > S.e5.s) continue; const s = e5Spot(i); if (!s) continue; const n = {k: E5[i].k, at: S.e5.s > 3 ? 'nikra' : E5[i].at, n: E5[i].n, x: s[0], y: s[1], e5: i}; E5N.push(n); NPCS.push(n); }
  if (!e5On()) TF = null; }
{ const t0 = tamarHome; tamarHome = function () { t0(); if (e5On()) { const i = NPCS.indexOf(TAMAR); if (i >= 0) NPCS.splice(i, 1); } }; }
// [who speaks, the lines]. T: Tamar, a number: one of the five
function e5Talk(L, cb) { const go = i => { if (i >= L.length) return cb && cb(); const [w, l] = L[i]; UI.dialog(w === 'T' ? 'h_s_rest_0_0' : E5[w].k + 'P', w === 'T' ? 'תמר' : E5[w].n, l.slice(), () => go(i + 1)); }; go(0); }
function e5Step(s, title, sub) { S.e5.s = s; e5Place(); S.pin = null; UI.quest(true); save(); if (title) UI.banner(title, sub); }
const E5T = [
  () => [[0, ['הכדים נמכרו. תבואי מחר.']], ['T', ['דורית.']], [0, ['...לא.', 'תגידי לי משהו שרק את יודעת.']], ['T', ['בקומה 10 בכית, וביקשת שלא אספר. לא סיפרתי.']], [0, ['שבי. לא, אל תשבי. תני לי לראות אותך.', 'בבוקר שאלו אותנו איפה את. אמרתי שמצאת יציאה אחרת. זה לא היה נכון, ראיתי אותך יורדת.']], ['T', ['למה אמרת את זה?']], [0, ['כי אז אף אחד לא היה צריך לחזור פנימה.', 'חשבתי על זה כל יום.']], ['T', ['לא באתי בשביל זה. באתי לראות אותך.']], [0, ['עומרי ברמת הגולן, ליד גמלא. הוא יכעס עלייך. לכי בכל זאת.']]],
  () => [[1, ['ראיתי אתכן מרחוק. קיוויתי שתמשיכו הלאה.']], ['T', ['שלום, עומרי.']], [1, ['אמרת לי שזה ייקח שעה. הייתי בן שמונה עשרה, ואמרת לי שעה.']], ['T', ['כן.']], [1, ['דפקתי על השער הזה עד ששברתי את היד. תראי. היא לא נסגרת עד הסוף.']], ['T', ['אני מצטערת, עומרי.']], [1, ['לא עכשיו. שלוש שנים אני מתכונן לריב איתך, ואת באה ומצטערת.', '...נעמה בירושלים. תגידי לה שאני בסדר.']], ['T', ['אתה בסדר?']], [1, ['לא. אבל תגידי.']]],
  () => [[2, ['תמר?', 'רגע. תני לי להניח את הסל.']], ['T', ['עומרי אומר שהוא בסדר.']], [2, ['אז הוא לא.', 'אני נוסעת לראש הנקרה פעם בחודש. מישהו תלה פנס על שער המכרה, ואני ממלאת לו שמן.']], ['T', ['למה?']], [2, ['חשבתי שאם תצאי, כדאי שיהיה לך אור.', '@זה הפנס של שמוליק. הוא לא יודע מי ממלא אותו.', 'שמוליק? הוא אמר לי שהוא לא מתקרב לשם.']], ['T', ['תודה, נעמה.']], [2, ['ראמי בשפלה, ליד לכיש. הוא גר בחוץ, עם הכבשים. תגידו שלום מרחוק, הוא נבהל כשבאים אליו מאחור.']]],
  () => [[3, ['שלום, תמר.']], ['T', ['אתה לא מופתע.']], [3, ['ירד גשם. מי עוד היה מחזיר לו את האבן?', '@היא התחילה. אני רק סיימתי.']], ['T', ['איפה אתה ישן?']], [3, ['פה. אני לא נכנס לבתים. דלת נסגרת, ואני שומע את השער.']], ['T', ['מנחם שם לי אבן ליד כל דלת, שלא תיסגר.']], [3, ['זה עוזר?']], ['T', ['קצת.', 'אני רוצה לחזור לשם, ראמי. עם כולם. להיכנס ולצאת, וזהו.']], [3, ['והשער?', '@אני אעמוד בו. הוא לא ייסגר.', '...טוב. אני אקח איתי את דורית ואת האחרים. ניפגש שם.']]],
  () => [[4, ['דורית כתבה לי לבוא עם פנסים. הבאתי שישה.']], [1, ['אני רק עומד פה. לא אמרתי שאני נכנס.']], ['T', ['נכנסים עד המדרגות, ויוצאים. אני אלך אחרונה.']], [1, ['לא. את הולכת באמצע.']], [2, ['נגה, את באה?', '@אני נשארת פה. מישהי צריכה לספור.']]]];
FILMS.six = [['gate', 13, [.86, .52, 1.6], [.3, .55, 1.2], [[.8, 'שישה נכנסו.'], [4.2, 'מנחם עמד רחוק, ליד הסירות, ולא התקרב.'], [8.6, 'חזרתי לסלע שהתחבאתי מאחוריו אז, וספרתי.']], 'sea'], ['pegs', 9, [.55, .5, 1.05], [.3, .38, 1.4], [[.8, 'שישה יצאו.'], [4.4, 'את הפנסים תלינו במקום שלהם.']], 'quiet']];
function e5Meet(i) {
  if (i < 4) return e5Talk(E5T[i](), () => { gain('coin', 150); const q = E5[i + 1]; if (i < 3) e5Step(i + 1, 'ללכת אל ' + q.n, q.w); else e5Step(4, 'כולם ליד המכרה', 'לחזור עם תמר לראש הנקרה'); });
  e5Talk(E5T[4](), () => playFilm('six', () => e5Talk([[1, ['זה לקח פחות משעה.']], ['T', ['אני רעבה.', 'בואו, מנחם בטח בישל לכולם ומתבייש להגיד.']]], () => { gain('coin', 800); gain('crystal', 10); gain('frag', 3); sfx('level'); e5Step(5, 'חמישה פנסים', 'הסיירים חזרו לראש הנקרה'); }))); }
const E5L = [ // how they live afterwards
  [['אחותי שלחה לי את התנור שלי, בחלקים.', 'חסר חלק אחד. זה בטח בכוונה, שאבוא לבקר.'], ['סיפרתי להם שראיתי אותך יורדת. את כולם.', 'ראמי אמר שגם הוא ראה.']],
  [['אני נשאר רק עד סוף השבוע.'], ['רבנו אתמול, תמר ואני. סוף סוף.', 'שעתיים. עכשיו כואב לי הגרון.']],
  [['השבוע תורו של עומרי למלא את הפנסים. אני רק בודקת אחריו.'], ['שמוליק הביא לי שמן. הוא השאיר אותו ליד הדלת והלך.', 'אנחנו עוד לומדים לדבר.']],
  [['ישנתי בבית אתמול.', 'עם אבן ליד הדלת. אבל בבית.'], ['הכבשים אוהבות פה. יש מלח על העשב.']],
  [['אני כבר לא סופר.', '@לא סופר מה?', 'בדיוק.'], ['נתתי לילדים את הקסדה שלי. שלושה מהם כבר רבו עליה.']]];
{ const t0 = talkStory; talkStory = function (n, say) {
    if (n.e5 != null) { const s = S.e5.s, i = n.e5; if (s === 5) say(E5L[i][(S.day + i) % E5L[i].length]); else if (s === i && i < 4 || s === 4) e5Meet(s); else say(E5[i].aft); return true; }
    if (n.tam && e5Back() && (!S.e5 || S.e5.s < 0)) { const again = !!S.e5; say(again ? ['עוד רוצה לבוא איתי לעכו, אל דורית?'] : ['היו איתי שם חמישה. דורית, עומרי, נעמה, ראמי ושמוליק.', '@מנחם אמר שכולם עזבו.', 'אני רוצה לראות אותם. אחד אחד.', '@הם לא יודעים שיצאת.', 'אז צריך להגיד להם. דורית בעכו, אצל אחותה. תבואי איתי?'], () => UI.choice('תמר', 'היא כבר נעלה את הנעליים.', [['לצאת איתה לדרך', () => { S.e5 = {s: 0, b: 0}; TF = null; e5Step(0, 'ללכת עם תמר אל דורית', 'בעכו'); }], ['עוד לא. קודם יש לי דברים לסיים', () => { S.e5 = {s: -1, b: 0}; UI.quest(true); save(); }]])); return true; }
    if (n.tam && S.e5 && S.e5.s === 5) { say(pick([['ישנתי עם דלת סגורה.', '@כל הלילה?', 'עד שלוש. גם זה משהו.'], ['ראיתי אותך מתגלגלת. את מקפלת את הכתף.', '@ככה לימדת אותי.', 'אז לימדתי אותך לא נכון. בואי, אני אראה לך.'], ['עומרי אומר שהוא עוזב בסוף השבוע.', '@הוא אמר את זה גם בשבוע שעבר.', 'אני יודעת. אל תגידי לו כלום.']])); return true; }
    return t0(n, say); }; }
// ---- Tamar on the way ----
const E5B = [[() => isNight(), 'אפשר להדליק פנס? תודה'], [() => weather.k === 'rain' && weather.p > .3, 'תני לי רגע לעמוד בזה'], [() => P.sprint && P.moving, 'לאט. הרגליים שלי עוד לא רגילות'], [() => VILL.some(v => Math.hypot(v.x - P.x, v.y - P.y) < 260), 'אל תגידי להם מי אני, טוב?'], [() => isWater(tileAt(P.x + 60, P.y)) || isWater(tileAt(P.x - 60, P.y)), 'שכחתי כמה רעש הים עושה'], [() => S.e5.s === 1, 'עומרי היה הכי צעיר. אני שכנעתי אותו לבוא'], [() => S.e5.s === 2, 'הוא לא טועה, את יודעת. אמרתי שעה'], [() => S.e5.s === 3, 'כל חודש היא באה. ואני הייתי שם, למטה'], [() => S.e5.s === 4, 'אם אני עוצרת ליד השער, תני לי רגע']];
let tfB = 14; function e5Tick(dt) {
  if (!e5On()) { TF = null; return; } if (!running || P.dead) return; if (dun || P.mount || P.swim || boss || film || scene) { TF = null; return; }
  if (!TF) { const s = spotNear(P.x - (P.fx || (P.fy ? 0 : 1)) * 46 + (P.fy && !P.fx ? 40 : 0), P.y - P.fy * 20 + 4); if (!s) return; TF = {x: s[0], y: s[1], d: 0, mv: 0, ws: 0, sk: 0, a: 0}; }
  TF.a = Math.min(1, TF.a + dt * 3); const dx = P.x - TF.x, dy = P.y - TF.y, d = Math.hypot(dx, dy) || 1; if (d > 230 || TF.sk > 1.1) { TF = null; return; }
  if (d > (TF.mv ? 34 : 50)) { const v = Math.min(d > 90 ? 260 : 130, d * 3) * dt, x0 = TF.x, y0 = TF.y; move(TF, dx / d * v, dy / d * v, 5, {}); const m = Math.hypot(TF.x - x0, TF.y - y0); TF.ws += m; TF.sk = m < v * .3 ? TF.sk + dt : 0; TF.mv = 1; TF.d = d8of(dx, dy); } else { TF.mv = 0; TF.sk = 0; }
  if ((tfB -= dt) < 0) { tfB = rnd(16, 26); if (!dlg && !panel && !talking() && !foes.some(e => e.agro && dist(e, P) < 220)) { const i = E5B.findIndex(([f], i) => !(S.e5.b & 1 << i) && f()); if (i >= 0) { S.e5.b |= 1 << i; bubble(TF, E5B[i][1], 3.6); } } } }
{ const p0 = placeTick; placeTick = function (dt) { p0(dt); e5Tick(dt); };
  const d0 = drawVill; drawVill = function (add, vis) { d0(add, vis); if (TF && !dun) { const t = TF; add(t.y, () => { shadow(t.x, t.y - 1, 12); TINT = 2; const n = `h_s_${t.mv ? 'walk' : 'rest'}_${t.d}_${t.mv ? Math.floor(t.ws / 5) % 8 : 0}`; spr(ATLAS[n] ? n : 'h_s_rest_0_0', t.x, t.y + (t.mv ? 0 : breath(.4))); TINT = 0; }); if (isNight()) lit.push([t.x, t.y - 14, 60]); }
    if (!dun && e5On()) for (const n of E5N) if ((n.e5 === S.e5.s || S.e5.s === 4 && n.e5 === 4) && vis(n.x, n.y, 30, 70)) add(n.y + .1, () => bang(n.x, n.y - 54, GOLD)); if (!dun && S.e5 && S.e5.s === 4 && isNight()) for (const n of E5N) lit.push([n.x + 8, n.y - 14, 54]); };
  const s0 = start; start = function (d) { TF = null; tfB = 14; s0(d); e5Place(); }; }
// ---- the goal ----
const e5Goal = () => { if (!P || !e5Back() || S.quest < QEND) return null; if (!S.e5) return {t: 'תמר רוצה לבקש ממך משהו', at: [TAMAR.x, TAMAR.y], w: 'בראש הנקרה', y: 'היא מחכה לך ליד הבית.'}; const s = S.e5.s; if (s < 0 || s > 4) return null; const n = E5N.find(n => n.e5 === s) || E5N[E5N.length - 1]; return n ? {t: s === 4 ? 'לפגוש את כולם ליד המכרה' : 'ללכת עם תמר אל ' + E5[s].n, at: [n.x, n.y], w: E5[s].w, y: s === 4 ? 'להיכנס ולצאת, וזהו. הפעם מישהי שומרת על השער.' : 'תמר רוצה לראות את מי שהיו איתה במכרה באותו לילה.'} : null; };
{ const q = MAIN[QEND], a0 = q.at, t0 = Object.getOwnPropertyDescriptor(q, 't'); q.at = () => { const g = e5Goal(); return g ? g.at : a0(); }; Object.defineProperty(q, 't', {configurable: true, get: () => { const g = e5Goal(); return g ? g.t : t0.get ? t0.get() : t0.value; }}); }
