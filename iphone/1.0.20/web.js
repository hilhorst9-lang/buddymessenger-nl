// Buddy in de browser: tijdelijke oplossing voor iPhone en iPad. Draait voor app.js; app.js gebruikt window.Web alleen als dit bestand geladen is.
(() => {
  const V = document.currentScript.dataset.v, q = new URLSearchParams(location.search), ua = navigator.userAgent, app = document.getElementById('app'), html = document.documentElement;
  const apple = /iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1, los = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const meld = (kop, tekst, knop, naar) => { app.replaceChildren(); const d = document.createElement('div'), i = new Image(), b = document.createElement('h2'), p = document.createElement('p'); d.className = 'webmeld'; i.src = 'icon.png'; i.alt = ''; b.textContent = kop; p.textContent = tekst; d.append(i, b, p); if (knop) { const a = document.createElement('a'); a.href = naar; a.textContent = knop; d.append(a); } app.append(d); };
  const code = q.get('code'), uitn = q.get('u'), conv = q.get('conv') | 0; if (location.search) history.replaceState(null, '', '/iphone/' + location.hash);
  if (!apple) return meld('Dit is alleen voor iPhone en iPad', 'Voor Windows, Linux en Android is er een gewone app.', 'Buddy downloaden', '/' + (/^[a-z0-9]{10}$/.test(uitn || '') ? '?u=' + uitn : ''));
  if (!CSS.supports('selector(&)') || !window.structuredClone) return meld('Werk je iPhone eerst bij', 'Buddy heeft een nieuwere versie van iOS nodig. Kijk bij Instellingen, Algemeen, Software-update.');
  // Aanmelden met Google kwam terug in een ander venster dan de app op het beginscherm: dan staat het geheim daar en niet hier
  if (code && /^[\w-]{20,60}$/.test(code) && !localStorage.gsecret) { meld('Bijna klaar', 'Kopieer deze code, ga terug naar Buddy op je beginscherm en plak hem bij "Code plakken". De code werkt 5 minuten.'); const d = app.firstChild, i = document.createElement('input'), b = document.createElement('button'); i.value = code; i.readOnly = true; i.style.cssText = 'width:100%;box-sizing:border-box;padding:10px;text-align:center'; b.textContent = 'Kopiëren'; b.className = 'btn'; b.style.marginTop = '10px'; b.onclick = async () => { try { await navigator.clipboard.writeText(code); } catch { i.select(); document.execCommand('copy'); } b.textContent = 'Gekopieerd'; }; d.append(i, b); return; }

  // het toetsenbord schuift op een iPhone over de pagina heen; zo blijft het typvak in beeld
  const vv = visualViewport, maat = () => { const k = innerHeight - vv.height > 120; html.classList.toggle('toetsen', k); html.style.setProperty('--hoogte', vv.height + 'px'); scrollTo(0, 0); }; vv.addEventListener('resize', maat); vv.addEventListener('scroll', maat); maat();

  const W = window.Web = { versie: V, los, code, uitn, conv, kan: () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window, stand: () => W.kan() ? Notification.permission : 'nee', async bestand(url, naam) {
    try { const b = await (await fetch(url)).blob(), f = new File([b], naam || 'bestand', { type: b.type }); if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; } window.open(url, '_blank'); } };
  const sw = W.kan() ? navigator.serviceWorker.register('/iphone/sw.js', { scope: '/iphone/', updateViaCache: 'none' }).then(() => navigator.serviceWorker.ready) : null; sw?.catch(() => {});
  /** vraagt zo nodig toestemming (alleen na een tik) en geeft het adres van dit toestel terug */
  W.aan = async vapid => {
    if (Notification.permission === 'default') await Notification.requestPermission(); if (Notification.permission !== 'granted') return null; const pm = (await sw).pushManager, key = Uint8Array.from(atob(vapid.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    let s = await pm.getSubscription(); if (s && String(new Uint8Array(s.options.applicationServerKey || [])) !== String(key)) { await s.unsubscribe(); s = null; } s ||= await pm.subscribe({ userVisibleOnly: true, applicationServerKey: key }); const j = s.toJSON(); return { url: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth };
  };
  W.badge = n => { try { (n ? navigator.setAppBadge?.(n) : navigator.clearAppBadge?.())?.catch(() => {}); } catch {} }; // cijfer op het pictogram
  W.uit = async () => { await (await (await sw).pushManager.getSubscription())?.unsubscribe(); };
  W.opruimen = async conv => { if (sw) for (const n of await (await sw).getNotifications()) if (!conv || n.data?.conv === conv) n.close(); };
  if (sw) navigator.serviceWorker.addEventListener('message', e => { if (e.data?.conv && window.openConv) window.openConv(e.data.conv); });

  const base = localStorage.base || 'https://minecraft-server.tail211bd2.ts.net/msn', start = () => { const s = document.createElement('script'); s.type = 'module'; s.src = 'app.js'; document.body.append(s); };
  // nieuwe versie: zelf herladen, maar niet tijdens bellen of typen
  const kijk = async () => { try { const v = (await (await fetch('/iphone/versie.json?' + Date.now(), { cache: 'no-store' })).json()).v; if (v !== V && !document.hidden && !window.isBusy?.() && !document.querySelector('.dlg') && Date.now() - (localStorage.herladen || 0) > 9e5) { localStorage.herladen = Date.now(); location.reload(); } } catch {} };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(kijk, 1500); }); setInterval(kijk, 6e5);
  fetch(base + '/api/info', { signal: AbortSignal.timeout(4000) }).then(r => r.json()).then(r => r.iphone).catch(() => true).then(aan => aan === false ? meld('Deze versie is gestopt', 'Buddy in de browser is niet meer beschikbaar.', 'Naar buddymessenger.nl', '/') : start());
})();
