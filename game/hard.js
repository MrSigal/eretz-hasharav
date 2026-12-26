// Every enemy is fifteen times as strong: four times the life, two and a half times the blow, and half as many attacks again.
// The warnings on the ground are as long as before, so whoever moves in time still gets away.
const HRD = {hp: 4, d: 2.5, r: .5, big: 2.5, xp: 2};
for (const k in FOES) FOES[k].xp = Math.round(FOES[k].xp * HRD.xp); // a longer fight teaches more
{ const s0 = spawnFoe; spawnFoe = function (...a) { const e = s0(...a); e.max = e.hp = Math.round(e.max * HRD.hp); e.d *= HRD.d; return e; };
  const b0 = startBoss; startBoss = function (k) { b0(k); if (!boss || boss.pup) return; boss.max = boss.hp = Math.round(boss.max * (k === 'sharav' ? HRD.big : HRD.hp)); boss.d *= HRD.d; };
  const e0 = elGo; elGo = function (...a) { e0(...a); if (boss && boss.el) { boss.max = boss.hp = Math.round(boss.max * 2.5); boss.d *= 1.7; } };
  const u0 = updFoe; updFoe = function (e, dt, T) { if (e.cd > 0 && !e.slp && !(e.frz > 0)) e.cd -= dt * HRD.r; return u0(e, dt, T); };
  const t0 = placeTick; placeTick = function (dt) { t0(dt); if (boss && !boss.pup && boss.st === 'walk' && !(boss.frz > 0) && !scene) boss.t -= dt * HRD.r; }; }
