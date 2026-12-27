// Back after a few days: what happened, the last thing found out, and where to go now, in her words.
const RCP = [ // from which quest on
  [0, () => ['תמר, אחותי, נעלמה לפני שלוש שנים.', 'יצאתי לחפש אותה.']],
  [3, () => ['תמר, אחותי, נעלמה לפני שלוש שנים.', 'יצאתי לחפש אותה, ואני בדרך לעכו.']],
  [12, () => ['סמי מעכו זוכר את תמר. היא קנתה אצלו חבל ונרות, והשאירה לי את המגפיים שלה.', 'אומרים שסבתא רחל בצפת יודעת יותר.']],
  [13, () => ['סבתא רחל סיפרה לי על אחד־עשר שומרים שמחזיקים את המים בארץ.', 'תמר שאלה אותה עליהם, שבוע לפני שנעלמה. אז אני הולכת אליהם, אחד אחד.']],
  [20, () => ['בצפון כל השומרים נרגעו, והמים חוזרים.', 'את הדפים של תמר עוד לא הצלחתי לקרוא. אולי ד״ר אלון יצליח.']],
  [21, () => ['ד״ר אלון קרא את הדפים של תמר. "חיכינו שיירדם, ולקחנו את האבן."', 'האיש עם הפנס מחכה לי מתחת לחומות.']],
  [22, () => ['האיש עם הפנס הוא מנחם. הוא זה שסגר את השער, וכל הכפר ידע.', 'תמר ירדה לבד להחזיר את האבן, אל דלת בקומה 25. היא תיפתח רק כשכל השומרים ייזכרו מי הם.', S.fg ? 'מנחם בא איתי. אני עוד לא מדברת איתו הרבה.' : 'הלכתי משם בלי לענות לו.']],
  [30, () => ['כל אחד־עשר הסימנים על הדלת מאירים.', 'נשאר רק לרדת לשם.']],
  [31, () => ['מצאתי את האבן. הקול של תמר בתוכה, והיא עוד שרה.', 'צריך להחזיר אותה לאיש שכולו אש. הוא היה פעם שומר הגשם.']],
  [32, () => S.end && S.end !== 'win' ? ['ירד גשם, ותמר חזרה הביתה.', 'השומרים מחכים לי שוב, הפעם למבחן.'] : ['הוא נפל, וירד גשם.', 'האבן כבר לא שרה. אני עוד מקשיבה לה לפעמים, בערב.']]];
const rcLines = () => { let L = RCP[0][1]; for (const [q, f] of RCP) if (S.quest >= q) L = f; return L(); };
const rcClue = () => { const K = Object.keys(CLUES).filter(k => (S.cl || {})[k] && k !== 'gate').sort((a, b) => S.cl[b] - S.cl[a]); return K.length && S.quest < 32 ? CLUES[K[0]][2] : ''; };
const rcHtml = () => `${rcLines().map(t => `<p>${t}</p>`).join('')}${rcClue() ? `<h3>הדבר האחרון שגיליתי</h3><p>${rcClue()}</p>` : ''}`;
UI.recap = function () { const w = gdWhere(), v = this.open('איפה היינו', `<div class="rcp">${rcHtml()}<h3>עכשיו</h3><p><b>${MAIN[S.quest].t}</b>${w ? `<br>${w}` : ''}</p>${gdWeak() ? `<p>${gdWeak()}</p>` : ''}</div><div class="act">${pbtn('rc1', 'להמשיך', 'gold')}</div>`); v.querySelector('.pan').classList.add('slim'); $('#rc1').onclick = () => this.close(); };
{ const st = document.createElement('style'); st.textContent = '.rcp p{margin:0 0 8px;font-size:22px;line-height:1.3}.rcp h3{margin:14px 0 4px}'; document.head.append(st); }
JPARTS.st.push([1, () => `<h3>בקצרה</h3><div class="rcp">${rcLines().map(t => `<p>${t}</p>`).join('')}</div>`]);
{ const s0 = save; save = function () { if (running && S) S.lt = Date.now(); return s0.apply(this, arguments); };
  const b0 = start; start = function (d) { const t = d && d.lt, old = t && Date.now() - t > 20 * 36e5; b0(d); if (S) S.lt = Date.now(); if (!old || coop.on || S.quest < 3) return; const id = S.wid, go = n => setTimeout(() => { if (!running || S.wid !== id || coop.on) return; if (panel || dlg || film || scene || P.dead) return n < 20 && go(n + 1); UI.recap(); }, 900); go(0); }; }
