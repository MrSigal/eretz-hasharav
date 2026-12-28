// People talk. What she did last comes back to her from two strangers by a fence, who do not know that she can hear.
const GOSN = [ // [when, what is said]
  [() => sbWon('sbziz') && !S.zzg, [['היה צל על השדה היום', 'ענן?', 'לענן אין רגליים']]],
  [() => S.zzg, [['ציפור גדולה עברה מעל הגג', 'כמה גדולה?', 'הכביסה עוד מסתובבת'], ['ראית מישהי תלויה על ציפור?', 'לא', 'גם אני אמרתי שלא'], ['הילד רוצה גם ציפור', 'קנית לו תרנגולת?', 'הוא ניסה לעלות עליה']]],
  [() => S.kd, [['הרוח היום נעימה', 'שקט, שלא תשמע'], ['סגרת את החלונות?', 'בשביל מה? כבר לא נושב', 'בכל זאת. מהרגל']]],
  [() => S.wlw, [['יש מים בבאר ליד באר שבע', 'בזאת?', 'בזאת', 'סבא שלך היה צריך לראות'], ['היו אומרים אצלנו "כמו הבאר ההיא"', 'על מה?', 'על כל דבר שלא נגמר', 'צריך למצוא משהו אחר']]],
  [() => (S.wld | 0) >= 5 && !S.wlw, [['מישהי ירדה לבאר שאין לה סוף', 'ועלתה?', 'עלתה. עם אבק עד האוזניים']]],
  [() => (S.mu || {}).boot, [['הייתי במוזיאון', 'ומה היה?', 'נעל', 'רק נעל?', 'עמדתי מולה רבע שעה']]],
  [() => muN() >= 8, [['לוקחים את הילדים למוזיאון', 'הם ישברו שם משהו', 'הכול שם כבר שבור'], ['היא כתבה "לא לגעת" על השלט', 'ונגעת?', 'רק קצת']]],
  [() => S.mun, [['יש שם חדש מעל הדלת של המוזיאון', 'מי בחר?', 'זאת עם הגלימה', 'יפה בחרה']]],
  [() => S.ct, [['שמעתם את הרעש מהמכרה?', 'כמו רעם', 'רעם לא צועק'], ['חסרה עגלה במכרה', 'איזו?', 'זאת בלי הבלם', 'מי ייקח כזאת?']]],
  [() => S.sg && S.sg.w, [['לא ישנו פה בלילה ההוא', 'גם אצלנו', 'אבל הבתים עומדים'], ['משהו גדול עמד אז ליד הבאר', 'ראית אותו?', 'הוא עמד עם הגב אלינו. שמר']]],
  [() => sbWon('sbmoth'), [['המדורה כבר לא כבה לבד', 'מה זה היה?', 'עש', 'עש אחד?', 'גדול']]],
  [() => sbWon('sbpress'), [['בית הבד הישן שקט', 'הוא היה שקט גם קודם', 'לא. קודם הוא חיכה']]],
  [() => sbWon('sbrahav'), [['הים שקט כבר שבוע', 'משהו ירד לישון שם', 'שיישן']]],
  [() => sbWon('sbnomad'), [['שומעים פעמונים מהחולות', 'שיירה?', 'אין שם דרך', 'אולי עכשיו יש']]],
  [() => S.lf && S.lf.h && Object.keys(S.lf.h).length, [['תפסו את הדג ההוא', 'איזה ההוא?', 'זה שאבא מספר עליו', 'אבא המציא אותו', 'אז היא תפסה משהו שאבא המציא']]],
  [() => (S.gst || []).length, [['שמעתי שגרים אצלה אנשים', 'מי?', 'מי שדפק בדלת', 'ככה פשוט?', 'היא פתחה']]],
  [() => (S.camps2 || S.cvx) && Object.keys(S.cvx || {}).length, [['יש אור במערה שם למעלה', 'מי הדליק?', 'אומרים שזה גדל שם']]]];
let gnL = '', gnT = 6;
{ const p0 = pickT; pickT = function () { if (Math.random() < .42) { const L = []; for (const [w, T] of GOSN) { let ok = 0; try { ok = w(); } catch (e) {} if (ok) L.push(...T); } const Q = L.filter(q => q[0] !== gnL && !lastT.includes(q[0])); if (Q.length) { const q = pick(Q); gnL = q[0]; lastT.push(q[0]); if (lastT.length > 16) lastT.shift(); return q; } } return p0(); };
  const t0 = placeTick; placeTick = function (dt) { t0(dt); if ((gnT -= dt) > 0) return; gnT = 6; if (dun || coop.guest || !evFree()) return; const H = S.gsh ??= {}; if (!H.mu && S.quest >= 15 && !S.muh) { H.mu = 1; return UI.toast('ליד מגידו פתחו מוזיאון. אומרים שעדיין אין בו כלום'); } if (!H.kd && kdOn() && S.zzg && !S.kd) { H.kd = 1; return UI.toast('מעל הנגב עומדת סופה שלא זזה. רק מהאוויר אפשר להגיע אליה'); } }; }
// ---- the newer places, on the map ----
{ const m0 = villMap; villMap = function (sx, sy, g, label, z) { m0(sx, sy, g, label, z); const put = (k, x, y, n, on, s) => { const a = ATLAS[k]; if (!a) return; const X = Math.round(sx(x / TS)), Y = Math.round(sy(y / TS)), q = s || 30 / Math.max(a[2], a[3]) * (z > 1 ? 1.35 : 1), w = Math.round(a[2] * q), h = Math.round(a[3] * q); if (X < -40 || Y < -40 || X > innerWidth + 40 || Y > innerHeight + 40) return; g.globalAlpha = on ? 1 : .5; g.fillStyle = 'rgba(42,22,13,.35)'; g.fillRect(X - (w >> 1), Y - 1, w, 3); g.imageSmoothingEnabled = q !== 1; g.drawImage(AT.n, a[0], a[1], a[2], a[3], X - (w >> 1), Y - h, w, h); g.imageSmoothingEnabled = false; g.globalAlpha = 1; if (z > .9) label(n, X, Y + 17, 18, '#6d3416', 'rgba(250,226,180,.8)'); };
    if (wlOpen() && WLP) put(S.wlw ? 'wl_wet' : 'wl_dry', WLP[0], WLP[1], 'הבאר', (S.wld | 0) < 20); if (muOn() && MUP) put('mu_house', MUP[0], MUP[1], 'המוזיאון', muN() < 20); if (kdOn() && S.zzg) put('kd_torn', ...kdPos(), 'הסופה', !S.kd);
    for (const k in SBK) { const o = SBK[k]; let ok = 0; try { ok = o.need(); } catch (e) {} if (ok && MV.show.boss) put('i_' + o.it.k, ...sbPos(k), sbWon(k) ? BOSS[k].n : 'אגדה', !sbWon(k), 1); } }; }
