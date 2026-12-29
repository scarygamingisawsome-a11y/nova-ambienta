/* Cijeli dom: zajednički tlocrt i 3D, povlačenje prostorija, spajanje i razdvajanje.
   Računanje je u dom.js i model.js, a ovdje su prikaz i radnje. Planer (planer.js) predaje svoj kontekst. */
(function (root) {
  'use strict';
  const NA = root.NA, G = NA.geo, M = NA.model, SL = NA.slaganje, esc = NA.tlocrt.esc, cm = G.cm;
  const BOJE = { kuhinja: '#efe0c8', dnevni: '#e9e4d2', spavaca: '#dfe4d6', djecija: '#ecdcc9', kupatilo: '#d9e2e1', hodnik: '#eee8dd', garderoba: '#e6ddd6', radna: '#dde2d3', druga: '#ebe5da' };
  const boja = t => BOJE[t] || '#e8e1d2', f1 = v => Math.round(v * 10) / 10;

  /* ---------- crtež prostorija; koordinate su u milimetrima ---------- */
  function put(k, x, y) { return 'M' + k.tacke.map(p => `${f1(p[0] + x)} ${f1(p[1] + y)}`).join('L') + 'Z'; }
  function otvoriCrtez(k, l, x, y, deb) {
    return l.map(o => {
      const z = !o.odraz && k.zidovi.find(q => q.id === o.wallId); if (!z || o.offsetMm == null || !(o.widthMm > 0)) return '';
      const t = (s, d) => { const p = G.naZidu(z, s, d); return `${f1(p[0] + x)} ${f1(p[1] + y)}`; }, a = o.offsetMm, b = a + o.widthMm;
      if (o.type === 'window') return `<path d="M${t(a, 0)}L${t(b, 0)}" stroke="#fdfaf4" stroke-width="${deb * .56}"/><path d="M${t(a, 0)}L${t(b, 0)}" stroke="#8fa9ad" stroke-width="${deb * .2}"/>`;
      return `<path d="M${t(a, 0)}L${t(b, 0)}" stroke="#fdfaf4" stroke-width="${deb * 1.1}"/>`;
    }).join('');
  }
  /* mala skica gotovog rasporeda */
  function skica(p) {
    const l = (p.sobe || []).map(s => ({ s, k: G.kontura({ shape: 'rect', widthMm: s.w, depthMm: s.d }) })); if (!l.length) return '';
    const x0 = Math.min(...l.map(q => q.s.x)), y0 = Math.min(...l.map(q => q.s.y)), w = Math.max(...l.map(q => q.s.x + q.s.w)) - x0, h = Math.max(...l.map(q => q.s.y + q.s.d)) - y0, deb = Math.max(w, h) / 62, r = deb * 1.6;
    return `<svg class="pl-skica" viewBox="${x0 - r} ${y0 - r} ${w + 2 * r} ${h + 2 * r}" aria-hidden="true" fill="none">${l.map(({ s, k }) => `<path d="${put(k, s.x, s.y)}" fill="${boja(s.tip)}" stroke="#3a332c" stroke-width="${deb}"/>`).join('')}${l.map(({ s, k }) => otvoriCrtez(k, s.otvori || [], s.x, s.y, deb)).join('')}</svg>`;
  }

  NA.DomPrikaz = function (ctx) {
    const { st, S, svgE, polje, platno } = ctx, dom = () => S.dom, soba = id => dom().sobe.find(s => s.id === id), ime = s => NA.dom.naziv(s, dom());
    const mala = t => t.charAt(0).toLowerCase() + t.slice(1);
    let kadar = null;                                     /* { px, x0, y0 }: mm po tački i gornji lijevi ugao */
    const spojevi = document.createElement('div'); spojevi.className = 'pl-spojevi'; polje.append(spojevi);
    const susjediSobe = id => { const v = new Map(); NA.dom.susjedi(dom()).forEach(q => { const d = q.a === id ? q.b : q.b === id ? q.a : null; if (d && (!v.has(d) || v.get(d).duzina < q.duzina)) v.set(d, q); }); return [...v].map(([d, q]) => ({ id: d, zid: q })).filter(q => q.zid.duzina >= 300).sort((a, b) => b.zid.duzina - a.zid.duzina); };

    /* ---------- tlocrt cijelog doma ---------- */
    function izracunajKadar(w, h) {
      const o = NA.dom.okvir(dom()), rub = ctx.usko() ? 26 : 76, gore = ctx.usko() ? 72 : 34, dolje = ctx.usko() ? 20 : 34, px = Math.max((o.w || 1) / (w - 2 * rub), (o.d || 1) / (h - gore - dolje)) / Math.max(1, st.zum);
      kadar = { px, x0: (o.x0 + o.x1) / 2 + st.dx - w * px / 2, y0: (o.y0 + o.y1) / 2 + st.dy - (gore + (h - gore - dolje) / 2) * px };
    }
    function namjestaj(s) {
      if (!s.m.elements.length) return ''; const o = SL.okolina(s.m);
      return s.m.elements.filter(q => q.z0 < 1200).map(q => { const r = SL.trag(o, q).r; return `<rect x="${f1(r.x0 + s.x)}" y="${f1(r.y0 + s.y)}" width="${f1(r.x1 - r.x0)}" height="${f1(r.y1 - r.y0)}"/>`; }).join('');
    }
    function natpis(s, k, px) {
      const p = k.podovi.slice().sort((a, b) => (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0))[0], sir = (p.x1 - p.x0) / px - 8, n = ime(s), fs = Math.max(11, Math.min(15, sir / Math.max(4, Math.max(...n.split(' ').map(t => t.length))) / .56));
      const red = []; for (const t of n.split(' ')) { const zad = red[red.length - 1]; if (zad && (zad + ' ' + t).length * fs * .55 < sir) red[red.length - 1] = zad + ' ' + t; else red.push(t); }
      const vis = (p.y1 - p.y0) / px, mj = sir > 62 && vis > (red.length + 1) * fs * 1.3 + 6, x = (p.x0 + p.x1) / 2 + s.x, y = (p.y0 + p.y1) / 2 + s.y - ((red.length - 1 + (mj ? 1 : 0)) / 2 - .32) * fs * 1.22 * px;
      const t = (v, i, c) => `<text x="${f1(x)}" y="${f1(y + i * fs * 1.22 * px)}" font-size="${f1((c ? Math.max(11, fs - 2) : fs) * px)}" stroke-width="${f1(3.5 * px)}"${c ? ` class="${c}"` : ''}>${esc(v)}</text>`;
      return red.map((v, i) => t(v, i)).join('') + (mj ? t(`${cm(k.W)} × ${cm(k.D)}`, red.length, 'dm-mj') : '');
    }
    function crtaj2(w, h) {
      if (!drzi || !drzi.kren) izracunajKadar(w, h); const { px, x0, y0 } = kadar, deb = Math.max(110, 4 * px), l = dom().sobe.map(s => ({ s, k: G.kontura(s.m.room) })).sort((a, b) => (a.s.id === st.domSoba) - (b.s.id === st.domSoba));
      const sel = l.find(q => q.s.id === st.domSoba), par = st.domPar && zidPara();
      svgE.innerHTML = `<svg class="dm" width="${w}" height="${h}" viewBox="${f1(x0)} ${f1(y0)} ${f1(w * px)} ${f1(h * px)}" role="group" aria-label="Tlocrt: ${esc(l.map(q => ime(q.s)).join(', '))}">
        ${l.map(({ s, k }) => `<g class="dm-soba${s.id === st.domSoba ? ' sel' : ''}" data-dm="${s.id}" tabindex="0" role="button" aria-pressed="${s.id === st.domSoba}" aria-label="${esc(ime(s))}, ${cm(k.W)} puta ${cm(k.D)} centimetara"><path class="dm-pod" d="${put(k, s.x, s.y)}" fill="${boja(s.m.projectType)}" stroke="#3a332c" stroke-width="${f1(deb)}"/><g class="dm-el" stroke-width="${f1(px)}">${namjestaj(s)}</g></g>`).join('')}
        <g fill="none" pointer-events="none">${l.map(({ s, k }) => otvoriCrtez(k, s.m.openings, s.x, s.y, deb)).join('')}</g>
        ${sel ? `<path d="${put(sel.k, sel.s.x, sel.s.y)}" fill="none" stroke="#522b32" stroke-width="${f1(3.5 * px)}" pointer-events="none"/>` : ''}
        ${par ? `<path d="M${par.x0} ${par.y0}L${par.x1} ${par.y1}" stroke="#522b32" stroke-width="${f1(8 * px)}" stroke-linecap="round" pointer-events="none"/>` : ''}
        <g class="dm-n" pointer-events="none">${l.map(({ s, k }) => natpis(s, k, px)).join('')}</g></svg>`;
      dugmeSpoja(par, w, h);
    }
    const zidPara = () => { const [a, b] = st.domPar || []; if (!soba(a) || !soba(b)) return null; const q = susjediSobe(a).find(x => x.id === b); return q && q.zid; };
    /* jedno dugme na zajedničkom zidu, samo kad je zid izabran */
    function dugmeSpoja(z, w, h) {
      if (!z || st.prikaz === '3d') { spojevi.innerHTML = ''; return; } const x = ((z.x0 + z.x1) / 2 - kadar.x0) / kadar.px, y = ((z.y0 + z.y1) / 2 - kadar.y0) / kadar.px;
      spojevi.innerHTML = `<button type="button" class="dugme pl-spoji" data-dm-spoji="${st.domPar.join()}" style="left:${f1(Math.max(76, Math.min(w - 76, x)))}px;top:${f1(Math.max(80, Math.min(h - 80, y)))}px">Spoji u jednu</button>`;
    }
    function crtaj3() {
      const M3 = ctx.napravi3(); if (!M3) return ctx.bez3d('Ovaj uređaj ne podržava 3D. Tlocrt i sve ostalo rade kao i inače.'); ctx.bez3d(''); platno.style.touchAction = ''; platno.setAttribute('aria-label', '3D prikaz: ' + dom().sobe.map(ime).join(', '));
      M3.oy = 0; M3.postaviDom(dom(), { aktivna: st.domSoba }); ctx.stavka3().osvjezi(); spojevi.innerHTML = '';
    }
    const crtaj = (u3, w, h) => { if (u3) crtaj3(); else crtaj2(w, h); };

    /* ---------- panel ---------- */
    function panel() {
      const d = dom(), s = st.domSoba && soba(st.domSoba), posao = d.vrsta === 'posao'; if (!s) st.domSoba = null; if (s) return listSobe(s);
      const red = q => { const k = G.kontura(q.m.room); return `<li><button type="button" class="pl-otvor" id="dr-${q.id}" data-dm-izaberi="${q.id}"><span class="pl-dm-b" style="background:${boja(q.m.projectType)}"></span><span><strong>${esc(ime(q))}</strong><span>${cm(k.W)} × ${cm(k.D)} cm${k.povrsina != null ? ', ' + G.m2(k.povrsina) : ''}</span></span></button></li>`; }, pov = NA.dom.povrsina(d);
      return `<h3 class="naslov" tabindex="-1">Cijeli ${posao ? 'prostor' : 'dom'}</h3><p class="uz">${d.sobe.length > 1 ? 'Dodirnite prostoriju da je uredite. Na tlocrtu je možete povući, a dodirom na zid između dvije spojiti ih u jednu.' : 'Dodajte sljedeću prostoriju i sama će stati uz ovu.'}</p>
        <ul class="pl-otvori">${d.sobe.map(red).join('')}</ul>${pov != null && d.sobe.length > 1 ? `<p class="pl-povrsina"><span>Ukupno</span><b>${G.m2(pov)}</b></p>` : ''}
        <div class="sl-ur-r"><button type="button" class="dugme" data-r="novaSoba">Dodaj prostoriju</button></div>
        <details class="dodatno" id="d-np"><summary>Naziv plana</summary><div class="polja">${ctx.unos('nazivPlana', posao ? 'Kako zovete ovaj prostor?' : 'Kako zovete ovaj dom?', q => q.naziv, (q, v) => { q.naziv = v; }, { dom: 1, max: 60, ph: posao ? 'Npr. Kafić u Titovoj' : 'Npr. Stan na Ilidži' })}</div></details>`;
    }
    function listSobe(s) {
      const k = G.kontura(s.m.room), sus = susjediSobe(s.id), sp = s.m.room.shape === 'spoj' || (s.m.spojeno && s.m.spojeno.length > 1), sam = dom().sobe.length < 2, IK = ctx.ikona;
      return `<div class="sl-ur-g pl-ur-sobe"><div><h3 class="naslov" tabindex="-1">${esc(ime(s))}</h3><p>${cm(k.W)} × ${cm(k.D)} cm${k.povrsina != null ? ', ' + G.m2(k.povrsina) : ''}, ${NA.slagac.mnozina(s.m.elements.length)}</p></div><button type="button" class="dugme sl-gotovo okvir" data-dm="zatvori">Zatvori</button></div>
        <button type="button" class="dugme veliko pl-udji" data-dm-udji="${s.id}">Uredi ovu prostoriju</button>
        ${sus.length ? `<div class="sl-polje" role="group" aria-labelledby="dms-n"><h4 id="dms-n">Spoji u jednu prostoriju s</h4><div class="cipovi">${sus.map(q => `<button type="button" class="cip" id="dms-${q.id}" data-dm-spoji="${s.id},${q.id}">${esc(ime(soba(q.id)))}</button>`).join('')}</div><p class="sl-biljeska">Zid između nestaje, a elementi ostaju.</p></div>` : ''}
        ${sp ? `<div class="sl-polje"><button type="button" class="dugme okvir" data-dm-razdvoji="${s.id}">Razdvoji na zasebne prostorije</button></div>` : ''}
        ${sam ? '' : `<div class="sl-polje"><h4>Pomjeri</h4><div class="sl-pomaci" role="group" aria-label="Pomjeri prostoriju">${[['lijevo', 'Lijevo', -100, 0], ['desno', 'Desno', 100, 0], ['gore', 'Gore', 0, -100], ['dolje', 'Dolje', 0, 100]].map(([i, t, x, y]) => `<button type="button" class="sl-str" id="dmp-${i}" data-dm-pom="${x},${y}">${IK(i)}<span>${t}</span></button>`).join('')}</div></div>`}
        <div class="sl-polje polja">${ctx.unos('nazivSobe', 'Naziv prostorije', () => s.m.naziv, (d, v) => { const q = d.sobe.find(x => x.id === s.id); if (q) q.m.naziv = v; }, { dom: 1, max: 60, ph: ime(s) })}</div>
        <div class="sl-ur-r"><button type="button" class="dugme okvir" data-dm="kopiraj">Kopiraj</button><button type="button" class="dugme okvir" data-dm="obrisi">Obriši</button></div>`;
    }

    /* ---------- radnje ---------- */
    function izaberi(id) { ctx.potvrdi(); if (id && st.domSoba === id) return ctx.uSobu(id, 'dodaj', { bezSkrola: 1 }); st.domPar = null; st.domSoba = id; st.domKartica = 'sobe'; ctx.slozi({ vrh: 1 }); }
    function spoji(a, b) {
      ctx.potvrdi(); const moze = NA.dom.mozeSpojiti(dom(), a, b); if (!moze.ok) return NA.poruka(moze.poruka); const r = S.spoji(a, b); st.domPar = null; if (!r.ok) return NA.poruka(r.poruka);
      st.domSoba = r.id; ctx.slozi({ vrh: 1, fokus: '.naslov' }); NA.poruka(r.poruka, ctx.ponisti);
    }
    function razdvoji(id) {
      ctx.potvrdi(); const r = S.razdvoji(id); if (!r.ok) return NA.poruka(r.poruka); st.domPar = null; if (st.ekran === 'dom') { st.domSoba = null; ctx.slozi({ vrh: 1, fokus: '.naslov' }); } else ctx.uDom('sobe', { bezSkrola: 1 }); NA.poruka(r.poruka, ctx.ponisti);
    }
    const RADNJE = {
      zatvori() { ctx.potvrdi(); st.domSoba = st.domPar = null; ctx.slozi({ vrh: 1, fokus: '.naslov' }); },
      kopiraj() { const n = ime(soba(st.domSoba)), id = S.kopirajSobu(st.domSoba); if (id) st.domSoba = id; ctx.slozi({ vrh: 1, fokus: '.naslov' }); NA.poruka(`${n}: kopija je dodana u dom.`, ctx.ponisti); },
      obrisi() { const n = ime(soba(st.domSoba)); S.ukloniSobu(st.domSoba); st.domSoba = null; ctx.slozi({ vrh: 1, fokus: '.naslov' }); NA.poruka(`${n}: obrisano.`, ctx.vrati); }
    };
    const pomjeri = (id, dx, dy) => { ctx.potvrdi(); const s = soba(id); if (!s) return; S.pomjeriSobu(id, s.x + dx, s.y + dy); ctx.slozi(); };
    function klik(b, d) {
      if (d.dm) { if (RADNJE[d.dm]) RADNJE[d.dm](); return; }
      if (d.dmIzaberi) return izaberi(d.dmIzaberi); if (d.dmUdji) return ctx.uSobu(d.dmUdji, 'dodaj', { bezSkrola: 1 }); if (d.dmSpoji) return performance.now() - parOd < 400 && spojevi.contains(b) ? undefined : spoji(...d.dmSpoji.split(',')); if (d.dmRazdvoji) return razdvoji(d.dmRazdvoji); if (d.dmPom) return pomjeri(st.domSoba, ...d.dmPom.split(',').map(Number));
    }

    /* ---------- dodir i povlačenje na tlocrtu ---------- */
    /* dugme „Spoji“ se pojavi pod prstom, pa ga isti dodir ne smije i pritisnuti */
    let parOd = -1e4;
    let drzi = null, okv = 0; const mm = e => { const r = polje.getBoundingClientRect(); return [kadar.x0 + (e.clientX - r.left) * kadar.px, kadar.y0 + (e.clientY - r.top) * kadar.px]; };
    /* zajednički zid pod prstom */
    function zidPod(p, tol) { let n = null; for (const q of NA.dom.susjedi(dom())) { if (q.duzina < 300) continue; const d = Math.hypot(Math.max(q.x0 - p[0], 0, p[0] - q.x1), Math.max(q.y0 - p[1], 0, p[1] - q.y1)); if (d < tol && (!n || d < n.d)) n = { d, q }; } return n && n.q; }
    svgE.addEventListener('pointerdown', e => {
      if (st.ekran !== 'dom' || e.button || !kadar) return; const g = e.target.closest('[data-dm]'), id = g && g.dataset.dm, p = mm(e), s = id && soba(id), dodir = e.pointerType !== 'mouse';
      drzi = { x: e.clientX, y: e.clientY, id, zid: zidPod(p, (dodir ? 13 : 7) * kadar.px), ox: s ? p[0] - s.x : 0, oy: s ? p[1] - s.y : 0, moze: s && dom().sobe.length > 1 && (!dodir || st.domSoba === id), od: s && { x: s.x, y: s.y }, dx: st.dx, dy: st.dy };
      polje.setPointerCapture(e.pointerId);
    });
    polje.addEventListener('pointermove', e => {
      if (!drzi || st.ekran !== 'dom') return; const dx = e.clientX - drzi.x, dy = e.clientY - drzi.y; if (!drzi.kren && Math.hypot(dx, dy) < 6) return;
      if (!drzi.moze) { if (st.zum > 1.01) { st.dx = drzi.dx - dx * kadar.px; st.dy = drzi.dy - dy * kadar.px; crtaj2(polje.clientWidth, polje.clientHeight); } drzi.klizi = true; return; }
      const s = soba(drzi.id); if (!drzi.kren) { drzi.kren = true; st.vuce = true; st.domPar = null; if (st.domSoba !== drzi.id) { st.domSoba = drzi.id; ctx.slozi(); } }
      const p = mm(e), c = NA.dom.hvataj(dom(), drzi.id, p[0] - drzi.ox, p[1] - drzi.oy); if (c.x === s.x && c.y === s.y) return; s.x = c.x; s.y = c.y; if (!okv) okv = requestAnimationFrame(() => { okv = 0; if (st.ekran === 'dom' && st.prikaz === '2d') crtaj2(polje.clientWidth, polje.clientHeight); });
    });
    function pusti(prekid) {
      const q = drzi; if (!q) return; drzi = null; st.vuce = false; const s = q.id && soba(q.id);
      if (q.kren) { const n = { x: s.x, y: s.y }; Object.assign(s, q.od); if (!prekid && (n.x !== q.od.x || n.y !== q.od.y)) S.pomjeriSobu(q.id, n.x, n.y); return ctx.slozi(); } if (prekid || q.klizi) return;
      if (q.zid) { st.domPar = [q.zid.a, q.zid.b]; parOd = performance.now(); st.domSoba = null; ctx.slozi(); return; }
      if (q.id) return izaberi(q.id); st.domPar = null; if (st.domSoba) RADNJE.zatvori(); else ctx.slozi();
    }
    polje.addEventListener('pointerup', () => { if (st.ekran === 'dom') pusti(false); }); polje.addEventListener('pointercancel', () => pusti(true));
    svgE.addEventListener('keydown', e => {
      const g = e.target.closest && e.target.closest('[data-dm]'); if (!g || st.ekran !== 'dom') return; const id = g.dataset.dm, k = { ArrowLeft: [-100, 0], ArrowRight: [100, 0], ArrowUp: [0, -100], ArrowDown: [0, 100] }[e.key], vratiFokus = () => { const n = svgE.querySelector(`[data-dm="${id}"]`); if (n) n.focus({ preventScroll: true }); };
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); izaberi(id); vratiFokus(); } else if (k && st.domSoba === id && dom().sobe.length > 1) { e.preventDefault(); pomjeri(id, ...k); vratiFokus(); }
    });
    addEventListener('keydown', e => { if (e.key === 'Escape' && drzi) pusti(true); });

    /* ---------- dodir u 3D ---------- */
    let d3 = null; function dolje3(x, y, e) { d3 = { x: e.clientX, y: e.clientY }; return false; }
    platno.addEventListener('pointerup', e => {
      const q = d3; d3 = null; if (!q || st.ekran !== 'dom' || Math.hypot(e.clientX - q.x, e.clientY - q.y) > 6) return; const r = platno.getBoundingClientRect(), id = ctx.M3().pogodiSobu(e.clientX - r.left, e.clientY - r.top); if (id) izaberi(id); else if (st.domSoba) RADNJE.zatvori();
    });
    return { skica, panel, crtaj, dolje3, klik, razdvoji, ocisti() { spojevi.innerHTML = ''; } };
  };
})(window);
