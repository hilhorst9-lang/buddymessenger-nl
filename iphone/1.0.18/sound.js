import { speel, KNIP } from './knipoog.js';
// Knipogen: echte opnames (knip-<naam>.ogg, bronnen in geluiden-bronnen.txt); lukt laden niet, dan het gemaakte geluid uit knipoog.js.
const opn = new Map(); export const knipOpname = k => { if (!opn.has(k)) opn.set(k, fetch('knip-' + k + '.ogg').then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(d => C().decodeAudioData(d)).catch(() => { opn.delete(k); return null; })); return opn.get(k); };
let knipNu; const knipoog = async k => { const b = await Promise.race([knipOpname(k), new Promise(r => setTimeout(r, 400))]); if (!b) return speel(C(), k); try { knipNu?.stop(); } catch {} last = knipNu = play(b); };
// Zelf gemaakte geluidjes (WebAudio), geen originele MSN-bestanden.
let ctx; const C = () => { ctx ||= new AudioContext(); if (ctx.state !== 'running') ctx.resume(); return ctx; };
export const wek = () => { try { C(); } catch {} }; // iPhone: geluid mag pas na een tik
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => C(), { once: true });
const bell = (f, t, len = .5, vol = .16, type = 'sine') => { const c = C(), at = c.currentTime + t; for (const [m, v] of [[1, 1], [2, .35], [3.01, .12]]) { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f * m; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol * v, at + .008); g.gain.exponentialRampToValueAtTime(.0001, at + len / m); o.connect(g).connect(c.destination); o.start(at); o.stop(at + len + .05); } };
const buzz = (t, len) => { const c = C(), at = c.currentTime + t, o = c.createOscillator(), g = c.createGain(), l = c.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(95, at); o.frequency.linearRampToValueAtTime(70, at + len); l.type = 'lowpass'; l.frequency.value = 700; g.gain.setValueAtTime(.25, at); g.gain.linearRampToValueAtTime(0, at + len); o.connect(l).connect(g).connect(c.destination); o.start(at); o.stop(at + len); };
const S = {
  msg: () => { bell(784, 0, .35); bell(1175, .09, .35); bell(988, .18, .6); }, online: () => { bell(523, 0, .4, .12); bell(659, .11, .4, .12); bell(988, .22, .8, .13); }, login: () => [392, 523, 659, 784, 1047].forEach((f, i) => bell(f, i * .1, .9, .1)),
  nudge: () => { for (let i = 0; i < 6; i++) buzz(i * .11, .09); bell(330, .1, .4, .08, 'square'); }, ring: () => { for (const t of [0, .5]) { bell(880, t, .3); bell(1109, t + .1, .3); bell(1319, t + .2, .45); } }, end: () => { bell(659, 0, .3); bell(440, .14, .5); }, mail: () => { bell(1047, 0, .4); bell(1319, .12, .7); },
};
// Eigen geluiden: het bestand staat alleen op dit apparaat (IndexedDB); localStorage 'snd.<naam>' = { n: bestandsnaam, t: tijd } zodat alle vensters het weten.
export const SOUNDS = [['login', 'Zelf aanmelden'], ['online', 'Iemand komt online'], ['msg', 'Nieuw bericht'], ['nudge', 'Duwtje'], ['wink', 'Knipoog'], ['ring', 'Inkomend gesprek'], ['end', 'Gesprek beëindigd'], ['mail', 'Uitnodiging']];
export const ownName = n => { try { return JSON.parse(localStorage.getItem('snd.' + n))?.n || ''; } catch { return ''; } };
const store = (mode, fn) => new Promise((ok, no) => { const q = indexedDB.open('geluiden', 1); q.onupgradeneeded = () => q.result.createObjectStore('g'); q.onerror = () => no(q.error); q.onsuccess = () => { const db = q.result, tx = db.transaction('g', mode), r = fn(tx.objectStore('g')); tx.oncomplete = () => { db.close(); ok(r.result); }; tx.onabort = tx.onerror = () => { db.close(); no(tx.error); }; }; });
// Kant-en-klare deuntjes die je aan een vriend kunt geven: 'snd.v<nummer>' = { n, d: plek in DEUN }
const rij = (l, len = .4, type) => () => l.forEach(([f, t]) => f && bell(f, t, len, .13, type));
export const DEUN = [['Belletje', rij([[1568, 0], [2093, .1]], .7)], ['Trapje op', rij([[523, 0], [659, .1], [784, .2], [1047, .3]])], ['Trapje af', rij([[1047, 0], [784, .1], [659, .2], [523, .3]])], ['Fanfare', rij([[523, 0], [523, .14], [523, .28], [698, .42], [880, .62]], .3, 'triangle')], ['Deurbel', rij([[659, 0], [523, .38]], 1)], ['Kermis', rij([[784, 0], [988, .12], [784, .24], [988, .36], [1175, .48], [988, .6]], .25, 'square')], ['Robotje', rij([[440, 0], [880, .08], [330, .16], [990, .24], [660, .32]], .12, 'square')], ['Slaapliedje', rij([[784, 0], [659, .25], [698, .5], [587, .75], [523, 1]], .8)]];
export async function setDeun(k, i) { cache.delete(k); await store('readwrite', o => o.delete(k)); localStorage.setItem('snd.' + k, JSON.stringify({ n: DEUN[i][0], d: i })); }
const deun = k => { try { return DEUN[JSON.parse(localStorage.getItem('snd.' + k)).d]?.[1]; } catch {} };
const cache = new Map(); async function own(n) { const k = localStorage.getItem('snd.' + n); if (!k) return null; let c = cache.get(n); if (c?.k !== k) { const d = await store('readonly', o => o.get(n)); if (!d) return null; cache.set(n, c = { k, b: await C().decodeAudioData(d.slice(0)) }); } return c.b; }
export async function setOwn(n, f) {
  if (!f) { localStorage.removeItem('snd.' + n); cache.delete(n); await store('readwrite', o => o.delete(n)); return; }
  if (f.size > 10 * 2 ** 20) throw new Error('Dit bestand is te groot (max 10 MB)'); const d = await f.arrayBuffer(); await C().decodeAudioData(d.slice(0)).catch(() => { throw new Error('Dit bestand kan niet worden afgespeeld. Kies een mp3- of wav-bestand.'); });
  await store('readwrite', o => o.put(d, n)); localStorage.setItem('snd.' + n, JSON.stringify({ n: f.name.slice(0, 120), t: Date.now() }));
}
const play = (b, loop) => { const c = C(), src = c.createBufferSource(), g = c.createGain(); src.buffer = b; src.loop = !!loop; g.gain.value = .7; src.connect(g).connect(c.destination); src.start(); if (!loop && b.duration > 10) { g.gain.setValueAtTime(.7, c.currentTime + 9); g.gain.linearRampToValueAtTime(0, c.currentTime + 10); src.stop(c.currentTime + 10); } return src; };
let last; export const sound = async (n, test, knip) => { if (localStorage.mute === '1' && !test) return; try { const b = await own(n).catch(() => null); if (test) try { last?.stop(); } catch {} if (b) last = play(b); else if (n === 'wink') await knipoog(KNIP.includes(knip) ? knip : 'klop'); else (deun(n) || S[n] || S.online)(); } catch {} };
let timer, bel, turn = 0; export const ring = async on => { const me = ++turn; clearInterval(timer); try { bel?.stop(); } catch {} bel = null; if (!on || localStorage.mute === '1') return; const b = await own('ring').catch(() => null); if (me !== turn) return; if (b) { bel = play(b, true); return; } S.ring(); timer = setInterval(() => S.ring(), 2200); };
// bestandsnaam -> melding, voor een hele map tegelijk
const RAAD = [['nudge', /nudge|duw|buzz/], ['mail', /mail|alert|uitnod/], ['login', /login|sign.?in|aanmeld/], ['online', /online/], ['msg', /^type|message|bericht/], ['wink', /wink|knipoog/], ['ring', /phone|ring|^bel/], ['end', /vimdone|hang.?up|einde|^end/]];
export const raadGeluid = naam => RAAD.find(([, r]) => r.test(naam.toLowerCase()))?.[0] || null;
