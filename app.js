/* Stranica oko planera: meni, galerija, usluge, kontakt, ogledna maketa i scena „Kako radimo“. */
(function () {
  'use strict';
  const NA = window.NA, $ = (s, e) => (e || document).querySelector(s), $$ = (s, e) => [...(e || document).querySelectorAll(s)], mirno = matchMedia('(prefers-reduced-motion: reduce)').matches || !!window.NA.slab, D = NA.podaci, esc = NA.tlocrt.esc;

  /* ---------- zaglavlje i donja traka ---------- */
  const glava = $('#glava'), meni = $('#meni'), md = $('#meni-dugme'), traka = $('#traka-dno');
  const otvoriMeni = da => { meni.classList.toggle('otv', da); md.setAttribute('aria-expanded', da); };
  md.addEventListener('click', () => otvoriMeni(!meni.classList.contains('otv'))); meni.addEventListener('click', e => { if (e.target.closest('a')) otvoriMeni(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && meni.classList.contains('otv')) { otvoriMeni(false); md.focus(); } }); document.addEventListener('click', e => { if (meni.classList.contains('otv') && !e.target.closest('#glava')) otvoriMeni(false); });
  const naSkrol = () => glava.classList.toggle('dolje', scrollY > 8); addEventListener('scroll', naSkrol, { passive: true }); naSkrol();
  const vidi = {}; const skrij = new IntersectionObserver(l => { l.forEach(e => { vidi[e.target.id] = e.isIntersecting; }); traka.classList.toggle('skrij', Object.values(vidi).some(Boolean)); }, { rootMargin: '-25% 0px -12% 0px' }); [$('#pocetak'), $('#planer'), $('#kontakt')].forEach(e => skrij.observe(e));

  /* ---------- galerija ---------- */
  const mreza = $('#mreza'), stanje = $('#filter-stanje'), jos = $('#jos-radova'), F = { tip: 'sve', stil: 'sve', sve: false }, PRVIH = 11;
  const cip = (g, l, a) => l.map(([k, n]) => `<button type="button" class="cip" data-${g}="${k}" aria-pressed="${k === a}">${n}</button>`).join('');
  $('#filter-tip').innerHTML = cip('tip', D.FILTERI, 'sve'); $('#filter-stil').innerHTML = cip('stil', D.STILFILTER, 'sve');
  const nasa = u => { for (const v of ['proizvodi', 'poslovni']) { const p = NA.prostori[v].find(x => x.izvor === u); if (p) return `#${v}/${p.kljuc}`; } return u.includes('/reference/') ? '#reference' : u.includes('/poslovni-prostori/') ? '#poslovni' : '#proizvodi'; };
  function filtriraj(objavi) {
    const l = D.radovi.filter(r => (F.tip === 'sve' || r.tip === F.tip) && (F.tip !== 'kuhinja' || F.stil === 'sve' || (F.stil === 'otok' ? r.otok : r.stil.includes(F.stil)))), ogr = F.tip === 'sve' && !F.sve, vid = new Set((ogr ? l.slice(0, PRVIH) : l).map(r => r.id));
    /* na početnom pregledu se vide i sobe i poslovni prostori, ne samo kuhinje */
    if (ogr) { vid.clear(); [...(innerWidth < 768 ? ['siva-hrast', 'zelena-retro', 'dnevni-drvo', 'kupatilo-letvice', 'swissotel'] : ['siva-hrast', 'drvo', 'tamna', 'kamen', 'retro-otok', 'dnevni-drvo', 'kupatilo-letvice', 'swissotel'])].forEach(i => vid.add(i)); }
    const v = []; $$('.kartica', mreza).forEach(k => { k.hidden = !vid.has(k.dataset.id); k.classList.remove('velika', 'siroka'); if (!k.hidden) v.push(k); });
    /* istaknuti rad širi dva polja; red ostaje pun */
    const kol = innerWidth > 900 ? 3 : innerWidth > 767 ? 2 : 1; if (kol === 3) { const pr = (3 - v.length % 3) % 3; if (v.length > 2) { if (pr >= 1) v[0].classList.add('velika'); if (pr === 2) v[Math.min(v.length - 1, 5)].classList.add('velika'); if (pr === 0 && v.length >= 6) { v[0].classList.add('velika'); v[5].classList.add('velika'); v[v.length - 1].classList.add(v.length % 3 === 0 ? 'velika' : ''); } } } else if (kol === 2 && v.length % 2) v[0].classList.add('velika');
    jos.hidden = !ogr; $('#filter-stil').hidden = F.tip !== 'kuhinja'; $$('[data-tip]', $('#filter-tip')).forEach(b => b.setAttribute('aria-pressed', b.dataset.tip === F.tip)); $$('[data-stil]').forEach(b => b.setAttribute('aria-pressed', b.dataset.stil === F.stil));
    $('#sluzbene').innerHTML = 'Pogledaj više: ' + D.GALERIJE[F.tip].map(([n, u]) => `<a href="${nasa(u)}">${n}</a>`).join(' '); if (objavi) stanje.textContent = `Prikazano radova: ${v.length}`;
    if (objavi && !mirno && v[0].animate) v.forEach((k, i) => k.animate([{ opacity: 0, transform: `translateY(${28 + (i % 3) * 14}px)` }, { opacity: 1, transform: 'none' }], { duration: 620, delay: Math.min(i, 8) * 45, easing: 'cubic-bezier(.22,.7,.2,1)', fill: 'backwards' }));
  }
  $('.filteri').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tip) { F.tip = b.dataset.tip; F.stil = 'sve'; F.sve = false; } else F.stil = b.dataset.stil; filtriraj(true); }); jos.addEventListener('click', () => { const pr = $$('.kartica', mreza).filter(k => k.hidden)[0]; F.sve = true; filtriraj(true); if (pr) $('.kartica-slika', pr).focus({ preventScroll: true }); });
  let sir = innerWidth; addEventListener('resize', () => { if (innerWidth !== sir) { sir = innerWidth; filtriraj(); } });
  /* kartica se nagne prema mišu, slika u njoj klizi suprotno */
  if (!mirno && matchMedia('(hover:hover)').matches) mreza.addEventListener('pointermove', e => { const k = e.target.closest('.kartica-slika'); if (!k) return; const r = k.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; k.style.transform = `rotateY(${x * 7}deg) rotateX(${-y * 6}deg) translateZ(12px)`; k.onpointerleave = () => { k.style.transform = ''; }; });
  /* uz svaki rad koji se može složiti u planeru stoji i ta radnja */
  $$('.kartica', mreza).forEach(k => { const d = $('[data-dodaj-rad]', k), id = k.dataset.id; if (!d || !NA.katalog.MODELI[id]) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'dugme okvir kartica-slozi'; b.dataset.sloziRad = id; b.textContent = 'Složi u mom prostoru'; b.setAttribute('aria-describedby', 'k-' + id); d.before(b); });
  const oznaci = () => $$('.kartica [data-dodaj-rad]', mreza).forEach(b => { const da = NA.planer.ima(b.dataset.dodajRad); b.textContent = da ? 'U vašem upitu' : 'Dodaj kao inspiraciju'; b.classList.toggle('dodano', da); }); document.addEventListener('na-inspiracija', oznaci);
  const kuci = () => { if (NA.stranice) NA.stranice.pocetna(); };
  const naPlaner = e => { if (e) e.preventDefault(); kuci(); document.getElementById('planer').scrollIntoView(); history.replaceState(null, '', '#planer'); NA.planer.otvori(); };
  function leti(img) {
    if (mirno || !img || !img.animate) return; const a = img.getBoundingClientRect(), c = [$('.glava .dugme')].find(x => x && x.offsetParent) || glava, b = c.getBoundingClientRect(); if (!a.width) return; const n = new Image(); n.src = img.currentSrc || img.src; n.className = 'leti'; Object.assign(n.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' }); (document.querySelector('dialog[open]') || document.body).append(n);
    const s = 44 / a.width, dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2); n.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx * .35}px,${dy * .35 - 40}px) scale(${.5 + s * .5}) rotate(-3deg)`, opacity: 1, offset: .45 }, { transform: `translate(${dx}px,${dy}px) scale(${s})`, opacity: .2 }], { duration: 950, easing: 'cubic-bezier(.5,.05,.2,1)' }).onfinish = () => { n.remove(); c.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' }); };
  }
  async function dodajRad(id, img, nap) { const r = await NA.planer.dodaj(id, nap); if (!r) return false; if (r === 'dodano') leti(img); NA.poruka(r === 'dodano' ? 'Inspiracija je dodana u vaš upit.' : nap ? 'Napomena uz inspiraciju je sačuvana.' : 'Ova inspiracija je već u vašem upitu.', ['Otvori planer', '#planer', e => { if (rad.open) rad.close(); naPlaner(e); }]); return true; }
  mreza.addEventListener('click', e => { const s = e.target.closest('[data-otvori]'), d = e.target.closest('[data-dodaj-rad]'), w = e.target.closest('[data-slozi-rad]'); if (w) sloziRad(w.dataset.sloziRad); if (s) otvoriRad(s.dataset.otvori, s); if (d) dodajRad(d.dataset.dodajRad, $('img', d.closest('.kartica'))); });

  const sloziRad = async id => { history.replaceState(null, '', '#planer'); if (await NA.planer.slozi(id) === false) return; };

  /* ---------- detalj rada ---------- */
  const rad = $('#rad'), poz = $('#rad-pozornica'); let R = null, ri = 0, odakle = null, izPlana = false; const mod = NA.katalog.MODELI;
  $('#rad-izvor').addEventListener('click', () => rad.close());
  function otvoriRad(id, el) {
    R = D.radovi.find(r => r.id === id); ri = 0; odakle = el || document.activeElement; izPlana = !!(el && el.closest('#planer')); $('#rad-n').textContent = R.naziv; $('#rad-tip').textContent = R.tipNaziv + (R.uloga ? ' · ' + R.uloga : ''); $('#rad-opis').textContent = R.opis; $('#rad-izvor').href = nasa(R.stranica); poz.textContent = '';
    $('#rad-sicice').innerHTML = R.slike.length > 1 ? R.slike.map((s, i) => `<button type="button" data-i="${i}" aria-label="Slika ${i + 1}: ${esc(s)}"><img src="${R.src(i)}" alt=""></button>`).join('') : ''; $('#rad-prije').hidden = $('#rad-poslije').hidden = R.slike.length < 2;
    const mo = !!mod[R.id]; $('#rad-radnje').className = mo ? 'sl-rad-radnje' : 'radnje'; dijelovi();
    $('#rad-radnje').innerHTML = !mo ? '<button type="button" class="dugme" data-rad-r="kontakt">Razgovarajmo o projektu</button><button type="button" class="dugme okvir" data-rad-r="dodaj">Dodaj kao inspiraciju</button>' : '<button type="button" class="dugme veliko" data-rad-r="slozi">Složi u mom prostoru</button><button type="button" class="dugme okvir" data-rad-r="dodaj">Dodaj kao inspiraciju</button>'; slika(0); rad.showModal(); $('.rad-tekst').scrollTop = $('.rad-okvir').scrollTop = 0;
  }
  /* pojedinačni dijelovi rada: uzeti ostaju u planeru, a sljedeći se može uzeti s drugog rada */
  function dijelovi(uzet) { const S = NA.planer.S, x = izPlana ? S.m : S.nacrt, ima = Object.keys(x.finish).length; $('#rad-dijelovi').innerHTML = mod[R.id] ? NA.slagac.dijeloviHtml(R.id, x, 'Ili uzmite samo dio') + (uzet || ima && Object.values(x.finishFrom).includes(R.id) ? '<p class="rad-uzeto" role="status">Uzeti dijelovi čekaju u planeru. Možete dodati i dijelove s drugih radova. <button type="button" class="veza" data-rad-r="planer">Otvori planer</button></p>' : '') : ''; }
  NA.otvoriRad = otvoriRad;
  function slika(i, smj) {
    const n = R.slike.length; ri = (i + n) % n; const im = new Image(), st = poz.lastElementChild; im.src = R.src(ri); im.alt = R.slike[ri]; if (smj && !mirno) { im.style.transform = `translateX(${smj * 100}%)`; } poz.append(im); if (st) { if (smj && !mirno) { im.getBoundingClientRect(); requestAnimationFrame(() => { im.style.transform = ''; st.style.transform = `translateX(${-smj * 100}%)`; }); setTimeout(() => st.remove(), 720); } else st.remove(); }
    $('#rad-potpis').textContent = (n > 1 ? `${ri + 1} od ${n}. ` : '') + R.slike[ri]; $$('#rad-sicice button').forEach((b, k) => b.setAttribute('aria-current', k === ri));
  }
  $('#rad-prije').addEventListener('click', () => slika(ri - 1, -1)); $('#rad-poslije').addEventListener('click', () => slika(ri + 1, 1)); $('#rad-zatvori').addEventListener('click', () => rad.close()); rad.addEventListener('close', () => { if (odakle && odakle.isConnected) odakle.focus({ preventScroll: true }); }); rad.addEventListener('keydown', e => { if (R.slike.length > 1 && e.key === 'ArrowRight') slika(ri + 1, 1); if (R.slike.length > 1 && e.key === 'ArrowLeft') slika(ri - 1, -1); });
  let px = null; poz.addEventListener('pointerdown', e => { px = e.clientX; }); poz.addEventListener('pointerup', e => { if (px != null && R.slike.length > 1 && Math.abs(e.clientX - px) > 45) slika(ri + (e.clientX < px ? 1 : -1), e.clientX < px ? 1 : -1); px = null; });
  rad.addEventListener('click', async e => {
    if (e.target === rad) return rad.close(); const b = e.target.closest('button'); if (!b) return; if (b.dataset.i) { const i = +b.dataset.i; if (i !== ri) slika(i, i > ri ? 1 : -1); } if (b.dataset.uzmi) { if (b.getAttribute('aria-pressed') === 'true') return; const id = b.id; NA.planer.uzmi(R.id, b.dataset.uzmi, izPlana); dijelovi(1); const n = document.getElementById(id); if (n) n.focus({ preventScroll: true }); }
    const r = b.dataset.radR; if (r === 'dodaj') { const im = poz.lastElementChild; if (await dodajRad(R.id, im)) setTimeout(() => { if (rad.open) rad.close(); }, mirno ? 0 : 900); } if (r === 'slozi') { odakle = null; rad.close(); sloziRad(R.id); } if (r === 'planer') { odakle = null; rad.close(); document.getElementById('planer').scrollIntoView({ behavior: 'instant' }); NA.planer.naElemente(NA.planer.S.m.elements.length ? 'izgled' : 'izlog'); } if (r === 'kontakt') { const n = R.naziv; odakle = null; rad.close(); kontekst('Poslovni enterijer, primjer: ' + n); document.getElementById('kontakt').scrollIntoView(); }
  });

  /* ---------- usluge, ulaz u planer, kontakt s kontekstom ---------- */
  function kontekst(t) { const p = $('#kontakt-kontekst'); p.hidden = false; p.textContent = 'Tema razgovora: ' + t; $('#kontakt-mail').href = `mailto:info@novaambienta.com?subject=${encodeURIComponent('Upit: ' + t)}&body=${encodeURIComponent(`Dobar dan,\n\nželim razgovarati o sljedećem: ${t}.\n\nProstor:\nGrad:\nOkvirna površina:\nTelefon:\n`)}`; }
  document.addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a) return; if (a.dataset.filter) { F.tip = a.dataset.filter; F.stil = 'sve'; filtriraj(true); } if (a.dataset.kontekst) kontekst(a.dataset.kontekst);
    if (a.id === 'ogled-dugme') { e.preventDefault(); history.replaceState(null, '', '#planer'); NA.planer.primjer(); } else if (a.dataset.tip) { e.preventDefault(); document.getElementById('planer').scrollIntoView(); NA.planer.saTipom(a.dataset.tip); } else if ('planer' in a.dataset) NA.planer.otvori();
  });

  /* ---------- ogledna maketa u naslovnici ---------- */
  const pr = NA.model.primjer(); NA.slaganje.slozi(pr, 'zelena-retro'); const og = $('#ogled-prikaz'), pro = NA.model.provjeri(pr);
  function ogledSvg() { const w = og.clientWidth, h = og.clientHeight; if (!w) return; const o = NA.tlocrt.okvir(pr, w, h, { rub: 58, rubV: 48 }); $('#ogled-svg').innerHTML = NA.tlocrt.nacrtaj(pr, Object.assign(o, { sirina: w, visina: h, provjera: pro, raspored: NA.raspored.izracunaj(pr, pro), namjestaj: true, id: 'og', fiksno: true, font: 12 })).svg;
    /* isti nacrt na papiru u trećoj slici */
    const tn = $('#tri-nacrt'), a = tn.clientWidth, b = tn.clientHeight; if (a) tn.innerHTML = NA.tlocrt.nacrtaj(pr, Object.assign(NA.tlocrt.okvir(pr, a, b, { mali: true, rub: 10, rubV: 10 }), { mali: true, sirina: a, visina: b, provjera: pro, raspored: NA.raspored.izracunaj(pr, pro), namjestaj: true, id: 'og3', fiksno: true, font: 9 })).svg; }
  addEventListener('na-pocetna', () => { if (!O || !$('#ogled-svg').hidden) ogledSvg(); });
  const kasnije = f => 'requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 1200 }) : setTimeout(f, 300);
  let O = null; ogledSvg(); addEventListener('load', () => kasnije(() => {
    O = NA.maketa.Prikaz($('#ogled-platno'), { kote: true, njihanje: .45, brzina: .14, rub: .98, el: .74 }); if (!O) return; O.postavi(pr); const s = NA.maketa.dodaj(og, dt => { if (O.crtaj(mirno ? .05 : dt, { svjetla: .28 })) $('#ogled-svg').hidden = true; }); s.osvjezi(); kako();
  }));
  document.addEventListener('na-bez3d', () => { $('#ogled-svg').hidden = false; $('#kako-radimo').classList.remove('zivo'); });

  /* ---------- „Kako radimo“: prostor nastaje dok se skrola ----------
     0 mjere i nacrt, 1 volumeni, 2 materijali, 3 elementi se spuštaju na mjesto, 4 svjetlo i predaja */
  function kako() {
    if (mirno) return; const s = $('#kako-radimo'), tr = $('#kako-traka'), pl = $('#kako-platno'), K = NA.maketa, x = NA.model.prazan(); x.projectType = 'kuhinja'; Object.assign(x.room, { widthMm: 5200, depthMm: 4400, heightMm: 2600 }); Object.assign(x.layoutPreferences, { kitchenLayout: 'L', island: true, style: 'drvo', walls: ['w-top', 'w-left'] });
    NA.model.dodajOtvor(x, 'window', 'w-top', { offsetMm: 1500, widthMm: 1600, sillMm: 950, heightMm: 1300 }); NA.model.dodajOtvor(x, 'passage', 'w-bottom', { offsetMm: 700, widthMm: 1300, heightMm: 2200 });
    const P = K.Prikaz(pl, { njihanje: .07, brzina: .2, okreni: false, el: .7, rub: 1.02, dpr: 1.75 }); if (!P) return; P.postavi(x); const li = $$('.koraci li'), ol = $('.koraci'); let kor = -1; s.classList.add('zivo');
    /* redoslijed ugradnje: odozdo prema gore, stolice tek kad je otok na mjestu */
    const red = e => ({ donji: 0, visoki: 1, otok: 2, gornji: 3, lampe: 4, barska: 5, sto: 2, stolica: 5 }[e.tip] || 0), l = P.elementi.slice().sort((a, b) => red(a.e) - red(b.e) || (a.e.s || 0) - (b.e.s || 0)), po = new Map(); l.forEach((q, i) => po.set(q, i)); const N = l.length, M = K.meko, st = K.st; let g = 0;
    NA.kako = P; NA.kakoStanje = p => stanje2(p);
    function stanje2(p) {
      const a = st(p, 0, 5), vis = M((a - .55) / .55), duh = M((a - .95) / .5), dol = st((a - 2.85) / 1.05, 0, 1), mat = M((a - 1.95) / .6), sv = M((a - 3.95) / .5);
      return { rast: .04 + .96 * vis, udalj: 1.06 - .06 * vis - .10 * sv, el: .98 - .28 * vis - .06 * sv, az: -.16 + .1 * a, visina: P.k ? 2.6 : 2.6, sunce: (.15 + .85 * mat) * (1 - .8 * sv), svjetla: .12 + .88 * sv, zidGlina: 1 - mat, podGlina: 1 - mat, kote: a < 4.4 ? 1 : 1 - M((a - 4.4) / .3),
        element(e, q) {
          /* prije ugradnje stoje mirni volumeni na mjestu; svaki nestane prema podu prije nego što njegov element stigne */
          const i = po.get(q), k0 = i / (N + 5), u = st((dol - k0) / (5 / (N + 5)), 0, 1), stol = e.tip === 'barska' || e.tip === 'stolica', vv = e.vis / 1000; if (e.tip === 'lampe' || stol) { if (u <= 0) return null; } const sp = K.izlaz(st(u / (stol ? .7 : 1), 0, 1));
          /* gornji volumeni se sklone prvi */ const gore = e.tip === 'gornji', dg = vv * duh * (1 - M(gore ? dol / (.8 / (N + 5)) : u / .16)); if (u < .16) return dg > .004 ? { duh: dg, samoDuh: true } : null; const w = K.izlaz((u - .16) / (stol ? .5 : .84)); return { y: (1 - w) * (e.tip === 'lampe' ? 1.4 : 3.1), klizi: stol ? .5 * (1 - M((u - .66) / .34)) : 0 };
        } };
    }
    const kp = K.dodaj($('#kako-scena'), dt => { const r = tr.getBoundingClientRect(), v = innerHeight, ci = st(-r.top / (r.height - v), 0, 1) * 5; g += (ci - g) * (1 - Math.exp(-dt * 5)); if (Math.abs(ci - g) > 1.6) g = ci; const tel = innerWidth < 768; P.ox = tel ? 0 : .3; P.oy = tel ? -.26 : 0; const q = stanje2(g), n = Math.min(4, Math.floor(g + .02)); if (tel) q.udalj *= 1.1 + .14 * K.meko((g - 2.6) / 1.6); P.crtaj(dt, q); if (n !== kor) { kor = n; li.forEach((l, i) => { l.classList.toggle('sad', i === n); l.classList.toggle('prosao', i < n); }); } ol.style.setProperty('--p', (g / 5).toFixed(3)); }); kp.skrol = true;
  }

  oznaci(); filtriraj(); if (location.hash === '#planer') setTimeout(() => $('#planer').scrollIntoView(), 60);
})();
