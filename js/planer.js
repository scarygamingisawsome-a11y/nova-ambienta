/* Planer: početni ekran, radni ekran s prikazom i pet kartica.
   Kartice „Dodaj“ i „Izgled“ su u slagac.js, cijeli dom je u dom-prikaz.js. Sve što se vidi nastaje iz NA.model. */
(function (root) {
  'use strict';
  const NA = root.NA, G = NA.geo, M = NA.model, T = NA.tlocrt, Z = NA.sazetak, SL = NA.slaganje, K = NA.katalog, R = G.RASPON, esc = T.esc, cm = G.cm;
  const $ = (s, e) => (e || document).querySelector(s), $$ = (s, e) => [...(e || document).querySelectorAll(s)];
  const mirno = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const usko = () => innerWidth <= 900;

  /* ================================================================
     Poruke i pitanja, zajednički cijeloj stranici
     ================================================================ */
  let porukaTajmer = 0;
  NA.poruka = (t, veza) => {
    const p = $('#poruka'); p.textContent = t;
    if (veza) { const a = document.createElement('a'); a.href = veza[1]; a.textContent = veza[0]; if (veza[2]) a.addEventListener('click', veza[2]); p.append(a); }
    p.classList.add('vidi'); clearTimeout(porukaTajmer); porukaTajmer = setTimeout(() => p.classList.remove('vidi'), veza ? 6500 : 4600);
  };
  /* „Poništi“ u poruci važi samo za zadnju izmjenu, pa poruka nestaje čim se uradi nešto drugo */
  const skloniPoruku = () => { const p = $('#poruka'); if (p && p.querySelector('a')) p.classList.remove('vidi'); };
  NA.pitaj = (naslov, tekst, izbor) => new Promise(ok => {
    const d = $('#pitaj'), prije = document.activeElement, r = $('#pitaj-r'); let v = null;
    $('#pitaj-n').textContent = naslov; $('#pitaj-t').textContent = tekst; r.textContent = '';
    izbor.forEach(([l, x], i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'dugme' + (i ? ' okvir' : ''); b.textContent = l; b.onclick = () => { v = x; d.close(); }; r.append(b); });
    d.onclose = () => { if (prije && prije.isConnected) prije.focus({ preventScroll: true }); ok(v); }; d.showModal();
  });

  /* ================================================================
     Stanje
     ================================================================ */
  let skladiste = null; try { skladiste = root.localStorage; } catch (e) { /* zabranjeno čuvanje */ }
  const S = M.Spremnik(skladiste), radni = $('#planer-radni'); if (!radni) return;
  const st = {
    ekran: 'pocetak',      /* pocetak | soba | dom */
    pod: null,             /* na početku: null | dom | posao */
    kartica: 'dodaj',      /* dodaj | izgled | mjere | otvori | gotovo */
    domKartica: 'sobe',    /* sobe | nova | gotovo */
    pdf: 'kratki',         /* kratki | puni */
    domSoba: null, el: null, novi: null, otvor: null, zid: null, prikaz: '3d',
    zum: 1, dx: 0, dy: 0, traje: null, greske: {}, naznaka: null, odDrugog: false, vuce: false, animiraj: false
  };
  let P = null, RS = null, mp = null;                /* provjera, raspored i model u prikazu (s nedovršenim unosom) */
  const m = () => S.m, imaPlan = () => !!S.nacrt.projectType || M.imaSadrzajDoma(nacrtDom());
  const nacrtDom = () => S.jePrimjer ? { sobe: [{ m: S.nacrt }], brief: {} } : S.dom;
  const zid = id => P.kontura.zidovi.find(z => z.id === id), otv = id => m().openings.find(o => o.id === id);
  const imeSobe = s => Z.imeSobe(S.dom, s);
  function racunaj() {
    if (st.traje) { mp = M.kopija(m()); st.traje(mp); } else mp = m();
    P = M.provjeri(mp); try { RS = NA.raspored.izracunaj(mp, P); } catch (e) { RS = null; console.warn(e); }
  }

  /* ---------- ikonice, uvijek uz natpis ---------- */
  const PUT = {
    dodaj: '<path d="M4 11.5 12 7l8 4.500V20l-8 0-8 0z" opacity="0"/><rect x="3.500" y="10" width="17" height="10.500" rx="1.500"/><path d="M12 10v10.500M12 2.500v5M9.500 5h5"/>',
    izgled: '<rect x="3.500" y="3.500" width="10" height="10" rx="1.500"/><rect x="10.500" y="10.500" width="10" height="10" rx="1.500" fill="var(--ik,#fdfaf4)"/><path d="M13.500 17.500l4-4"/>',
    mjere: '<path d="M4 20V4M4 20h16M4 8h3M4 12h4.500M4 16h3M8 20v-3M12 20v-4.500M16 20v-3"/>',
    otvori: '<path d="M4 20.500h16M6 20.500V4.500a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v16"/><path d="M14.500 12.500v.01" stroke-width="2.600"/>',
    gotovo: '<path d="M6 3.500h8.500L19 8v12.500H6zM14 3.500V8.500h5"/><path d="M9 14.500l2.300 2.300 4.200-4.500"/>',
    sobe: '<path d="M3.500 4.500h17v15h-17zM12 4.500v6M12 14v5.500M3.500 12H8"/>',
    lijevo: '<path d="M14.500 5.500 8 12l6.500 6.500"/>', desno: '<path d="M9.500 5.500 16 12l-6.500 6.500"/>', gore: '<path d="M5.500 14.500 12 8l6.500 6.500"/>', dolje: '<path d="M5.500 9.500 12 16l6.500-6.500"/>',
    okreni: '<path d="M19.500 12a7.500 7.500 0 1 1-2.400-5.500M17.500 2.500v4.300h-4.300"/>',
    nazad: '<path d="M8.500 5 4 9.500 8.500 14M4.500 9.500h9a6 6 0 0 1 0 12H9" transform="translate(0 -1.500)"/>', naprijed: '<path d="M15.500 5 20 9.500 15.500 14M19.500 9.500h-9a6 6 0 0 0 0 12H15" transform="translate(0 -1.500)"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>'
  };
  const ikona = k => `<svg class="pl-ik" viewBox="0 0 24 24" aria-hidden="true">${PUT[k]}</svg>`;

  /* ================================================================
     Okvir ekrana
     ================================================================ */
  const KARTICE = [['dodaj', 'Dodaj'], ['izgled', 'Izgled'], ['mjere', 'Mjere'], ['otvori', 'Vrata i prozori'], ['gotovo', 'Gotovo']];
  const DOM_KARTICE = [['sobe', 'Prostorije'], ['nova', 'Dodaj prostoriju'], ['gotovo', 'Gotovo']];
  radni.innerHTML = `<div id="stari"></div>
   <div class="pl-pocetak" id="pl-pocetak"></div>
   <div class="pl-rad" id="pl-rad" hidden>
    <div class="pl-prikaz">
     <div class="pl-sobe" id="pl-sobe" role="group" aria-label="Prostorije"></div>
     <div class="pl-primjer" id="pl-primjer" hidden></div>
     <div class="pl-alati"><div class="preklop" role="group" aria-label="Prikaz"><button type="button" data-prikaz="3d">3D</button><button type="button" data-prikaz="2d">Tlocrt</button></div>
      <button type="button" class="pl-dg" id="pl-okreni" data-r="okreni">${ikona('okreni')}<span>Okreni</span></button>
      <div class="pl-povijest"><button type="button" class="pl-dg" id="nazad" data-r="nazad">${ikona('nazad')}<span>Nazad</span></button><button type="button" class="pl-dg" id="naprijed" data-r="naprijed">${ikona('naprijed')}<span>Naprijed</span></button></div></div>
     <div class="plan-polje pl-scena" id="plan-polje">
      <div id="plan-svg"></div>
      <div class="plan-3d" id="plan-3d" hidden><canvas id="plan-platno" role="img" aria-label="3D prikaz prostorije"></canvas><p id="plan-3d-t"></p></div>
      <button type="button" class="pl-sjever" id="pl-sjever" data-r="sjever" aria-haspopup="dialog" aria-expanded="false"></button>
      <button type="button" class="pl-cip-mjere" id="pl-cip-mjere" data-r="mjere" aria-haspopup="dialog" aria-expanded="false"></button>
      <div class="pl-zum" role="group" aria-label="Veličina prikaza"><button type="button" class="pl-dg" data-r="vise" aria-label="Uvećaj">${ikona('plus')}</button><button type="button" class="pl-dg" data-r="manje" aria-label="Umanji">${ikona('minus')}</button></div>
      <p class="pl-uputa" id="pl-uputa" hidden></p>
     </div>
     <div class="pl-oblacic" id="pl-oblacic" role="dialog" hidden></div>
    </div>
    <nav class="pl-kartice" id="pl-kartice" aria-label="Šta uređujete"></nav>
    <div class="panel pl-panel" id="panel"></div>
   </div>`;
  const panel = $('#panel'), polje = $('#plan-polje'), svgE = $('#plan-svg'), platno = $('#plan-platno'), oblacic = $('#pl-oblacic');

  /* ================================================================
     Polja
     Dok se kuca, prikaz prati ispravnu vrijednost. U model i historiju ulazi tek dovršen unos.
     ================================================================ */
  const POLJA = {}, TEKST = {}, IZBOR = {}, DIN = {};
  const vrijednost = (k, x) => { const v = POLJA[k].get(x); return v == null ? '' : cm(v); };
  const unosMjere = (k, naziv, x) => {
    const g = st.greske[k];
    return `<div class="unos"><input id="f-${k}" data-mjera="${k}" type="text" inputmode="decimal" autocomplete="off" enterkeyhint="done" value="${esc(g ? g.tekst : vrijednost(k, m()))}" aria-describedby="g-${k}${x.pomoc ? ` p-${k}` : ''}"${g ? ' aria-invalid="true"' : ''}><i aria-hidden="true">cm</i></div>`;
  };
  const ispodPolja = (k, x) => `${x.pomoc ? `<span class="pomoc" id="p-${k}">${esc(x.pomoc)}</span>` : ''}<span class="gr" id="g-${k}">${st.greske[k] ? esc(st.greske[k].greska) : ''}</span>`;
  /* obično polje */
  function mjera(k, naziv, raspon, get, set, x) {
    x = x || {}; POLJA[k] = { raspon, get, set, naziv, x };
    return `<div class="polje-f"><label for="f-${k}">${esc(naziv)}</label>${unosMjere(k, naziv, x)}${ispodPolja(k, x)}</div>`;
  }
  /* polje s velikim − i + */
  function brojac(k, naziv, raspon, get, set, x) {
    x = x || {}; POLJA[k] = { raspon, get, set, naziv, x };
    const d = (s, i) => `<button type="button" data-brojac="${k}" data-smjer="${s}" id="b-${k}-${s}" aria-label="${s < 0 ? 'Smanji' : 'Povećaj'}: ${esc(naziv.toLowerCase())}">${ikona(i)}</button>`;
    return `<div class="pl-brojac"><label for="f-${k}">${esc(naziv)}</label><div class="pl-br-red">${d(-1, 'minus')}${unosMjere(k, naziv, x)}${d(1, 'plus')}</div>${ispodPolja(k, x)}</div>`;
  }
  /* tekst; x.dom = podatak pripada cijelom planu, a ne jednoj prostoriji */
  function unos(k, naziv, get, set, x) {
    x = x || {}; TEKST[k] = { set, x };
    const v = esc(get(x.dom ? S.dom : m()) || ''), a = `id="f-${k}" data-tekst="${k}"${x.ph ? ` placeholder="${esc(x.ph)}"` : ''}${x.max ? ` maxlength="${x.max}"` : ''}${x.auto ? ` autocomplete="${x.auto}"` : ''}`;
    return `<div class="polje-f${x.pola ? '' : ' cijelo'}"><label for="f-${k}">${esc(naziv)}</label>${x.duzi ? `<textarea ${a} rows="3">${v}</textarea>` : `<input type="${x.tip || 'text'}" ${a} value="${v}">`}</div>`;
  }
  const opcije = (ime, lista, vr, set, vise, slika) => {
    IZBOR[ime] = set;
    return `<div class="opcije${slika ? ' pl-zidovi' : ''}">${lista.map(([v, t], i) => `<label class="opcija"><input type="${vise ? 'checkbox' : 'radio'}" name="${ime}" id="f-${ime}-${i}" data-opcija="${ime}" value="${esc(v)}"${(vise ? vr.includes(v) : vr === v) ? ' checked' : ''}><span>${slika ? slika(v) : ''}${esc(t)}</span></label>`).join('')}</div>`;
  };
  /* izbor zida: uz ime stoji mali tlocrt na kojem je taj zid podebljan */
  function zidSlika(id) {
    const k = P.kontura, s = Math.min(32 / k.W, 24 / k.D), X = v => (20 + (v - k.W / 2) * s).toFixed(1), Y = v => (16 + (v - k.D / 2) * s).toFixed(1), z = k.zidovi.find(q => q.id === id);
    return `<svg viewBox="0 0 40 32" aria-hidden="true"><path d="M${k.tacke.map(p => X(p[0]) + ' ' + Y(p[1])).join('L')}Z" class="zs-p"/><path d="M${X(z.x1)} ${Y(z.y1)}L${X(z.x2)} ${Y(z.y2)}" class="zs-z"/></svg>`;
  }
  const izborZida = (ime, sad, set) => opcije(ime, P.kontura.zidovi.map(q => [q.id, q.kratko]), sad, set, 0, zidSlika);
  const prebaci = (l, v, da) => da ? (l.includes(v) ? l : l.concat(v)) : l.filter(x => x !== v);
  const din = (k, f) => { DIN[k] = f; return `<div data-din="${k}">${f()}</div>`; };

  let zadnje = null;                                  /* polje u kojem je nedovršen unos */
  function pokusaj(el, zavrsi) {
    const k = el.dataset.mjera, p = POLJA[k]; if (!p) return;
    const r = G.procitaj(el.value, p.raspon), gE = document.getElementById('g-' + k); let gr = r.greska;
    if (!gr) { const e = p.set(M.kopija(m()), r.mm); if (typeof e === 'string') gr = e; }
    const cisto = () => { delete st.greske[k]; if (gE) gE.textContent = ''; el.removeAttribute('aria-invalid'); };
    if (!zavrsi) {
      st.traje = gr || !el.value.trim() ? null : x => { p.set(x, r.mm); };
      if (!gr) { cisto(); osvjezi(); } return;
    }
    st.traje = null; zadnje = null;
    if (gr) { st.greske[k] = { tekst: el.value, greska: gr }; if (gE) gE.textContent = gr; el.setAttribute('aria-invalid', 'true'); kad(osvjezi); return; }
    cisto(); upisi(p, r.mm); kad(osvjezi);
  }
  const upisi = (p, mm) => { ispalo = []; upisi1(p, mm); javiIspalo(); };
  const upisi1 = (p, mm) => S.izmijeni(x => { const r = p.set(x, mm); if (p.x.soba && x.room.quality !== 'approx') x.room.quality = 'measured'; return r; });
  function potvrdi() {
    if (!zadnje) return; const e = zadnje; zadnje = null; if (!e.isConnected) { st.traje = null; return; }
    if (e.dataset.mjera) pokusaj(e, true); else if (e.dataset.tekst) upisiTekst(e);
  }
  function upisiTekst(e) { const t = TEKST[e.dataset.tekst], v = e.value.trim(); if (t.x.dom) S.izmijeniDom(d => t.set(d, v)); else S.izmijeni(x => t.set(x, v)); }
  function pomjeriBrojac(k, smjer) {
    potvrdi(); const p = POLJA[k], kor = p.x.korak || 100, v = p.get(m()); let n = v == null ? p.raspon[0] : smjer > 0 ? Math.floor(v / kor + 1e-6) * kor + kor : Math.ceil(v / kor - 1e-6) * kor - kor;
    n = Math.max(p.raspon[0], Math.min(p.raspon[1], n)); if (n === v) return;
    const e = p.set(M.kopija(m()), n); if (typeof e === 'string') return NA.poruka(e);
    delete st.greske[k]; upisi(p, n); osvjezi();
  }
  panel.addEventListener('click', () => uputaKraj());
  radni.addEventListener('input', e => { const t = e.target; if (t.dataset.mjera) { zadnje = t; pokusaj(t, false); } else if (t.dataset.tekst) zadnje = t; });
  radni.addEventListener('focusin', e => {
    const p = POLJA[e.target.dataset && e.target.dataset.mjera], z = p ? (typeof p.x.zid === 'function' ? p.x.zid() : p.x.zid) || null : null, od = !!(p && p.x.drugi);
    if (z !== st.naznaka || od !== st.odDrugog) { st.naznaka = z; st.odDrugog = od; if (P && st.ekran === 'soba') crtaj(); }
  });
  radni.addEventListener('focusout', () => setTimeout(() => { if (st.naznaka && !(document.activeElement && document.activeElement.dataset.mjera)) { st.naznaka = null; st.odDrugog = false; kad(crtaj); } }, 0));
  radni.addEventListener('keydown', e => {
    const t = e.target; if (!t.dataset || !t.dataset.mjera) return;
    if (e.key === 'Enter') { e.preventDefault(); pokusaj(t, true); if (usko()) t.blur(); else t.select(); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { const r = G.procitaj(t.value); if (r.mm == null) return; e.preventDefault(); t.value = cm(Math.max(0, r.mm + (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 100 : 10))); zadnje = t; pokusaj(t, false); }
  });
  radni.addEventListener('change', e => {
    const t = e.target, d = t.dataset;
    if (d.mjera) return pokusaj(t, true);
    if (d.tekst) { zadnje = null; upisiTekst(t); return kad(osvjezi); }
    if (d.opcija) { potvrdi(); const x = t.type === 'checkbox' ? t.checked : true; S.izmijeni(y => IZBOR[d.opcija](y, t.value, x)); return t.type === 'checkbox' ? osvjezi() : slozi(); }
  });

  /* ================================================================
     Početni ekran: jedan dodir do složenog prostora
     ================================================================ */
  const OPIS_POSAO = 'Kafić, kancelarija, apoteka, salon i drugi lokali', OPIS_DOM = 'Gotovi rasporedi stanova i kuća, za svaku sobu';
  const modelTipa = t => K.POCETNE && K.POCETNE[t] && K.POCETNE[t].model || Object.keys(K.MODELI).find(id => K.MODELI[id].soba === t);
  /* pločice bez fotografije rada: unaprijed snimljene 3D slike (assets/planer) */
  const slikeTipa = {}; ['hodnik', 'radna', 'druga', 'ugostiteljstvo', 'apoteka', 'banka', 'salon', 'prodavnica'].forEach(t => { slikeTipa[t] = 'assets/planer/' + t + '.webp'; });
  const plocicaTipa = (t, atr) => {
    const id = modelTipa(t), r = id && NA.podaci.radovi.find(q => q.id === id), src = r ? r.mala : slikeTipa[t];
    return `<li><button type="button" class="pl-ploca" id="pt-${t}" ${atr}="${t}">${src ? `<img src="${src}" loading="lazy" alt="">` : `<span class="pl-ceka" data-slika-tipa="${t}"></span>`}<strong>${esc(M.TIPOVI[t])}</strong></button></li>`;
  };
  /* prostorije bez fotografije rada dobijaju sliku složenog prostora, po jednu u kadru */
  function slikajTipove() {
    const e = $$('[data-slika-tipa]', radni).find(x => x.offsetParent); if (!e || !NA.maketa || !NA.maketa.slikaSobe || NA.slab) return;
    const t = e.dataset.slikaTipa; let u = '';
    try { const c = NA.maketa.slikaSobe(SL.pocetna(t, {}), { w: 480, h: 340, dpr: 1, pozadina: '#f1ebe0' }); u = c ? c.toDataURL('image/jpeg', .86) : ''; } catch (x) { console.warn(x); }
    slikeTipa[t] = u; if (u && modelTipa(t)) NA.slagac.slikeModela[modelTipa(t)] = u; if (u) $$(`[data-slika-tipa="${t}"]`, radni).forEach(q => { const i = new Image(); i.alt = ''; i.src = u; q.replaceWith(i); }); else e.removeAttribute('data-slika-tipa');
    if ($$('[data-slika-tipa]', radni).some(x => x.offsetParent)) setTimeout(slikajTipove, 30); else setTimeout(slikajDom, 60);
  }
  /* pločica „Cijeli dom“: skica se vidi odmah, a kad stigne red zamijeni je 3D slika istog rasporeda */
  let slikaDoma = '';
  function slikajDom() {
    const e = $('[data-slika-doma]', radni); if (!e || !e.offsetParent || !ima3d() || !NA.maketa.slikaDoma) return;
    if (!slikaDoma) try { const c = NA.maketa.slikaDoma(NA.dom.izPrimjera(e.dataset.slikaDoma), { w: 880, h: 480, dpr: 1, pozadina: '#f1ebe0', natpisi: false }); slikaDoma = c ? c.toDataURL('image/jpeg', .86) : ''; } catch (x) { console.warn(x); }
    if (!slikaDoma) return; const i = new Image(); i.alt = ''; i.src = slikaDoma; e.replaceWith(i);
  }
  function pocetakHtml() {
    const P_ = NA.dom && NA.dom.PRIMJERI || {}, primjeri = v => Object.entries(P_).filter(([, p]) => (p.vrsta || 'dom') === v);
    const kartP = ([id, p]) => `<li><button type="button" class="pl-ploca pl-raspored" id="pp-${id}" data-kreni-dom="${id}">${DP.skica(p)}<strong>${esc(p.n)}</strong><span>${esc(p.opis || '')}</span></button></li>`;
    if (st.pod === 'dom') return `${povratak()}<h3 class="pl-n" tabindex="-1">Izaberite raspored najbliži svome</h3><p class="pl-pn">Sve prostorije su već složene. Mjere, sobe i namještaj poslije mijenjate kako želite.</p>
      <ul class="pl-ploce pl-ploce-3">${primjeri('dom').map(kartP).join('')}</ul><p class="pl-ili"><button type="button" class="dugme okvir" data-r="odSobe">Počni od jedne prostorije</button></p>`;
    if (st.pod === 'posao') return `${povratak()}<h3 class="pl-n" tabindex="-1">Kakav je prostor?</h3><ul class="pl-ploce">${M.GRUPE_TIPOVA.posao.map(t => plocicaTipa(t, 'data-kreni')).join('')}</ul>
      ${primjeri('posao').length ? `<h4 class="pl-pod">Više prostorija odjednom</h4><ul class="pl-ploce pl-ploce-3">${primjeri('posao').map(kartP).join('')}</ul>` : ''}`;
    const n = nacrtDom(), nastavi = imaPlan() ? `<button type="button" class="pl-nastavi" data-r="nastavi"><span class="pl-nas-s" id="pl-nas-s"></span><span><strong>Nastavi svoj plan</strong><span>${esc(n.sobe.length > 1 ? `${n.sobe.map(s => Z.imeSobe(S.dom, s)).slice(0, 4).join(', ')}${n.sobe.length > 4 ? ' i ostalo' : ''}` : `${Z.ime(S.nacrt)}${S.nacrt.room.widthMm && S.nacrt.room.depthMm ? `, ${cm(S.nacrt.room.widthMm)} × ${cm(S.nacrt.room.depthMm)} cm` : ''}`)}</span></span></button>` : '';
    const dom3 = primjeri('dom').find(([id]) => id === 'dvosoban') || primjeri('dom')[0];
    return `<h3 class="pl-n" tabindex="-1">Šta uređujete?</h3><p class="pl-pn">Dodirnite sliku i odmah vidite složen prostor. Poslije mijenjate šta hoćete.</p>${nastavi}
      <ul class="pl-ploce pl-ploce-sve"><li class="pl-siroka"><button type="button" class="pl-ploca pl-dom" id="pt-dom" data-pod="dom">${dom3 ? '<img src="assets/planer/dom.webp" alt="">' : ''}<strong>Cijeli dom</strong><span>${OPIS_DOM}</span></button></li>
       ${M.GRUPE_TIPOVA.dom.map(t => plocicaTipa(t, 'data-kreni')).join('')}
       <li class="pl-posao"><button type="button" class="pl-ploca" id="pt-posao" data-pod="posao"><img src="${(NA.podaci.radovi.find(r => r.id === modelTipa('kancelarija')) || NA.podaci.radovi[0]).mala}" alt=""><strong>Poslovni prostor</strong><span>${OPIS_POSAO}</span></button></li></ul>
      <p class="pl-izpdf">Već imate plan na drugom uređaju? <button type="button" class="veza" data-r="izPdfa">Otvori plan iz PDF-a</button></p>`;
  }
  const povratak = () => `<button type="button" class="pl-povratak" data-r="naPocetak">${ikona('lijevo')}Nazad</button>`;
  function naPocetak(pod, fokus) { potvrdi(); skloniPoruku(); zatvoriOblacic(); if (S.jePrimjer) S.zatvoriPrimjer(); ocisti(); st.ekran = 'pocetak'; st.pod = pod || null; slozi(); poravnaj(); if (fokus !== false) { const n = $('.pl-n'); if (n) n.focus({ preventScroll: true }); } }

  /* ---------- ulaz u prostoriju i u cijeli dom ---------- */
  function ocisti() { Object.assign(st, { el: null, novi: null, otvor: null, zid: null, zum: 1, dx: 0, dy: 0, traje: null, greske: {}, naznaka: null, odDrugog: false }); zadnje = null; ispalo = []; slg.ocisti(); if (M3) { M3.udalj = 1; M3.daz = M3.del = 0; } }
  /* stari nacrti znaju biti bez mjera: dobiju početne, da se nešto vidi */
  function osigurajMjere() {
    const x = m(), r = x.room, p = K.POCETNE && K.POCETNE[x.projectType] || { w: 4000, d: 3200, h: 2600 };
    if (!x.projectType) S.izmijeni(y => { y.projectType = 'druga'; });
    if (r.quality !== 'unknown' && r.widthMm > 0 && r.depthMm > 0 && (r.shape !== 'L' || (r.notchWidthMm > 0 && r.notchDepthMm > 0))) return;
    S.izmijeni(y => { const q = y.room; if (q.quality === 'unknown') q.helpMeasuring = true; q.widthMm = q.widthMm || p.w; q.depthMm = q.depthMm || p.d; if (q.shape === 'L') { q.notchWidthMm = q.notchWidthMm || Math.round(q.widthMm / 30) * 10; q.notchDepthMm = q.notchDepthMm || Math.round(q.depthMm / 30) * 10; } q.quality = 'pocetna'; });
  }
  function uSobu(id, kartica, x) {
    potvrdi(); zatvoriOblacic(); if (id) S.izaberiSobu(id); ocisti(); osigurajMjere(); st.ekran = 'soba'; st.kartica = kartica || 'dodaj'; slozi({ vrh: 1 }); if (!x || !x.bezSkrola) poravnaj(); uputa(); najavi(`${imeSobe(S.soba)}: prikaz prostorije.`);
  }
  function uDom(kartica, x) { potvrdi(); skloniPoruku(); zatvoriOblacic(); if (st.ekran !== 'dom') { ocisti(); st.domSoba = st.domPar = null; } st.ekran = 'dom'; st.domKartica = kartica || 'sobe'; slozi({ vrh: 1 }); if (!x || !x.bezSkrola) poravnaj(); }
  /* početak planera na vrh ekrana, ali samo kad nije već tu */
  function poravnaj() { const e = st.ekran === 'pocetak' ? $('#pl-pocetak') : $('#pl-rad'), g = $('#glava').offsetHeight, y = e.getBoundingClientRect().top, ok = st.ekran === 'pocetak' ? y >= g - 2 && y < innerHeight * .4 : Math.abs(y - g) < 3; if (!ok) scrollTo({ top: Math.max(0, scrollY + y - g - (st.ekran === 'pocetak' ? 16 : usko() ? 0 : 12)), behavior: mirno() ? 'auto' : 'smooth' }); }

  async function pitajZaPlan(tip) {
    if (S.jePrimjer) S.zatvoriPrimjer(); if (!imaPlan()) return 'novi';
    return NA.pitaj('Već imate započet plan', `U njemu je: ${Z.imenaSoba(S.dom).slice(0, 4).join(', ')}. Šta želite s novom prostorijom „${M.TIPOVI[tip]}“?`, [['Dodaj je u svoj plan', 'dodaj'], ['Počni novi plan', 'novi'], ['Odustani', null]]);
  }
  async function kreni(tip, x) {
    x = Object.assign({}, x); const kako = await pitajZaPlan(tip); if (!kako) { osvjeziSve(); return false; }
    if (kako === 'dodaj') S.dodajSobu(tip, x);
    else { const n = NA.dom.slozenaSoba(tip, x); if (x.naziv) n.naziv = String(x.naziv).slice(0, 60); S.otvoriDom(M.prazanDom(M.GRUPE_TIPOVA.posao.includes(tip) ? 'posao' : 'dom', n)); }
    uSobu(null, 'dodaj'); return true;
  }
  async function kreniDom(id) {
    if (S.jePrimjer) S.zatvoriPrimjer(); const imao = imaPlan();
    if (imao && await NA.pitaj('Otvoriti novi raspored?', 'Zamijenit će plan koji ste započeli. Stari možete vratiti dugmetom „Nazad“.', [['Otvori novi raspored', 1], ['Zadrži svoj plan', 0]]) !== 1) { osvjeziSve(); return false; }
    S.otvoriDom(NA.dom.izPrimjera(id)); ocisti(); st.ekran = 'soba'; uDom('sobe'); return true;
  }

  /* ---------- ogledni plan, odvojen od korisnikovog ---------- */
  function primjer() { potvrdi(); if (!S.jePrimjer) S.spremiOdmah(); S.otvoriPrimjer(); uSobu(null, 'dodaj'); }
  async function zadrziPrimjer() {
    const x = M.kopija(S.m); x.sample = false; S.zatvoriPrimjer(); let kako = 'novi';
    if (imaPlan()) kako = await NA.pitaj('Već imate započet plan', 'Gdje da stavimo oglednu kuhinju?', [['Dodaj je u svoj plan', 'dodaj'], ['Počni novi plan s njom', 'novi']]);
    if (kako === 'dodaj') S.izmijeniDom(d => { const s = M.novaSoba(x); Object.assign(s, NA.dom.mjestoZa(d, s)); d.sobe.push(s); d.aktivna = s.id; }); else if (kako === 'novi') S.otvoriDom(M.prazanDom('dom', x));
    uSobu(null, 'dodaj'); if (kako) NA.poruka('Kuhinja je sada u vašem planu.');
  }

  /* ================================================================
     Kartica „Mjere“
     ================================================================ */
  const oblikSlika = (o, u) => { const d = o === 'rect' ? 'M4 4H56V40H4Z' : { tr: 'M4 4H34V20H56V40H4Z', tl: 'M26 4H56V40H4V20H26Z', br: 'M4 4H56V24H34V40H4Z', bl: 'M4 4H56V40H26V24H4Z' }[u]; return `<svg viewBox="0 0 60 44" aria-hidden="true"><path d="${d}" fill="#eef0e6" stroke="#25221e" stroke-width="3"/></svg>`; };
  /* poslije svake promjene mjera otvori i elementi se prilagode sami */
  const snimi = x => ({ room: M.kopija(x.room), openings: M.kopija(x.openings) });
  const zbirno = l => { const r = {}; l.forEach(q => { r[q.kat] = (r[q.kat] || 0) + 1; }); return r; };
  let ispalo = [];                                    /* elementi za koje u novim mjerama nema mjesta */
  function prilagodi(x, prije) {
    const bilo = zbirno(x.elements); stegniOtvore(x); SL.prilagodi(x, prije); if (x !== S.m) return;
    const sad = zbirno(x.elements); ispalo = Object.keys(bilo).filter(k => (sad[k] || 0) < bilo[k]).map(k => K.E[k].n);
  }
  const recenicaIspalo = () => ispalo.length ? `Uz nove mjere nema mjesta za: ${ispalo.map(NA.slagac.mala).join(', ')}. Uklonjeno je iz prostora.` : '';
  /* na kartici Mjere rečenica stoji ispod polja, a inače se pokaže kao poruka */
  function javiIspalo() { if (ispalo.length && (st.kartica !== 'mjere' || !oblacic.hidden)) NA.poruka(recenicaIspalo(), ponisti); }
  /* otvor koji ne staje na kraći zid pomjeri se, a tek onda suzi */
  function stegniOtvore(x) {
    const k = G.kontura(x.room); if (!k.uMjerilu) return;
    x.openings.forEach(o => { const z = k.zidovi.find(q => q.id === o.wallId); if (!z || o.offsetMm == null || o.widthMm == null || o.offsetMm + o.widthMm <= z.crtez) return; o.widthMm = Math.min(o.widthMm, z.crtez); o.offsetMm = Math.max(0, z.crtez - o.widthMm); });
  }
  const mjeraSobe = k => (x, v) => {
    if (v == null) return 'Upišite mjeru u centimetrima.'; const prije = snimi(x); if (prije.room[k] === v) return; x.room[k] = v;
    const g = Object.values(G.greskeSobe(x.room)); if (g.length) return g[0]; prilagodi(x, prije);
  };
  const zidZa = (osa) => () => { const r = m().room, L = r.shape === 'L', c = r.notchCorner; return osa === 'w' ? (L && c[0] === 't' ? 'w-bottom' : 'w-top') : (L && c[1] === 'l' ? 'w-right' : 'w-left'); };
  const poljeSirine = (k, n) => brojac(k, n || 'Širina', R.soba, x => x.room.widthMm, mjeraSobe('widthMm'), { soba: 1, zid: zidZa('w') });
  const poljeDubine = (k, n) => brojac(k, n || 'Dubina', R.soba, x => x.room.depthMm, mjeraSobe('depthMm'), { soba: 1, zid: zidZa('d') });
  const jePocetna = () => m().room.quality === 'pocetna';
  function poljaDijelova() {
    const s = S.soba; return m().room.dijelovi.map((p, i) => {
      const set = osa => (x, v) => { if (v == null) return 'Upišite mjeru u centimetrima.'; const prije = snimi(x), r = M.mjeraDijela(x, p.id, osa, v); if (!r.ok) return r.poruka; prilagodi(x, prije); return r; }, get = osa => x => { const q = x.room.dijelovi.find(d => d.id === p.id); return q ? q[osa] : null; };
      return `<div class="pl-dio"><h4>${esc(p.naziv || M.TIPOVI[p.tip] || 'Dio ' + (i + 1))}</h4><div class="pl-br-par">${brojac(`dio${i}w`, 'Širina', R.soba, get('w'), set('w'), { soba: 1 })}${brojac(`dio${i}d`, 'Dubina', R.soba, get('d'), set('d'), { soba: 1 })}</div></div>`;
    }).join('') + (s && NA.dom ? '<button type="button" class="veza" data-r="razdvoji">Razdvoji na zasebne prostorije</button>' : '');
  }
  function mjereHtml() {
    const r = m().room, L = r.shape === 'L', sp = r.shape === 'spoj', dio = !sp ? `<div class="pl-br-par">${poljeSirine('sirina')}${poljeDubine('dubina')}</div>` : poljaDijelova();
    return `<h3 class="naslov" tabindex="-1">Mjere</h3>${din('mjereU', () => `<p class="uz">${jePocetna() ? 'Ovo su početne mjere. Upišite svoje, a elementi se sami prilagode.' : 'Mjerite od zida do zida, u centimetrima. Elementi se sami prilagode.'}</p>`)}
      ${dio}${din('ispalo', () => ispalo.length && !st.traje ? `<div class="sl-nap" role="status"><p>${esc(recenicaIspalo())}</p><button type="button" class="veza" data-r="nazad">Vrati prethodne mjere</button></div>` : '')}
      ${L ? `<h4 class="pl-pod2">Izrez u uglu</h4><div class="pl-br-par">${brojac('izrezS', 'Širina izreza', R.izrez, x => x.room.notchWidthMm, mjeraSobe('notchWidthMm'), { soba: 1, zid: 'w-notch-h' })}${brojac('izrezD', 'Dubina izreza', R.izrez, x => x.room.notchDepthMm, mjeraSobe('notchDepthMm'), { soba: 1, zid: 'w-notch-v' })}</div>` : ''}
      <div class="pl-br-par">${brojac('visina', 'Visina plafona', R.visina, x => x.room.heightMm == null ? 2600 : x.room.heightMm, (x, v) => { const prije = snimi(x); x.room.heightMm = v; if (v != null) prilagodi(x, prije); }, { korak: 50 })}
       ${din('povrsina', () => { const k = P.kontura; return `<p class="pl-povrsina"><span>Površina</span><b>${k.povrsina != null ? (mp.room.quality === 'approx' ? '≈ ' : '') + G.m2(k.povrsina) : ''}</b></p>`; })}</div>
      ${sp ? '' : `<div class="sl-polje" role="group" aria-labelledby="ob-n"><h4 id="ob-n">Oblik</h4><div class="oblici"><button type="button" class="oblik" id="ob-rect" data-oblik="rect" aria-pressed="${!L}">${oblikSlika('rect')}Pravougaonik</button><button type="button" class="oblik" id="ob-L" data-oblik="L" aria-pressed="${L}">${oblikSlika('L', r.notchCorner)}Slovo L</button></div></div>
      ${L ? `<div class="sl-polje" role="group" aria-labelledby="ug-n"><h4 id="ug-n">Koji ugao nedostaje?</h4><div class="oblici uglovi">${Object.entries(G.UGLOVI).map(([k, v]) => `<button type="button" class="oblik" id="ug-${k}" data-ugao="${k}" aria-pressed="${r.notchCorner === k}">${oblikSlika('L', k)}${v}</button>`).join('')}</div></div>` : ''}`}
      <div class="pl-neznam">${r.helpMeasuring ? '<p>U redu. Na planu piše da želite pomoć oko mjerenja.</p><button type="button" class="veza" data-r="znam">Ipak ću izmjeriti sam</button>' : '<p>Nemate metar pri ruci? Nastavite s ovim mjerama, a tačne se uzimaju prije izrade.</p><button type="button" class="veza" data-r="neznam">Ne znam mjere</button>'}
       ${zoviHtml()}
       ${jePocetna() ? '' : `<label class="kvaka"><input type="checkbox" id="f-priblizno" data-opcija="priblizno"${r.quality === 'approx' ? ' checked' : ''}><span>Moje mjere su okvirne</span></label>`}</div>`;
  }
  /* poziv i molba za mjerenje, pri dnu svake kartice */
  const zoviHtml = () => `<div class="pl-zovi"><a class="dugme okvir" href="tel:+38733208534">Pozovi</a><button type="button" class="dugme okvir" data-r="izmjeri">Dođite izmjeriti</button></div>`;
  const pomocHtml = () => `<div class="pl-pomoc"><p>Treba vam pomoć oko plana?</p>${zoviHtml()}</div>`;
  function izmjeri() {
    potvrdi(); let d = $('#izmjeri'); if (d) d.remove(); d = document.createElement('dialog'); d.id = 'izmjeri'; d.className = 'pitaj pl-izmjeri'; d.setAttribute('aria-labelledby', 'iz-n'); const b = S.dom.brief || {};
    const p = (k, n, v, x) => `<div class="polje-f${x.pola ? '' : ' cijelo'}"><label for="iz-${k}">${n}</label><input id="iz-${k}" name="${k}" type="${x.tip || 'text'}" maxlength="${x.max}" value="${esc(v || '')}"${x.auto ? ` autocomplete="${x.auto}"` : ''}${x.ph ? ` placeholder="${x.ph}"` : ''}></div>`;
    d.innerHTML = `<form novalidate><h2 id="iz-n">Dođite izmjeriti</h2><p>Upišite kako da vas dobijemo. Otvara se gotov e-mail za salon, a dan i sat dogovarate s njima.</p>
      <div class="polja">${p('ime', 'Ime', b.ime, { max: 80, auto: 'name', pola: 1 })}${p('telefon', 'Telefon', b.telefon, { max: 40, tip: 'tel', auto: 'tel', pola: 1 })}${p('grad', 'Adresa ili naselje', b.city, { max: 80, auto: 'street-address' })}${p('kada', 'Kada vam odgovara', '', { max: 80, ph: 'Npr. radnim danom poslije 16 h' })}</div>
      <p class="gr" id="iz-g" role="alert"></p><div class="radnje"><button type="submit" class="dugme">Pošalji e-mailom</button><a class="dugme okvir" href="tel:+38733208534">Pozovi</a><button type="button" class="veza" id="iz-ne">Zatvori</button></div></form>`;
    document.body.append(d); const prije = document.activeElement; $('#iz-ne', d).onclick = () => d.close(); d.onclose = () => { d.remove(); if (prije && prije.isConnected) prije.focus({ preventScroll: true }); };
    $('form', d).onsubmit = e => {
      e.preventDefault(); const v = k => $('#iz-' + k, d).value.trim(), t = $('#iz-telefon', d), g = $('#iz-g', d);
      if (v('telefon').replace(/\D/g, '').length < 6) { g.textContent = 'Upišite broj telefona da vas salon može nazvati.'; t.setAttribute('aria-invalid', 'true'); t.focus(); return; }
      t.removeAttribute('aria-invalid'); const imena = Z.imenaSoba(S.dom), ima = S.dom.sobe.filter(s => s.m.projectType);
      const red = s => { const r = s.m.room; return `- ${imena[S.dom.sobe.indexOf(s)]}${r.widthMm && r.depthMm ? `, ${cm(r.widthMm)} × ${cm(r.depthMm)} cm${r.quality === 'pocetna' ? ' (nije izmjereno)' : r.quality === 'approx' ? ' (okvirno)' : ''}` : ''}`; };
      const tekst = ['Dobar dan,', '', 'molim vas da dođete izmjeriti prostor.', '', v('ime') ? `Ime: ${v('ime')}` : null, `Telefon: ${v('telefon')}`, v('grad') ? `Adresa: ${v('grad')}` : null, v('kada') ? `Odgovara mi: ${v('kada')}` : null, ...(ima.length ? ['', 'Prostorije iz planera:'] : []), ...ima.slice(0, 10).map(red), ima.length > 10 ? `- i još ${ima.length - 10}` : null].filter(q => q !== null).join('\n');
      S.izmijeniDom(x => { x.brief.ime = v('ime'); x.brief.telefon = v('telefon'); x.brief.city = v('grad'); x.sobe.forEach(s => { if (s.m.room.quality !== 'measured') s.m.room.helpMeasuring = true; if (!s.m.servicePreferences.includes(MJERENJE)) s.m.servicePreferences = s.m.servicePreferences.concat(MJERENJE); }); });
      NA.zadnjiMail = `mailto:${Z.POSTA}?subject=${encodeURIComponent('Molba za mjerenje prostora')}&body=${encodeURIComponent(tekst.replace(/\n/g, '\r\n'))}`; const a = document.createElement('a'); a.href = NA.zadnjiMail; a.style.display = 'none'; d.append(a); a.click(); a.remove();
      g.className = 'pl-iz-ok'; g.textContent = 'E-mail je pripremljen, samo ga pošaljite. Ako se nije otvorio, pozovite +387 33 208 534.'; slozi();
    };
    d.showModal(); (b.telefon ? $('#iz-kada', d) : $('#iz-ime', d)).focus();
  }
  const MJERENJE = M.USLUGE.find(u => /mjerenj/i.test(u));
  IZBOR.priblizno = (x, v, da) => { x.room.quality = da ? 'approx' : 'measured'; };

  /* ================================================================
     Kartica „Vrata i prozori“
     ================================================================ */
  const rijec = { window: 'prozor', door: 'vrata', passage: 'prolaz' };
  function otvorSlika(type, stil, boja) {
    const b = (M.BOJE_OTVORA[boja] || M.BOJE_OTVORA.bijela).b, okv = '#6b6358', st_ = `stroke="${okv}" stroke-width="1.500" stroke-linejoin="round"`, S_ = '#d6e2e4';
    const okno = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${b}" ${st_}/><rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" fill="${S_}" ${st_}/>`, kv = (x, y) => `<path d="M${x} ${y}v6" stroke="${okv}" stroke-width="2.400" stroke-linecap="round"/>`;
    const pod = '<path d="M6 74H74" stroke="#a79d8f" stroke-width="1.500"/>'; let s = '';
    if (type === 'window') s = { jednokrilni: okno(24, 14, 32, 48) + kv(53.5, 35), dvokrilni: okno(13, 14, 27, 48) + okno(40, 14, 27, 48) + kv(42.5, 35), trokrilni: okno(6, 14, 23, 48) + okno(29, 14, 23, 48) + okno(52, 14, 23, 48), fiksni: okno(13, 16, 54, 44), klizni: okno(8, 14, 36, 48) + okno(37, 17, 36, 45) + '<path d="M50 40h12m-4-4 4 4-4 4" fill="none" stroke="#6b6358" stroke-width="1.600"/>', krovni: `<path d="M22 18H64L56 60H14Z" fill="${b}" ${st_}/><path d="M26.500 22.500H58.500L52.500 55.500H20.500Z" fill="${S_}" ${st_}/>` }[stil];
    else if (type === 'passage') s = pod + (stil === 'luk' ? `<path d="M20 74V34a20 20 0 0 1 40 0V74" fill="#efe7da" ${st_}/>` : `<path d="M20 74V14H60V74" fill="#efe7da" ${st_}/>`);
    else {
      const l = (x, w) => `<rect x="${x}" y="10" width="${w}" height="64" fill="${b}" ${st_}/>`, u = (x, y, w, h, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f || 'none'}" ${st_}/>`;
      s = pod + ({ puna: l(24, 32) + kv(51, 40), staklo: l(24, 32) + u(30, 17, 20, 36, S_) + kv(51, 57), dvokrilna: l(12, 28) + l(40, 28) + kv(36, 40) + kv(44, 40), klizna: `<path d="M8 10H72" stroke="${okv}" stroke-width="3"/>` + l(14, 32) + kv(41, 40) + '<path d="M52 42h14m-4-4 4 4-4 4" fill="none" stroke="#6b6358" stroke-width="1.600"/>', balkonska: l(24, 32) + u(28, 14, 24, 56, S_) + kv(53.8, 40), ulazna: l(22, 36) + u(28, 17, 24, 20) + u(28, 43, 24, 24) + kv(54.5, 38) }[stil]);
    }
    return `<svg viewBox="0 0 80 80" aria-hidden="true">${s}</svg>`;
  }
  /* smjer otvaranja gledano odozgo */
  function smjerSlika(hinge, swing) {
    const x = hinge === 'start' ? 22 : 58, y2 = swing === 'in' ? 60 : 12, kx = hinge === 'start' ? 58 : 22, luk = (hinge === 'start') === (swing === 'in') ? 1 : 0;
    return `<svg viewBox="0 0 80 72" aria-hidden="true"><path d="M4 36H22M58 36H76" stroke="#25221e" stroke-width="7"/><path d="M${x} 36V${y2 > 36 ? 68 : 4}" stroke="#522b32" stroke-width="3.500"/><path d="M${x} ${y2 > 36 ? 68 : 4}A36 ${Math.abs((y2 > 36 ? 68 : 4) - 36)} 0 0 ${luk ? 0 : 1} ${kx} 36" fill="none" stroke="#522b32" stroke-width="1.600" stroke-dasharray="4 3"/></svg>`;
  }
  const izgledOtvora = o => `${M.OTVORI[o.type][o.stil] ? M.OTVORI[o.type][o.stil].n : ''}`;
  const redOtvora = x => { const o = x.o, los = x.status === 'provjera' || x.status === 'bezzida'; return `<li><button type="button" class="pl-otvor" id="uo-${o.id}" data-uredi="${o.id}"><span class="pl-ot-s">${otvorSlika(o.type, o.stil, o.boja)}</span><span><strong>${M.naziv(o)}</strong><span>${x.z ? G.nazivZida(x.z, 'uz') : 'bez zida'}${o.widthMm != null ? `, ${cm(o.widthMm)}${o.heightMm != null ? ' × ' + cm(o.heightMm) : ''} cm` : ''}</span>${los ? `<small>${esc(x.poruke[0].t)}</small>` : ''}</span></button></li>`; };
  function otvoriHtml() {
    if (st.otvor && !otv(st.otvor)) st.otvor = null; if (st.otvor) return otvorHtml(otv(st.otvor));
    const vrste = (type, naslov) => `<h4 class="pl-pod2">${naslov}</h4><ul class="pl-vrste">${Object.entries(M.OTVORI[type]).map(([k, q]) => `<li><button type="button" class="pl-vrsta" id="do-${type}-${k}" data-dodaj-otvor="${type}" data-stil="${k}" aria-label="Dodaj ${rijec[type]}: ${esc(q.n)}">${otvorSlika(type, k)}<span>${esc(q.n)}</span></button></li>`).join('')}</ul>`;
    return `<h3 class="naslov" tabindex="-1">Vrata i prozori</h3><p class="uz">Dodirnite sliku da ga dodate. U prikazu ga zatim povucite duž zida.</p>
      ${P.lista.length ? `<ul class="pl-otvori">${P.lista.map(redOtvora).join('')}</ul>` : ''}
      ${vrste('window', 'Prozor')}${vrste('door', 'Vrata')}${vrste('passage', 'Prolaz')}`;
  }
  const naOtvoru = f => (x, v) => f(x.openings.find(q => q.id === st.otvor), v, x), izOtvora = k => x => { const o = x.openings.find(q => q.id === st.otvor); return o ? o[k] : null; };
  function otvorHtml(o) {
    const z = zid(o.wallId), pr = o.type === 'window', dr = o.type === 'door', krilo = dr && o.stil !== 'klizna', n = o.type === 'passage' ? 'Prolaz' : pr ? 'Prozor' : 'Vrata', B = Object.entries(M.BOJE_OTVORA), sg = z ? (z.ux || z.uy) : 1, vod = z && z.ux !== 0;
    const slicice = (naslov, ime, l, vr) => `<div class="sl-polje" role="group" aria-labelledby="${ime}-n"><h4 id="${ime}-n">${naslov}</h4><div class="pl-smjer">${l.map(([v, t, h, s]) => `<button type="button" class="oblik" id="${ime}-${v}" data-${ime}="${v}" aria-pressed="${vr === v}">${smjerSlika(h, s)}${t}</button>`).join('')}</div></div>`;
    /* gledano iznutra: početak zida je uvijek s lijeve strane */
    const h = o.hinge || 'start', s = o.swing || 'in';
    return `<div class="sl-ur-g"><span class="sl-sl pl-ur-s">${otvorSlika(o.type, o.stil, o.boja)}</span><div><h3 class="naslov" tabindex="-1">${M.naziv(o)}</h3><p>${z ? `na ${G.nazivZida(z, 'na')}` : 'nije na zidu'}</p></div><button type="button" class="dugme sl-gotovo" data-r="otvorGotov">Gotovo</button></div>
      ${din('otN', () => { const x = P.otvori[st.otvor], l = x ? x.poruke.filter(p => p.v !== 'napomena' || /Dodiruje|drugoj visini/.test(p.t)) : [], q = x && x.o, sm = q && smeta(q); return l.map(p => `<div class="sl-nap" role="status"><p>${esc(p.t)}</p></div>`).join('') + (sm ? `<div class="sl-nap" role="status"><p>${esc(sm)}</p></div>` : ''); })}
      ${z ? `<div class="sl-pomaci" role="group" aria-label="Pomjeri po zidu"><button type="button" class="sl-str" id="oo-0" data-pom-otvor="${-sg}">${ikona(vod ? 'lijevo' : 'gore')}<span>${vod ? 'Lijevo' : 'Gore'}</span></button><button type="button" class="sl-str" id="oo-1" data-pom-otvor="${sg}">${ikona(vod ? 'desno' : 'dolje')}<span>${vod ? 'Desno' : 'Dolje'}</span></button></div>` : ''}
      <fieldset class="sl-polje"><legend>${z ? 'Zid' : 'Na kojem je zidu?'}</legend>${izborZida('otvorZid', o.wallId, (x, v) => naDrugiZid(x, st.otvor, v))}<p class="sl-biljeska">Možete i dodirnuti zid u prikazu.</p></fieldset>
      <div class="sl-polje" role="group" aria-labelledby="ov-n"><h4 id="ov-n">Vrsta</h4><ul class="pl-vrste">${Object.entries(M.OTVORI[o.type]).map(([k, q]) => `<li><button type="button" class="pl-vrsta" id="os-${k}" data-stil-otvora="${k}" aria-pressed="${o.stil === k}">${otvorSlika(o.type, k, o.boja)}<span>${esc(q.n)}</span></button></li>`).join('')}</ul></div>
      ${o.type === 'passage' ? '' : `<div class="sl-polje" role="group" aria-labelledby="ob2-n"><h4 id="ob2-n">Boja</h4><ul class="pl-boje">${B.map(([k, q]) => `<li><button type="button" class="pl-boja" id="oc-${k}" data-boja-otvora="${k}" aria-pressed="${o.boja === k}"><i class="sl-uz" style="--b:${q.b}"${q.drvo ? ' data-m="drvo"' : ''}></i><span>${esc(q.n)}</span></button></li>`).join('')}</ul></div>`}
      ${krilo && o.stil !== 'dvokrilna' ? slicice('Šarke, gledano iz prostorije', 'sarke', [['start', 'Lijevo', 'start', s], ['end', 'Desno', 'end', s]], h) : ''}
      ${krilo ? slicice('Otvaraju se', 'smjer', [['in', 'U prostoriju', h, 'in'], ['out', 'Iz prostorije', h, 'out']], s) : ''}
      <div class="sl-polje pl-br-par">${brojac('otvorS', 'Širina', R.otvor, izOtvora('widthMm'), naOtvoru((q, v, x) => { if (v == null) return 'Upišite mjeru u centimetrima.'; const w = G.kontura(x.room).zidovi.find(k => k.id === q.wallId); if (w && w.duzina != null && v > w.duzina) return `${w.ime} ima ${cm(w.duzina)} cm.`; q.widthMm = v; if (w && w.duzina != null && q.offsetMm != null) q.offsetMm = Math.max(0, Math.min(q.offsetMm, w.duzina - v)); }), { korak: 50, zid: () => o.wallId })}
       ${brojac('otvorV', 'Visina', R.visinaOtvora, izOtvora('heightMm'), naOtvoru((q, v) => { q.heightMm = v; }), { korak: 50 })}${pr ? brojac('otvorP', 'Od poda', R.parapet, izOtvora('sillMm'), naOtvoru((q, v) => { q.sillMm = v; }), { korak: 50, pomoc: 'Do donje ivice prozora' }) : ''}</div>
      <details class="dodatno" id="d-ot"><summary>Tačan položaj i napomena</summary><div class="polja">
       ${z ? mjera('odmak', `Od ${G.ugaoOpis(z)}`, R.odmak, izOtvora('offsetMm'), naOtvoru((q, v) => { const L = z.duzina, w = q.widthMm || 0; if (v != null && L != null && v + w > L) return `Uz ovu širinu najviše ${cm(Math.max(0, L - w))} cm.`; q.offsetMm = v; }), { zid: () => o.wallId })
         + mjera('odmak2', `Od ${G.ugaoOpis(z, true)}`, R.odmak, x => { const q = x.openings.find(k => k.id === st.otvor), w = q && G.kontura(x.room).zidovi.find(k => k.id === q.wallId); return !q || !w || w.duzina == null || q.offsetMm == null || q.widthMm == null ? null : G.odDrugog(w.duzina, q.offsetMm, q.widthMm); }, naOtvoru((q, v) => { const L = z.duzina, w = q.widthMm || 0; if (v == null || L == null) { q.offsetMm = null; return; } const n = G.odDrugog(L, v, w); if (n < 0) return `Uz ovu širinu najviše ${cm(Math.max(0, L - w))} cm.`; q.offsetMm = n; }), { zid: () => o.wallId, drugi: 1 }) : ''}
       ${unos('susjedO', pr ? 'Kuda gleda?' : 'Kuda vode?', x => { const q = x.openings.find(k => k.id === st.otvor); return q && M.susjed(x, q); }, (x, v) => M.postaviSusjeda(x, { openingId: st.otvor }, v), { max: 60, ph: pr ? 'Npr. dvorište' : 'Npr. hodnik' })}
       ${unos('napO', 'Napomena', x => (x.openings.find(q => q.id === st.otvor) || {}).note, naOtvoru((q, v) => { q.note = v; }), { max: 300 })}</div></details>
      <div class="sl-ur-r"><button type="button" class="dugme okvir" data-r="jos">Dodaj još ${pr ? 'jedan' : dr ? 'jedna' : 'jedan'}</button><button type="button" class="dugme okvir" data-ukloni="${o.id}">Ukloni</button></div>`;
  }
  /* element koji stoji ispred otvora: mirna napomena */
  function smeta(o) {
    if (!o.wallId || o.offsetMm == null || o.widthMm == null) return ''; const a = o.offsetMm, b = a + o.widthMm, y0 = o.type === 'window' ? o.sillMm || 0 : 0, y1 = y0 + (o.heightMm || 2000);
    const q = mp.elements.find(k => k.zid === o.wallId && k.s < b - 20 && k.s + k.w > a + 20 && k.z0 < y1 - 20 && k.z0 + k.h > y0 + 20); return q ? `Ispred je: ${K.E[q.kat].n.toLowerCase()}. Pomjerite jedno ili drugo.` : '';
  }
  /* prvo dobro mjesto za otvor: slobodan dio zida, prozor najradije gore, vrata dolje */
  function mjestoOtvora(x, o, samoZid) {
    const k = G.kontura(x.room), H = o.type === 'window' ? [o.sillMm || 0, (o.sillMm || 0) + (o.heightMm || 1200)] : [0, o.heightMm || 2050], pref = o.type === 'window' ? { t: 4, r: 2, l: 2, b: 1 } : { b: 4, r: 3, l: 2, t: 1 }; let naj = null;
    const ocjena = (z, a, b, cisto) => { const L = b - a, w = Math.min(o.widthMm, L); if (L < 300) return; const pun = L >= o.widthMm, str = z.uy ? (z.uy > 0 ? 'r' : 'l') : z.ux > 0 ? 't' : 'b', b_ = (pun ? 100 : 0) + (cisto ? 50 : 0) + (st.zid === z.id ? 20 : 0) + pref[str] * 3 + Math.min(5, L / 1000), s = o.type === 'window' ? a + (L - w) / 2 : L - w > 300 ? (z.crtez - b < a ? b - w - 100 : a + 100) : a + (L - w) / 2; if (!naj || b_ > naj.b) naj = { b: b_, z, s: Math.round(Math.max(a, s) / 10) * 10, w: Math.round(w) }; };
    for (const z of k.zidovi) {
      if (samoZid && z.id !== samoZid) continue; const otv_ = x.openings.filter(q => q !== o && q.id !== o.id && q.wallId === z.id && q.offsetMm != null && q.widthMm != null).map(q => [q.offsetMm - 50, q.offsetMm + q.widthMm + 50]);
      const kom = x.elements.filter(q => q.zid === z.id && q.z0 < H[1] - 20 && q.z0 + q.h > H[0] + 20).map(q => [q.s, q.s + q.w]), rupe = l => { let p = 0; const r = []; l.slice().sort((a, b) => a[0] - b[0]).forEach(([a, b]) => { if (a > p) r.push([p, a]); p = Math.max(p, b); }); if (z.crtez > p) r.push([p, z.crtez]); return r; };
      rupe(otv_.concat(kom)).forEach(([a, b]) => ocjena(z, a, b, 1)); rupe(otv_).forEach(([a, b]) => ocjena(z, a, b, 0));
    }
    return naj;
  }
  function naDrugiZid(x, id, wallId, s) {
    const o = x.openings.find(q => q.id === id), z = G.kontura(x.room).zidovi.find(q => q.id === wallId); if (!o || !z) return; M.premjesti(x, id, wallId); if (o.widthMm == null) return;
    if (s == null) { const n = mjestoOtvora(x, o, wallId); if (n) { o.offsetMm = n.s; o.widthMm = Math.min(o.widthMm, z.crtez); return; } s = z.crtez / 2; } o.widthMm = Math.min(o.widthMm, z.crtez); o.offsetMm = Math.round(Math.max(0, Math.min(z.crtez - o.widthMm, s - o.widthMm / 2)) / 10) * 10;
  }
  function dodajOtvor(type, stil, uzor) {
    potvrdi(); st.greske = {}; const q = M.OTVORI[type][stil], bojaPrije = (m().openings.filter(o => o.type === type).pop() || {}).boja; let id;
    S.izmijeni(x => { const o = M.dodajOtvor(x, type, null, Object.assign({ stil, widthMm: q.w, heightMm: q.h, sillMm: type === 'window' ? q.sill : null, hinge: type === 'door' ? 'start' : null, swing: type === 'door' ? 'in' : null, boja: bojaPrije || 'bijela' }, uzor)), n = mjestoOtvora(x, o) || { z: G.kontura(x.room).zidovi[0], s: 0, w: o.widthMm }; o.wallId = n.z.id; o.offsetMm = n.s; o.widthMm = n.w; id = o.id; });
    st.otvor = id; st.zid = otv(id).wallId; st.animiraj = true; slozi({ vrh: 1 }); NA.poruka(`${M.naziv(otv(id))}: ${type === 'door' ? 'dodana' : 'dodan'} na ${G.nazivZida(zid(otv(id).wallId), 'uz')}.`, ponisti);
  }
  function izaberiOtvor(id) { if (!otv(id)) return; potvrdi(); zatvoriOblacic(); st.greske = {}; st.el = st.novi = null; st.otvor = id; st.zid = otv(id).wallId; st.kartica = 'otvori'; st.animiraj = true; slozi({ vrh: 1 }); }

  /* ================================================================
     Kartica „Gotovo“
     ================================================================ */
  const inspiracija = x => `<div id="insp"><h4>Radovi koji vam se sviđaju (${x.referenceIds.length} od 3)</h4>${x.referenceIds.map(id => { const r = NA.podaci.radovi.find(q => q.id === id); return `<div class="insp"><img src="${r.mala}" alt=""><div><strong>${esc(r.naziv)}</strong>${unos('ref-' + id, 'Šta vam se sviđa?', q => q.referenceNotes[id], (q, v) => { if (v) q.referenceNotes[id] = v; else delete q.referenceNotes[id]; }, { max: 200, ph: r.ideje ? 'Npr. ' + r.ideje[0] : '' })}<button type="button" class="veza" data-ukloniref="${id}" aria-label="Ukloni: ${esc(r.naziv)}">Ukloni</button></div></div>`; }).join('')}${x.referenceIds.length < 3 ? `<a class="veza" href="#radovi">${x.referenceIds.length ? 'Dodaj još iz radova' : 'Izaberi iz radova'}</a>` : ''}</div>`;
  function spisakHtml() {
    const g = { na: [], imam: [], posebno: [] }, vise = S.dom.sobe.length > 1, imena = Z.imenaSoba(S.dom), IME = K.IZVORI || Z.IZVORI;
    S.dom.sobe.forEach((s, i) => { const zb = new Map(); s.m.elements.forEach(q => { const k = K.izvor ? K.izvor(q) : 'na', n = K.E[q.kat].n + (vise ? '|' + imena[i] : ''), kl = k + '§' + n; zb.set(kl, (zb.get(kl) || 0) + 1); }); zb.forEach((n, kl) => { const [k, t] = kl.split('§'), [ime, soba] = t.split('|'); g[k].push(`<li><span>${esc(ime)}${n > 1 ? ` × ${n}` : ''}</span>${soba ? `<em>${esc(soba)}</em>` : ''}</li>`); }); });
    return ['na', 'imam', 'posebno'].filter(k => g[k].length).map((k, i) => `<details class="pl-grupa" id="gg-${k}"${g[k].length < 9 && i < 2 ? ' open' : ''}><summary><i data-izvor="${k}" aria-hidden="true"></i>${esc(IME[k])}<span>${g[k].length}</span></summary><ul>${g[k].join('')}</ul></details>`).join('') || '<p class="sl-prazno">U planu još nema elemenata.</p>';
  }
  function gotovoHtml() {
    const x = m(), pr = P.zaProvjeru, b = k => d => d.brief[k], u = k => (d, v) => { d.brief[k] = v; }, poc = S.dom.sobe.some(s => s.m.room.quality === 'pocetna');
    return `<h3 class="naslov" tabindex="-1">Vaš plan je spreman</h3><p class="uz">Preuzmite PDF i donesite ga u salon, Nedima Filipovića 3, ili ga pošaljite kao upit za ponudu.</p>
      <div class="preklop pl-vrsta-pdf" role="group" aria-label="Koji PDF"><button type="button" id="pv-kratki" data-pdfvrsta="kratki" aria-pressed="${st.pdf === 'kratki'}">Kratki, za mene</button><button type="button" id="pv-puni" data-pdfvrsta="puni" aria-pressed="${st.pdf === 'puni'}">Detaljan, za salon</button></div>
      <p class="pl-pdf-o">${st.pdf === 'kratki' ? 'Dvije strane: slika, tlocrt s mjerama i popis elemenata.' : 'Sve strane: svaka prostorija, položaj i mjere svakog elementa i mjesto za bilješke salona.'}</p>
      <div class="pl-predaja"><div class="pl-list" id="pl-list" aria-hidden="true"></div><div class="pl-pred-d"><button type="button" class="dugme veliko" id="pdf-preuzmi" data-pdf="preuzmi">Preuzmi PDF</button><button type="button" class="dugme okvir" id="pdf-podijeli" data-pdf="podijeli">Pošalji upit</button><button type="button" class="dugme okvir" id="pdf-stampaj" data-pdf="stampaj">Štampaj</button><p class="pl-tok" id="pl-tok" role="status"></p></div></div>
     <p class="pl-pdf-o">Uz upit salon uvijek dobija detaljan PDF.</p>
      ${poc ? '<p class="pl-blago">Mjere su još početne i tako piše i na PDF-u. <button type="button" class="veza" data-r="naMjere">Upiši svoje mjere</button></p>' : ''}
      ${pr ? `<p class="pl-blago">${pr === 1 ? 'Jedan otvor se preklapa ili nema zid.' : `Otvora koje treba pogledati: ${pr}.`} Možete ga ostaviti i tako. <button type="button" class="veza" data-r="provjeri">Pogledaj</button></p>` : ''}
      <h4 class="pl-pod2">Ko šalje plan</h4><p class="sl-uz2">Nije obavezno. Ako upišete ime i telefon, stoje na PDF-u da vas salon može nazvati.</p>
      <div class="polja">${unos('ime', 'Ime', b('ime'), u('ime'), { dom: 1, max: 80, auto: 'name', pola: 1 })}${unos('telefon', 'Telefon', b('telefon'), u('telefon'), { dom: 1, max: 40, tip: 'tel', auto: 'tel', pola: 1 })}${unos('grad', 'Grad ili naselje', b('city'), u('city'), { dom: 1, max: 80 })}${unos('nap', 'Napomena', b('note'), u('note'), { dom: 1, duzi: 1, max: 1000 })}</div>
      <h4 class="pl-pod2">Šta je u planu</h4>${spisakHtml()}
      <h4 class="pl-pod2">Nastavi na drugom uređaju</h4><p class="sl-uz2">${NA.prenos.naMrezi() ? 'Pošaljite sebi link i otvorite ga na računaru ili drugom telefonu. Ime, telefon i napomena nisu u linku.' : 'Plan je zapisan i u PDF-u. Na računaru ili drugom telefonu otvorite ovu stranicu i u planeru izaberite „Otvori plan iz PDF-a“.'}</p>
      <div class="pl-zovi">${NA.prenos.naMrezi() ? '<button type="button" class="dugme okvir" id="plan-link" data-r="link">Pošalji link</button>' : ''}<button type="button" class="dugme okvir" data-r="izPdfa">Otvori plan iz PDF-a</button></div>
      <details class="dodatno" id="d-jos"><summary>Dodatno, ako želite</summary><div>
       <fieldset class="grupa"><legend>Šta želite dogovoriti?</legend>${opcije('usl', M.USLUGE.map(c => [c, c]), x.servicePreferences, (q, v, da) => { q.servicePreferences = prebaci(q.servicePreferences, v, da); }, 1)}</fieldset>
       <fieldset class="grupa"><legend>Šta vam je najvažnije?</legend>${opcije('prior', M.PRIORITETI.map(c => [c, c]), x.layoutPreferences.priorities, (q, v, da) => { q.layoutPreferences.priorities = prebaci(q.layoutPreferences.priorities, v, da); }, 1)}</fieldset>
       <div class="grupa polja">${unos('termin', 'Željeni termin', b('timing'), u('timing'), { dom: 1, max: 80, ph: 'Npr. do kraja maja' })}${unos('inst', 'Instalacije i prepreke', q => q.brief.installations, (q, v) => { q.brief.installations = v; }, { max: 400, ph: 'Npr. voda na desnom zidu, radijator ispod prozora' })}</div>
       <div class="grupa">${inspiracija(x)}</div></div></details>
      <p class="pl-kontakt">Pitanja? <a href="tel:+38733208534">+387 33 208 534</a> ili <a href="mailto:${Z.POSTA}">${Z.POSTA}</a></p>`;
  }
  const otisak = () => JSON.stringify([S.dom.naziv, S.dom.brief, S.dom.sobe.map(s => [s.x, s.y, s.m.projectType, s.m.room, s.m.openings, s.m.elements, s.m.finish, s.m.servicePreferences, s.m.layoutPreferences, s.m.referenceIds, s.m.referenceNotes, s.m.brief.installations])]);
  const list = { slika: null, za: '', tajmer: 0 }, zaList = () => st.pdf + otisak();
  /* prva strana PDF-a se napravi unaprijed: vidi se šta se dobija, a preuzimanje je onda trenutno */
  function pripremiList() {
    const e = $('#pl-list'); if (!e) return; if (list.slika) { const c = document.createElement('canvas'); c.width = list.slika.width; c.height = list.slika.height; c.getContext('2d').drawImage(list.slika, 0, 0); e.replaceChildren(c); }
    e.classList.toggle('pl-stari', list.za !== zaList()); clearTimeout(list.tajmer); if (list.za === zaList() || !NA.pdf) return;
    list.tajmer = setTimeout(async () => { if (st.vuce || document.hidden || !$('#pl-list')) return; const za = zaList(); try { const r = await NA.pdf.napravi(S.dom, { kratki: st.pdf === 'kratki' }); list.slika = r.strane && r.strane[0] || null; list.za = za; } catch (x) { console.warn(x); return; } if (zaList() === za) pripremiList(); }, 900);
  }
  async function pdf(kako, dugme) {
    potvrdi(); osvjezi(); const tok = $('#pl-tok'), sve = $$('[data-pdf]', panel); if (dugme.getAttribute('aria-disabled') === 'true') return;
    sve.forEach(b => b.setAttribute('aria-disabled', 'true')); if (tok) tok.textContent = 'Slažem PDF…'; let kraj = '';
    try {
      const r = await NA.pdf[kako](S.dom, { kratki: kako !== 'podijeli' && st.pdf === 'kratki', napredak: (i, n) => { const t = $('#pl-tok'); if (t && i < n) t.textContent = `Slažem PDF, strana ${i} od ${n}`; } });
      kraj = kako === 'preuzmi' ? 'PDF je preuzet.' : kako === 'podijeli' ? (r && r.nacin === 'podijeljeno' ? 'Upit je poslan u izabranu aplikaciju.' : r && r.nacin === 'preuzeto' ? 'PDF je preuzet. Priložite ga u e-mail koji se otvorio.' : '') : '';
    } catch (e) { console.warn(e); kraj = 'PDF nije uspio. Pokušajte ponovo ili nas pozovite na +387 33 208 534.'; }
    $$('[data-pdf]', panel).forEach(b => b.removeAttribute('aria-disabled')); const t = $('#pl-tok'); if (t) t.textContent = kraj; else if (kraj) NA.poruka(kraj); pripremiList();
  }

  /* ---------- isti plan na drugom uređaju ---------- */
  async function posaljiLink() {
    potvrdi(); let u; try { u = await NA.prenos.link(S.dom); } catch (e) { return NA.poruka('Link nije uspio. Preuzmite PDF, plan je i u njemu.'); }
    if (navigator.share) try { await navigator.share({ title: `Moj plan, NovaAmbienta`, url: u }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); NA.poruka('Link je kopiran. Zalijepite ga u poruku ili e-mail sebi.'); } catch (e) { root.prompt('Kopirajte link:', u); }
  }
  function izPdfa() {
    const f = document.createElement('input'); f.type = 'file'; f.accept = 'application/pdf,.pdf'; f.id = 'pl-fajl'; f.hidden = true; const s = $('#pl-fajl'); if (s) s.remove(); radni.append(f);
    f.onchange = () => { const x = f.files[0]; f.remove(); if (x) otvoriPrenesen(NA.prenos.izPdfa(x)); }; f.click();
  }
  const GRESKE_PLANA = { nijepdf: 'Ovo nije PDF. Izaberite PDF koji ste preuzeli iz planera.', bezplana: 'U ovom PDF-u nema plana iz planera. Izaberite PDF preuzet ovdje.', fajl: 'Fajl je prevelik za plan iz planera.', preglednik: 'Ovaj preglednik je prestar da otvori plan. Pokušajte u novijem.' };
  async function otvoriPrenesen(obecan) {
    let d; try { d = await obecan; } catch (e) { NA.poruka(GRESKE_PLANA[e && e.message] || 'Plan nije ispravan ili nije cijeli. Pošaljite ga ponovo.'); return false; }
    potvrdi(); if (S.jePrimjer) S.zatvoriPrimjer(); const isti = imaPlan() && NA.prenos.tekst(d) === NA.prenos.tekst(S.dom);
    if (!isti && imaPlan() && await NA.pitaj('Otvoriti ovaj plan?', `U njemu je: ${Z.imenaSoba(d).slice(0, 4).join(', ')}${d.sobe.length > 4 ? ' i ostalo' : ''}. Zamijenit će plan na ovom uređaju, a stari vraćate dugmetom „Nazad“.`, [['Otvori plan', 1], ['Zadrži svoj plan', 0]]) !== 1) return false;
    if (!isti) { const b = S.dom.brief || {}; for (const k of ['ime', 'telefon', 'city', 'note']) if (b[k]) d.brief[k] = b[k]; S.otvoriDom(d); }
    ocisti(); st.ekran = 'soba'; if (S.dom.sobe.length > 1) uDom('sobe'); else uSobu(S.dom.aktivna, 'dodaj'); NA.poruka('Plan je otvoren.'); return true;
  }
  function izLinka() {
    const kod = NA.prenos.kodIzLinka(location.hash); if (!kod) return; history.replaceState(null, '', '#planer'); otvoriPrenesen(NA.prenos.raspakuj(kod));
  }

  /* ================================================================
     Prikaz: 3D i tlocrt
     ================================================================ */
  let M3 = null, stavka3 = null, probano = false;
  const ima3d = () => !NA.slab && !!(NA.maketa && NA.maketa.ima());
  function napravi3() {
    if (M3 || probano) return M3; probano = true;
    M3 = NA.maketa && NA.maketa.Prikaz(platno, { kote: true, rub: 1, okreni: true, kompas: true, naDolje: (x, y, e) => st.ekran === 'dom' ? DP.dolje3(x, y, e) : dolje3(x, y, e) });
    if (M3) stavka3 = NA.maketa.dodaj(polje, dt => M3.crtaj(mirno() ? .03 : dt), () => st.prikaz === '3d' && st.ekran !== 'pocetak' && M3.ima()); return M3;
  }
  function crtaj() {
    if (st.ekran === 'pocetak') return; const w = polje.clientWidth, h = polje.clientHeight; if (!w || !h) return;
    if (!probano && !(NA.maketa && NA.maketa.ima())) probano = true;
    if (st.prikaz === '3d' && !napravi3()) st.prikaz = '2d'; /* bez 3D-a planer radi na tlocrtu, a prekidača nema */
    const u = st.prikaz === '3d'; $('.pl-alati .preklop', radni).hidden = probano && !M3;
    $$('[data-prikaz]').forEach(b => b.setAttribute('aria-pressed', b.dataset.prikaz === st.prikaz)); $('#pl-okreni').hidden = !u; svgE.hidden = u; $('#plan-3d').hidden = !u; polje.classList.toggle('pl-2d', !u); ruza();
    /* kad je na tlocrtu nešto izabrano, povlačenje ga pomjera umjesto da kliže stranicu */
    polje.style.touchAction = !u && (st.ekran === 'dom' ? st.domSoba : st.el || st.novi || st.otvor) ? 'none' : '';
    if (st.ekran === 'dom') return DP.crtaj(u, w, h);
    platno.setAttribute('aria-label', `3D prikaz: ${imeSobe(S.soba)}`);
    if (u) return crtaj3(w, h); const sel = slg.odabran(), okv = T.okvir(mp, w, h - 58, { jednom: true }), s = okv.pxmm / st.zum; okv.cy += 29 * okv.pxmm; /* dno je za čip s mjerama */
    const biran = st.otvor && mp.openings.find(o => o.id === st.otvor), uz = st.naznaka || (st.kartica === 'otvori' && !st.el ? biran && biran.wallId || st.zid : null), bez = Object.assign({}, mp, { room: Object.assign({}, mp.room, { northDeg: null }) });
    const r = T.nacrtaj(bez, { jednom: true, sirina: w, visina: h, pxmm: s, cx: okv.cx + st.dx, cy: okv.cy + st.dy, provjera: P, mreza: false, odabir: { wallId: uz, openingId: st.kartica === 'otvori' ? st.otvor : null }, raspored: RS, namjestaj: true, element: sel, razmaci: sel && RS && RS.vlastiti ? SL.razmaci(mp, sel, P) : null, odDrugog: st.odDrugog, animiraj: st.animiraj && !mirno(), id: 'pl' });
    st.animiraj = false; svgE.innerHTML = r.svg; polje.classList.toggle('zum', st.zum > 1.01); st.px = s; st.x0 = okv.cx + st.dx - w * s / 2; st.y0 = okv.cy + st.dy - h * s / 2;
  }
  function bez3d(t) { const e = $('#plan-3d-t'); e.className = t ? 'nema3d' : ''; e.textContent = t || ''; platno.style.visibility = t ? 'hidden' : ''; }
  /* ugao u kojem stoji čip s mjerama; kote u 3D-u sklone broj od njega */
  function zauzeto(w, h) { const c = $('#pl-cip-mjere'); return c.hidden ? null : { x: c.offsetLeft + c.offsetWidth + 6, y: h - 62 }; }
  function crtaj3(w, h) {
    if (!napravi3()) return bez3d('Ovaj uređaj ne podržava 3D. Tlocrt i sve ostalo rade kao i inače.'); if (!P.kontura.uMjerilu) return bez3d('Za 3D prikaz provjerite mjere prostorije.');
    const sel = slg.odabran(); bez3d(''); platno.style.touchAction = sel || st.otvor ? 'none' : ''; M3.oy = usko() ? .1 : 0; M3.bez = zauzeto(w, h); M3.postavi(mp, { provjera: P, raspored: RS }); if (M3.oznaci) M3.oznaci(sel); if (M3.oznaciOtvor) M3.oznaciOtvor(st.kartica === 'otvori' ? st.otvor : null); if (M3.oznaciZid) M3.oznaciZid(st.kartica === 'otvori' ? (mp.openings.find(o => o.id === st.otvor) || {}).wallId || st.zid : null); stavka3.osvjezi();
  }
  document.addEventListener('na-bez3d', () => { M3 = null; probano = true; st.prikaz = '2d'; if (P) crtaj(); });
  let velicina = ''; new ResizeObserver(() => { const s = polje.clientWidth + 'x' + polje.clientHeight; if (s !== velicina) { velicina = s; if (P) crtaj(); } }).observe(polje);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => P && crtaj());

  /* ---------- sjever ---------- */
  const STRANE_S = ['gore', 'gore desno', 'desno', 'dolje desno', 'dolje', 'dolje lijevo', 'lijevo', 'gore lijevo'];
  const opisSjevera = d => d == null ? 'nije označen' : STRANE_S[Math.round(d / 45) % 8];
  const ruzaSvg = (d, v) => `<svg viewBox="-50 -50 100 100" width="${v}" height="${v}" aria-hidden="true"><circle r="46" fill="#fdfaf4" stroke="#cec4b8" stroke-width="2"/><g transform="rotate(${d || 0})"${d == null ? ' opacity=".45"' : ''}><path d="M0 -30 9 0H-9Z" fill="#522b32"/><path d="M0 30 9 0H-9Z" fill="#cec4b8"/><text y="-31" text-anchor="middle" font-size="17" font-weight="700" fill="#522b32">S</text></g></svg>`;
  function ruza() {
    const b = $('#pl-sjever'), d = (st.ekran === 'dom' ? S.m : mp).room.northDeg, svoja = st.prikaz === '2d' || !M3 || !NA.maketa.slikaSobe; b.innerHTML = svoja ? ruzaSvg(d, 52) : ''; b.setAttribute('aria-label', `Gdje je sjever? Sada: ${opisSjevera(d)}`);
  }
  function oblacicSjever() {
    const r = (st.ekran === 'dom' ? S.m : m()).room, d = r.northDeg, k = G.kontura(r), f = 36 / Math.max(k.W, k.D);
    return `<h4 id="obl-n">Gdje je sjever?</h4><p>Okrenite strelicu prema sjeveru. Kvadrat u sredini je vaš prostor.</p><div class="pl-ruza-red"><button type="button" class="pl-dg" data-sjever="-15" aria-label="Okreni strelicu ulijevo">${ikona('lijevo')}</button>
      <div class="pl-ruza" id="pl-ruza" role="slider" tabindex="0" aria-label="Smjer sjevera na tlocrtu" aria-valuemin="0" aria-valuemax="359" aria-valuenow="${d || 0}" aria-valuetext="${opisSjevera(d)}"><svg viewBox="-100 -100 200 200" aria-hidden="true"><circle r="96" fill="#fff" stroke="#cec4b8" stroke-width="2"/>${Array.from({ length: 24 }, (_, i) => `<path d="M0 -96V${i % 6 ? -88 : -80}" transform="rotate(${i * 15})" stroke="#a79d8f" stroke-width="2"/>`).join('')}<path d="M${k.tacke.map(p => ((p[0] - k.W / 2) * f).toFixed(1) + ' ' + ((p[1] - k.D / 2) * f).toFixed(1)).join('L')}Z" fill="#dfe4d6" stroke="#25221e" stroke-width="3.500"/><g id="pl-igla" transform="rotate(${d || 0})"><path d="M0 -78 13 -44H-13Z" fill="#522b32"/><circle cy="-34" r="0"/><text y="-26" text-anchor="middle" font-size="20" font-weight="700" fill="#522b32">S</text></g></svg></div>
      <button type="button" class="pl-dg" data-sjever="15" aria-label="Okreni strelicu udesno">${ikona('desno')}</button></div><p class="pl-ruza-o" id="pl-ruza-o" aria-live="polite">Sjever je ${opisSjevera(d)}${d == null ? '' : ' na tlocrtu'}.</p><div class="pl-obl-dno"><button type="button" class="veza" data-r="sjeverNe">Ne znam</button><button type="button" class="dugme" data-r="zatvori">Gotovo</button></div>`;
  }
  function sjeverNa(d, kraj) {
    d = ((Math.round(d) % 360) + 360) % 360; const r = $('#pl-ruza'); if (r) { $('#pl-igla').setAttribute('transform', `rotate(${d})`); r.setAttribute('aria-valuenow', d); r.setAttribute('aria-valuetext', opisSjevera(d)); $('#pl-ruza-o').textContent = `Sjever je ${opisSjevera(d)} na tlocrtu.`; }
    if (kraj) { st.traje = null; S.postaviSjever(d); } else st.traje = x => { x.room.northDeg = d; }; osvjezi();
  }
  oblacic.addEventListener('pointerdown', e => {
    const r = e.target.closest('#pl-ruza'); if (!r) return; e.preventDefault(); r.setPointerCapture(e.pointerId); const ug = q => { const b = r.getBoundingClientRect(); return Math.round(Math.atan2(q.clientX - b.left - b.width / 2, -(q.clientY - b.top - b.height / 2)) * 180 / Math.PI / 5) * 5; }; let d = ug(e); sjeverNa(d);
    const mv = q => { d = ug(q); sjeverNa(d); }, up = () => { r.removeEventListener('pointermove', mv); r.removeEventListener('pointerup', up); r.removeEventListener('pointercancel', up); sjeverNa(d, 1); }; r.addEventListener('pointermove', mv); r.addEventListener('pointerup', up); r.addEventListener('pointercancel', up); r.focus();
  });
  oblacic.addEventListener('keydown', e => { if (e.target.id === 'pl-ruza' && /^Arrow/.test(e.key)) { e.preventDefault(); sjeverNa((m().room.northDeg || 0) + (/Right|Up/.test(e.key) ? 5 : -5), 1); } });

  /* ---------- oblačić uz prikaz: mjere ili sjever ---------- */
  const oblacicMjere = () => `<h4 id="obl-n">Koliki je prostor?</h4><div class="pl-br-par">${poljeSirine('cSirina', 'Širina u cm')}${poljeDubine('cDubina', 'Dubina u cm')}</div><div class="pl-obl-dno"><button type="button" class="veza" data-r="naMjere">Oblik i visina</button><button type="button" class="dugme" data-r="zatvori">Gotovo</button></div>`;
  function otvoriOblacic(sta, dugme) {
    if (oblacic.dataset.sta === sta && !oblacic.hidden) return zatvoriOblacic(true); potvrdi(); oblacic.dataset.sta = sta; oblacic.innerHTML = sta === 'sjever' ? oblacicSjever() : oblacicMjere(); oblacic.hidden = false; oblacic.setAttribute('aria-labelledby', 'obl-n');
    $$('[aria-haspopup=dialog]', radni).forEach(b => b.setAttribute('aria-expanded', b === dugme)); uputaKraj(); const f = sta === 'sjever' ? $('#pl-ruza') : usko() ? $('#b-cSirina-1') : $('#f-cSirina'); if (f) { f.focus({ preventScroll: true }); if (f.select) f.select(); }
  }
  function zatvoriOblacic(fokus) {
    if (oblacic.hidden) return; potvrdi(); const b = $(oblacic.dataset.sta === 'sjever' ? '#pl-sjever' : '#pl-cip-mjere'); oblacic.hidden = true; oblacic.innerHTML = ''; delete st.greske.cSirina; delete st.greske.cDubina; $$('[aria-haspopup=dialog]', radni).forEach(q => q.setAttribute('aria-expanded', 'false')); if (fokus && b) b.focus({ preventScroll: true });
    if (st.ekran === 'soba') slozi();
  }
  addEventListener('pointerdown', e => { if (!oblacic.hidden && !e.target.closest('#pl-oblacic,#pl-sjever,#pl-cip-mjere')) zatvoriOblacic(); }, true);

  /* ---------- uputa pri prvom ulasku ---------- */
  let uputaTajmer = 0;
  function uputa() { let bilo = null; try { bilo = skladiste && skladiste.getItem('novaambienta-uputa'); } catch (e) { /* ništa */ } if (bilo || st.ekran !== 'soba') return; const u = $('#pl-uputa'); u.textContent = usko() ? 'Dodirnite element ili ga povucite.' : 'Dodirnite element da ga promijenite, povucite da ga pomjerite.'; polje.style.setProperty('--cip', $('#pl-cip-mjere').offsetWidth + 20 + 'px'); u.hidden = false; clearTimeout(uputaTajmer); uputaTajmer = setTimeout(uputaKraj, 6000); }
  function uputaKraj() { const u = $('#pl-uputa'); if (u.hidden) return; u.hidden = true; clearTimeout(uputaTajmer); try { skladiste && skladiste.setItem('novaambienta-uputa', '1'); } catch (e) { /* ništa */ } }

  /* ================================================================
     Osvježavanje
     ================================================================ */
  const najava = document.createElement('p'); najava.className = 'skriveno'; najava.setAttribute('aria-live', 'polite'); radni.append(najava); const najavi = t => { najava.textContent = t; };
  function sadrzaj() { const h = sadrzajKartice(); return st.el || st.otvor || (st.ekran !== 'dom' && st.kartica === 'mjere') ? h : h + pomocHtml(); }
  function sadrzajKartice() {
    if (st.ekran === 'dom') return st.domKartica === 'gotovo' ? gotovoHtml() : st.domKartica === 'nova' ? novaSobaHtml() : DP.panel();
    if (st.el && !SL.nadji(m(), st.el)) st.el = null; if (st.el) return slg.komad();
    return { dodaj: slg.dodaj, izgled: slg.izgled, mjere: mjereHtml, otvori: otvoriHtml, gotovo: gotovoHtml }[st.kartica]();
  }
  const novaSobaHtml = () => `<h3 class="naslov" tabindex="-1">Dodaj prostoriju</h3><p class="uz">Dodirnite sliku. Prostorija dolazi već složena i stane uz ostale.</p><ul class="pl-ploce pl-ploce-p">${M.GRUPE_TIPOVA[S.dom.vrsta === 'posao' ? 'posao' : 'dom'].map(t => plocicaTipa(t, 'data-nova-soba')).join('')}</ul><details class="dodatno" id="d-dr"><summary>${S.dom.vrsta === 'posao' ? 'Prostorije u stanu ili kući' : 'Poslovni prostor'}</summary><ul class="pl-ploce pl-ploce-p">${M.GRUPE_TIPOVA[S.dom.vrsta === 'posao' ? 'dom' : 'posao'].map(t => plocicaTipa(t, 'data-nova-soba')).join('')}</ul></details>`;
  /* dijelovi panela koji se mijenjaju dok se kuca ili vuče, bez gubitka fokusa */
  function dinamika() {
    for (const e of $$('[data-din]', panel)) { const f = DIN[e.dataset.din]; if (!f) continue; const h = f(); if (e._h === h) continue; const a = document.activeElement, id = e.contains(a) ? a.id : ''; e.innerHTML = h; e._h = h; if (id) { const n = document.getElementById(id); if (n) n.focus({ preventScroll: true }); } }
    for (const e of $$('[data-mjera]', radni)) { const k = e.dataset.mjera; if (e === zadnje || st.greske[k]) continue; const v = vrijednost(k, mp); if (e.value !== v) e.value = v; }
    if (st.el) slg.uskladi();
  }
  function okvir() {
    const dom = st.ekran === 'dom', r = mp.room, d = S.dom, L = dom ? DOM_KARTICE : KARTICE, sad = dom ? st.domKartica : st.el ? null : st.kartica;
    /* s više prostorija cijeli dom je prvi, da se uvijek vidi kako se do njega vraća */
    const vise = d.sobe.length > 1, domDugme = `<button type="button" class="pl-soba" id="so-dom" data-r="dom" aria-pressed="${dom}">${ikona('sobe')}Cijeli ${d.vrsta === 'posao' ? 'prostor' : 'dom'}</button>`;
    postavi($('#pl-sobe'), `<div class="pl-sobe-n">${vise && !S.jePrimjer ? domDugme : ''}${d.sobe.map(s => `<button type="button" class="pl-soba" id="so-${s.id}" data-soba="${s.id}" aria-pressed="${!dom && s === S.soba}">${esc(imeSobe(s))}</button>`).join('')}${S.jePrimjer ? '' : `<button type="button" class="pl-soba pl-nova" id="so-nova" data-r="novaSoba">${ikona('plus')}<span class="pl-sir">Dodaj prostoriju</span><span class="pl-uz">Prostorija</span></button>${vise ? '' : domDugme}`}<button type="button" class="pl-soba pl-poc" id="so-poc" data-r="naPocetak">Početak</button></div>`);
    postavi($('#pl-kartice'), L.map(([k, n]) => `<button type="button" class="pl-kartica" id="ka-${k}" data-kartica="${k}"${k === sad ? ' aria-current="true"' : ''}>${ikona(k === 'nova' ? 'plus' : k)}<span>${n}</span></button>`).join('')); $('#pl-kartice').style.setProperty('--n', L.length);
    const c = $('#pl-cip-mjere'); c.hidden = dom; c.classList.toggle('pl-poziv', r.quality === 'pocetna'); postavi(c, r.quality === 'pocetna' ? `<b>Upiši svoje mjere</b>` : `<b>${r.quality === 'approx' ? '≈ ' : ''}${cm(r.widthMm)} × ${cm(r.depthMm)} cm</b>`); c.setAttribute('aria-label', `Mjere prostorije: ${cm(r.widthMm)} puta ${cm(r.depthMm)} centimetara${r.quality === 'pocetna' ? ', početne. Upiši svoje mjere' : '. Promijeni'}`);
    $('#nazad').disabled = !S.mozeNazad; $('#naprijed').disabled = !S.mozeNaprijed; $('.pl-povijest').hidden = !S.mozeNazad && !S.mozeNaprijed;
    const pr = $('#pl-primjer'); pr.hidden = !S.jePrimjer; if (S.jePrimjer) postavi(pr, `<p><strong>Ogledna kuhinja.</strong> Slobodno mijenjajte, vaš plan ostaje netaknut.</p><button type="button" class="veza" data-r="zadrzi">Zadrži kao svoj plan</button>`);
  }
  function postavi(e, h) { if (e._h === h) return; const a = document.activeElement, id = e.contains(a) ? a.id : '', n = e.firstElementChild, l = n ? n.scrollLeft : 0; e.innerHTML = h; e._h = h; if (e.firstElementChild) e.firstElementChild.scrollLeft = l; if (id) { const q = document.getElementById(id); if (q) q.focus({ preventScroll: true }); } const p = e.id === 'pl-sobe' && $('[aria-pressed=true]', e), t = e.firstElementChild; if (p && t) { const o = p.offsetLeft - t.offsetLeft; if (o < t.scrollLeft || o + p.offsetWidth > t.scrollLeft + t.clientWidth) t.scrollLeft = o - 18; } }
  /* cijeli panel se slaže ponovo samo kad se promijeni njegov sastav */
  let zastario = false;
  function slozi(x) {
    zastario = false; x = x || {}; const poc = st.ekran === 'pocetak'; $('#pl-pocetak').hidden = !poc; $('#pl-rad').hidden = poc; $('#planer').classList.toggle('pl-aktivan', !poc);
    if (st.ekran !== 'dom') DP.ocisti();
    if (poc) { postavi($('#pl-pocetak'), pocetakHtml()); setTimeout(slikajTipove, 60); slikaNastavka(); return; }
    racunaj(); const ak = document.activeElement, id = panel.contains(ak) ? ak.id : '', otvoreni = $$('details[id]', panel).map(d => [d.id, d.open]), y = panel.scrollTop, yw = scrollY;
    panel.innerHTML = sadrzaj(); otvoreni.forEach(([k, o]) => { const d = document.getElementById(k); if (d && panel.contains(d)) d.open = o; }); $$('[data-din]', panel).forEach(e => { e._h = DIN[e.dataset.din](); });
    okvir(); crtaj(); if (st.ekran === 'soba') { slg.poslije(); if (st.el) slg.uskladi(); } if ($('#pl-list')) pripremiList(); if ($('[data-slika-tipa]', panel)) setTimeout(slikajTipove, 60);
    if (x.vrh) naVrhPanela(); else { panel.scrollTop = y; if (Math.abs(scrollY - yw) > 1) scrollTo({ top: yw, behavior: 'instant' }); }
    const c = x.fokus ? $(x.fokus, panel) : id ? document.getElementById(id) : null; if (c) c.focus({ preventScroll: true }); return c;
  }
  function osvjezi() { zastario = false; racunaj(); dinamika(); okvir(); crtaj(); if ($('#pl-list')) pripremiList(); }
  const osvjeziSve = () => slozi();
  /* promjena rasporeda ispod prsta bi progutala klik, pa čeka da se dugme pusti */
  let dolje = false, cekaju = []; const pusti = () => { dolje = false; setTimeout(() => { const r = cekaju; cekaju = []; r.forEach(f => f()); }, 0); };
  addEventListener('mousedown', () => { dolje = true; }, true); addEventListener('mouseup', pusti, true); addEventListener('dragend', pusti, true); const kad = f => { if (dolje) cekaju.push(f); else f(); };
  /* na telefonu klizi stranica, a na velikom ekranu panel */
  const uvijekUPanelu = () => !usko() && getComputedStyle(panel).overflowY !== 'visible';
  function naVrhPanela() { if (uvijekUPanelu()) { panel.scrollTop = 0; return; } const g = $('#glava').offsetHeight, y = $('#pl-rad').getBoundingClientRect().top; if (y < g - 2) scrollTo({ top: scrollY + y - g, behavior: 'instant' }); }
  function vidi(e) {
    if (!e) return; const r = e.getBoundingClientRect(); if (uvijekUPanelu()) { const p = panel.getBoundingClientRect(); if (r.top < p.top + 8) panel.scrollTop += r.top - p.top - 16; else if (r.bottom > p.bottom - 8) panel.scrollTop += Math.min(r.top - p.top - 16, r.bottom - p.bottom + 24); return; }
    const a = $('.pl-prikaz').getBoundingClientRect().bottom + 10, b = innerHeight - $('#pl-kartice').offsetHeight - 10; if (r.top < a) scrollBy({ top: r.top - a, behavior: mirno() ? 'auto' : 'smooth' }); else if (r.bottom > b) scrollBy({ top: Math.min(r.top - a, r.bottom - b), behavior: mirno() ? 'auto' : 'smooth' });
  }
  function slikaNastavka() {
    const e = $('#pl-nas-s'); if (!e || e.firstChild) return; const id = S.nacrt.modelId, r = NA.slagac.radPo(id); if (nacrtDom().sobe.length > 1) { e.innerHTML = DP.skica(NA.dom.okvir ? { sobe: S.dom.sobe.map(s => { const k = G.kontura(s.m.room); return { tip: s.m.projectType, x: s.x, y: s.y, w: k.W, d: k.D }; }) } : { sobe: [] }); return; }
    if (NA.maketa && NA.maketa.slikaSobe && ima3d()) setTimeout(() => { try { osigurajKopiju(); } catch (x) { console.warn(x); } }, 80); else if (r) e.innerHTML = `<img src="${r.mala}" alt="">`;
    function osigurajKopiju() { if (!e.isConnected) return; const c = NA.maketa.slikaSobe(S.nacrt, { w: 240, h: 170, dpr: 1.5 }); if (c) e.append(c); else if (r) e.innerHTML = `<img src="${r.mala}" alt="">`; }
  }

  /* ================================================================
     Dodir, povlačenje i klik u prikazu jedne prostorije
     ================================================================ */
  /* ponovljen dodir na istom mjestu bira sljedeći komad, npr. gornji pa donji element */
  const podPrstom = (p, tol) => { const l = []; let id = SL.pogodi(mp, p, null, P, tol); while (id && !l.includes(id)) { l.push(id); id = SL.pogodi(mp, p, id, P, tol); } return l; };
  const hvat = (id, p) => { const q = SL.nadji(m(), id), z = q.zid && zid(q.zid); return { id, od: { zid: q.zid, s: q.s }, h: z ? (p[0] - z.x1) * z.ux + (p[1] - z.y1) * z.uy - q.s : 0, ox: z ? 0 : p[0] - q.x, oy: z ? 0 : p[1] - q.y }; };
  let kadar = 0; const uKadru = () => { if (!kadar) kadar = requestAnimationFrame(() => { kadar = 0; if (st.traje) osvjezi(); }); };
  const vuciEl = (h, p) => { st.vuce = true; st.traje = x => SL.povuci(x, h.id, [p[0] - h.ox, p[1] - h.oy], null, h.h); uKadru(); };
  const pustiEl = (h, prekid) => { const f = st.traje; st.traje = null; st.vuce = false; let r = {}; if (f && !prekid) S.izmijeni(x => { f(x); r = SL.pusti(x, h.id, h.od) || {}; }); slozi(); if (r.poruka) NA.poruka(r.poruka); };
  const pocniVuci = id => { potvrdi(); uputaKraj(); if (st.el && st.el !== id) { st.el = id; slozi(); } else if (!st.el) st.novi = id; };
  /* otvor duž zida, s mirnim pragom od 1 cm; na drugi zid prelazi kad je prst jasno bliže njemu */
  const hvatOtvora = (id, s) => { const o = otv(id); return { otvor: id, od: s - o.offsetMm, prije: o.offsetMm }; };
  const vuciOtvor = (h, s, wallId) => { st.vuce = true; h.novo = true; st.traje = x => { const o = x.openings.find(q => q.id === h.otvor), z = G.kontura(x.room).zidovi.find(q => q.id === (wallId || o.wallId)); if (!o || !z) return; if (o.wallId !== z.id) { M.premjesti(x, o.id, z.id); o.widthMm = Math.min(o.widthMm, z.crtez); } o.offsetMm = Math.round(Math.max(0, Math.min(z.crtez - o.widthMm, s - Math.min(h.od, o.widthMm))) / 10) * 10; }; uKadru(); };
  const pustiOtvor = (h, prekid) => { const f = st.traje; st.traje = null; st.vuce = false; if (f && !prekid) S.izmijeni(x => { f(x); }); const o = otv(h.otvor); if (o) st.zid = o.wallId; st.animiraj = true; slozi(); };
  const mozeVuci = id => { const x = P.otvori[id]; return x && x.z && x.o.offsetMm != null && x.o.widthMm != null; };
  const pocniOtvor = id => { potvrdi(); uputaKraj(); if (st.otvor !== id || st.kartica !== 'otvori' || st.el) { st.el = st.novi = null; st.otvor = id; st.zid = otv(id).wallId; st.kartica = 'otvori'; slozi({ vrh: 1 }); } };
  function naZid(id, s) { const o = st.kartica === 'otvori' && !st.el && st.otvor && otv(st.otvor); if (o && o.wallId !== id) { potvrdi(); S.izmijeni(x => naDrugiZid(x, o.id, id, s)); st.zid = id; st.animiraj = true; slozi(); NA.poruka(`${M.naziv(o)}: sada na ${G.nazivZida(zid(id), 'na')}.`, ponisti); return true; } if (st.kartica === 'otvori' && !st.otvor && !st.el) { st.zid = st.zid === id ? null : id; crtaj(); return true; } return false; }
  function dodirPrazno() { if (st.el || st.novi) return slg.zatvori(); if (st.otvor) { potvrdi(); st.otvor = null; slozi({ vrh: 1 }); } }

  /* 3D: zrak kroz piksel siječe ravan zida */
  function zidPodPrstom(px, py, samo) {
    const a = M3.naPod(px, py, 0), b = M3.naPod(px, py, 1000), H = mp.room.heightMm || 2600; if (!a || !b) return null; let naj = null;
    for (const z of P.kontura.zidovi) {
      if (samo ? z.id !== samo : M3.skriven && M3.skriven[z.id] > .5) continue; const A = (a[0] - z.x1) * z.nx + (a[1] - z.y1) * z.ny, B = (b[0] - a[0]) * z.nx + (b[1] - a[1]) * z.ny; if (Math.abs(B) < 1e-6) continue;
      const h = -A / B * 1000, x = a[0] + (b[0] - a[0]) * h / 1000, y = a[1] + (b[1] - a[1]) * h / 1000, s = (x - z.x1) * z.ux + (y - z.y1) * z.uy; if (!samo && (h < 0 || h > H || s < 0 || s > z.crtez)) continue; if (!naj || h > naj.h) naj = { z, h, s };
    }
    return naj;
  }
  const otvorNa = q => { if (!q) return null; const o = mp.openings.find(o => { if (o.wallId !== q.z.id || o.offsetMm == null || o.widthMm == null) return false; const y0 = o.type === 'window' ? o.sillMm || 0 : 0; return q.s > o.offsetMm - 60 && q.s < o.offsetMm + o.widthMm + 60 && q.h > y0 - 60 && q.h < y0 + (o.heightMm || 2050) + 60; }); return o ? o.id : null; };
  let v3 = null;
  function dolje3(px, py, e) {
    v3 = null; uputaKraj(); if (e.button) return false; const q = zidPodPrstom(px, py), ot = otvorNa(q), el = M3.pogodi && RS && RS.vlastiti ? String(M3.pogodi(px, py) || '').split('/')[0] || null : null, naO = st.kartica === 'otvori' && !st.el;
    v3 = { x: e.clientX, y: e.clientY, el: el && SL.nadji(m(), el) ? el : null, otvor: ot, zid: q }; if (naO && ot) v3.el = null; else if (v3.el) v3.otvor = null;
    const drzi = () => { try { platno.setPointerCapture(e.pointerId); } catch (x) { /* pokazivač više ne postoji */ } return true; };
    if (v3.otvor && mozeVuci(ot) && (st.otvor === ot || e.pointerType === 'mouse')) { v3.ho = hvatOtvora(ot, q.s); return drzi(); }
    if (v3.el && (slg.odabran() === v3.el || e.pointerType === 'mouse')) { const k = SL.nadji(m(), v3.el), vis = k.z0 + k.h / 2, p = M3.naPod(px, py, vis); if (!p) return false; v3.h = hvat(v3.el, p); v3.vis = vis; return drzi(); }
    return false;
  }
  platno.addEventListener('pointermove', e => {
    if (st.ekran === 'dom') return; if (!v3 || (!v3.kren && Math.hypot(e.clientX - v3.x, e.clientY - v3.y) < 6)) return; const b = platno.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    if (!v3.kren) { v3.kren = true; if (v3.h) pocniVuci(v3.el); if (v3.ho) pocniOtvor(v3.otvor); }
    if (v3.h) { const p = M3.naPod(x, y, v3.vis); if (p) vuciEl(v3.h, p); } else if (v3.ho) { const o = mp.openings.find(q => q.id === v3.otvor), t = zidPodPrstom(x, y, o.wallId), n = zidPodPrstom(x, y); if (n && t && n.z.id !== o.wallId && (t.s < -150 || t.s > zid(o.wallId).crtez + 150)) vuciOtvor(v3.ho, n.s, n.z.id); else if (t) vuciOtvor(v3.ho, t.s, o.wallId); }
  });
  platno.addEventListener('pointerup', () => { const q = v3; v3 = null; if (!q || st.ekran === 'dom') return; if (q.kren) { if (q.h) pustiEl(q.h); else if (q.ho) pustiOtvor(q.ho); return; } if (q.el) slg.izaberi(q.el); else if (q.otvor) izaberiOtvor(q.otvor); else if (!(q.zid && naZid(q.zid.z.id, q.zid.s))) dodirPrazno(); });
  const prekini3 = () => { const q = v3; v3 = null; if (q && q.kren) { if (q.h) pustiEl(q.h, true); else if (q.ho) pustiOtvor(q.ho, true); } }; platno.addEventListener('pointercancel', prekini3);

  /* tlocrt */
  let v = null; const mmNa = e => { const r = polje.getBoundingClientRect(); return [st.x0 + (e.clientX - r.left) * st.px, st.y0 + (e.clientY - r.top) * st.px]; };
  const naZiduS = (z, p) => (p[0] - z.x1) * z.ux + (p[1] - z.y1) * z.uy, blizuZida = p => { let n = null; for (const z of P.kontura.zidovi) { const s = naZiduS(z, p), d = Math.hypot(Math.max(0, -s, s - z.crtez), (p[0] - z.x1) * z.nx + (p[1] - z.y1) * z.ny); if (!n || d < n.d) n = { z, s, d }; } return n; };
  svgE.addEventListener('pointerdown', e => {
    if (e.button || st.ekran === 'dom') return; uputaKraj(); const p = mmNa(e), o = e.target.closest('[data-otvor]'), dod = e.pointerType !== 'mouse', od = slg.odabran(), naO = st.kartica === 'otvori' && !st.el, bz = blizuZida(p),
      /* na kartici „Vrata i prozori“ dodir na sam zid bira zid, a ne komad koji stoji tik uz njega */
      l = RS && RS.vlastiti ? podPrstom(p, (naO && bz.d < 26 * st.px ? 0 : dod ? 20 : 4) * st.px) : [];
    let ot = o && o.dataset.otvor; if (!ot && bz.d < 24 * st.px) { const q = mp.openings.find(q => q.wallId === bz.z.id && q.offsetMm != null && bz.s > q.offsetMm - 10 * st.px && bz.s < q.offsetMm + q.widthMm + 10 * st.px); if (q) ot = q.id; }
    v = { x: e.clientX, y: e.clientY, dx: st.dx, dy: st.dy, zid: bz.d < 26 * st.px ? bz : null };
    if (ot && (naO || !l.length || o)) { v.otvor = ot; if (mozeVuci(ot) && (!dod || st.otvor === ot)) v.ho = hvatOtvora(ot, naZiduS(zid(otv(ot).wallId), p)); }
    else if (l.length) { const na = l.includes(od), uz = na ? od : l[0]; v.el = l[(l.indexOf(od) + 1) % l.length]; if (na || !dod) v.h = hvat(uz, p); }
    polje.setPointerCapture(e.pointerId);
  });
  polje.addEventListener('pointermove', e => {
    if (!v || st.ekran === 'dom') return; const dx = e.clientX - v.x, dy = e.clientY - v.y; if (!v.kren && Math.hypot(dx, dy) < 6) return; const prvi = !v.kren; v.kren = true;
    if (v.h) { if (prvi) pocniVuci(v.h.id); return vuciEl(v.h, mmNa(e)); }
    if (v.ho) { if (prvi) pocniOtvor(v.otvor); const p = mmNa(e), sad = mp.openings.find(q => q.id === v.otvor).wallId, z = zid(sad), n = blizuZida(p), d = Math.hypot(Math.max(0, -naZiduS(z, p), naZiduS(z, p) - z.crtez), (p[0] - z.x1) * z.nx + (p[1] - z.y1) * z.ny), na = n.z.id !== sad && n.d + 200 < d ? n.z : z; return vuciOtvor(v.ho, naZiduS(na, p), na.id); }
    if (st.zum > 1.01) { st.dx = v.dx - dx * st.px; st.dy = v.dy - dy * st.px; crtaj(); }
  });
  const otpusti = prekid => {
    if (!v) return; const q = v; v = null; if (q.kren) { if (q.h) pustiEl(q.h, prekid); else if (q.ho) pustiOtvor(q.ho, prekid); return; } if (prekid) return;
    if (q.el) return slg.izaberi(q.el); if (q.otvor) return izaberiOtvor(q.otvor); if (!(q.zid && naZid(q.zid.z.id, q.zid.s))) dodirPrazno();
  };
  polje.addEventListener('pointerup', () => otpusti(false)); polje.addEventListener('pointercancel', () => otpusti(true));
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (v) return otpusti(true); if (v3 && v3.kren) return prekini3(); if (!oblacic.hidden) return zatvoriOblacic(true); if (document.querySelector('dialog[open]')) return; if (st.ekran === 'dom') { if ((st.domSoba || st.domPar) && radni.contains(document.activeElement)) DP.klik(null, { dm: 'zatvori' }); return; } if ((st.el || st.otvor) && radni.contains(document.activeElement)) { if (st.el) slg.zatvori(1); else RADNJE.otvorGotov(); } }
    if ((e.ctrlKey || e.metaKey) && !e.altKey && st.ekran !== 'pocetak' && !/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName) && radni.contains(document.activeElement)) { const k = e.key.toLowerCase(); if (k === 'z') { e.preventDefault(); povijest(e.shiftKey ? 1 : -1); } else if (k === 'y') { e.preventDefault(); povijest(1); } }
  });

  /* ================================================================
     Radnje
     ================================================================ */
  function povijest(smjer) {
    potvrdi(); st.greske = {}; ispalo = []; if (!S.korak(smjer)) return; if (st.el && !SL.nadji(m(), st.el)) st.el = null; if (st.otvor && !otv(st.otvor)) st.otvor = null; st.novi = null; slg.stanje.nap = null; slg.stanje.poruke = [];
    if (st.domSoba && !S.dom.sobe.some(s => s.id === st.domSoba)) st.domSoba = null; if (!m().projectType && !imaPlan()) return naPocetak(); if (!oblacic.hidden) zatvoriOblacic(); slozi(); NA.poruka(smjer < 0 ? 'Izmjena je poništena.' : 'Izmjena je vraćena.');
  }
  const ponisti = ['Poništi', '#planer', e => { e.preventDefault(); povijest(-1); }], vrati = ['Vrati', '#planer', e => { e.preventDefault(); povijest(-1); }];
  function naKarticu(k) {
    if (st.ekran === 'dom') return uDom(k, { bezSkrola: 1 }); potvrdi(); skloniPoruku(); uputaKraj(); zatvoriOblacic(); st.greske = {}; st.el = st.novi = null; if (k !== 'otvori' || st.kartica === 'otvori') st.otvor = null; if (k === 'otvori' && st.kartica !== 'otvori') st.zid = null; slg.stanje.nap = null; ispalo = []; st.kartica = k; slozi({ vrh: 1 }); if (panel.contains(document.activeElement)) $('.naslov', panel).focus({ preventScroll: true });
  }
  const zumiraj = f => { if (st.prikaz === '3d') { if (M3) { M3.udalj = Math.max(.5, Math.min(1.5, M3.udalj / f)); stavka3.osvjezi(); } return; } st.zum = Math.min(5, Math.max(1, st.zum * f)); if (st.zum <= 1.01) st.dx = st.dy = 0; crtaj(); };
  const RADNJE = {
    izmjeri, link: posaljiLink, izPdfa,
    naPocetak: () => naPocetak(), odSobe: () => naPocetak(), nastavi: () => S.dom.sobe.length > 1 ? uDom('sobe') : uSobu(S.dom.aktivna, 'dodaj'), zadrzi: zadrziPrimjer,
    dom: () => uDom('sobe'), novaSoba: () => uDom('nova'), nazad: () => povijest(-1), naprijed: () => povijest(1), vise: () => zumiraj(1.3), manje: () => zumiraj(1 / 1.3),
    okreni() { if (!M3) return; const l = [0, .9, -.9], i = l.reduce((n, x, j) => Math.abs(M3.daz - x) < Math.abs(M3.daz - l[n]) ? j : n, 0), c = l[(i + 1) % 3]; if (mirno()) { M3.okreni(c - M3.daz); stavka3.osvjezi(); return; } const od = M3.daz, t0 = performance.now(), korak = t => { const k = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - k, 3); M3.okreni(od + (c - od) * e - M3.daz); stavka3.osvjezi(); if (k < 1 && M3) requestAnimationFrame(korak); }; requestAnimationFrame(korak); },
    sjever: b => otvoriOblacic('sjever', b), sjeverNe() { st.traje = null; S.postaviSjever(null); zatvoriOblacic(true); osvjezi(); }, zatvori: () => zatvoriOblacic(true),
    mjere(b) { if (m().room.shape === 'spoj') return naKarticu('mjere'); otvoriOblacic('mjere', b); }, naMjere() { zatvoriOblacic(); if (st.ekran === 'dom') { const s = S.dom.sobe.find(q => q.m.room.quality === 'pocetna') || S.soba; return uSobu(s.id, 'mjere'); } if (m().room.quality !== 'pocetna' && st.kartica === 'gotovo') { const s = S.dom.sobe.find(q => q.m.room.quality === 'pocetna'); if (s) return uSobu(s.id, 'mjere'); } naKarticu('mjere'); },
    neznam() { potvrdi(); S.izmijeni(x => { x.room.helpMeasuring = true; }); slozi(); NA.poruka('U redu. Nastavite slobodno, tačne mjere dolaze kasnije.'); }, znam() { S.izmijeni(x => { x.room.helpMeasuring = false; }); slozi(); },
    razdvoji: () => DP.razdvoji(S.soba.id), otvorGotov() { potvrdi(); const id = st.otvor; st.otvor = null; slozi({ vrh: 1 }); const b = document.getElementById('uo-' + id); if (b) b.focus({ preventScroll: true }); }, jos() { const o = otv(st.otvor); dodajOtvor(o.type, o.stil, { widthMm: o.widthMm, heightMm: o.heightMm, sillMm: o.sillMm, hinge: o.hinge, swing: o.swing, boja: o.boja }); },
    provjeri() { const x = P.lista.find(q => q.status === 'provjera' || q.status === 'bezzida'); if (x) izaberiOtvor(x.o.id); }
  };
  radni.addEventListener('click', e => {
    const b = e.target.closest('button,a'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.brojac) return pomjeriBrojac(d.brojac, +d.smjer); if (d.r) return RADNJE[d.r](b); if (d.kartica) return naKarticu(d.kartica); if (d.pdf) return pdf(d.pdf, b);
    if (d.kreni) return kreni(d.kreni); if (d.kreniDom) return kreniDom(d.kreniDom); if (d.pod) return naPocetak(d.pod);
    if (d.soba) return st.ekran === 'soba' && S.soba.id === d.soba ? undefined : uSobu(d.soba, st.ekran === 'soba' ? st.kartica : 'dodaj', { bezSkrola: 1 });
    if (d.novaSoba) { S.dodajSobu(d.novaSoba, {}); uSobu(null, 'dodaj'); NA.poruka(`Dodana prostorija: ${imeSobe(S.soba)}.`, vrati); return; }
    if (d.pdfvrsta) { if (d.pdfvrsta !== st.pdf) { potvrdi(); st.pdf = d.pdfvrsta; slozi(); } return; }
    if (d.prikaz) { potvrdi(); st.prikaz = d.prikaz; racunaj(); crtaj(); return; }
    if (d.sjever) return sjeverNa((m().room.northDeg || 0) + +d.sjever, 1);
    if (d.ukloniref) { NA.planer.ukloni(d.ukloniref); slozi({ fokus: '#insp a' }); return; } if (d.rad && NA.otvoriRad) return NA.otvoriRad(d.rad, b);
    if (st.ekran === 'dom') return DP.klik(b, d); if (slg.klik(b, d)) return;
    if (d.oblik || d.ugao) { potvrdi(); st.greske = {}; ispalo = []; S.izmijeni(x => promijeniOblik(x, d)); st.otvor = null; slozi(); javiIspalo(); return; }
    if (d.dodajOtvor) return dodajOtvor(d.dodajOtvor, d.stil); if (d.uredi) return izaberiOtvor(d.uredi);
    if (d.ukloni) { const o = otv(d.ukloni), n = M.naziv(o); zadnje = null; st.traje = null; S.izmijeni(x => M.ukloniOtvor(x, o.id)); st.otvor = null; st.greske = {}; slozi({ vrh: 1, fokus: '.naslov' }); NA.poruka(`${n}: uklonjeno.`, vrati); return; }
    if (!st.otvor) return; const naO = f => { potvrdi(); S.izmijeni(x => f(x.openings.find(o => o.id === st.otvor), x)); st.animiraj = true; slozi(); };
    if (d.stilOtvora) return naO((o, x) => { M.postaviStil(o, d.stilOtvora); const z = G.kontura(x.room).zidovi.find(q => q.id === o.wallId); if (z && o.offsetMm != null) { o.widthMm = Math.min(o.widthMm, z.crtez); o.offsetMm = Math.max(0, Math.min(o.offsetMm, z.crtez - o.widthMm)); } if (o.type === 'door' && !o.hinge) { o.hinge = 'start'; o.swing = 'in'; } });
    if (d.bojaOtvora) return naO(o => { o.boja = d.bojaOtvora; }); if (d.sarke) return naO(o => { o.hinge = d.sarke; if (!o.swing) o.swing = 'in'; }); if (d.smjer) return naO(o => { o.swing = d.smjer; if (!o.hinge) o.hinge = 'start'; });
    if (d.pomOtvor) return naO((o, x) => { const z = G.kontura(x.room).zidovi.find(q => q.id === o.wallId); o.offsetMm = Math.max(0, Math.min(z.crtez - (o.widthMm || 0), (o.offsetMm || 0) + 100 * d.pomOtvor)); });
  });
  /* novi L oblik dobija razuman izrez, a otvori s nestalog zida odmah novo mjesto */
  function promijeniOblik(x, d) {
    const r = x.room, prije = snimi(x); if (d.oblik === 'L' && !(r.notchWidthMm > 0 && r.notchDepthMm > 0)) { r.notchWidthMm = Math.round(r.widthMm / 30) * 10; r.notchDepthMm = Math.round(r.depthMm / 30) * 10; } if (d.oblik === 'L') { r.notchWidthMm = Math.min(r.notchWidthMm, r.widthMm - 600); r.notchDepthMm = Math.min(r.notchDepthMm, r.depthMm - 600); }
    M.promijeniOblik(x, d.oblik ? { shape: d.oblik } : { notchCorner: d.ugao }); const k = G.kontura(r);
    x.openings.forEach(o => { const z = k.zidovi.find(q => q.id === o.wallId); if (z && o.offsetMm != null && o.widthMm != null && o.offsetMm + o.widthMm <= z.crtez) return; if (o.widthMm == null) { if (!z) M.premjesti(x, o.id, k.zidovi[0].id); return; } const n = mjestoOtvora(x, o); if (n) { M.premjesti(x, o.id, n.z.id); o.offsetMm = n.s; o.widthMm = n.w; } });
    prilagodi(x, prije);
  }

  /* ================================================================
     Veza s ostalim fajlovima
     ================================================================ */
  const ctx = { st, S, panel, m, P: () => P, RS: () => RS, mp: () => mp, M3: () => M3, opcije, izborZida, din, mjera, brojac, unos, ikona, potvrdi, slozi, vidi, dinamika, ponisti, vrati, uSobu, uDom, napravi3, bez3d, stavka3: () => stavka3, polje, svgE, platno, imeSobe, mirno, usko };
  const slg = NA.Slagac(ctx), DP = NA.DomPrikaz(ctx);
  /* promjena koja nije došla iz ovog ekrana (npr. S.spoji) osvježi prikaz; vlastite radnje ga osvježe same i ovo tada ne radi ništa */
  S.naPromjenu(x => {
    if (!x.izmjena) return; skloniPoruku(); if (zastario) return; zastario = true;
    Promise.resolve().then(() => kad(() => { if (!zastario || st.vuce) return; if (st.ekran !== 'pocetak' && !imaPlan() && !S.jePrimjer) { ocisti(); st.ekran = 'pocetak'; st.pod = null; } slozi(); }));
  });
  S.naPromjenu(x => { if (x.cuvanje && S.stanje.vrsta === 'greska' && !st.javljeno) { st.javljeno = true; NA.poruka(S.stanje.poruka); } });
  addEventListener('pagehide', () => { potvrdi(); if (!S.jePrimjer && imaPlan()) S.spremiOdmah(); });

  NA.planer = {
    S, st, primjer, kreni, kreniDom, ima: id => S.nacrt.referenceIds.includes(id),
    otvori() { potvrdi(); setTimeout(() => $('#planer-n').focus({ preventScroll: true }), 0); },
    otvoriDizajn: x => kreni(x.tip, { model: x.model, w: x.w, d: x.d, naziv: x.naziv }),
    prikaziDom() { if (S.jePrimjer) S.zatvoriPrimjer(); if (imaPlan()) uDom('sobe'); else naPocetak('dom'); },
    async dodaj(id, nap) {
      const n = S.nacrt, dop = q => { if (nap) q.referenceNotes[id] = nap; };
      if (n.referenceIds.includes(id)) { if (nap) S.izmijeniNacrt(dop); if (st.ekran !== 'pocetak' && st.kartica === 'gotovo') slozi(); return 'ima'; }
      if (n.referenceIds.length >= 3) { const z = await NA.pitaj('Već imate tri inspiracije', 'Koju želite zamijeniti?', n.referenceIds.map(q => [NA.podaci.radovi.find(y => y.id === q).naziv, q]).concat([['Zadrži sve tri', null]])); if (!z) return null; S.izmijeniNacrt(q => { q.referenceIds = q.referenceIds.filter(y => y !== z); delete q.referenceNotes[z]; }); }
      S.izmijeniNacrt(q => { q.referenceIds.push(id); dop(q); }); slozi(); document.dispatchEvent(new Event('na-inspiracija')); return 'dodano';
    },
    ukloni(id) { S.izmijeniNacrt(q => { q.referenceIds = q.referenceIds.filter(y => y !== id); delete q.referenceNotes[id]; }); slozi(); document.dispatchEvent(new Event('na-inspiracija')); },
    /* rad iz izloga: u istu vrstu prostorije ide odmah, inače nastaje nova */
    async slozi(id) {
      const t = K.MODELI[id].soba; if (S.jePrimjer) S.zatvoriPrimjer(); potvrdi(); if (!imaPlan() || !m().projectType) return kreni(t, { model: id });
      const s = S.soba.m.projectType === t ? S.soba : S.dom.sobe.find(q => q.m.projectType === t); if (!s) return kreni(t, { model: id });
      uSobu(s.id, 'dodaj'); slg.sloziRad(id); return true;
    },
    /* jedan dio rada; ako plana još nema, nastaje prostorija te vrste */
    uzmi(id, dio, uPlaneru) { if (S.jePrimjer && !uPlaneru) S.zatvoriPrimjer(); potvrdi(); if (!m().projectType) S.dodajSobu(K.MODELI[id].soba, {}); racunaj(); slg.uzmi(id, dio); slozi(); },
    naElemente(tab) { if (!imaPlan() && !S.jePrimjer) return naPocetak(); if (st.ekran !== 'soba') uSobu(S.dom.aktivna, tab === 'dodaj' ? 'dodaj' : 'izgled'); else naKarticu(tab === 'dodaj' ? 'dodaj' : 'izgled'); },
    async saTipom(t) { if (S.jePrimjer) S.zatvoriPrimjer(); const s = imaPlan() && S.dom.sobe.find(q => q.m.projectType === t); if (s) return uSobu(s.id, 'dodaj'); return kreni(t); }
  };

  /* ---------- početno stanje ---------- */
  const kako = S.otvori();
  if (kako === 'migracija' || kako === 'ostecen') {
    const t = S.stanje.sirovo; $('#stari').innerHTML = `<p class="obavijest">${esc(S.stanje.poruka)}${t ? ' <button type="button" class="veza" id="stari-k">Kopiraj stari zapis</button>' : ''}</p>`;
    if (t) $('#stari-k').addEventListener('click', () => navigator.clipboard.writeText(t).then(() => NA.poruka('Stari zapis je kopiran.'), () => root.prompt('Kopirajte stari zapis:', t)));
  }
  if (NA.slab) st.prikaz = '2d'; slozi();
  addEventListener('hashchange', izLinka); if (document.readyState === 'complete') izLinka(); else addEventListener('DOMContentLoaded', izLinka);

  /* dok je planer otvoren, dugme u zaglavlju na telefonu zove salon umjesto da vodi na planer */
  const gd = $('#glava .dugme'); if (gd && root.IntersectionObserver) { const bio = [gd.textContent, gd.getAttribute('href')]; new IntersectionObserver(l => { const u = l[l.length - 1].isIntersecting && usko(); gd.textContent = u ? 'Pozovi' : bio[0]; gd.setAttribute('href', u ? 'tel:+38733208534' : bio[1]); }, { rootMargin: '-25% 0px -40% 0px' }).observe($('#pl-rad')); }
})(window);
