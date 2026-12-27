let LITE = 0; // 0 everything, 1 less grass, 2 also no cloud shadows
// Any key can be moved: a pressed key is translated to the game's own key before anything else hears it.
const KBASE = [['KeyW', 'ללכת למעלה'], ['KeyS', 'ללכת למטה'], ['KeyD', 'ללכת ימינה'], ['KeyA', 'ללכת שמאלה'], ['ControlLeft', 'לרוץ'], ['Space', 'גלגול'], ['ShiftLeft', 'לחסום'], ['KeyH', 'מכה מיוחדת'], ['KeyF', 'לדבר ולפתוח'], ['KeyE', 'תיק ויצירה'], ['KeyQ', 'לזרוק חפץ'], ['KeyR', 'לאכול מהר'], ['Backquote', 'גלגל הכוחות'], ['KeyM', 'מפה'], ['KeyN', 'יומן'], ['Enter', 'צ׳אט']];
const KOLD = new Set(['KeyJ', 'KeyT', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyG', 'KeyB', 'KeyK', 'KeyL', 'KeyO', 'KeyY']); // these did something once. A key that was moved to one of them is itself again
let KMAP = {}, KREV = {}, keyWait = null; try { KMAP = JSON.parse(localStorage.getItem('sharav-keys')) || {}; for (const p in KMAP) if (KOLD.has(KMAP[p])) delete KMAP[p]; } catch (e) {} // physical key -> game key
const keyRev = () => { KREV = {}; for (const p in KMAP) KREV[KMAP[p]] = p; }; keyRev();
const KN = {Space: 'רווח', ControlLeft: 'Ctrl', ControlRight: 'Ctrl ימני', ShiftLeft: 'Shift', ShiftRight: 'Shift ימני', AltLeft: 'Alt', Enter: 'Enter', Backquote: '`', Tab: 'Tab', CapsLock: 'Caps', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→'};
const kname = c => KN[c] || c.replace(/^Key|^Digit/, '').replace('Numpad', 'Num '), kl = c => kname(KREV[c] || c); // the label to show for a game key
function keySwap(act, phys) { const old = KREV[act] || act, had = KMAP[phys] || (KOLD.has(phys) ? 'None' : phys); if (old === phys) return; const put = (p, a) => { if (p === a) delete KMAP[p]; else KMAP[p] = a; }; put(phys, act); put(old, had); keyRev(); try { localStorage.setItem('sharav-keys', JSON.stringify(KMAP)); } catch (e) {} }
for (const t of ['keydown', 'keyup']) addEventListener(t, e => {
  if (keyWait) { e.preventDefault(); e.stopImmediatePropagation(); if (t === 'keydown' && !e.repeat) { const f = keyWait; keyWait = null; f(e.code); } return; }
  const c = KMAP[e.code]; if (c && !/INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) Object.defineProperty(e, 'code', {value: c});
}, true);
