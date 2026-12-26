// Living ground: grass that waves, parts around feet and falls to a blade.
const DCOL = {g_dry: ['#d9b44a', '#a8862f'], g_dlow: ['#d9b44a', '#a8862f'], g_daisy: ['#fff', '#6fae4a'], g_lav: ['#8d97c9', '#4d7a4a']}, STIFF = {g_peb: 1, g_moss: 1, g_mush: 1, g_fly: 1, g_twig: 1};
function drawDeco(add) {
  const x0 = Math.floor((cam.x - 20) / CH), x1 = Math.floor((cam.x + VW + 20) / CH), y0 = Math.floor((cam.y - 10) / CH), y1 = Math.floor((cam.y + VH + 40) / CH), gust = weather.k === 'clear' ? 1.5 : 3, W = [P, ...foes, ...animals, ...coop.others()];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x >= 0 && y >= 0 && x * CH < MW * TS && y * CH < MH * TS) for (const d of getChunk(x, y).deco || []) {
    if (d.cut || LITE && (d.x * 7 + d.y | 0) % (LITE + 1) || d.x < cam.x - 20 || d.x > cam.x + VW + 20 || d.y < cam.y - 4 || d.y > cam.y + VH + 34) continue; const st = STIFF[d.k]; let s = 0, b = 0;
    if (!st) { s = Math.round(Math.sin(now * 1.7 + d.x * .021 - d.y * .012) * gust * .7 + Math.sin(now * 3.1 + d.x * .05) * .5); for (const e of W) { const a = d.x - e.x, c = d.y - e.y; if (a < 15 && a > -15 && c < 9 && c > -9) { s = Math.round((a < 0 ? -1 : 1) * (5 - Math.abs(a) * .2)); b = 3; if (!d.rs && e === P && P.moving) puff(d.x, d.y - 8, 1, DCOL[d.k] || ['#8cc65a', '#4f8a3c'], 24, 20, .4); d.rs = 1; break; } d.rs = 0; } }
    add(d.y, () => sprB(d.k, d.x, d.y, {flip: d.f, m: SEASON === 1 && d.k === 'g_tall' ? 'n' : 'n'}, b, s, .72));
  }
}
function mow(x, y, r) { if (dun) return; let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = Math.floor(x / CH) + i, Y = Math.floor(y / CH) + j; if (X < 0 || Y < 0 || Y * CH >= MH * TS) continue; for (const d of getChunk(X, Y).deco || []) if (!d.cut && !(STIFF[d.k] && d.k !== 'g_mush') && Math.hypot(d.x - x, (d.y - 6 - y) * 1.2) < r) { d.cut = 1; n++; puff(d.x, d.y - 9, 6, DCOL[d.k] || ['#8cc65a', '#4f8a3c'], 60, 50, .5); if (Math.random() < .07) drop(d.x, d.y, d.k === 'g_dry' ? 'seeds' : 'fiber', 1); } } if (n) sfx('dig'); }
