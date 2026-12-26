// Keeping an even pace: steady time steps, small jobs in the spare time of each frame, and a lighter picture when a computer can't keep up.
let dtAv = 1 / 60; const evenDt = d => { if (d <= 0 || d > .036) return d; dtAv += (d - dtAv) * .06; return Math.abs(d - dtAv) < .0045 ? dtAv : d; }; // timer noise no longer shows as shaking
let slowN = 0, okN = 0; const liteSet = () => { const q = OPT.lite === 2 ? 2 : OPT.lite === 1 ? 0 : LITE; if (q !== LITE) { LITE = q; viewSetup(); } }; liteSet();
const bakeQ = []; let bakeK = null;
function bakeAhead() { // the turning of a tool in the hand is prepared before the first swing
  const h = held(), k = h && h.k, tl = k && ITEMS[k].tool; if (k !== bakeK) { bakeK = k; bakeQ.length = 0; { const K = Object.keys(rotH); if (K.length > 700) for (const q of K) if (!q.startsWith(k)) delete rotH[q]; } if (tl && !/armor|charm|can/.test(tl)) for (let i = 0; i < 32; i++) if (!rotH[k + i]) bakeQ.push(i); } if (bakeQ.length) { const i = bakeQ.pop(); rotH[k + i] ??= bakeHeld(k, i); return true; } return false; }
function spare(raw, used) { const room = Math.max(1.2, Math.min(5, dtAv * 1000 * .62 - used)), t0 = performance.now(); if (room > 1.5) bakeAhead(); chunkStep(room - (performance.now() - t0));
  if ((OPT.lite | 0) || document.hidden || raw > .25) return; if (raw > .0235) { slowN += raw; okN = 0; } else if ((okN += raw) > 1.5) slowN = Math.max(0, slowN - raw * 2); if (slowN > 4 && LITE < 2) { slowN = -4; LITE++; viewSetup(); } }
