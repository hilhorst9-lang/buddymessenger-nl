// Kleine GIF-maker voor bewegende weergavefoto's. beelden = ImageData van gelijke grootte, ms = tijd per beeld.
function palet(beelden, max = 255) { // median cut over een steekproef van alle beelden
  const px = []; for (const b of beelden) for (let i = 0; i < b.data.length; i += 4 * 7) px.push([b.data[i], b.data[i + 1], b.data[i + 2]]);
  const maat = l => { const lo = [255, 255, 255], hi = [0, 0, 0]; for (const p of l) for (let k = 0; k < 3; k++) { if (p[k] < lo[k]) lo[k] = p[k]; if (p[k] > hi[k]) hi[k] = p[k]; } const d = hi.map((v, k) => v - lo[k]), k = d.indexOf(Math.max(...d)); return { l, k, s: d[k] * Math.sqrt(l.length) }; };
  let vak = [maat(px)]; while (vak.length < max) { vak.sort((a, b) => b.s - a.s); const v = vak[0]; if (!v.s || v.l.length < 2) break; v.l.sort((a, b) => a[v.k] - b[v.k]); const m = v.l.length >> 1; vak.splice(0, 1, maat(v.l.slice(0, m)), maat(v.l.slice(m))); }
  return vak.map(v => [0, 1, 2].map(k => Math.round(v.l.reduce((n, p) => n + p[k], 0) / v.l.length)));
}
function lzw(idx, uit) { // 8 bits per punt
  const buf = []; let bits = 0, n = 0, len = 9, volgende = 258, dict = new Map(); const schrijf = c => { bits |= c << n; n += len; while (n >= 8) { buf.push(bits & 255); bits >>>= 8; n -= 8; } };
  schrijf(256); let w = idx[0]; for (let i = 1; i < idx.length; i++) { const k = idx[i], s = w << 8 | k, d = dict.get(s); if (d !== undefined) { w = d; continue; } schrijf(w); if (volgende < 4096) { if (volgende === 1 << len) len++; dict.set(s, volgende++); } else { schrijf(256); dict = new Map(); len = 9; volgende = 258; } w = k; }
  schrijf(w); if (volgende === 1 << len && len < 12) len++; schrijf(257); if (n) buf.push(bits & 255); uit.push(8); for (let i = 0; i < buf.length; i += 255) { const d = buf.slice(i, i + 255); uit.push(d.length, ...d); } uit.push(0);
}
export function maakGif(beelden, ms) {
  const w = beelden[0].width, hh = beelden[0].height, pal = palet(beelden), uit = [...'GIF89a'].map(c => c.charCodeAt(0)), w16 = v => uit.push(v & 255, v >> 8), kas = new Int16Array(32768).fill(-1);
  const zoek = (r, g, b) => { const k = (r >> 3) << 10 | (g >> 3) << 5 | b >> 3; if (kas[k] >= 0) return kas[k]; let best = 0, d = 1e9; for (let i = 0; i < pal.length; i++) { const p = pal[i], e = (p[0] - r) ** 2 * 2 + (p[1] - g) ** 2 * 4 + (p[2] - b) ** 2 * 3; if (e < d) { d = e; best = i; } } return kas[k] = best; };
  w16(w); w16(hh); uit.push(0xf7, 0, 0); for (let i = 0; i < 256; i++) uit.push(...(pal[i] || [0, 0, 0])); uit.push(0x21, 0xff, 11, ...[...'NETSCAPE2.0'].map(c => c.charCodeAt(0)), 3, 1, 0, 0, 0);
  for (const b of beelden) { const idx = new Uint8Array(w * hh); for (let i = 0; i < idx.length; i++) idx[i] = zoek(b.data[i * 4], b.data[i * 4 + 1], b.data[i * 4 + 2]); uit.push(0x21, 0xf9, 4, 4); w16(Math.round(ms / 10)); uit.push(0, 0, 0x2c); w16(0); w16(0); w16(w); w16(hh); uit.push(0); lzw(idx, uit); }
  uit.push(0x3b); return new Blob([new Uint8Array(uit)], { type: 'image/gif' });
}
/** Neemt een paar seconden op van een <video>, vierkant, en speelt het heen en terug af zodat het vloeiend rondloopt. */
export async function neemOp(video, { sec = 2, fps = 8, px = 128, spiegel = false, stand } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d', { willReadFrequently: true }), l = [], t0 = performance.now(); if (spiegel) { g.translate(px, 0); g.scale(-1, 1); }
  for (let i = 0; i < sec * fps; i++) { const s = Math.min(video.videoWidth, video.videoHeight); if (!s) throw new Error('Er is nog geen beeld'); g.drawImage(video, (video.videoWidth - s) / 2, (video.videoHeight - s) / 2, s, s, 0, 0, px, px); l.push(g.getImageData(0, 0, px, px)); stand?.((i + 1) / (sec * fps)); await new Promise(r => setTimeout(r, Math.max(0, t0 + (i + 1) * 1000 / fps - performance.now()))); }
  return maakGif([...l, ...l.slice(1, -1).reverse()], 1000 / fps);
}
