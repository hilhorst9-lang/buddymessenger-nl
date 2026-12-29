// Reacties, polls, verjaardagen, scorebord, toernooi, samen kijken en Mijn plekje. app.js geeft zijn hulpjes mee.
import { EMOMAP, ICON, WINKS, buddy } from './art.js';
import { GAMES } from './games.js';
import { ownName, setOwn, setDeun, DEUN, sound } from './sound.js';
export const REACT = ['(Y)', '(L)', ':D', ':O', ':(', '(N)', '(K)', '<:o)']; // zelfde lijst als in server/extra.js
export const KIJK = 'https://buddymessenger.nl/kijk.html';
export const ytId = v => /^(?:https?:\/\/)?(?:(?:www\.|m\.|music\.)?youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([\w-]{11})(?![\w-])/i.exec(String(v || '').trim())?.[1] || null;
export default function maak(x) {
  const { h, S, N, TEL, call, dialog, ask, guard, menu, popup, unpop, rich, pic, src, nameOf, uOf, openConv, chooseFile, shrink, upload, view, toast, fail, meld, time, BASE, renderMain, quiet } = x;
  const wie = (T, id) => id === S.me.id ? 'Jij' : nameOf(uOf(T.c, id)), plaatje = c => { const e = EMOMAP.get(c.toLowerCase()); return e ? h('img', { src: e.src, alt: c }) : c; };
  const wrap = (el, fn) => async e => { const k = e?.currentTarget; if (k) k.disabled = true; try { await fn(e); el.closest('.dlg')?.querySelector('.err')?.remove(); } catch (y) { const d = el.closest('.dlg'); d ? fail(d, y) : guard(Promise.reject(y)); } if (k) k.disabled = false; };

  // ---- reacties ----
  const reageer = (T, id, emo) => { unpop(); call('react', { id, emo }).catch(e => T.note(e.message, true)); };
  const reactPop = (at, T, m) => popup(at, h('div.reactpop', {}, REACT.map(c => h('button', { type: 'button', title: EMOMAP.get(c.toLowerCase())?.name, onclick: () => reageer(T, m.id, c === mijn(m) ? '' : c) }, plaatje(c))), (T.acties?.(m) || []).map(([l, fn]) => h('button.mi', { type: 'button', onclick: () => { unpop(); fn(); } }, l))));
  const mijn = m => Object.entries(m.reacts || {}).find(([, l]) => l.includes(S.me.id))?.[0];
  function reacts(T, el, m) {
    el.dataset.id = m.id; const vak = h('div.rx'); el.append(vak); const draw = r => { m.reacts = r; vak.replaceChildren(...Object.entries(r).map(([c, l]) => h('button.rk' + (l.includes(S.me.id) ? '.mij' : ''), { type: 'button', title: l.map(i => wie(T, i)).join(', '), onclick: () => reageer(T, m.id, mijn(m) === c ? '' : c) }, plaatje(c), l.length > 1 ? h('span', {}, l.length) : null)), h('button.rplus', { type: 'button', title: 'Reageren', 'aria-label': 'Reageren', onclick: e => { e.stopPropagation(); reactPop(e.currentTarget, T, m); } }, '☺')); };
    draw(m.reacts || {}); el.reacts = r => { draw(r); T.bottom(); }; if (TEL) el.addEventListener('click', e => { if (!e.target.closest('a,button,img.media,audio,input,.mi') && getSelection().isCollapsed) reactPop(e, T, m); });
  }

  // ---- poll ----
  function pollDlg(T) {
    const q = h('input', { maxLength: 200, required: true, placeholder: 'Wanneer spreken we af?' }), box = h('div.kol'), multi = h('input', { type: 'checkbox' }); const erbij = () => { if (box.children.length < 8) box.append(h('input', { maxLength: 80, placeholder: 'Antwoord ' + (box.children.length + 1), oninput() { if (this === box.lastChild && this.value) erbij(); } })); }; for (let i = 0; i < 3; i++) erbij();
    dialog('Poll maken', [h('label', {}, 'Je vraag', q), h('div', {}, 'Antwoorden'), box, h('label.row', {}, multi, 'Meer dan één antwoord mag')], [['Versturen', () => call('poll.make', { conv: T.id, q: q.value, opts: [...box.children].map(i => i.value), multi: multi.checked })], ['Annuleren']]);
  }
  function pollEl(T, m) {
    const b = m.body, el = h('div.poll'), stem = l => call('poll.vote', { id: m.id, opts: l }).catch(e => T.note(e.message, true));
    el.upd = (v, dicht) => {
      const al = new Set(Object.values(v).flat()), ik = Object.entries(v).filter(([, l]) => l.includes(S.me.id)).map(([k]) => +k), top = Math.max(1, ...Object.values(v).map(l => l.length));
      el.replaceChildren(h('b', {}, rich(b.q)), ...b.opts.map((o, i) => { const l = v[i] || [], k = h('button.po' + (ik.includes(i) ? '.mij' : '') + (dicht && l.length === top ? '.wint' : ''), { type: 'button', disabled: dicht, title: l.map(u => wie(T, u)).join(', '), onclick: () => stem(b.multi ? ik.includes(i) ? ik.filter(y => y !== i) : [...ik, i] : ik.includes(i) ? [] : [i]) }, h('i', { style: { width: (al.size ? l.length / al.size * 100 : 0) + '%' } }), h('span', {}, (ik.includes(i) ? '✓ ' : '') + o), h('em', {}, l.length)); return k; }),
        h('small', {}, `${al.size} ${al.size === 1 ? 'stem' : 'stemmen'}${dicht ? ' - gesloten' : b.multi ? ' - meer antwoorden mag' : ''}`, m.from === S.me.id && !dicht ? h('button.link', { type: 'button', onclick: () => ask('Poll sluiten', 'Niemand kan daarna nog stemmen.', 'Sluiten', () => call('poll.dicht', { id: m.id })) }, 'Sluiten') : null)); T.bottom();
    }; el.upd(m.votes || {}, !!b.dicht); return el;
  }

  // ---- verjaardagen ----
  const MND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'], datum = b => `${+b.slice(3)} ${MND[+b.slice(0, 2) - 1]}`;
  const over = (b, nu = new Date()) => { if (!b) return null; const [k, d] = b.split('-').map(Number), v = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate()), op = j => { const t = new Date(j, k - 1, d); return t.getMonth() !== k - 1 ? new Date(j, 1, 28) : t; }; let t = op(v.getFullYear()); if (t < v) t = op(v.getFullYear() + 1); return Math.round((t - v) / 864e5); }; // 29 februari telt in een gewoon jaar op de 28e
  const jarig = c => over(c?.bday) === 0, vr = () => [...S.contacts.values()].filter(c => c.state === 'friend' && !c.hulp);
  const jarigBalk = () => vr().filter(c => jarig(c) && !c.blocked && localStorage['jarig.' + c.id] !== String(new Date().getFullYear())).map(c => { const weg = () => { localStorage['jarig.' + c.id] = new Date().getFullYear(); renderMain(); }; return h('div.bar.jarig', {}, '🎂 ', h('b', {}, rich(nameOf(c))), ' is vandaag jarig! ', h('button.btn', { type: 'button', onclick: () => guard(call('send', { conv: c.conv, kind: 'wink', body: { wink: 'jarig' } }).then(() => { weg(); openConv(c.conv); })) }, 'Feliciteren'), h('button.link', { type: 'button', onclick: weg }, 'Sluiten')); });
  function verjaardagen() {
    const l = vr().filter(c => c.bday).map(c => [over(c.bday), c]).sort((a, b) => a[0] - b[0]); const mij = h('div.row'), teken = () => mij.replaceChildren(h('div.grow', {}, 'Mijn verjaardag: ', h('b', {}, S.bday ? datum(S.bday) : 'niet ingevuld')), h('button.btn', { type: 'button', onclick: () => bdayDlg(teken) }, S.bday ? 'Wijzigen…' : 'Invullen…')); teken();
    dialog('Verjaardagen', [mij, h('div.lijst2', {}, l.length ? l.map(([n, c]) => h('div.row', {}, pic(c), h('div.grow', {}, h('b', {}, rich(nameOf(c))), h('small', {}, datum(c.bday))), h('span', {}, n === 0 ? '🎂 Vandaag!' : n === 1 ? 'Morgen' : `Over ${n} dagen`))) : 'Je vrienden hebben hun verjaardag nog niet ingevuld.')], [['Sluiten']]);
  }
  function bdayDlg(klaar) { const [k0, d0] = (S.bday || '0-0').split('-').map(Number), d = h('select', {}, h('option', { value: 0 }, 'Dag'), [...Array(31)].map((_, i) => h('option', { value: i + 1, selected: d0 === i + 1 }, i + 1))), k = h('select', {}, h('option', { value: 0 }, 'Maand'), MND.map((n, i) => h('option', { value: i + 1, selected: k0 === i + 1 }, n))); const zet = async b => { S.bday = (await call('bday', b)).bday; klaar?.(); }; dialog('Mijn verjaardag', [h('div.row', {}, d, k), h('small', {}, 'Alleen je vrienden zien dit. We vragen geen geboortejaar.')], [['OK', () => zet({ dag: +d.value, maand: +k.value })], S.bday ? ['Weghalen', () => zet({})] : null, ['Annuleren']].filter(Boolean)); }

  // ---- scorebord ----
  const naam = id => id === S.me.id ? 'Jij' : nameOf(S.contacts.get(id)), isBeker = id => (S.beker || []).includes(id);
  async function score() {
    const box = h('div.kol'), sel = h('select', { onchange: () => laad().catch(e => fail(box.closest('.dlg'), e)) }, h('option', { value: '' }, 'Alle spelletjes'), Object.entries(GAMES).map(([k, n]) => h('option', { value: k }, n))); let d, deel = 'week';
    const tabs = h('div.keus3.tabs2', {}, [['week', 'Deze week'], ['alles', 'Altijd']].map(([k, l]) => h('button' + (k === deel ? '.on' : ''), { type: 'button', onclick(e) { deel = k; tabs.querySelector('.on').classList.remove('on'); e.currentTarget.classList.add('on'); draw(); } }, l)));
    const draw = () => { const l = d[deel]; box.replaceChildren(d.beker.length ? h('div.bekers', {}, '🏆 Winnaar van vorige week: ', h('b', {}, d.beker.map(naam).join(' en '))) : '', h('div.lijst2', {}, l.length ? l.map((r, i) => { const pl = l.findIndex(y => y.w === r.w && y.n === r.n), u = r.id === S.me.id ? S.me : S.contacts.get(r.id); return h('div.row' + (r.id === S.me.id ? '.ik' : ''), {}, h('span.pl', {}, r.w ? ['🥇', '🥈', '🥉'][pl] || pl + 1 + '.' : '-'), pic(u), h('div.grow', {}, h('b', {}, rich(naam(r.id))), h('small', {}, `${r.n} gespeeld`)), h('b', {}, `${r.w} gewonnen`)); }) : deel === 'week' ? 'Deze week is er nog niet gespeeld. Wie begint?' : 'Er zijn nog geen spelletjes gespeeld.')); };
    const laad = async () => { d = await call('score', { kind: sel.value }); S.beker = d.beker; draw(); }; await laad(); dialog('Scorebord', [tabs, sel, box, h('small', {}, 'Jij en je vrienden. Wie in een week het vaakst wint, draagt de week erna de beker achter zijn naam.')], [['Sluiten']]);
  }

  // ---- toernooi ----
  const CUP = ['ttt', 'four', 'mines', 'dam', 'chess', 'sea', 'pest', 'sol', 'gems'], cups = new Map();
  const cupStart = T => { const s = h('select', {}, CUP.map(k => h('option', { value: k }, GAMES[k]))); dialog('Toernooi beginnen', [h('label', {}, 'Welk spel?', s), h('small', {}, 'Iedereen speelt één keer tegen iedereen. Winst is 3 punten, gelijkspel 1. Je hebt 3 tot 8 spelers nodig.')], [['Beginnen', async () => { const r = await call('cup.start', { conv: T.id, kind: s.value }); setTimeout(() => guard(cupDlg(T, r.id))); }], ['Annuleren']]); };
  async function cupDlg(T, id) {
    const st = (await call('cup.get', { id })).cup, box = h('div.kol.cup'), kn = (t, cmd, m = {}, c = '') => h('button.btn' + c, { type: 'button', onclick: wrap(box, () => call(cmd, { id, ...m })) }, t), n = i => wie(T, i);
    const draw = c => {
      const ik = c.stand.some(s => s.id === S.me.id), baas = c.owner === S.me.id || !T.c.members.some(m => m.id === c.owner);
      if (c.fase === 'open') return box.replaceChildren(h('div', {}, `Wie doet er mee? (${c.stand.length} van maximaal ${c.max})`), h('div.spelers', {}, c.stand.map(s => h('span', {}, n(s.id)))), h('div.row', {}, ik ? kn('Toch niet', 'cup.mee', { on: false }) : kn('Meedoen', 'cup.mee', { on: true }, '.hoofd'), baas && ik ? Object.assign(kn('Beginnen', 'cup.begin', {}, '.hoofd'), { disabled: c.stand.length < 3 }) : null), c.stand.length < 3 ? h('small', {}, 'Er zijn minstens 3 spelers nodig.') : '');
      const speel = i => h('button.btn.hoofd', { type: 'button', onclick: wrap(box, async () => { const r = await call('cup.speel', { id, m: i }); await T.openGame(r.game); }) }, c.matches[i].game ? 'Verder' : 'Spelen');
      box.replaceChildren(c.fase === 'klaar' ? h('div.bekers', {}, c.stand[0]?.p ? ['🏆 ', h('b', {}, c.stand.filter(s => s.p === c.stand[0].p && s.w === c.stand[0].w).map(s => n(s.id)).join(' en ')), ' wint het toernooi!'] : 'Dit toernooi is gestopt.') : '', h('table.stand', {}, h('tr', {}, ['', 'Speler', 'W', 'G', 'V', 'Punten'].map(t => h('th', {}, t))), c.stand.map((s, i) => h('tr' + (s.id === S.me.id ? '.ik' : ''), {}, [i + 1, rich(n(s.id)), s.w, s.g, s.v, h('b', {}, s.p)].map(t => h('td', {}, t))))),
        h('div.lijst2', {}, c.matches.map((m, i) => h('div.row' + ([m.a, m.b].includes(S.me.id) ? '.ik' : ''), {}, h('div.grow', {}, h('span' + (m.w === m.a ? '.wn' : ''), {}, rich(n(m.a))), ' - ', h('span' + (m.w === m.b ? '.wn' : ''), {}, rich(n(m.b)))), m.w === 0 ? 'Gelijk' : m.w ? '✓' : c.fase === 'bezig' && [m.a, m.b].includes(S.me.id) ? speel(i) : c.fase === 'bezig' ? m.game ? 'Bezig' : 'Nog niet' : '-'))), c.fase === 'bezig' && baas ? h('button.link', { type: 'button', onclick: () => ask('Toernooi stoppen', 'De stand van nu telt dan als einduitslag.', 'Stoppen', () => call('cup.stop', { id })) }, 'Toernooi stoppen…') : '');
    };
    draw(st); cups.set(id, draw); dialog('Toernooi ' + GAMES[st.kind], box, [['Sluiten']]).onclose(() => cups.delete(id));
  }
  const kaart = (ic, t, s, k, fn) => h('div.card', {}, ic, h('div', {}, t, h('small', {}, s)), h('button.btn', { type: 'button', onclick: fn }, k));

  // ---- samen kijken ----
  function kijkDlg(T) {
    const u = h('input', { required: true, maxLength: 300, placeholder: 'https://www.youtube.com/watch?v=…' });
    dialog('Samen YouTube kijken', [h('label', {}, 'Link van YouTube', u), h('small', {}, 'Zoek de video op YouTube en plak de link hier. Iedereen in het gesprek die meekijkt, ziet hetzelfde stukje. Pauzeren of doorspoelen geldt voor allemaal.')], [['Beginnen', async () => { const v = ytId(u.value); if (!v) throw new Error('Plak een link van YouTube'); let titel = ''; try { titel = (await (await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${v}`, { signal: AbortSignal.timeout(4000) })).json()).title || ''; } catch {} await call('kijk.start', { conv: T.id, url: u.value, titel: titel.slice(0, 150) }); kijken(T, v); }], ['Annuleren']]);
  }
  const speler = (v, extra = '') => h('iframe', { src: `${KIJK}?v=${v}${extra}`, title: 'YouTube', allow: 'autoplay; encrypted-media', referrerPolicy: 'strict-origin-when-cross-origin' });
  function kijken(T, v) {
    if (T.kijk?.v === v) return; T.kijk?.stop(); const f = speler(v), fout = h('div.sys.fail', { hidden: true }), oorsprong = new URL(KIJK).origin; let klaar = false; const zet = k => klaar && f.contentWindow?.postMessage({ t: 'zet', speelt: k.speelt, pos: k.pos }, oorsprong);
    const hoor = async e => { if (e.source !== f.contentWindow || e.origin !== oorsprong) return; const d = e.data || {}; if (d.t === 'klaar') { klaar = true; try { const { k } = await call('kijk.get', { conv: T.id, v }); if (k) zet(k); else { zet({ speelt: true, pos: 0 }); call('kijk.zet', { conv: T.id, v, speelt: true, pos: 0 }).catch(() => {}); } } catch {} } if (d.t === 'stand') call('kijk.zet', { conv: T.id, v, speelt: !!d.speelt, pos: +d.pos || 0 }).catch(() => {}); if (d.t === 'fout') { fout.textContent = String(d.tekst || '').slice(0, 200); fout.hidden = false; } };
    addEventListener('message', hoor); const stop = () => { removeEventListener('message', hoor); T.kijkEl.replaceChildren(); T.kijk = null; T.bottom(); }; T.kijk = { v, zet, stop };
    T.kijkEl.replaceChildren(h('div.kijk', {}, h('div.row', {}, h('b.grow', {}, 'Samen kijken'), h('button.btn', { type: 'button', onclick: () => kijkDlg(T) }, 'Andere video…'), h('button.btn', { type: 'button', onclick: stop }, 'Stoppen')), f, fout)); T.bottom(true);
  }

  // ---- Mijn plekje ----
  const gezien = id => +localStorage['plek.' + id] || 0, ster = c => c.plek > gezien(c.id) ? h('button.ster', { type: 'button', title: 'Nieuw op het plekje van ' + nameOf(c), onclick: e => { e.stopPropagation(); guard(plek(c.id)); }, ondblclick: e => e.stopPropagation() }, '✨') : null;
  async function plek(id) {
    let p = (await call('plek.get', { id })).plek, bewerk = false; const ik = id === S.me.id, u = ik ? S.me : S.contacts.get(id), nm = ik ? S.me.name : nameOf(u), el = h('div.plek'); if (!ik) { localStorage['plek.' + id] = p.ts; const c = S.contacts.get(id); if (c) c.plek = p.ts; renderMain(); }
    const doe = fn => wrap(el, async e => { const r = await fn(e); if (r?.plek) { p = r.plek; draw(); } });
    const draw = () => {
      el.style.setProperty('--ph', p.kleur); const v = ytId(p.lied), kop = h('div.pkop', {}, pic(u), h('div.grow', {}, h('h3', {}, rich(p.titel || (ik ? 'Mijn plekje' : `Het plekje van ${nm}`))), h('div', {}, rich(nm))), ik ? h('button.btn', { type: 'button', onclick: () => { bewerk = !bewerk; draw(); } }, bewerk ? 'Klaar' : 'Bewerken') : null);
      const lied = h('div.plied'); if (p.lied && !bewerk) lied.append('♫ ', v ? h('button.link', { type: 'button', onclick: () => lied.replaceChildren(speler(v, '&los=1')) }, 'Lievelingslied afspelen') : p.lied);
      const vorm = bewerk && (() => { const t = h('input', { maxLength: 80, value: p.titel, placeholder: 'Mijn plekje' }), b = h('textarea', { rows: 5, maxLength: 4000, value: p.tekst, placeholder: 'Vertel iets over jezelf…' }), l = h('input', { maxLength: 200, value: p.lied, placeholder: 'Naam van een lied, of een link van YouTube' }), k = h('input', { type: 'range', min: 0, max: 360, value: p.kleur, oninput() { el.style.setProperty('--ph', this.value); } }); return h('div.kol', {}, h('label', {}, 'Titel', t), h('label', {}, 'Over mij', b), h('label', {}, 'Lievelingslied', l), h('label', {}, 'Kleur', k), h('button.btn.hoofd', { type: 'button', onclick: doe(async () => { const r = await call('plek.zet', { titel: t.value, tekst: b.value, lied: l.value, kleur: +k.value }); bewerk = false; return r; }) }, 'Opslaan')); })();
      const foto = f => h('figure', {}, h('img', { src: `${BASE}/f/${f.file}`, alt: f.tekst, loading: 'lazy', onclick: () => view({ file: f.file, name: f.tekst || 'foto.jpg' }) }), f.tekst ? h('figcaption', {}, rich(f.tekst)) : null, bewerk ? h('button.weg', { type: 'button', title: 'Foto weghalen', onclick: doe(() => call('plek.fotoweg', { id: f.id })) }, '✕') : null);
      const erbij = h('button.btn', { type: 'button', onclick: async () => { const [f] = await chooseFile('image/*'); if (!f) return; const im = h('img', { src: URL.createObjectURL(f), alt: '', style: { maxWidth: '100%', maxHeight: '200px', margin: '0 auto' } }), t = h('input', { maxLength: 200 }); dialog('Foto toevoegen', [im, h('label', {}, 'Onderschrift (hoeft niet)', t)], [['Toevoegen', async () => { const r = await upload(await shrink(f, 1600, false, 'image/jpeg'), 'foto.jpg'); p = (await call('plek.foto', { file: r.id, tekst: t.value })).plek; draw(); }], ['Annuleren']]); } }, 'Foto toevoegen…');
      const g = h('textarea', { rows: 2, maxLength: 500, placeholder: ik ? 'Schrijf iets in je gastenboek…' : `Laat iets achter voor ${nm}…` }), schrijf = h('button.btn', { type: 'button', onclick: doe(async () => { if (!g.value.trim()) { g.focus(); return; } return call('gast.zet', { id, tekst: g.value }); }) }, 'In het gastenboek zetten');
      el.replaceChildren(kop, ...(vorm ? [vorm] : [p.tekst ? h('div.ptekst', {}, rich(p.tekst)) : ik ? h('div.leeg', {}, 'Je plekje is nog leeg. Klik op Bewerken en vertel iets over jezelf. Alleen je vrienden kunnen het zien.') : '', lied]), h('h4', {}, `Foto’s (${p.fotos.length})`), h('div.pfotos', {}, p.fotos.map(foto)), ik ? erbij : '', h('h4', {}, 'Gastenboek'), g, schrijf,
        ...p.gasten.map(r => h('div.gast', {}, h('img', { src: src(r.avatar), alt: '' }), h('div.grow', {}, h('div', {}, h('b', {}, rich(r.van === S.me.id ? S.me.name : nameOf(S.contacts.get(r.van) || r))), h('small', {}, ` ${new Date(r.ts).toLocaleDateString('nl-NL')} ${time(r.ts)}`)), h('div', {}, rich(r.tekst))), ik || r.van === S.me.id ? h('button.weg', { type: 'button', title: 'Weghalen', onclick: doe(() => call('gast.weg', { id: r.id })) }, '✕') : null, r.van !== S.me.id ? h('button.weg', { type: 'button', title: 'Melden', onclick: () => meld({ id: r.van, name: r.name }, 0, { gast: r.id }) }, '⚑') : null)), ik ? '' : h('button.link', { type: 'button', onclick: () => meld(u, 0, { plek: 1 }) }, 'Dit plekje melden…'));
    };
    draw(); dialog(ik ? 'Mijn plekje' : 'Plekje van ' + nm, el, [['Sluiten']], true);
  }

  // ---- eigen geluid per vriend ----
  function vriendGeluid(c) {
    const k = 'v' + c.id, box = h('div.kol'), doe = fn => wrap(box, async () => { await fn(); draw(); }), draw = () => { const nu = ownName(k); box.replaceChildren(h('div.row', {}, h('div.grow', {}, 'Nu: ', h('b', {}, nu || 'Standaard')), h('button.btn', { type: 'button', onclick: () => sound(nu ? k : 'online', true) }, '▶'), nu ? h('button.btn', { type: 'button', title: 'Terug naar standaard', onclick: doe(() => setOwn(k)) }, '✕') : null), h('div.deunen', {}, DEUN.map(([n], i) => h('button.btn' + (nu === n ? '.on' : ''), { type: 'button', onclick: doe(async () => { await setDeun(k, i); sound(k, true); }) }, n))), h('button.btn', { type: 'button', onclick: async () => { const [f] = await chooseFile('audio/*'); if (f) await doe(async () => { await setOwn(k, f); sound(k, true); })(); } }, 'Eigen bestand kiezen…')); }; draw();
    dialog('Geluid van ' + nameOf(c), [h('div', {}, `Dit hoor je als ${nameOf(c)} online komt.`), box, h('small', {}, 'Alleen jij hoort dit, en alleen op dit apparaat.')], [['Sluiten']]);
  }

  /** Berichtsoorten die hier getekend worden; undefined = niet van ons. */
  const teken = (T, m) => { const b = m.body, mine = m.from === S.me.id; return m.kind === 'poll' ? h('div.say', {}, pollEl(T, m)) : m.kind === 'cup' ? h('div.say', {}, kaart(h('span', {}, '🏆'), 'Toernooi ' + b.name, 'Iedereen tegen iedereen', 'Bekijken', () => guard(cupDlg(T, b.cup)))) : m.kind === 'kijk' ? h('div.say', {}, kaart(h('span', {}, '📺'), b.titel || 'YouTube', mine ? 'Je kijkt samen' : 'Samen YouTube kijken', 'Meekijken', () => kijken(T, b.v))) : undefined; };
  const inLog = (T, id) => T?.log.querySelector(`[data-id="${id | 0}"]`);
  const EV = chats => ({
    react(m) { inLog(chats.get(m.conv), m.id)?.reacts?.(m.reacts); }, poll(m) { inLog(chats.get(m.conv), m.id)?.querySelector('.poll')?.upd(m.votes, m.dicht); },
    cup(m) { cups.get(m.cup.id)?.(m.cup); }, kijk(m) { const T = chats.get(m.conv); if (T?.kijk?.v === m.k.v) T.kijk.zet(m.k); },
    plek(m) { const c = S.contacts.get(m.id); if (c) { c.plek = m.ts; renderMain(); } }, gast(m) { if (x.CHATWIN) return; const c = S.contacts.get(m.van); if (c && quiet()) { sound('mail'); toast({ user: c, text: 'heeft in je gastenboek geschreven' }); } },
  });
  const samen = T => [['Poll maken…', () => pollDlg(T)], ['Samen YouTube kijken…', () => kijkDlg(T)], !T.c.dm && ['Toernooi beginnen…', () => cupStart(T)]].filter(Boolean);
  return { reacts, reactPop, teken, EV, samen, jarig, jarigBalk, verjaardagen, bdayDlg, score, isBeker, ster, plek, vriendGeluid };
}
