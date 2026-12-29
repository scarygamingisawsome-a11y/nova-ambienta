/* Podstranice preko adrese iza #: blog, proizvodi, poslovni prostori, reference i ključ u ruke.
   Naslovna ostaje u istom dokumentu; kad je otvorena podstranica, od naslovne se vidi samo kontakt. */
(function (root) {
  'use strict';
  const NA = root.NA, $ = (s, e) => (e || document).querySelector(s), $$ = (s, e) => [...(e || document).querySelectorAll(s)], esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mirno = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!NA.slab, B = NA.blog, PR = NA.prostori, RF = NA.ref, kasnije = f => 'requestIdleCallback' in root ? requestIdleCallback(f, { timeout: 900 }) : setTimeout(f, 200);
  const str = document.createElement('div'); str.id = 'stranica'; str.hidden = true; $('#sadrzaj').prepend(str);
  const NASLOV = document.title, MJ = ['januar', 'februar', 'mart', 'april', 'maj', 'juni', 'juli', 'august', 'septembar', 'oktobar', 'novembar', 'decembar'], datum = d => { const [g, m, x] = d.split('-'); return `${+x}. ${MJ[m - 1]} ${g}.`; };
  const put = p => `assets/${p}.webp`;
  /* slika se učitava preko svojstva src, da radi i kad je stranica spakovana u jedan fajl */
  const sl = (p, alt, x) => `<img data-src="${/\.\w+$/.test(p) ? 'assets/' + p : put(p)}" alt="${esc(alt || '')}" loading="lazy" decoding="async"${x || ''}>`, ucitaj = e => $$('img[data-src]', e).forEach(i => { i.src = i.dataset.src; i.removeAttribute('data-src'); });
  const mj = (w, h) => w ? ` width="${w}" height="${h}"` : '';

  /* ---------- živi 3D prikaz jedne prostorije ---------- */
  let ziva = [];
  const prostorija = d => { try { const x = { model: d.model }; if (d.w) { x.w = d.w; x.d = d.d; } return NA.slaganje.pocetna ? NA.slaganje.pocetna(d.tip, x) : NA.dom.slozenaSoba(d.tip, x); } catch (e) { return null; } };
  function nacrt(el, m) { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; try { const p = NA.model.provjeri(m), o = NA.tlocrt.okvir(m, w, h, { mali: true, rub: 20, rubV: 20 }); $('.ziv-svg', el).innerHTML = NA.tlocrt.nacrtaj(m, Object.assign(o, { sirina: w, visina: h, provjera: p, raspored: NA.raspored.izracunaj(m, p), namjestaj: true, mali: true, id: 'zv' + Math.random().toString(36).slice(2, 7), fiksno: true, font: 12 })).svg; } catch (e) { /* ostaje prazna podloga */ } }
  function ozivi(el, d) {
    const m = prostorija(d); if (!m) { const k = el.closest('.dizajn'); if (k) k.hidden = true; return; } nacrt(el, m); el.nacrt = () => { $('.ziv-svg', el).hidden = false; nacrt(el, m); };
    kasnije(() => { if (!el.isConnected || !NA.maketa) return; const P = NA.maketa.Prikaz($('canvas', el), { okreni: true, njihanje: mirno() ? 0 : .42, brzina: .13, rub: .98, el: .74 }); if (!P) { el.classList.add('bez3d'); return; } P.postavi(m); ziva.push(P); NA.maketa.dodaj(el, dt => { if (P.crtaj(mirno() ? .05 : dt, { svjetla: .28 })) $('.ziv-svg', el).hidden = true; }, () => el.isConnected && !str.hidden).osvjezi(); });
  }
  document.addEventListener('na-bez3d', () => $$('.ziv', str).forEach(e => { e.classList.add('bez3d'); if (e.nacrt) e.nacrt(); }));
  const dz = []; /* dizajni na otvorenoj stranici */
  const dizajn = (d, naslov, kl, sporedno) => { const i = dz.push(d) - 1; return `<div class="dizajn ${kl || ''}"><div class="ziv" data-ziv="${i}"><canvas role="img" aria-label="3D prikaz: ${esc(d.naziv)}"></canvas><div class="ziv-svg" aria-hidden="true"></div><span class="ziv-znak" aria-hidden="true">Okrenite prstom</span></div><div class="dizajn-t"><p>${naslov ? `<span>${naslov}</span>` : ''}<strong>${esc(d.naziv)}</strong></p><button type="button" class="dugme" data-uredi="${i}" aria-label="Uredi u 3D: ${esc(d.naziv)}">Uredi u 3D</button>${sporedno || ''}</div></div>`; };

  /* ---------- ulaz u planer s bilo koje stranice ---------- */
  async function uPlaner(f) {
    const bila = !str.hidden, y = scrollY; if (bila) Y[sad] = y; const novo = location.hash !== '#planer'; if (novo) history.pushState(null, '', '#planer'); if (bila) pokazi(null); sad = '#planer';
    if (await f() === false && (bila || novo)) history.back();
  }
  const T = { kreni: (t, x) => uPlaner(() => NA.planer.kreni ? NA.planer.kreni(t, x) : NA.planer.saTipom(t)), dom: id => uPlaner(() => NA.planer.kreniDom ? NA.planer.kreniDom(id) : NA.planer.otvori()), dizajn: d => uPlaner(() => NA.planer.otvoriDizajn ? NA.planer.otvoriDizajn(d) : NA.planer.kreni ? NA.planer.kreni(d.tip, d) : NA.planer.saTipom(d.tip)) };

  /* ---------- dijelovi stranica ---------- */
  const glava = (naslov, uvod, put, dod) => `<header class="str-g"><div class="red">${put ? `<nav class="putanja" aria-label="Putanja">${put.map(([h, n]) => `<a href="${h}">${n}</a>`).join('<i>/</i>')}</nav>` : ''}<h1 tabindex="-1">${naslov}</h1>${uvod ? `<p class="str-u">${uvod}</p>` : ''}${dod || ''}</div></header>`;
  const kart = c => { const s = c.slike[0]; return `<li class="bl-k"><a href="#blog/${c.slug}">${sl(s[0], '', mj(s[1], s[2]))}<h3>${esc(c.naslov)}</h3></a><p>${datum(c.datum)}<span>${c.filter.map(f => B.FILTERI.find(x => x[0] === f)[1]).join(', ')}</span></p></li>`; };
  const F = { blog: 'sve', ref: 'sve' }, cipovi = (l, a, g, oz) => `<div class="cipovi str-cip" role="group" aria-label="${oz}">${l.map(([k, n]) => `<button type="button" class="cip" data-f="${g}" data-k="${k}" aria-pressed="${k === a}">${n}</button>`).join('')}</div>`;

  function blog() {
    return { t: 'Blog', h: glava('Blog', 'Izvedeni prostori, materijali i savjeti. Uz svaki tekst je i prostorija koju možete okrenuti i prilagoditi sebi.') + `<section class="red bl-3d" aria-label="Dizajni koje možete urediti">${B.IZLOG.map((x, i) => dizajn(x.d3, x.n, i ? 'mali' : 'glavni', `<a class="veza" href="#blog/${x.slug}">Pročitaj članak</a>`)).join('')}</section>
      <section class="red bl-sve" aria-labelledby="bl-n"><h2 id="bl-n">Svi članci</h2>${cipovi(B.FILTERI, F.blog, 'blog', 'Tema')}<p class="skriveno" role="status" id="f-blog"></p><ul class="bl-mreza" id="l-blog">${listaBlog()}</ul></section>` };
  }
  const listaBlog = () => B.clanci.filter(c => F.blog === 'sve' || c.filter.includes(F.blog)).map(kart).join('');

  function clanak(slug) {
    const c = B.clanci.find(x => x.slug === slug); if (!c) return null; const [s, ...o] = c.slike, isti = B.clanci.filter(x => x !== c && x.filter.some(f => c.filter.includes(f))).slice(0, 3), dom = c.dom && NA.dom && NA.dom.PRIMJERI[c.dom], dij = c.dijelovi.map(([n, t], i) => `<h2>${esc(n)}</h2><p>${esc(t)}</p>${o[0] && i === 1 ? `<figure>${sl(o[0][0], o[0][3], mj(o[0][1], o[0][2]))}<figcaption>${esc(o[0][3])}</figcaption></figure>` : ''}${o[1] && i === 2 ? `<figure>${sl(o[1][0], o[1][3], mj(o[1][1], o[1][2]))}<figcaption>${esc(o[1][3])}</figcaption></figure>` : ''}`).join('');
    return { t: c.naslov, h: `<article class="clanak"><div class="red">${`<nav class="putanja" aria-label="Putanja"><a href="#blog">Blog</a><i>/</i><span>${B.FILTERI.find(x => x[0] === c.filter[0])[1]}</span></nav>`}<h1 tabindex="-1">${esc(c.naslov)}</h1><p class="cl-d">${datum(c.datum)}</p></div>
      <div class="red cl-red"><figure class="cl-s">${sl(s[0], s[3], mj(s[1], s[2]))}<figcaption>${esc(s[3])}</figcaption></figure><div class="cl-t"><p class="cl-u">${esc(c.uvod)}</p>${dij}<p class="cl-izvor"><a class="veza" href="#blog">Svi članci</a></p></div>
      <aside class="cl-3d">${dizajn(c.d3, '3D dizajn iz ovog članka')}${dom ? `<p class="cl-dom">Ili složite cijeli prostor: <button type="button" class="veza" data-dom="${c.dom}">${esc(dom.n)}</button></p>` : ''}</aside></div>
      <section class="red cl-jos" aria-labelledby="jos-n"><h2 id="jos-n">Slično</h2><ul class="bl-mreza">${isti.map(kart).join('')}</ul></section></article>` };
  }

  const KAT = { proizvodi: ['Proizvodi', 'Kuhinje i namještaj po mjeri, za svaku prostoriju u domu. Izaberite šta uređujete, pogledajte izvedene radove i složite svoju verziju.', 'proizvodi'], poslovni: ['Poslovni prostori', 'Od kancelarije do hotela. Svaka vrsta prostora ima izvedene primjere i pripremljen raspored koji možete mijenjati.', 'poslovni'] };
  const prvaSl = p => p.slike[0].replace('^', '').split('|');
  function popis(v) { const [n, u] = KAT[v]; return { t: n, h: glava(n, u) + `<section class="red pr-mreza">${PR[v].map((p, i) => { const [s] = prvaSl(p); return `<a class="pr-k" href="#${v}/${p.kljuc}">${sl(s, '')}<span><strong>${esc(p.naziv)}</strong>${esc(p.kratko)}</span></a>`; }).join('')}</section>` }; }
  /* galerija bez rupa: uspravne slike su visoke, a po potrebi se pokoja vodoravna proširi; traži se raspored koji tačno puni redove */
  function slozi(us, kol) {
    const n = us.length, prva = [2, 2]; let naj = null, ocj = 1e9;
    const puni = v => { const m = []; let red = 0; for (let i = 0; i < n; i++) { const [w, h] = i ? v[i] === 1 ? [1, 2] : v[i] === 2 ? [2, 1] : [1, 1] : prva; let ok = false; for (let y = 0; !ok; y++) for (let x = 0; x + w <= kol && !ok; x++) { ok = true; for (let a = 0; a < h; a++) for (let b = 0; b < w; b++) if (m[(y + a) * kol + x + b]) ok = false; if (ok) { for (let a = 0; a < h; a++) for (let b = 0; b < w; b++) m[(y + a) * kol + x + b] = 1; red = Math.max(red, y + h); } } } for (let q = 0; q < red * kol; q++) if (!m[q]) return false; return true; };
    for (let mk = 0; mk < 1 << (n - 1); mk++) { const v = [0]; let c = 0; for (let i = 1; i < n; i++) { const d = mk >> (i - 1) & 1; v[i] = us[i] ? (d ? 0 : 1) : (d ? 2 : 0); if (d) c += us[i] ? 1.2 : 1 + (i < 3 ? .5 : 0); } if (c < ocj && puni(v)) { ocj = c; naj = v; } }
    return naj || us.map(() => 0);
  }
  function prostor(v, k) {
    const l = PR[v], i = l.findIndex(p => p.kljuc === k); if (i < 0) return null; const p = l[i], us = p.slike.map(s => s[0] === '^'), s4 = slozi(us, 4), s3 = slozi(us, 3), s2 = slozi(us, 2),
      gal = p.slike.map((s, n) => { const [f, alt] = s.replace('^', '').split('|'); return `<li class="a${s4[n]} b${s3[n]} c${s2[n]}"><button type="button" data-g="${n}" aria-label="Uvećaj: ${esc(alt)}">${sl(f, alt)}</button></li>`; }).join('');
    const dug = p.kreni.map(([t, n, m], q) => `<button type="button" class="dugme veliko${q ? ' okvir' : ''}" ${t.startsWith('dom:') ? `data-dom="${t.slice(4)}"` : `data-kreni="${t}"${m ? ` data-model="${m}"` : ''}`}>${esc(q ? n : 'Složi svoj prostor')}</button>`).join('');
    return { t: p.naziv, h: glava(esc(p.naziv), esc(p.opis), [['#' + v, KAT[v][0]]], `<div class="radnje">${dug}</div>`) + `<section class="red gal-o" aria-label="Fotografije izvedenih radova"><ul class="gal">${gal}</ul><p class="gal-p">Fotografije izvedenih radova. <a class="veza" href="#utisci">Utisci klijenata</a></p></section>
      <section class="pr-3d"><div class="red pr-3d-red">${dizajn(p.d3, 'Primjer u 3D')}<div><h2>Krenite od gotovog</h2><p>Okrenite prostoriju, pa je otvorite u planeru. Tamo mijenjate mjere, boje i raspored, a svaki komad možete zamijeniti ili pomjeriti.</p><ul class="crtice">${p.stavke.map(s => `<li>${esc(s)}</li>`).join('')}</ul><p><a class="veza" href="#kontakt" data-kontekst="${esc(p.naziv)}">Razgovarajmo o projektu</a></p></div></div></section>
      <nav class="red pr-jos" aria-label="${KAT[v][0]}"><h2>Pogledajte i</h2><ul>${l.filter(x => x !== p).map(x => `<li><a class="cip" href="#${v}/${x.kljuc}">${esc(x.naziv)}</a></li>`).join('')}</ul></nav>`, g: p.slike.map(s => s.replace('^', '').split('|')) };
  }

  /* ---------- reference ---------- */
  /* logotipi zauzimaju približno istu površinu, pa nijedan ne nadjačava druge */
  const mjera = (l, A) => { const r = l[1] / l[2]; let w = Math.sqrt((A || 4700) * r) * (l[3] || 1); w = Math.min(w, 150 * Math.sqrt((A || 4700) / 4700)); let h = w / r; const v = 84 * Math.sqrt((A || 4700) / 4700); if (h > v) { h = v; w = h * r; } return [Math.round(w), Math.round(h)]; };
  const logo = (f, A) => { if (!f.logo) return `<b class="ref-ime">${esc(f.n)}</b>`; const [w, h] = mjera(f.logo, A); return sl('logo/' + f.logo[0], f.n, ` style="width:${w}px;height:${h}px" width="${w}" height="${h}"`); };
  const listaRef = () => RF.firme.filter(f => F.ref === 'sve' || f.vrsta === F.ref).map(f => `<li><div class="ref-p">${logo(f)}</div><h3>${esc(f.n)}</h3><p>${esc([f.sta, f.mjesto].filter(Boolean).join(', '))}</p><p class="ref-u">${esc(f.uloga)}</p></li>`).join('');
  function reference() {
    return { t: 'Reference', h: glava(RF.naslov, 'Firme i ustanove za koje je NovaAmbienta radila enterijer ili opremanje.') + `<section class="red ref-o">${cipovi(RF.VRSTE, F.ref, 'ref', 'Vrsta prostora')}<p class="skriveno" role="status" id="f-ref"></p><ul class="ref-m" id="l-ref">${listaRef()}</ul></section>
      <section class="red ref-f" aria-labelledby="ref-fn"><h2 id="ref-fn">Iz izvedenih prostora</h2><ul>${RF.foto.map(([s, n, a]) => `<li>${sl(s, a)}<h3>${esc(n)}</h3><p>${esc(a)}</p></li>`).join('')}</ul></section>
      <section class="ref-pr" aria-labelledby="ref-pn"><div class="red"><h2 id="ref-pn">Privatni enterijeri</h2><div class="ref-drz">${RF.privatni.map(([d, l]) => `<div><h3>${d}</h3><ul>${l.map(([g, o]) => `<li><strong>${g}</strong>${o}</li>`).join('')}</ul></div>`).join('')}</div></div></section>
      ${NA.utisci.odlomak(sl)}` };
  }

  /* ---------- ključ u ruke ---------- */
  const DOMSL = {}; /* nacrtani domovi se čuvaju dok je stranica otvorena */
  function skicaDoma(p) {
    const s = p.sobe, X = Math.max(...s.map(q => q.x + q.w)), Y = Math.max(...s.map(q => q.y + q.d)), b = { dnevni: '#efe3cf', kuhinja: '#e3d6c0', spavaca: '#e6dbe0', djecija: '#dfe4d6', kupatilo: '#d9e3e6', hodnik: '#f1ebdf' };
    return `<svg viewBox="-160 -160 ${X + 320} ${Y + 320}" role="img" aria-label="Tlocrt: ${esc(p.n)}">${s.map(q => `<rect x="${q.x}" y="${q.y}" width="${q.w}" height="${q.d}" fill="${b[q.tip] || '#ece5d8'}" stroke="#25221e" stroke-width="110"/>`).join('')}</svg>`;
  }
  const kDom = id => { const p = NA.dom.PRIMJERI[id], m2 = Math.round(p.sobe.reduce((a, q) => a + q.w * q.d, 0) / 1e6), n = p.sobe.length; return `<li class="dom-k"><button type="button" data-dom="${id}"><span class="dom-s" data-doms="${id}">${skicaDoma(p)}</span><strong>${esc(p.n)}</strong><span class="dom-o">${esc(p.opis)}</span><span class="dom-m">${n} ${n % 10 > 1 && n % 10 < 5 && n !== 12 ? 'prostorije' : 'prostorija'}, oko ${m2} m²</span><em>Otvori i mijenjaj</em></button></li>`; };
  function kljuc() {
    const P = NA.dom && NA.dom.PRIMJERI || {}, id = Object.keys(P), dom = id.filter(i => P[i].vrsta !== 'posao'), pos = id.filter(i => P[i].vrsta === 'posao');
    const sk = [['Dodajte prostoriju', 'Sobu, hodnik, ostavu ili terasu, u svojoj mjeri.', '<rect x="6" y="14" width="46" height="44"/><rect class="s-nova" x="52" y="14" width="40" height="44"/>'], ['Pomjerite je', 'Povucite je prstom. Sama se poravna uz susjedni zid.', '<rect x="6" y="14" width="46" height="44"/><rect class="s-pomak" x="52" y="24" width="38" height="34"/>'], ['Spojite u jednu', 'Kuhinja i boravak postaju jedan prostor, bez zida.', '<path d="M6 14H92V58H6Z"/><path class="s-zid" d="M50 14V58"/>']];
    return { t: 'Ključ u ruke', d: id, h: glava('Ključ u ruke', 'Jedan tim vodi vaš prostor od prvog razgovora do predaje. Prije toga možete sami složiti cijeli dom i vidjeti kako izgleda.', null, `<div class="radnje"><a class="dugme veliko" href="#slozi-dom" data-skok="slozi-dom">Složi cijeli dom</a><a class="dugme veliko okvir" href="#kontakt" data-kontekst="Usluga „Ključ u ruke“">Dogovori razgovor</a></div>`) + `
      <section class="kl-dom" id="slozi-dom" aria-labelledby="kl-n"><div class="red"><div class="uvod"><h2 id="kl-n" tabindex="-1">Složi cijeli dom</h2><p>Izaberite raspored najsličniji svome. Otvara se namješten, a sve u njemu možete promijeniti.</p></div>
      ${dom.length ? `<ul class="dom-m-l">${dom.map(kDom).join('')}</ul>` : '<p><button type="button" class="dugme veliko" data-dom="dvosoban">Otvori planer</button></p>'}
      <ul class="kl-tri">${sk.map(([n, t, g]) => `<li><svg viewBox="0 0 98 72" aria-hidden="true">${g}</svg><div><h3>${n}</h3><p>${t}</p></div></li>`).join('')}</ul>
      ${pos.length ? `<h3 class="kl-pos">Uređujete poslovni prostor?</h3><ul class="dom-m-l mali">${pos.map(kDom).join('')}</ul>` : ''}</div></section>
      <section class="red kl-put" aria-labelledby="kp-n"><h2 id="kp-n">Od razgovora do predaje</h2><ol>${[['Konsultacije', 'Razgovor u salonu, kod vas ili online. Prolazimo kroz mjere, želje i način na koji koristite prostor. Ako ste nešto već složili u planeru, ponesite PDF.'], ['Idejno rješenje', 'Tim razrađuje raspored, crta 3D prikaz i tehničke nacrte. Mijenja se dok vam ne odgovara.'], ['Materijali i ponuda', 'Birate fronte, ploče i okove. Zatim dobijate ponudu za dogovoreni obim.'], ['Realizacija', 'Izrada u vlastitom pogonu i ugradnja. Projekt vodi jedna osoba i javlja vam kako radovi idu.'], ['Predaja', 'Zajednički završni pregled, pa prostor preuzimate spreman za korištenje.']].map(([n, t]) => `<li><h3>${n}</h3><p>${t}</p></li>`).join('')}</ol></section>
      <section class="red cinj"><ul>${CINJ}</ul></section>
      <section class="red kl-slike" aria-label="Izvedeni prostori"><ul>${[['radovi/hrast-mermer-3', 'Kuhinja s poluotokom'], ['radovi/dnevni-drvo-3', 'Dnevni boravak'], ['radovi/spavaca-topla-1', 'Spavaća soba']].map(([s, a]) => `<li>${sl(s, a)}</li>`).join('')}</ul></section>` };
  }
  const CINJ = '<li><strong>5 godina garancije</strong>na naš namještaj.</li><li><strong>Vlastiti pogon</strong>s CNC mašinama HOMAG, vezanim za projektante.</li><li><strong>BiH i Evropska unija</strong>Radimo za domaće tržište i za izvoz.</li>';
  /* slike domova nastaju jedna po jedna, da stranica ostane glatka */
  function domSlike() {
    if (NA.slab || !NA.maketa || !NA.maketa.slikaDoma) return; const l = $$('[data-doms]', str); let i = 0; const io = new IntersectionObserver(e => e.forEach(x => { if (x.isIntersecting) { io.unobserve(x.target); red.push(x.target); if (red.length === 1) dalje(); } }), { rootMargin: '300px' }), red = [];
    const dalje = () => kasnije(() => { const e = red[0]; if (!e || !e.isConnected) return; const id = e.dataset.doms; try { const c = DOMSL[id] || (DOMSL[id] = NA.maketa.slikaDoma(NA.dom.izPrimjera(id), { w: 560, h: 380, dpr: innerWidth < 768 ? 1.5 : 1.6 })); if (c) { c.setAttribute('aria-hidden', 'true'); e.append(c); e.classList.add('ima'); } } catch (x) { /* ostaje tlocrt */ } red.shift(); if (red.length) dalje(); }); l.forEach(e => io.observe(e));
  }

  /* ---------- uvećana fotografija ---------- */
  const lb = document.createElement('dialog'); lb.className = 'lb'; lb.setAttribute('aria-label', 'Fotografija'); lb.innerHTML = '<div class="lb-s"></div><p aria-live="polite"></p><button type="button" class="ikona lb-x" aria-label="Zatvori">×</button><button type="button" class="ikona lb-l" aria-label="Prethodna slika">‹</button><button type="button" class="ikona lb-d" aria-label="Sljedeća slika">›</button>'; document.body.append(lb);
  let G = [], gi = 0, gx = null; const lbs = i => { gi = (i + G.length) % G.length; const im = new Image(); im.alt = G[gi][1]; im.src = put(G[gi][0]); $('.lb-s', lb).replaceChildren(im); $('p', lb).textContent = `${gi + 1} od ${G.length}. ${G[gi][1]}`; };
  lb.addEventListener('click', e => { if (e.target.closest('.lb-l')) lbs(gi - 1); else if (e.target.closest('.lb-d')) lbs(gi + 1); else if (e.target.closest('.lb-x') || e.target.tagName !== 'IMG') lb.close(); }); lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') lbs(gi - 1); if (e.key === 'ArrowRight') lbs(gi + 1); }); lb.addEventListener('pointerdown', e => { gx = e.clientX; }); lb.addEventListener('pointerup', e => { if (gx != null && Math.abs(e.clientX - gx) > 45) lbs(gi + (e.clientX < gx ? 1 : -1)); gx = null; });

  /* ---------- usmjeravanje ---------- */
  const Y = {}; let sad = location.hash, klik = false, prvi = true;
  const RX = /^#(blog|proizvodi|poslovni|reference|utisci|kljuc-u-ruke)(?:\/([\w-]+))?$/;
  function pogled(h) { const m = RX.exec(h); if (!m) return null; const [, a, b] = m; if (a === 'blog') return b ? clanak(b) || blog() : blog(); if (a === 'reference') return reference(); if (a === 'utisci') return NA.utisci.stranica(sl, glava); if (a === 'kljuc-u-ruke') return kljuc(); return b ? prostor(a, b) || popis(a) : popis(a); }
  function pokazi(v) {
    ziva.forEach(p => p.ukloni && p.ukloni()); ziva = []; dz.length = 0; str.hidden = !v; document.body.classList.toggle('na-stranici', !!v); if (!v) { str.textContent = ''; document.title = NASLOV; $$('#meni a').forEach(a => a.removeAttribute('aria-current')); dispatchEvent(new Event('na-pocetna')); return; }
  }
  function crtaj(h) {
    pokazi(1); const v = pogled(h); str.innerHTML = v.h; G = v.g || []; document.title = v.t + ' | NovaAmbienta'; ucitaj(str); $$('[data-ziv]', str).forEach(e => ozivi(e, dz[e.dataset.ziv])); if (v.d) domSlike(); const gl = '#' + RX.exec(h)[1]; $$('#meni a').forEach(a => a.getAttribute('href') === gl ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  }
  const na = y => scrollTo({ top: y, behavior: 'instant' });
  function idi() {
    const h = decodeURIComponent(location.hash), nov = klik; klik = false; if (h === sad && !prvi) return; if (!prvi && Y[sad] == null) Y[sad] = scrollY; const bila = !str.hidden;
    if (RX.test(h)) { sad = h; crtaj(h); if (nov || prvi) na(0); else na(Y[h] || 0); if (!prvi) $('h1', str).focus({ preventScroll: true }); prvi = false; return; }
    prvi = false; const c = h.length > 1 && document.getElementById(h.slice(1));
    /* kontakt i dijelovi otvorene stranice ne vode na naslovnu */
    if (bila && c && (h === '#kontakt' || h === '#sadrzaj' || str.contains(c))) return;
    sad = h; if (!bila) return; pokazi(null); if (nov && c) c.scrollIntoView({ behavior: 'instant' }); else na(nov ? 0 : Y[h] || 0);
  }
  addEventListener('hashchange', idi); addEventListener('popstate', () => { if (location.hash !== sad && !RX.test(location.hash) && !str.hidden) idi(); });
  let tk = 0; addEventListener('scroll', () => { if (!tk) tk = requestAnimationFrame(() => { tk = 0; if (location.hash === sad || (!RX.test(location.hash) && !RX.test(sad))) Y[sad] = scrollY; }); }, { passive: true });

  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (a) { klik = true; setTimeout(() => { klik = false; }, 400); if (a.dataset.skok) { e.preventDefault(); const c = document.getElementById(a.dataset.skok); c.scrollIntoView(); const n = $('h2', c); if (n) n.focus({ preventScroll: true }); } return; }
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (!str.contains(b) && !b.closest('#sta-uredjujete')) return; /* planer i dijalozi imaju svoje oznake istog imena */
    if (d.uredi) return T.dizajn(dz[d.uredi]); if (d.dom) return T.dom(d.dom); if (d.kreni) return T.kreni(d.kreni, d.model ? { model: d.model } : undefined); if (d.g && str.contains(b)) { lbs(+d.g); lb.showModal(); return; }
    if (d.f) { F[d.f] = d.k; $$('[data-f]', str).forEach(x => x.setAttribute('aria-pressed', x === b)); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: mirno() ? 'auto' : 'smooth' }); const l = $('#l-' + d.f, str); l.innerHTML = d.f === 'blog' ? listaBlog() : listaRef(); ucitaj(l); $('#f-' + d.f, str).textContent = `Prikazano: ${l.children.length}`; if (!mirno() && l.animate) [...l.children].slice(0, 12).forEach((k, i) => k.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: i * 30, easing: 'cubic-bezier(.22,.7,.2,1)', fill: 'backwards' })); }
  });

  /* ---------- naslovna: podizbor pločica, traka logotipa, članci ---------- */
  const sta = $('#sta-uredjujete'); if (sta) {
    const pod = $('#sta-pod'), GR = NA.model.GRUPE_TIPOVA || {}, TP = NA.model.TIPOVI || {}, lista = { ulaz: ['Šta od to dvoje?', [['kreni', 'hodnik', 'Hodnik'], ['kreni', 'garderoba', 'Garderoba']]], dom: ['Koliki je dom?', Object.entries(NA.dom && NA.dom.PRIMJERI || {}).filter(x => x[1].vrsta !== 'posao').map(([k, p]) => ['dom', k, p.n])], posao: ['Kakav je poslovni prostor?', (GR.posao || []).map(t => ['kreni', t, TP[t]])] };
    sta.addEventListener('click', e => { const b = e.target.closest('[data-pod]'); if (!b) return; const isti = b.getAttribute('aria-expanded') === 'true'; $$('[data-pod]', sta).forEach(x => x.setAttribute('aria-expanded', 'false')); pod.hidden = isti; if (isti) return; b.setAttribute('aria-expanded', 'true'); const [n, l] = lista[b.dataset.pod]; pod.innerHTML = `<h3 tabindex="-1">${n}</h3><div>${l.map(([v, k, i]) => `<button type="button" class="dugme veliko okvir" data-${v}="${k}">${esc(i)}</button>`).join('')}</div>`; $('h3', pod).focus({ preventScroll: true }); pod.scrollIntoView({ block: 'nearest', behavior: mirno() ? 'auto' : 'smooth' }); if (!mirno() && pod.animate) pod.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.22,.7,.2,1)' }); });
  }
  const lt = $('#logo-traka'); if (lt) { const l = RF.firme.filter(f => f.logo), red = (sk) => `<ul${sk ? ' aria-hidden="true"' : ''}>${l.map(f => `<li>${logo(f, 3100)}</li>`).join('')}</ul>`; lt.innerHTML = `<div class="lt-k">${red()}${red(1)}</div>`; ucitaj(lt); $$('img', lt).forEach(i => { i.loading = 'eager'; }); }
  const un = $('#utisci-novo'); if (un) { un.innerHTML = NA.utisci.naslovna(sl); ucitaj(un); }
  const bn = $('#blog-novo'); if (bn) { bn.innerHTML = ['kupatilo-iz-snova', 'japandi-stil-u-sarajevo-tower', 'zasto-se-odluciti-za-kuhinju-po-mjeri'].map(s => kart(B.clanci.find(c => c.slug === s))).join(''); ucitaj(bn); }
  const cj = $('#cinjenice'); if (cj) cj.innerHTML = CINJ;

  NA.stranice = { pocetna: () => { if (!str.hidden) { Y[sad] = scrollY; if (location.hash !== '#planer') history.pushState(null, '', '#planer'); sad = '#planer'; pokazi(null); } }, idi: h => { klik = true; location.hash = h; }, uPlaner, kreni: T.kreni, dom: T.dom, dizajn: T.dizajn, otvorena: () => !str.hidden };
  idi();
})(window);
