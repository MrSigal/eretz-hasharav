// What else is waiting: one short list on the first page of the journal, so that nothing good is missed.
function tdList() { const L = [], add = (i, n, a, b, t) => L.push({i, n, a, b, t}), V = VILL.filter(v => v && v.i != null), fd = S.day % 3, fw = Object.values((S.fz || {}).w || {}).filter(Boolean).length;
  if (S.quest > QRUN) add('i_bread', 'חגים בכפרים', fw, 4, fd === 1 ? 'היום יש חג באחד הכפרים' : fd === 0 ? 'החג הבא מחר' : 'החג הבא בעונה הבאה');
  if (S.quest > QRUN) add('i_scarf', 'כפרים שאת אחת משלהם', V.filter(v => vlv(v.i) > 2).length, V.length, 'משימות מהלוח, מתנות ועזרה בזמן צרה');
  if (S.quest > 14) { const K = Object.keys(SBK); add('i_diary', 'אגדות', K.filter(sbWon).length, K.length, 'הרמזים בדף הספר'); }
  add('i_compass', 'אזורים שהכרת עד הסוף', [...rgAll()].filter(([r, q]) => rgN(r) === q.length).length, [...rgAll()].length, 'כל אזור כזה נותן 8 אנרגיה');
  if (S.quest > 14) add('i_seal', 'חותמות מהמבוכים', S.seals | 0, 8, 'בכל מבוך חידה, מארב ושליט');
  if (kdOn() && S.zzg) add('i_sb_whis', 'קדים, רוח המזרח', S.kd ? 1 : 0, 1, 'סופה שלא זזה, צפונית־מערבית למכתש רמון. מגיעים אליה רק מהאוויר');
  if (muOn()) add('i_oldcoin', muLab(), muN(), 20, 'ליד מגידו. להביא חפץ אחד מכל סוג');
  if (wlOpen()) add('i_bucket', 'הבאר שאין לה סוף', Math.min(20, S.wld | 0), 20, S.wld ? 'ליד באר שבע. עד איפה שמצאו מים' : 'ליד באר שבע יש באר, ומישהו השאיר בה חבל');
  if (S.end) { add('i_sword5', 'מבחני השומרים', elN(), 11, 'השומרים מחכים לך שוב, חזקים יותר'); const s = S.sg, n = s ? Math.max(0, (s.w || s.n ? 12 : 1) - (S.day - s.d)) : 0; L.push({i: 'i_moonst', n: 'הלילה הארוך', a: s && s.w ? 1 : 0, b: 1, t: n > 1 ? `עוד ${n} לילות` : 'אולי כבר הלילה'}); } return L; }
JPARTS.way.push([12, () => { if (S.quest <= QRUN) return ''; const L = tdList().sort((x, y) => (x.a >= x.b) - (y.a >= y.b)); return `<h3>מה עוד מחכה</h3><div class="rows two">${L.map(q => `<div class="row px ${q.a >= q.b ? 'un' : ''}"><div class="ic px">${ic(ATLAS[q.i] ? q.i : 'i_map', 1.2)}</div><div><b>${q.n}${q.b > 1 ? ` (${q.a}/${q.b})` : ''}</b><span>${q.a >= q.b ? 'הושלם' : q.t}</span></div></div>`).join('')}</div>`; }]);
{ const s0 = sleep; sleep = function (x, y) { if (FZ) return UI.toast('באמצע חג לא הולכים לישון'); if (SG) return UI.toast('הלילה לא ישנים'); s0(x, y); }; }
