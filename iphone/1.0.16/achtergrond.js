// Achtergronden voor gesprekken. Eigen foto's staan alleen op dit apparaat (IndexedDB); een gesprek onthoudt 0..n (ingebouwd) of het id van een eigen foto.
export const BGS = ['', 'linear-gradient(#cfeaff,#fff 70%)', 'linear-gradient(#ffd9ec,#fff6fb 60%,#ffe9f4)', 'linear-gradient(#fdf0c4,#ffd9a8)', 'linear-gradient(#d8f5cf,#fff 55%,#c9ebb5)', 'radial-gradient(circle at 20% 20%,#fff,#0000 30%),radial-gradient(circle at 75% 60%,#fff,#0000 25%),linear-gradient(#a9d7f8,#e4f4ff)', 'repeating-linear-gradient(45deg,#f4f9fe 0 14px,#e8f2fb 14px 28px)', 'radial-gradient(circle,#ffd3dc 12%,#0000 13%) 0 0/34px 34px,#fff7f9'];
const TINT = [null, 205, 330, 35, 105, 205, 210, 350], MAX = 30;
const db = (mode, fn) => new Promise((ok, no) => { const q = indexedDB.open('achtergronden', 1); q.onupgradeneeded = () => q.result.createObjectStore('a', { keyPath: 'id' }); q.onerror = () => no(q.error); q.onsuccess = () => { const d = q.result, tx = d.transaction('a', mode), r = fn(tx.objectStore('a')); tx.oncomplete = () => { d.close(); ok(r.result); }; tx.onabort = tx.onerror = () => { d.close(); no(tx.error); }; }; });
const urls = new Map(), url = x => { let u = urls.get(x.id); if (!u) urls.set(x.id, u = URL.createObjectURL(x.blob)); return u; }, vorm = x => ({ id: x.id, tint: x.tint, blob: x.blob, css: `url("${url(x)}") center/cover` });
export const eigenLijst = async () => (await db('readonly', s => s.getAll())).sort((a, b) => b.t - a.t).map(vorm);
export const haal = async v => { if (typeof v !== 'string') return v > 0 && BGS[v] ? { id: v, css: BGS[v], tint: TINT[v] } : null; const x = await db('readonly', s => s.get(v)).catch(() => null); return x ? vorm(x) : null; };
export const wis = async id => { await db('readwrite', s => s.delete(id)); const u = urls.get(id); if (u) { URL.revokeObjectURL(u); urls.delete(id); } };
const raak = async id => { const x = await db('readonly', s => s.get(id)); if (x) await db('readwrite', s => s.put({ ...x, t: Date.now() })); };
export { raak };
// de kleur die het meest in de foto zit (null = grijze foto)
function kleur(bmp) {
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.drawImage(bmp, 0, 0, 32, 32); const d = g.getImageData(0, 0, 32, 32).data, vak = new Float64Array(24); let som = 0;
  for (let i = 0; i < d.length; i += 4) { const [r, gr, b] = [d[i], d[i + 1], d[i + 2]], hi = Math.max(r, gr, b), lo = Math.min(r, gr, b), v = hi - lo; if (v < 20) continue; let t = hi === r ? (gr - b) / v : hi === gr ? 2 + (b - r) / v : 4 + (r - gr) / v; t = (t * 60 + 360) % 360; vak[Math.floor(t / 15) % 24] += v; som += v; }
  if (som < 32 * 32 * 6) return null; let m = 0; for (let i = 1; i < 24; i++) if (vak[i] > vak[m]) m = i; return m * 15 + 7;
}
export async function voegToe(file) {
  let b; try { b = await createImageBitmap(file); } catch { throw new Error('Deze afbeelding kan niet worden gelezen'); }
  const k = Math.min(1, 1920 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.max(1, b.width * k); c.height = Math.max(1, b.height * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .86)), x = { id: 'e' + crypto.randomUUID(), blob, tint: kleur(b), t: Date.now() };
  if ((await db('readonly', s => s.count())) >= MAX) throw new Error(`Je kunt ${MAX} eigen achtergronden bewaren. Verwijder er eerst een.`); await db('readwrite', s => s.put(x)); return vorm(x);
}
