// The south is wide. After the bear, with the first really long way ahead, somebody waits by the road with a camel, wherever she is.
let AMR = null, amT = 6;
const amOn = () => !S.whistle && S.quest >= MAIN.findIndex(q => q.boss === 'crabking') && !(coop.on && coop.guest);
function amGone() { if (!AMR) return; const i = NPCS.indexOf(AMR.n); if (i >= 0) NPCS.splice(i, 1); AMR = null; }
function amTick(dt) {
  if (!amOn()) return amGone(); if (!running || !P || dun || P.dead || boss || film || scene) return;
  if (AMR) { const d = dist(AMR.n, P); if (d > 1100) { amGone(); amT = 8; } else if (d < 170 && !AMR.b && !talking()) { AMR.b = 1; bubble(AMR.n, 'סיירת! פה!', 3); } return; }
  if ((amT -= dt) > 0) return; amT = 2; if (P.mount || P.swim || foes.some(e => e.agro && dist(e, P) < 260)) return;
  const L = gdOn() && gdPath(); if (!L) return; let p = null; for (const q of L) if (Math.hypot(q[0] - P.x, q[1] - P.y) > VW / 2 + 90) { p = q; break; } if (!p || LANDMARKS.some(l => Math.hypot(l.x - p[0], l.y - p[1]) < 260)) return;
  const s = spotNear(p[0] + 26, p[1]), c = s && spotNear(s[0] + 44, s[1] + 4); if (!s || !c || Math.hypot(s[0] - p[0], s[1] - p[1]) > 90 || Math.hypot(c[0] - s[0], c[1] - s[1]) > 90) return; AMR = {n: {k: 'boy', at: 'beersheva', n: 'סלמאן, האחיין של סאלם', x: s[0], y: s[1], ride: 1}, c: {x: c[0], y: c[1], flip: true}}; NPCS.push(AMR.n);
}
{ const t0 = talkStory; talkStory = function (n, say) {
    if (!n.ride) return t0(n, say);
    say(['את נגה? סוף סוף. אני יושב פה מהבוקר.', 'אני סלמאן, האחיין של סאלם מבאר שבע. מספרים אצלנו שאת מרגיעה את השומרים, אחד אחרי השני, והולכת הכול ברגל.', '@כן.', 'הוא אמר שהוא לא מוכן לשמוע על זה יותר. אז הנה, קוראים לה זית. היא נושכת רק מי שמחביא תמרים.', '@יש לי תמרים בתיק.', 'אז תגידי לה את זה מראש.', 'וזאת המשרוקית שלה. את שורקת, והיא באה. לפעמים היא באה גם בלי.'], () => {
      if (!AMR) return; S.whistle = true; S.amir = 1; camels.push(AMR.c); const a = AMR.n; AMR.c = null; sfx('find'); UI.toast('קיבלת גמל! עולים עליו עם ' + kl('KeyF') + '. כדי לקרוא לו: להחזיק ' + kl('Backquote') + ' ולבחור אותו'); bubble(a, 'ביי, זית. תתנהגי יפה', 3.4); save(); setTimeout(() => { if (AMR && AMR.n === a) amGone(); }, 9000); }); return true; }; }
{ const p0 = placeTick; placeTick = function (dt) { p0(dt); if (AMR && !AMR.c) return; amTick(dt); };
  const d0 = drawVill; drawVill = function (add, vis) { d0(add, vis); if (!AMR || dun) return; const c = AMR.c, n = AMR.n; if (c && vis(c.x, c.y, 50, 70)) add(c.y, () => { shadow(c.x, c.y - 1, 24); spr(Math.floor(now * .5 + c.x) % 4 ? 'camel_idle' : 'camel_graze', c.x, c.y, {flip: c.flip}); }); if (c && vis(n.x, n.y, 30, 70)) add(n.y + .1, () => bang(n.x, n.y - 60, GOLD)); };
  const s0 = start; start = function (d) { amGone(); amT = 6; s0(d); }; }
// Salem himself, when she comes to him with the camel already
{ const q = SIDE.scorp, d0 = q.done, g0 = q.give; Object.defineProperty(q, 'done', {get: () => S.amir ? [d0[0], 'איך זית? אל תגידי לי. נשכה מישהו.', '@רק פעם אחת.', 'אז היא מתגעגעת. קחי, זה בשביל הדרך.'] : d0}); q.give = () => { if (!S.amir) return g0(); gain('coin', 260); gain('date', 12); gain('p_speed', 2); }; }
