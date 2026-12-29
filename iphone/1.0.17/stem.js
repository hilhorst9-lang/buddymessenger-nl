// Stemvervormer voor spraakberichten: opname -> wav met een andere stem. Alles gebeurt op het eigen apparaat.
export const STEMMEN = { gewoon: ['Gewoon', '🙂'], robot: ['Robot', '🤖'], eekhoorn: ['Eekhoorn', '🐿️'], monster: ['Monster', '👹'], grot: ['Grot', '🦇'] };
const SR = 24000;
/** Toonhoogte veranderen zonder dat het sneller of langzamer gaat: twee leeskoppen die om de beurt invloeien. */
function toon(d, f) {
  const w = Math.round(SR * .055), uit = new Float32Array(d.length); let p = 0; const lees = x => { const i = Math.floor(x); return i < 0 || i + 1 >= d.length ? 0 : d[i] + (d[i + 1] - d[i]) * (x - i); };
  for (let n = 0; n < d.length; n++) { const a = p, b = (p + w / 2) % w, ga = Math.sin(Math.PI * a / w) ** 2; uit[n] = lees(n - a) * ga + lees(n - b) * (1 - ga); p = ((p + 1 - f) % w + w) % w; }
  return uit;
}
const echo = (d, l) => { const uit = new Float32Array(d.length + Math.round(SR * Math.max(...l.map(x => x[0])))); for (const [t, g] of [[0, 1], ...l]) { const o = Math.round(t * SR); for (let i = 0; i < d.length; i++) uit[i + o] += d[i] * g; } return uit; };
const MAAK = {
  robot: d => { const r = toon(d, .92); for (let i = 0; i < r.length; i++) r[i] *= .25 + .75 * Math.sign(Math.sin(2 * Math.PI * 62 * i / SR)) * .5 + .75 * Math.sin(2 * Math.PI * 62 * i / SR) * .5; return echo(r, [[.007, .6], [.014, .35]]); },
  eekhoorn: d => toon(d, 1.8), monster: d => echo(toon(d, .6), [[.03, .35]]), grot: d => echo(d, [[.16, .5], [.32, .3], [.48, .18], [.64, .1]]),
};
const wav = d => { let top = 0; for (const v of d) top = Math.max(top, Math.abs(v)); const g = top > .01 ? .75 / top : 1, b = new DataView(new ArrayBuffer(44 + d.length * 2)), s = (o, t) => { for (let i = 0; i < t.length; i++) b.setUint8(o + i, t.charCodeAt(i)); }; s(0, 'RIFF'); b.setUint32(4, 36 + d.length * 2, true); s(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, SR, true); b.setUint32(28, SR * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, 'data'); b.setUint32(40, d.length * 2, true); for (let i = 0; i < d.length; i++) b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i] * g)) * 32767, true); return new Blob([b], { type: 'audio/wav' }); };
export async function vervorm(blob, soort) {
  if (!MAAK[soort]) return blob; const c = new OfflineAudioContext(1, 1, SR), a = await c.decodeAudioData(await blob.arrayBuffer()), m = new Float32Array(a.length); for (let k = 0; k < a.numberOfChannels; k++) { const x = a.getChannelData(k); for (let i = 0; i < x.length; i++) m[i] += x[i] / a.numberOfChannels; } return wav(MAAK[soort](m));
}
