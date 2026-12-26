let LITE = 0; // 0 everything, 1 less grass, 2 also no cloud shadows
// Any key can be moved: a pressed key is translated to the game's own key before anything else hears it.
const KBASE = [['KeyW', 'ללכת למעלה'], ['KeyS', 'ללכת למטה'], ['KeyD', 'ללכת ימינה'], ['KeyA', 'ללכת שמאלה'], ['ControlLeft', 'לרוץ'], ['Space', 'גלגול'], ['ShiftLeft', 'לחסום'], ['KeyJ', 'להכות'], ['KeyH', 'מכה מיוחדת'], ['KeyF', 'לדבר ולפתוח'], ['KeyE', 'תיק'], ['KeyQ', 'לזרוק חפץ'], ['KeyR', 'לאכול מהר'], ['KeyT', 'לקרוא לגמל'], ['KeyZ', 'גל הים'], ['KeyX', 'שמן הזית'], ['KeyC', 'ברק החולה'], ['KeyV', 'שיני הסלע'], ['KeyG', 'נשימת החרמון'], ['KeyB', 'סופת החול'], ['KeyM', 'מפה'], ['KeyN', 'יומן'], ['KeyK', 'כישורים'], ['KeyL', 'ספר השדה'], ['KeyO', 'משחק עם חבר'], ['KeyY', 'לסמן מקום'], ['Enter', 'צ׳אט']];
let KMAP = {}, KREV = {}, keyWait = null; try { KMAP = JSON.parse(localStorage.getItem('sharav-keys')) || {}; } catch (e) {} // physical key -> game key
const keyRev = () => { KREV = {}; for (const p in KMAP) KREV[KMAP[p]] = p; }; keyRev();
const KN = {Space: 'רווח', ControlLeft: 'Ctrl', ControlRight: 'Ctrl ימני', ShiftLeft: 'Shift', ShiftRight: 'Shift ימני', AltLeft: 'Alt', Enter: 'Enter', Backquote: '`', Tab: 'Tab', CapsLock: 'Caps', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→'};
const kname = c => KN[c] || c.replace(/^Key|^Digit/, '').replace('Numpad', 'Num '), kl = c => kname(KREV[c] || c); // the label to show for a game key
function keySwap(act, phys) { const old = KREV[act] || act, had = KMAP[phys] || phys; if (old === phys) return; const put = (p, a) => { if (p === a) delete KMAP[p]; else KMAP[p] = a; }; put(phys, act); put(old, had); keyRev(); try { localStorage.setItem('sharav-keys', JSON.stringify(KMAP)); } catch (e) {} }
for (const t of ['keydown', 'keyup']) addEventListener(t, e => {
  if (keyWait) { e.preventDefault(); e.stopImmediatePropagation(); if (t === 'keydown' && !e.repeat) { const f = keyWait; keyWait = null; f(e.code); } return; }
  const c = KMAP[e.code]; if (c && !/INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) Object.defineProperty(e, 'code', {value: c});
}, true);
