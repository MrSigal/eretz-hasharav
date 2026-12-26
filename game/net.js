// Playing with friends from the installed game: one five-letter code, over the internet.
// The two games find each other through PeerJS's public meeting server and then talk directly; the host passes messages on.
// With no internet, the shell looks for the same code on the home network instead.
const NETID = c => 'eretzsharav1-' + c;
const loadPeer = () => window.Peer ? Promise.resolve() : new Promise((r, j) => { const s = document.createElement('script'); s.src = 'peer.js'; s.onload = r; s.onerror = j; document.head.append(s); });
function roomBox(send, close) { // the shape the rest of the game expects from a room
  const peers = new Map(); let onP = null, onE = null, dead = false; return {
    put(id, p) { if (!dead && p && typeof p === 'object') peers.set(id, {peer: 'p' + id, kind: 'viewer', sameTab: false, presence: p}); }, left(id) { if (!dead && peers.delete(id) && onP) onP({left: [{peer: 'p' + id}]}); }, end() { if (dead) return; dead = true; if (onE) onE(); },
    room: {peers: () => [...peers.values()], async presence(o) { if (!dead) send(o); }, onPeers(f, e) { onP = f; onE = e; }, leave() { dead = true; close(); }}}; }
async function netJoin(code, host) {
  await loadPeer(); const cfg = window.PEERCFG || {}; let pr, B; const conns = new Map(); const ok = c => c.open && (!c.dataChannel || c.dataChannel.bufferedAmount < 250000), small = m => { try { return JSON.stringify(m).length < 16384; } catch (e) { return false; } };
  B = roomBox(o => { if (host) { for (const c of conns.values()) if (ok(c)) c.send({id: 1, p: o}); } else for (const c of conns.values()) if (ok(c)) c.send({p: o}); }, () => { for (const c of conns.values()) c.close(); pr.destroy(); });
  if (host) {
    pr = new Peer(NETID(code), cfg); let n = 1; await new Promise((r, j) => { const t = setTimeout(() => j(new Error('slow')), 9000); pr.once('open', () => { clearTimeout(t); r(); }); pr.once('error', e => { clearTimeout(t); j(e); }); }).catch(e => { pr.destroy(); throw e; });
    pr.on('disconnected', () => { if (!pr.destroyed) setTimeout(() => { try { pr.destroyed || pr.reconnect(); } catch (e) {} }, 3000); }); pr.on('error', () => {});
    pr.on('connection', c => { if (conns.size >= 4) { c.on('open', () => { c.send({end: 1}); setTimeout(() => c.close(), 600); }); return; } const id = ++n; conns.set(id, c); c.at = Date.now(); const dog = setInterval(() => { if (Date.now() - c.at > 15000) { gone(); c.close(); } }, 3000); const gone = () => { clearInterval(dog); if (!conns.delete(id)) return; B.left(id); for (const q of conns.values()) if (ok(q)) q.send({left: id}); }; c.on('data', m => { c.at = Date.now(); if (!m || typeof m.p !== 'object' || !small(m)) return; B.put(id, m.p); for (const [j, q] of conns) if (j !== id && ok(q)) q.send({id, p: m.p}); }); c.on('close', gone); c.on('error', gone); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') gone(); }); }); return B.room;
  }
  pr = new Peer(cfg); const c = await new Promise((r, j) => { const t = setTimeout(() => j(new Error('slow')), 14000), bad = e => { clearTimeout(t); j(e); }; pr.on('error', bad); pr.once('open', () => { const c = pr.connect(NETID(code), {reliable: true, serialization: 'json'}); c.on('error', bad); c.once('open', () => { clearTimeout(t); r(c); }); }); }).catch(e => { pr.destroy(); throw e; });
  conns.set(1, c); c.on('data', m => { if (!m || !small(m)) return; if (m.end) { B.end(); return; } if (typeof m.left === 'number') return B.left(m.left); if (typeof m.id === 'number') B.put(m.id, m.p); }); c.on('close', () => B.end()); c.on('iceStateChanged', s => { if (s === 'failed') B.end(); }); return B.room;
}
async function lanJoin(code, host) { const B = roomBox(o => desk.net.send(o), () => desk.net.close()); desk.net.on(m => { if (!m) return; if (m.end) B.end(); else if (typeof m.left === 'number') B.left(m.left); else if (typeof m.id === 'number') B.put(m.id, m.p); }); if (!await desk.net.open(code, !!host)) throw new Error('lan'); return B.room; }
const deskRoom = {lan: 1, async join(name, host) { const code = name.replace('sharav34-', ''); try { return await netJoin(code, host); } catch (e) { if (e && e.type === 'unavailable-id') throw e; if (window.desk && desk.net) return lanJoin(code, host); throw e; } }};
