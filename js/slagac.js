/* Kartice „Dodaj“ i „Izgled“ i list jednog komada.
   Računanje je u slaganje.js i katalog.js, a ovdje su samo prikaz i radnje. Planer (planer.js) predaje svoj kontekst.
   Uz to: uzorak materijala, dijelovi jednog rada i sličice elemenata, koje koristi i prozor rada u app.js. */
(function (root) {
  'use strict';
  const NA = root.NA, G = NA.geo, M = NA.model, K = NA.katalog, SL = NA.slaganje, cm = G.cm, esc = NA.tlocrt.esc;
  /* rad po kojem je model napravljen. Modeli koji nisu u izlogu nemaju fotografiju, pa dobiju sliku složenog prostora. */
  const slikeModela = {};
  function skicaModela(id) {
    const z = K.MODELI[id].iz, b = (dio, k) => ((K.BIRAJ[dio] || {})[z[k || dio]] || {}).b || '#d9d1c3';
    return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 34"><path fill="#f1ebe0" d="M0 0h48v34H0z"/><path fill="${b('fg')}" d="M6 6h36v8H6z"/><path fill="${b('fd')}" d="M6 19h36v11H6z"/><path fill="${z.pl ? b('pl') : b('tk')}" d="M6 17h36v2H6z"/></svg>`);
  }
  function radPo(id) {
    const r = id && NA.podaci.radovi.find(q => q.id === id); if (r) return { id, naziv: r.naziv, mala: r.mala, izIzloga: true };
    return id && K.MODELI[id] ? { id, naziv: K.imeRada(id), mala: slikeModela[id] || skicaModela(id), izIzloga: false } : undefined;
  }
  const slikaRada = r => `<img src="${r.mala}" alt="" loading="lazy"${r.izIzloga || slikeModela[r.id] ? '' : ` data-slika-modela="${r.id}"`}>`;
  /* jedna slika u jednom prolazu, da se panel za to vrijeme može koristiti */
  let slika1 = 0;
  function slikajModele(korijen) {
    clearTimeout(slika1); if (!NA.maketa || !NA.maketa.slikaSobe || NA.slab || !NA.maketa.ima()) return;
    slika1 = setTimeout(() => {
      const e = [...korijen.querySelectorAll('[data-slika-modela]')].find(q => q.offsetParent && q.getBoundingClientRect().top < innerHeight * 1.5); if (!e) return; const id = e.dataset.slikaModela;
      if (!slikeModela[id]) try { const c = NA.maketa.slikaSobe(SL.pocetna(K.MODELI[id].soba, { model: id }), { w: 480, h: 340, dpr: 1, pozadina: '#f1ebe0' }); slikeModela[id] = c ? c.toDataURL('image/jpeg', .86) : ''; } catch (x) { console.warn(x); }
      korijen.querySelectorAll(`[data-slika-modela="${id}"]`).forEach(q => { if (slikeModela[id]) q.src = slikeModela[id]; q.removeAttribute('data-slika-modela'); }); slikajModele(korijen);
    }, 90);
  }
  const mala = t => t.charAt(0).toLowerCase() + t.slice(1);
  const mnozina = n => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'element' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'elementa' : 'elemenata'}`;
  /* pretraga radi i bez kvačica: „sporet“ nađe „šporet“ */
  const goli = t => t.toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const TKANINA = /^(sofa|ugaona|fotelja|stolica|barska|krevet|djkrevet|sprat|galerija|klupa|separe)$/;
  const nabavka = e => e.nabavka || (e.uredjaj ? 'posebno' : 'na');
  const tipovi = m => K.tipovi ? K.tipovi(m) : [m.projectType];

  /* „Iz vaše kuhinje“, „iz vašeg kupatila“: naziv prostorije u drugom padežu */
  const IZ = {
    kuhinja: 'vaše kuhinje', dnevni: 'vašeg dnevnog boravka', spavaca: 'vaše spavaće sobe', djecija: 'vaše dječije sobe', kupatilo: 'vašeg kupatila', hodnik: 'vašeg hodnika',
    garderoba: 'vaše garderobe', radna: 'vaše radne sobe', kancelarija: 'vaše kancelarije', ugostiteljstvo: 'vašeg lokala', hotel: 'vaše hotelske sobe', apoteka: 'vaše apoteke',
    optika: 'vaše optike', zlatara: 'vaše zlatare', banka: 'vaše banke', salon: 'vašeg salona', prodavnica: 'vaše prodavnice'
  };

  /* ---------- uzorak materijala i dijelovi jednog rada ---------- */
  function uzorak(dio, k) {
    const q = (K.BIRAJ[dio] || {})[k]; if (!q) return '';
    if (dio === 'ru') return `<span class="sl-uz" style="--b:${q.b}" data-r="${q.v}" aria-hidden="true"></span>`;
    return `<span class="sl-uz" style="--b:${q.b}" data-m="${dio === 'tk' ? 'tkanina' : q.m}"${q.v && q.v !== 'ravne' ? ` data-v="${q.v}"` : ''} aria-hidden="true"></span>`;
  }
  const dijeloviRada = id => { const d = K.MODELI[id]; return K.dijelovi({ projectType: d.soba, room: {} }).filter(([k]) => d.iz[k]); };
  function dijeloviHtml(id, m, naslov) {
    const d = K.MODELI[id];
    const red = ([k, n]) => {
      const v = K.BIRAJ[k][d.iz[k]], da = (m.finish || {})[k] === d.iz[k] && (m.finishFrom || {})[k] === id;
      return `<li>${uzorak(k, d.iz[k])}<p><strong>${n}</strong><span>${v.n}</span></p>
        <button type="button" class="sl-uzmi" id="uz-${id}-${k}" data-uzmi="${k}" data-uzmi-rad="${id}" aria-pressed="${da}" aria-label="${da ? 'Uzeto' : 'Uzmi'}: ${mala(n)}, ${mala(v.n)}">${da ? 'Uzeto' : 'Uzmi'}</button></li>`;
    };
    return `<section class="sl-dijelovi" aria-labelledby="sd-${id}"><h4 id="sd-${id}" tabindex="-1">${naslov}</h4><ul>${dijeloviRada(id).map(red).join('')}</ul></section>`;
  }

  /* ---------- sličica elementa: 3D kad ga ima, inače isti oblik u SVG-u ---------- */
  function kutija(q) {
    const e = K.E[q.kat], W = q.w, D = q.d, H = Math.max(30, q.h), c = .866, k = Math.min(140 / ((W + D) * c), 100 / ((W + D) * .5 + H));
    const t = (x, y, z) => [(80 + (x - y) * c * k).toFixed(1), (60 + ((x + y) * .5 - z) * k).toFixed(1)].join(' '), a = W / 2, b = D / 2, h = H / 2;
    const ploha = (l, f) => `<path d="M${l.join('L')}Z" fill="${f}"/>`, crta = l => `<path d="M${l.join('L')}" fill="none" stroke="#8d8374" stroke-width="1"/>`, l = [];
    let r = ploha([t(-a, b, -h), t(a, b, -h), t(a, b, h), t(-a, b, h)], '#d9d1c3') + ploha([t(a, b, -h), t(a, -b, -h), t(a, -b, h), t(a, b, h)], '#c3b9a8') + ploha([t(-a, -b, h), t(a, -b, h), t(a, b, h), t(-a, b, h)], '#ebe5da');
    if (e.tip === 'oksto') {
      const R = W / 2 * c * k;
      r = `<ellipse cx="80" cy="${(60 - h * k).toFixed(1)}" rx="${(R * 1.2).toFixed(1)}" ry="${(R * .7).toFixed(1)}" fill="#ebe5da"/><path d="M80 ${(60 - h * k).toFixed(1)}V${(60 + h * k).toFixed(1)}" stroke="#c3b9a8" stroke-width="7"/>`;
    } else {
      const vod = v => l.push([t(-a, b, v), t(a, b, v)]), usp = v => l.push([t(v, b, -h), t(v, b, h)]), n = Math.max(1, Math.round(W / 480));
      if (/ladice|plocal/.test(e.uloga) || e.tip === 'komoda') { vod(H * .18); vod(-H * .16); }
      else if (/police|otvoreni/.test(e.uloga) || e.tip === 'polica') for (let i = 1; i < 4; i++) vod(-h + H * i / 4);
      else if (/donji|gornji|visoki|plakar|vitrina|kstub|umivaonik/.test(e.tip)) for (let i = 1; i < Math.max(2, n); i++) usp(-a + W * i / Math.max(2, n));
      if (e.tip === 'visoki') vod(-H * .12);
    }
    return `<svg viewBox="0 0 160 120" aria-hidden="true">${r}${l.map(crta).join('')}</svg>`;
  }
  const crtezi = new Map();
  function sprite(m, q, w, h) {
    if (!NA.maketa || !NA.maketa.slicica || NA.slab) return null;
    const e = K.E[q.kat], iz = K.izgled(m, q), kljuc = [q.kat, q.w, q.d, q.h, w, JSON.stringify(iz)].join('|');
    if (crtezi.has(kljuc)) return crtezi.get(kljuc);
    let c = null;
    try {
      c = NA.maketa.slicica([{ id: 'sl', kat: q.kat, tip: e.tip, uloga: e.uloga || 'element', igra: e.uloga === 'igra', zid: null, s: 0, sir: q.w, dub: q.d, vis: q.h, z0: 0, cx: 0, cy: 0, nx: 0, ny: 1, r: { x0: -q.w / 2, y0: -q.d / 2, x1: q.w / 2, y1: q.d / 2 }, iz }], { w, h, dpr: Math.min(2, root.devicePixelRatio || 1) });
    } catch (x) { console.warn(x); }
    if (crtezi.size > 260) crtezi.delete(crtezi.keys().next().value);
    crtezi.set(kljuc, c); return c;
  }
  /* sličice nastaju tek kad im se priđe, po nekoliko u jednom kadru */
  let red = [], tece = 0, vidna = null;
  function puni() {
    tece = 0; const t0 = performance.now();
    while (red.length && performance.now() - t0 < 7) {
      const z = red.shift(); if (!z.el.isConnected) continue;
      const c = sprite(z.m, z.q, 176, 132), s = c && z.el.querySelector('svg,canvas'); if (!s) continue;
      if (c.isConnected || c.parentNode) { const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; k.getContext('2d').drawImage(c, 0, 0); s.replaceWith(k); } else s.replaceWith(c);
    }
    if (red.length) tece = requestAnimationFrame(puni);
  }
  function slicice(korijen, m, komad) {
    if (vidna) vidna.disconnect(); red = [];
    vidna = new IntersectionObserver(l => { for (const x of l) if (x.isIntersecting) { vidna.unobserve(x.target); const q = komad(x.target.dataset); if (q) red.push({ el: x.target, m, q }); } if (red.length && !tece) puni(); }, { rootMargin: '160px' });
    korijen.querySelectorAll('[data-sprite]').forEach(e => vidna.observe(e));
  }

  /* ================================================================
     Kartice
     ================================================================ */
  NA.Slagac = function (ctx) {
    const { st, S, panel } = ctx, $ = q => panel.querySelector(q);
    const s = st.sl = { grupa: 'sve', trazi: '', drugi: null, dio: null, nap: null, poruke: [] };
    const m = () => ctx.m(), P = () => ctx.P(), kom = () => st.el ? SL.nadji(m(), st.el) : null;
    const zid = id => P().kontura.zidovi.find(z => z.id === id);
    const izmijeni = f => { ctx.potvrdi(); st.greske = {}; s.nap = null; s.poruke = []; return S.izmijeni(f); };
    /* svi radovi iste vrste prostora, izabrani prvi */
    const radovi = x => [].concat(...tipovi(x).map(t => K.modeli(t))).map(r => radPo(r.id)).sort((a, b) => (b.id === x.modelId) - (a.id === x.modelId));
    const napomene = () => (s.nap ? `<div class="sl-nap" role="status"><p>${s.nap.t}</p>${s.nap.k ? `<button type="button" class="veza" data-ipak="${s.nap.k}" data-ipak-zid="${s.nap.z || ''}" data-iz="${s.nap.iz || ''}">${s.nap.v}</button>` : ''}</div>` : '')
      + s.poruke.map(t => `<div class="sl-nap" role="status"><p>${esc(t)}</p></div>`).join('');

    /* ---------- Dodaj ---------- */
    const velicina = e => e.uredjaj || e.gdje === 'pod' ? (e.kvadrat ? `prečnik ${cm(e.w0)} cm` : `${cm(e.w0)} × ${cm(e.d)} cm`) : `${cm(e.w0)} cm`;
    function plocica(e, iz) {
      const n = m().elements.filter(q => q.kat === e.id).length, r = iz && radPo(iz);
      return `<li><button type="button" class="sl-stvar" id="st-${iz ? iz + '-' : ''}${e.id}" data-dodaj-el="${e.id}" data-iz="${iz || ''}" aria-label="Dodaj: ${esc(e.n)}, ${velicina(e)}${r ? ', iz rada: ' + esc(r.naziv) : ''}">
        <span class="sl-sl" data-sprite="${e.id}" data-iz="${iz || ''}">${kutija(SL.komad(e.id, {}))}</span>${n && !iz ? `<span class="sl-ima">${n}</span>` : ''}<i class="sl-plus" aria-hidden="true"></i>
        <span class="sl-stvar-t"><strong>${esc(e.n)}</strong><span>${velicina(e)}</span></span></button></li>`;
    }
    const mreza = (l, iz) => `<ul class="sl-katalog">${l.map(e => plocica(e, iz)).join('')}</ul>`;
    const glava = (naslov, rad, veza) => `<div class="sl-odakle">${rad ? slikaRada(rad) : ''}<div><h4>${naslov}</h4>${rad ? `<p>${esc(rad.naziv)}</p>` : ''}</div>${veza || ''}</div>`;
    const grupe = (x, l) => { const g = K.grupe(x).filter(q => l.some(e => e.grupa === q)); return g.concat([...new Set(l.map(e => e.grupa))].filter(q => !g.includes(q))); };

    function katalogHtml() {
      const x = m(), svi = K.zaSobu(x), na = svi.filter(e => nabavka(e) === 'na'), ostalo = svi.filter(e => nabavka(e) !== 'na'), rad = x.modelId && radPo(x.modelId), iz = IZ[x.projectType] || 'vašeg prostora', t = goli(s.trazi.trim());
      if (t) {
        const l = svi.filter(e => goli(e.n + ' ' + e.grupa).includes(t));
        return l.length ? `<h4 class="sl-nadjeno">Pronađeno: ${l.length}</h4>${mreza(l)}` : `<p class="sl-prazno">Nema elementa pod tim imenom. Probajte kraću riječ, na primjer „sto“ ili „ormar“.</p>`;
      }
      const gg = grupe(x, na); if (s.grupa !== 'sve' && !gg.includes(s.grupa)) s.grupa = 'sve';
      const red2 = e => gg.indexOf(e.grupa), l = na.filter(e => s.grupa === 'sve' || e.grupa === s.grupa).sort((a, b) => red2(a) - red2(b));
      const cipovi = gg.length > 1 ? `<div class="cipovi manji sl-grupe" role="group" aria-label="Vrsta elementa">${['sve', ...gg].map((g, i) => `<button type="button" class="cip" id="gr-${i}" data-grupa="${g}" aria-pressed="${g === s.grupa}">${g === 'sve' ? 'Sve' : K.imeGrupe(g, x.projectType)}</button>`).join('')}</div>` : '';
      const dr = radovi(x).filter(r => r.id !== x.modelId); if (s.drugi && !dr.some(r => r.id === s.drugi)) s.drugi = null;
      return `<section class="sl-izvor-g">${glava(rad ? `Iz ${iz}` : `Za ${{ kuhinja: 'vašu kuhinju', dnevni: 'vaš dnevni boravak' }[x.projectType] || 'vaš prostor'}`, rad, rad && dr.length ? '<button type="button" class="veza" data-kartica="izgled">Promijeni</button>' : '')}${cipovi}${mreza(l)}</section>
        ${dr.length ? `<section class="sl-izvor-g">${glava('S drugih radova')}<p class="sl-uz2">Izaberite rad, pa uzmite element baš u tom izgledu.</p>
          <div class="sl-niz" role="group" aria-label="Drugi radovi">${dr.map(r => `<button type="button" class="sl-odr" id="dr-${r.id}" data-drugi="${r.id}" aria-pressed="${s.drugi === r.id}">${slikaRada(r)}<span>${esc(r.naziv)}</span></button>`).join('')}</div>
          ${s.drugi ? mreza(na.filter(e => e.dio || TKANINA.test(e.tip)), s.drugi) : ''}</section>` : ''}
        ${ostalo.length ? `<section class="sl-izvor-g">${glava('Već imam ili kupujem drugdje')}<p class="sl-uz2">Ovo ne pravi NovaAmbienta. Stavite ga u prostor da mu ostavimo tačno mjesto.</p>${mreza(ostalo)}</section>` : ''}`;
    }
    function popisHtml() {
      const x = m(); if (!x.elements.length) return '';
      const pr = (ctx.RS() || {}).problemi || {}, otv = $('#sl-popis');
      const stavka = q => { const k = SL.nadji(x, q.id); return `<li><button type="button" class="sl-red" id="r-${q.id}" data-el="${q.id}"><span>${esc(q.n)}</span><em>${cm(k.w)} cm</em>${pr[q.id] ? `<small>${esc(pr[q.id][0])}</small>` : ''}</button></li>`; };
      return `<details class="sl-popis" id="sl-popis"${otv && otv.open ? ' open' : ''}><summary>Šta je sve u prostoru<span>${mnozina(x.elements.length)}</span></summary>
        ${SL.popis(x, P()).map(g => `<h4>${esc(g.n.replace(/, [^,]+$/, z => /slijeva|zdesna|odozgo|odozdo/.test(z) ? '' : z))}</h4><ul>${g.l.map(stavka).join('')}</ul>`).join('')}
        <div class="sl-popis-dno"><button type="button" class="veza" data-sl="ocisti">Ukloni sve elemente</button></div></details>`;
    }
    function dodajHtml() {
      return `<div class="sl-dodaj-g"><h3 class="naslov" tabindex="-1">Dodaj</h3>
        <div class="sl-trazi"><label class="skriveno" for="f-trazi">Traži element po imenu</label><input id="f-trazi" type="search" autocomplete="off" placeholder="Traži, npr. frižider" value="${esc(s.trazi)}"></div></div>
        <p class="uz">Dodirnite sliku i element stane na svoje mjesto.</p>
        ${napomene()}${ctx.din('katalog', katalogHtml)}${ctx.din('popis', popisHtml)}`;
    }

    /* ---------- Izgled ---------- */
    const uzeto = (x, id) => x.modelId === id && dijeloviRada(id).every(([k]) => x.finish[k] === K.MODELI[id].iz[k]);
    function izgledHtml() {
      const x = m(), l = radovi(x), f = Object.assign(K.osnova(x.projectType, x), x.finish), d = K.dijelovi(x), kuh = x.projectType === 'kuhinja', rad = x.modelId && radPo(x.modelId);
      const kartica = r => { const da = uzeto(x, r.id); return `<li><button type="button" class="sl-kombi" id="ko-${r.id}" data-kombi="${r.id}" aria-pressed="${da}">${slikaRada(r)}<span class="sl-kombi-b" aria-hidden="true">${['fd', 'fg', 'pl', 'tk'].filter(k => dijeloviRada(r.id).some(q => q[0] === k)).map(k => uzorak(k, K.MODELI[r.id].iz[k])).join('')}</span><strong>${esc(r.naziv)}</strong></button></li>`; };
      const dio = ([k, n]) => {
        const q = K.BIRAJ[k][f[k]] || {}, r = radPo(x.finish[k] && (x.finishFrom || {})[k] || q.rad), otv = s.dio === k;
        return `<section class="sl-dio"><button type="button" class="sl-dio-g" id="di-${k}" data-dio="${k}" aria-expanded="${otv}" aria-controls="dio-${k}">${uzorak(k, f[k])}<span class="sl-dio-t"><strong>${n}</strong><b>${esc(q.n || '')}</b>${r ? `<small>${esc(r.naziv)}</small>` : ''}</span></button>
          <div class="sl-dio-p" id="dio-${k}"${otv ? '' : ' hidden'}>${otv ? boje(k, f[k], 'boja') : ''}</div></section>`;
      };
      return `<h3 class="naslov" tabindex="-1">Izgled</h3>${napomene()}
        ${l.length ? `<p class="uz">Jedan dodir mijenja boje i materijale u cijelom prostoru, po uzoru na taj rad.</p><ul class="sl-kombi-l">${l.map(kartica).join('')}</ul>` : ''}
        ${rad ? `<div class="sl-kao"><p><strong>${esc(rad.naziv)}</strong></p><div class="sl-kao-r"><button type="button" class="dugme okvir" data-slozi="${rad.id}">Složi i elemente kao na radu</button>${rad.izIzloga ? `<button type="button" class="veza" data-rad="${rad.id}">Pogledaj rad</button>` : ''}</div></div>` : ''}
        ${kuh && x.modelId && x.elements.length ? `<div class="sl-polje" role="group" aria-labelledby="ras-n"><h4 id="ras-n">Raspored kuhinje</h4><div class="cipovi manji">${['jedan', 'L', 'U', 'paralelno'].map(r => `<button type="button" class="cip" id="ras-${r}" data-ras="${r}" aria-pressed="${x.modelLayout === r}">${M.RASPOREDI[r]}</button>`).join('')}</div></div>` : ''}
        <h4 class="sl-pod">${l.length ? 'Ili promijenite samo jedan dio' : 'Boje i materijali'}</h4><div class="sl-dijelovi-izgled">${d.map(dio).join('')}</div>`;
    }
    function boje(dio, odabrana, atr, opsti) {
      const jedna = ([k, q]) => { const r = radPo(q.rad); return `<li><button type="button" class="sl-boja" id="${atr}-${k}" data-${atr}="${k}" aria-pressed="${k === odabrana}" aria-label="${esc(q.n)}${r ? ', iz rada: ' + esc(r.naziv) : ''}"><span class="sl-boja-s">${r && r.izIzloga ? `<img src="${r.mala}" alt="" loading="lazy">` : ''}${uzorak(dio, k)}</span><span class="sl-boja-n">${esc(q.n)}</span></button></li>`; };
      return `<ul class="sl-boje">${opsti ? `<li><button type="button" class="sl-boja" id="${atr}-x" data-${atr}="" aria-pressed="${!odabrana}"><span class="sl-boja-s">${opsti}</span><span class="sl-boja-n">Kao ostali</span></button></li>` : ''}${Object.entries(K.BIRAJ[dio]).map(jedna).join('')}</ul>`;
    }

    /* ---------- list jednog komada ---------- */
    const najviseW = (e, q) => e.max || (e.uredjaj ? Math.max(...e.w) + 200 : Math.max(e.gdje === 'pod' ? 600 : 1200, Math.max(...e.w) + 200));
    const komad = f => (x, v) => v == null ? 'Upišite mjeru u centimetrima.' : f(SL.nadji(x, st.el), v, x);
    const rubovi = (x, q) => { const t = SL.trag(SL.okolina(x, x === m() ? P() : null), q); return { a: t.r.x1 - t.r.x0, b: t.r.y1 - t.r.y0, x0: t.r.x0, y0: t.r.y0 }; };
    const izvor = q => K.izvor ? K.izvor(q) : q.izvor || nabavka(K.E[q.kat]);
    const porijeklo = q => { const x = m(), r = K.porijeklo ? K.porijeklo(x, q) : null, id = r ? r.id : null; return id && radPo(id); };
    function varijante(q) {
      const x = m(), e = K.E[q.kat]; if (nabavka(e) !== 'na' || !(e.dio || TKANINA.test(e.tip)) || !K.varijante) return '';
      const l = K.varijante(x, q.kat); if (l.length < 2) return '';
      const sada = q.iz || x.modelId, po = l.slice().sort((a, b) => (b.rad === x.modelId) - (a.rad === x.modelId));
      return `<div class="sl-polje"><h4 id="va-n">Uzmi izgled iz drugog rada</h4><div class="sl-niz sl-var" role="group" aria-labelledby="va-n">${po.map(v => `<button type="button" class="sl-odr" id="va-${v.rad}" data-varijanta="${v.rad}" aria-pressed="${!q.front && !q.tkan && v.rad === sada}"><span class="sl-sl" data-sprite="var" data-iz="${v.rad}">${kutija(q)}</span><span>${esc(v.naziv)}</span></button>`).join('')}</div></div>`;
    }
    function komadHtml() {
      const q = kom(), x = m(), e = K.E[q.kat], z = q.zid ? zid(q.zid) : null, W = e.w.filter(v => v <= najviseW(e, q)), zam = SL.zamjene(q), iv = izvor(q), rad = porijeklo(q), f = Object.assign(K.osnova(x.projectType, x), x.finish);
      const tk = TKANINA.test(e.tip) || SL.imaStolice(q), vod = z && z.ux !== 0, sg = z ? (vod ? z.ux : z.uy) : 1, IK = ctx.ikona;
      const strelica = (atr, smjer, t, i) => `<button type="button" class="sl-str" id="po-${i}" ${atr}>${IK(smjer)}<span>${t}</span></button>`;
      const pomak = z ? strelica(`data-pom="${-sg}"`, vod ? 'lijevo' : 'gore', vod ? 'Lijevo' : 'Gore', 0) + strelica(`data-pom="${sg}"`, vod ? 'desno' : 'dolje', vod ? 'Desno' : 'Dolje', 1)
        : strelica('data-px="-50"', 'lijevo', 'Lijevo', 0) + strelica('data-px="50"', 'desno', 'Desno', 1) + strelica('data-py="-50"', 'gore', 'Gore', 2) + strelica('data-py="50"', 'dolje', 'Dolje', 3) + (e.rot && !e.kvadrat ? `<button type="button" class="sl-str" id="el-okr" data-sl="okreni">${IK('okreni')}<span>Okreni</span></button>` : '');
      return `<div class="sl-ur-g"><span class="sl-sl" data-sprite="el">${kutija(q)}</span><div><h3 class="naslov" tabindex="-1">${esc(e.n)}</h3>
          ${iv === 'na' ? (rad ? `<p class="sl-od">${slikaRada(rad)}iz: ${esc(mala(rad.naziv))}</p>` : '<p>Radi NovaAmbienta</p>') : `<p class="sl-tudje">${K.IZVORI ? K.IZVORI[iv] : iv}</p>`}</div>
          <button type="button" class="dugme sl-gotovo" data-sl="gotovo">Gotovo</button></div>
        ${ctx.din('elN', napElementa)}
        <div class="sl-pomaci" role="group" aria-label="Pomjeri element">${pomak}</div>
        ${varijante(q)}
        <div class="sl-polje">${ctx.brojac('elW', e.kvadrat ? 'Prečnik' : 'Širina', [e.uredjaj ? Math.max(200, e.w[0] - 150) : 150, najviseW(e, q)], y => SL.nadji(y, st.el).w, komad((k, v, y) => { const r = SL.sirina(y, k.id, v); return r.ok ? undefined : r.poruka; }), { korak: 50 })}
          ${W.length > 1 ? `<div class="cipovi manji sl-sirine" role="group" aria-label="Uobičajene širine">${W.map(v => `<button type="button" class="cip" id="ew-${v}" data-elw="${v}" aria-pressed="${Math.abs(v - q.w) < 1}">${cm(v)}</button>`).join('')}</div>` : ''}
          ${ctx.din('elP', popuniHtml)}</div>
        <fieldset class="sl-polje"><legend>Ko ga pravi?</legend>${ctx.opcije('elIzvor', [['na', 'Radi NovaAmbienta'], ['imam', 'Već imam'], ['posebno', 'Kupujem drugdje']], iv, (y, v) => { SL.nadji(y, st.el).izvor = v; })}${iv === 'na' && e.aparat ? `<p class="sl-biljeska">Posebno se kupuje: ${esc(mala(e.aparat))}.</p>` : ''}${iv === 'imam' ? '<p class="sl-biljeska">Upišite mjere onoga što imate, pa će i mjesto za njega biti tačno.</p>' : ''}</fieldset>
        ${SL.imaStolice(q) ? `<div class="sl-polje" role="group" aria-labelledby="el-st"><h4 id="el-st">${/sank|otok/.test(e.tip) ? 'Barske stolice' : 'Stolice'}</h4><div class="cipovi manji">${Array.from({ length: SL.najviseStolica(q) + 1 }, (_, i) => `<button type="button" class="cip" id="es-${i}" data-elst="${i}" aria-pressed="${SL.brojStolica(q) === i}">${i || 'Bez'}</button>`).join('')}</div></div>` : ''}
        ${z || e.gdje !== 'pod' ? `<fieldset class="sl-polje"><legend>${z ? 'Zid' : 'Uz koji zid ide?'}</legend>${ctx.izborZida('elZid', q.zid, (y, v) => naZid(y, st.el, v))}${ctx.din('elZ', trakaZida)}</fieldset>` : ''}
        <div class="sl-ur-r"><button type="button" class="dugme okvir" data-sl="dupliraj">Udvostruči</button><button type="button" class="dugme okvir" data-sl="ukloni">Ukloni</button></div>
        ${e.gdje === 'pod' && K.POSAO.includes(x.projectType) && !e.uredjaj ? `<div class="sl-polje" role="group" aria-labelledby="jos-n"><h4 id="jos-n">Treba vam više istih?</h4><div class="cipovi manji">${[2, 4, 8].map(n => `<button type="button" class="cip" id="jos-${n}" data-jos="${n}">Dodaj još ${n}</button>`).join('')}</div></div>` : ''}
        ${zam.length ? `<details class="dodatno" id="d-elz"><summary>Zamijeni drugim elementom</summary><ul class="sl-katalog sl-zam">${zam.map(k => `<li><button type="button" class="sl-stvar" data-zamijeni="${k.id}"><span class="sl-sl" data-sprite="zam" data-kat="${k.id}">${kutija(SL.komad(k.id, {}))}</span><span class="sl-stvar-t"><strong>${esc(k.n)}</strong></span></button></li>`).join('')}</ul></details>` : ''}
        <details class="dodatno" id="d-elm"${iv === 'imam' ? ' open' : ''}><summary>Tačne mjere i položaj</summary><div class="polja">
          ${e.kvadrat ? '' : ctx.mjera('elD', 'Dubina', [Math.round(Math.max(20, e.d * .4)), Math.round(Math.max(900, e.d * 1.8))], y => SL.nadji(y, st.el).d, komad((k, v) => { k.d = v; }))}
          ${ctx.mjera('elH', 'Visina', [Math.round(Math.max(10, e.h * .3)), 4000], y => SL.nadji(y, st.el).h, komad((k, v) => { k.h = v; }))}
          ${e.gdje === 'gore' ? ctx.mjera('elV', 'Visina od poda', [0, 3000], y => SL.nadji(y, st.el).z0, komad((k, v) => { k.z0 = v; }), { pomoc: 'Do donje ivice' }) : ''}
          ${z ? ctx.mjera('elS', `Od ${G.ugaoOpis(z)}`, G.RASPON.odmak, y => SL.nadji(y, st.el).s, komad((k, v) => { const L = z.crtez - k.w; if (v > L + 1) return `Uz ovu širinu najviše ${cm(Math.max(0, L))} cm.`; k.s = v; }))
            : ctx.mjera('elX', 'Od lijevog zida', G.RASPON.odmak, y => rubovi(y, SL.nadji(y, st.el)).x0, komad((k, v, y) => { const r = rubovi(y, k), L = P().kontura.W - r.a; if (v > L + 1) return `Najviše ${cm(Math.max(0, L))} cm.`; k.x = Math.round(v + r.a / 2); }))
            + ctx.mjera('elY', 'Od gornjeg zida', G.RASPON.odmak, y => rubovi(y, SL.nadji(y, st.el)).y0, komad((k, v, y) => { const r = rubovi(y, k), L = P().kontura.D - r.b; if (v > L + 1) return `Najviše ${cm(Math.max(0, L))} cm.`; k.y = Math.round(v + r.b / 2); }))}
        </div></details>
        ${e.dio && iv === 'na' ? `<details class="dodatno" id="d-elf"><summary>Boja samo ovog elementa</summary><div>${boje(e.dio, q.front, 'elboja', uzorak(e.dio, f[e.dio]))}</div></details>` : ''}
        ${tk ? `<details class="dodatno" id="d-elt"><summary>${SL.imaStolice(q) ? 'Boja stolica' : 'Tkanina'}</summary><div>${boje('tk', q.tkan, 'eltk', uzorak('tk', f.tk))}</div></details>` : ''}`;
    }
    function popuniHtml() {
      const k = kom(), i = k && k.zid && SL.mjestoOko(ctx.mp(), SL.nadji(ctx.mp(), k.id), P());
      return i && i.sir > k.w + 9 && i.sir <= najviseW(K.E[k.kat], k) ? `<button type="button" class="veza" data-sl="popuni">Popuni slobodno mjesto, ${cm(Math.floor(i.sir))} cm</button>` : '';
    }
    /* dok se element vuče napomene miruju, da se panel ne pomjera ispod prsta */
    let zadnjaNap = '';
    function napElementa() {
      if (st.vuce) return zadnjaNap;
      const l = ((ctx.RS() || {}).problemi || {})[st.el] || []; let dugme = false;
      zadnjaNap = l.map(t => { const v = !dugme && /^(Preklapa|Smeta|Zaklanja|Prelazi|Dio je)/.test(t); if (v) dugme = true; return `<div class="sl-nap" role="status"><p>${esc(t)}</p>${v ? '<button type="button" class="veza" data-sl="smjesti">Pomjeri na slobodno mjesto</button>' : ''}</div>`; }).join('');
      return zadnjaNap;
    }
    /* zid u jednoj traci: zauzeto, izabrani komad, slobodno */
    function trakaZida() {
      const x = ctx.mp(), q = SL.nadji(x, st.el); if (!q || !q.zid) return '';
      const o = SL.okolina(x, P()), z = o.z(q.zid), gore = K.E[q.kat].gdje === 'gore', na = x.elements.filter(k => k.zid === z.id && (K.E[k.kat].gdje === 'gore') === gore), ost = x.elements.filter(k => !na.includes(k)), pr = { kat: q.kat, d: q.d, z0: q.z0, h: q.h };
      const pc = v => (v / z.crtez * 100).toFixed(2) + '%', i = (a, b, c) => `<i${c ? ' class="sel"' : ''} style="--od:${pc(a)};--sir:${pc(b - a)}"></i>`; let h = '', p = 0;
      for (const v of SL.intervali(o, z, pr, ost).concat([[z.crtez, z.crtez]])) { if (v[0] - p > 5) h += i(p, v[0]); p = v[1]; }
      na.filter(k => k !== q).forEach(k => { h += i(k.s, k.s + k.w); }); h += i(q.s, q.s + q.w, 1);
      const sb = SL.intervali(o, z, pr, x.elements).map(v => v[1] - v[0]).filter(v => v >= 50), naj = Math.floor(Math.max(0, ...sb));
      return `<div class="sl-zid"><div class="sl-zid-t" aria-hidden="true">${h}</div><p>${sb.length ? `Na ${G.nazivZida(z, 'na')} ima još ${cm(naj)} cm slobodno.` : `Na ${G.nazivZida(z, 'na')} nema više mjesta.`}</p></div>`;
    }
    /* premještanje na drugi zid: prvo slobodno mjesto, a ako ga nema ostaje napomena */
    function naZid(x, id, v) {
      const q = SL.nadji(x, id), o = SL.okolina(x), z = o.z(v), c = z.crtez / 2, l = SL.intervali(o, z, q, x.elements.filter(k => k !== q)).filter(i => i[1] - i[0] >= q.w - .5); q.zid = v;
      if (!l.length) { q.s = Math.round(Math.max(0, Math.min(q.s || 0, z.crtez - q.w))); return; }
      const uz = i => x.elements.some(k => k !== q && k.zid === v && Math.abs(k.s + k.w - i[0]) < 3);
      l.sort((a, b) => uz(b) - uz(a) || Math.abs((a[0] + a[1]) / 2 - c) - Math.abs((b[0] + b[1]) / 2 - c)); q.s = Math.round(l[0][0]);
    }

    /* ---------- radnje ---------- */
    const kat = id => { const q = SL.nadji(m(), id); return q && q.kat; };
    function izaberi(id) { ctx.potvrdi(); st.greske = {}; s.nap = null; st.el = id; st.novi = st.otvor = null; ctx.slozi({ vrh: 1 }); }
    function zatvori(fokus) {
      if (!st.el) { if (st.novi) { st.novi = null; ctx.slozi(); } return; }
      ctx.potvrdi(); st.greske = {}; const id = st.el; st.novi = id; st.el = null; ctx.slozi({ vrh: 1 });
      if (fokus) { const r = document.getElementById('st-' + kat(id)) || document.getElementById('ka-' + st.kartica); if (r) r.focus({ preventScroll: true }); }
    }
    /* kad nema mjesta: gdje ga ima najviše i dugme da se element ipak stavi */
    function neStaje(k, iz) {
      const x = m(), e = K.E[k], w = e.w[0]; if (e.gdje === 'pod') return { t: `<strong>${esc(e.n)}</strong>: u sredini nema dovoljno slobodnog mjesta.`, k, iz, v: 'Stavi ipak u sredinu' };
      const o = SL.okolina(x, P()), q = SL.komad(k, { w }, o.H); let n = null;
      o.Z.forEach(z => SL.intervali(o, z, q, x.elements).forEach(i => { if (!n || i[1] - i[0] > n.L) n = { z, L: i[1] - i[0] }; }));
      return n ? { t: `<strong>${esc(e.n)}</strong> traži ${cm(w)} cm, a najviše slobodnog mjesta je ${cm(Math.floor(n.L))} cm, na ${G.nazivZida(n.z, 'na')}.`, k, iz, z: n.z.id, v: `Stavi ipak na ${G.nazivZida(n.z, 'uz')}` }
        : { t: `<strong>${esc(e.n)}</strong>: uz zidove trenutno nema slobodnog mjesta.`, k, iz, z: o.Z[0].id, v: `Stavi ipak na ${G.nazivZida(o.Z[0], 'uz')}` };
    }
    function dodaj(k, iz) {
      let r; izmijeni(x => { r = SL.dodaj(x, k, { iz: iz || null }); });
      if (!r.ok) { s.nap = neStaje(k, iz); st.novi = null; ctx.slozi(); ctx.vidi($('.sl-nap')); return; }
      st.novi = r.kom.id; ctx.slozi(); NA.poruka(r.poruka, ['Promijeni', '#planer', ev => { ev.preventDefault(); izaberi(r.kom.id); }]);
    }
    function ipak(k, z, iz) {
      let id; izmijeni(x => {
        const o = SL.okolina(x), e = K.E[k], q = SL.komad(k, { w: e.w[0], iz: iz || null }, o.H);
        if (e.gdje === 'pod') Object.assign(q, { x: Math.round(o.k.W / 2), y: Math.round(o.k.D / 2) });
        else { q.zid = z; const w = o.z(z), i = SL.intervali(o, w, q, x.elements).sort((a, b) => b[1] - b[0] - a[1] + a[0])[0]; q.s = Math.round(Math.max(0, Math.min(i ? i[0] : 0, w.crtez - q.w))); }
        x.elements.push(q); id = q.id;
      }); izaberi(id);
    }
    /* cijeli rad: elementi i izgled u korisnikovim mjerama */
    function sloziRad(id, x) {
      x = x || {}; let r; ctx.potvrdi(); st.greske = {}; s.nap = null; S.izmijeni(y => { r = SL.slozi(y, id, { ras: x.ras }); });
      s.poruke = r.poruke || []; st.el = st.novi = null; ctx.slozi();
      if (r.ok) NA.poruka(x.ras ? `Raspored je promijenjen: ${mala(M.RASPOREDI[r.ras])}.` : 'Složeno kao na radu, u vašim mjerama.', ctx.ponisti); else ctx.vidi($('.sl-nap'));
      return r;
    }
    /* samo izgled: raspored ostaje, a komadi koje je čovjek namjerno uzeo s drugog rada ostaju kakvi jesu */
    function kombinacija(id) {
      izmijeni(x => {
        if (SL.uzmiSve) return SL.uzmiSve(x, id);
        const prije = x.modelId, d = K.MODELI[id]; x.elements.forEach(q => { if (q.iz && q.iz === prije) q.iz = null; q.front = q.tkan = null; });
        x.finish = Object.assign({}, d.iz); x.finishFrom = {}; Object.keys(d.iz).forEach(k => { x.finishFrom[k] = id; }); x.modelId = id;
      });
      ctx.slozi(); NA.poruka(`Izgled: ${mala(radPo(id).naziv)}.`, ctx.ponisti);
    }
    function uzmi(id, dio) {
      let da; izmijeni(x => { da = SL.uzmiDio(x, id, dio); }); const n = (K.dijelovi(m()).concat(dijeloviRada(id)).find(d => d[0] === dio) || ['', 'Dio'])[1];
      if (da) NA.poruka(`${n}: ${mala(K.BIRAJ[dio][K.MODELI[id].iz[dio]].n)}, iz ovog rada.`, ctx.ponisti); return da;
    }
    const RADNJE = {
      gotovo: () => zatvori(1),
      ukloni() { const id = st.el, n = K.E[kom().kat].n; izmijeni(x => { x.elements = x.elements.filter(q => q.id !== id); }); st.el = null; ctx.slozi({ vrh: 1, fokus: '.naslov' }); NA.poruka(`${n}: uklonjeno.`, ctx.vrati); },
      dupliraj() { let r; izmijeni(x => { r = SL.dupliraj(x, st.el); }); if (!r.ok) { ctx.slozi(); return NA.poruka(r.poruka); } st.el = r.kom.id; ctx.slozi(); NA.poruka(`${K.E[r.kom.kat].n}: dodan je još jedan.`, ctx.ponisti); },
      popuni() { izmijeni(x => { const q = SL.nadji(x, st.el), i = SL.mjestoOko(x, q); q.s = Math.round(i.a); q.w = Math.floor(i.sir); }); ctx.slozi({ fokus: '#f-elW' }); },
      okreni() {
        izmijeni(x => { const q = SL.nadji(x, st.el), k = P().kontura; q.rot = ((q.rot || 0) + 1) % 4; const r = rubovi(x, q); q.x = Math.round(Math.max(r.a / 2, Math.min(k.W - r.a / 2, q.x))); q.y = Math.round(Math.max(r.b / 2, Math.min(k.D - r.b / 2, q.y))); }); ctx.slozi();
      },
      smjesti() {
        let ok; izmijeni(x => { const q = SL.nadji(x, st.el), l = x.elements; x.elements = l.filter(k => k !== q); const r = SL.dodaj(x, q.kat, { w: q.w, tacno: 1 }); ok = r.ok; if (ok) { const n = r.kom; Object.assign(q, { zid: n.zid, s: n.s, x: n.x, y: n.y, rot: n.rot }); } x.elements = l; });
        ctx.slozi({ fokus: '.naslov' }); NA.poruka(ok ? 'Pomjereno na prvo slobodno mjesto.' : 'Za ovu širinu nema slobodnog mjesta. Smanjite širinu ili uklonite element pored.', ok ? ctx.ponisti : null);
      },
      async ocisti() {
        if (await NA.pitaj('Ukloniti sve elemente?', 'Zidovi, vrata i prozori ostaju. Možete i vratiti.', [['Ukloni sve', 1], ['Odustani', 0]]) !== 1) return;
        izmijeni(x => { x.elements = []; }); st.el = st.novi = null; ctx.slozi({ fokus: '.naslov' }); NA.poruka('Svi elementi su uklonjeni.', ctx.vrati);
      }
    };
    /* pomjeranje slobodnog komada po podu, bez izlaska iz prostorije */
    function poPodu(dx, dy) {
      izmijeni(x => { const q = SL.nadji(x, st.el), r = rubovi(x, q), k = P().kontura; q.x = Math.round(Math.max(r.a / 2, Math.min(k.W - r.a / 2, q.x + dx))); q.y = Math.round(Math.max(r.b / 2, Math.min(k.D - r.b / 2, q.y + dy))); }); ctx.slozi();
    }
    function klik(b, d) {
      if (d.sl) { RADNJE[d.sl](); return true; }
      if (d.grupa) { s.grupa = d.grupa; s.nap = null; ctx.slozi(); return true; }
      if (d.drugi) { s.drugi = s.drugi === d.drugi ? null : d.drugi; ctx.slozi(); return true; }
      if (d.dodajEl) { dodaj(d.dodajEl, d.iz); return true; }
      if (d.ipak) { ipak(d.ipak, d.ipakZid, d.iz); return true; }
      if (d.kombi) { kombinacija(d.kombi); return true; }
      if (d.slozi) { sloziRad(d.slozi); return true; }
      if (d.ras) { sloziRad(m().modelId, { ras: d.ras }); return true; }
      if (d.dio) { s.dio = s.dio === d.dio ? null : d.dio; ctx.slozi(); if (s.dio) ctx.vidi($('#di-' + d.dio)); return true; }
      if (d.boja) { izmijeni(x => SL.uzmiBoju(x, s.dio, d.boja)); ctx.slozi(); return true; }
      if (d.el) { izaberi(d.el); return true; }
      if (!st.el) return false;
      if (d.varijanta) { let r; izmijeni(x => { r = SL.izRada(x, st.el, d.varijanta); }); ctx.slozi(); if (r.ok) NA.poruka(`${K.E[kom().kat].n} je sada kao na radu: ${r.naziv}.`, ctx.ponisti); return true; }
      if (d.jos) { const q = kom(), n = +d.jos; let l; izmijeni(x => { l = SL.dodajVise(x, q.kat, n, { w: q.w, iz: q.iz }); }); ctx.slozi(); NA.poruka(l.length === n ? `Dodano još ${n}.` : l.length ? `Stalo je još ${l.length}, za ostale nema mjesta.` : 'Za još jedan ovdje nema slobodnog mjesta.', l.length ? ctx.ponisti : null); return true; }
      if ('elboja' in d) { izmijeni(x => { SL.nadji(x, st.el).front = d.elboja || null; }); ctx.slozi(); return true; }
      if ('eltk' in d) { izmijeni(x => { SL.nadji(x, st.el).tkan = d.eltk || null; }); ctx.slozi(); return true; }
      if (d.elst) { izmijeni(x => { SL.nadji(x, st.el).st = +d.elst; }); ctx.slozi(); return true; }
      if (d.elw) { let r; izmijeni(x => { r = SL.sirina(x, st.el, +d.elw); }); ctx.slozi(); if (!r.ok) NA.poruka(r.poruka); else if (r.pomjereni) NA.poruka('Susjedni elementi su se pomjerili.', ctx.ponisti); return true; }
      if (d.pom) { let r; izmijeni(x => { r = SL.pomakni(x, st.el, +d.pom); }); ctx.slozi(); if (!r.ok) NA.poruka(r.poruka); else if (r.zamjena) NA.poruka(`Zamijenjeno mjesto: ${mala(r.zamjena)}.`, ctx.ponisti); return true; }
      if (d.px || d.py) { poPodu(+d.px || 0, +d.py || 0); return true; }
      if (d.zamijeni) { izmijeni(x => SL.zamijeni(x, st.el, d.zamijeni)); ctx.slozi({ vrh: 1, fokus: '.naslov' }); return true; }
      return false;
    }
    panel.addEventListener('input', e => { if (e.target.id === 'f-trazi') { s.trazi = e.target.value; ctx.dinamika(); poslije(); } });

    /* poslije svakog slaganja panela: sličice */
    function poslije() {
      const x = m(), q = kom(); slikajModele(panel);
      slicice(panel, x, d => d.sprite === 'el' ? q : d.sprite === 'var' ? q && Object.assign({}, q, { iz: d.iz, front: null, tkan: null }) : d.sprite === 'zam' ? SL.komad(d.kat, {}) : K.E[d.sprite] ? SL.komad(d.sprite, { iz: d.iz || null }) : null);
    }
    /* dok se kuca ili vuče mijenjaju se samo oznake, da polje ne izgubi fokus */
    function uskladi() {
      const q = st.el && SL.nadji(ctx.mp(), st.el); if (!q) return;
      panel.querySelectorAll('[data-elw]').forEach(b => b.setAttribute('aria-pressed', Math.abs(+b.dataset.elw - q.w) < 1));
      if (q.zid) { const z = zid(q.zid), kraj = { '-1': q.s < 1, 1: q.s + q.w > z.crtez - 1 }; panel.querySelectorAll('[data-pom]').forEach(b => { b.disabled = kraj[b.dataset.pom]; }); }
    }
    return {
      dodaj: dodajHtml, izgled: izgledHtml, komad: komadHtml, klik, izaberi, zatvori, sloziRad, kombinacija, uzmi, poslije, uskladi, naZid, stanje: s, odabran: () => st.el || st.novi,
      ocisti() { Object.assign(s, { grupa: 'sve', trazi: '', drugi: null, dio: null, nap: null, poruke: [] }); }
    };
  };
  NA.slagac = { dijeloviHtml, uzorak, dijeloviRada, kutija, sprite, mnozina, mala, radPo, slikeModela };
})(window);
