/* PDF plana za salon: strane se crtaju na platno u fontovima stranice, pa se slažu u pravi .pdf fajl.
   Sve ostaje u pregledniku, bez servera i bez biblioteka. Sve mjere na strani su u milimetrima. */
(function (root) {
  'use strict';
  const NA = root.NA = root.NA || {}, G = NA.geo, M = NA.model, Z = NA.sazetak, cm = G.cm;
  const DPI = 190, S = DPI / 25.4, PT = 25.4 / 72, W = 210, H = 297, L = 14, D = 196, SIR = D - L, DNO = 275, KVAL = .86;
  const SANS = '"Instrument Sans",system-ui,-apple-system,"Segoe UI",sans-serif', SERIF = '"Instrument Serif",Georgia,serif';
  const TINTA = '#25221e', TIHO = '#5a544b', BORDO = '#522b32', LIN = '#cfc6ba', TAMNA = '#8b8276', SVIJ = '#f4efe7';
  const pauza = ms => new Promise(r => setTimeout(r, ms || 0)), min = Math.min, max = Math.max;
  const datum = d => `${d.getDate()}. ${d.getMonth() + 1}. ${d.getFullYear()}.`;

  /* ---------- slog: jedna strana po jedna, na istom platnu ---------- */
  function Slog(o) {
    const cv = document.createElement('canvas'); cv.width = o.suho ? 8 : Math.round(W * S); cv.height = o.suho ? 8 : Math.round(H * S);
    const c = cv.getContext('2d', { alpha: false }), d = { c, br: 0, y: 0, suho: !!o.suho, strane: [], oznake: {}, ponovi: null, otvorena: false }; let tx = [], vz = [];
    if (!c) throw Error('platno'); c.textBaseline = 'alphabetic';
    const font = x => { c.font = `${x.t || 400} ${((x.v || 9) * PT * S).toFixed(2)}px ${x.s ? SERIF : SANS}`; };
    d.sirina = (t, x) => { font(x || {}); return c.measureText(String(t)).width / S; };
    d.skrati = (t, w, x) => { t = String(t); if (!w || d.sirina(t, x) <= w) return t; while (t.length > 1 && d.sirina(t + '…', x) > w) t = t.slice(0, -1); return t.trimEnd() + '…'; };
    /* jedan red; y je osnovna linija slova. x: v veličina u pt, t debljina, c boja, s naslovni font, a poravnanje, w najveća širina */
    d.t = (t, x, y, o2) => {
      o2 = o2 || {}; t = d.skrati(String(t).replace(/\s+/g, ' '), o2.w, o2); if (!t.trim()) return 0; const sw = d.sirina(t, o2), x0 = o2.a === 'r' ? x - sw : o2.a === 'c' ? x - sw / 2 : x;
      if (!d.suho) { c.fillStyle = o2.c || TINTA; c.fillText(t, x0 * S, y * S); if (!o2.nevazno) tx.push({ t, x: x0, y, v: o2.v || 9, w: sw, u: 0 }); } return sw;
    };
    d.prelom = (t, w, x) => {
      const r = []; for (const od of String(t).split(/\n/)) { let red = ''; for (let rij of od.split(/\s+/).filter(Boolean)) { while (d.sirina(rij, x) > w && rij.length > 2) { let i = rij.length; while (i > 1 && d.sirina(rij.slice(0, i), x) > w) i--; if (red) { r.push(red); red = ''; } r.push(rij.slice(0, i)); rij = rij.slice(i); } const n = red ? red + ' ' + rij : rij; if (red && d.sirina(n, x) > w) { r.push(red); red = rij; } else red = n; } r.push(red); }
      return r;
    };
    d.korak = x => (x.v || 9) * PT * (x.l || 1.34);
    /* pasus; y je gornja ivica, vraća donju */
    d.p = (t, x, y, w, o2) => { o2 = o2 || {}; let l = d.prelom(t, w, o2); if (o2.redova && l.length > o2.redova) { l = l.slice(0, o2.redova); l[o2.redova - 1] = d.skrati(l[o2.redova - 1] + ' …', w, o2); } const k = d.korak(o2); l.forEach((q, i) => d.t(q, x, y + k * i + (o2.v || 9) * PT * 1.02, o2)); return y + k * l.length; };
    d.linija = (x0, y0, x1, y1, b, n, cr) => { if (d.suho) return; c.strokeStyle = b || LIN; c.lineWidth = (n || .2) * S; c.setLineDash((cr || []).map(q => q * S)); c.beginPath(); c.moveTo(x0 * S, y0 * S); c.lineTo(x1 * S, y1 * S); c.stroke(); c.setLineDash([]); };
    d.kutija = (x, y, w, h, ispuna, rub, n, r) => { if (d.suho) return; c.beginPath(); if (r && c.roundRect) c.roundRect(x * S, y * S, w * S, h * S, r * S); else c.rect(x * S, y * S, w * S, h * S); if (ispuna) { c.fillStyle = ispuna; c.fill(); } if (rub) { c.strokeStyle = rub; c.lineWidth = (n || .2) * S; c.stroke(); } };
    /* cijela slika unutar okvira, ili popunjen okvir uz odsijecanje */
    d.slika = (im, x, y, w, h, popuni) => { if (d.suho || !im) return; const a = im.naturalWidth || im.width, b = im.naturalHeight || im.height; if (!a || !b) return; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; const k = popuni ? max(w / a, h / b) : min(w / a, h / b), sw = popuni ? w / k : a, sh = popuni ? h / k : b, dw = popuni ? w : a * k, dh = popuni ? h : b * k; c.drawImage(im, (a - sw) / 2, (b - sh) / 2, sw, sh, (x + (w - dw) / 2) * S, (y + (h - dh) / 2) * S, dw * S, dh * S); };
    d.krug = (x, y, r, b, rub, n) => { if (d.suho) return; c.beginPath(); c.arc(x * S, y * S, r * S, 0, 7); c.fillStyle = b; c.fill(); if (rub) { c.strokeStyle = rub; c.lineWidth = n * S; c.stroke(); } };
    d.broj = (n, x, y, r) => { d.krug(x, y, r, BORDO); d.t(n, x, y + r * .36, { v: r * 2.95, t: 700, c: '#fff', a: 'c' }); };
    d.veza = (x, y, w, h, kuda) => { if (!d.suho) vz.push(Object.assign({ x, y, w, h }, kuda)); };
    d.dodajTekst = l => { if (!d.suho) tx.push(...l); };
    const podnozje = () => {
      const K = Z.KONTAKT, y = 283; d.linija(L, y - 4.5, D, y - 4.5, TAMNA, .2); let x = L; x += d.t(K.firma, x, y, { v: 7.8, t: 700 }); x += d.t(` · ${K.adresa} · `, x, y, { v: 7.8 }); let w = d.t(K.telefon, x, y, { v: 7.8, t: 600 }); d.veza(x, y - 3.4, w, 4.6, { url: 'tel:' + K.tel }); x += w; x += d.t(' · ', x, y, { v: 7.8 }); w = d.t(K.posta, x, y, { v: 7.8, t: 600 }); d.veza(x, y - 3.4, w, 4.6, { url: 'mailto:' + K.posta });
      d.t(Z.NAPOMENA, L, y + 4.2, { v: 7.8, c: TIHO }); d.t(`${d.br} / ${o.ukupno || '?'}`, D, y + 1.4, { v: 10, t: 700, a: 'r' });
    };
    d.zatvori = async () => {
      if (!d.otvorena) return; podnozje(); d.otvorena = false; if (d.suho) return;
      const blob = await new Promise((da, ne) => cv.toBlob(b => b ? da(b) : ne(Error('slika strane')), 'image/jpeg', KVAL)); let pr = null;
      if (o.pregled) { pr = document.createElement('canvas'); pr.width = o.pregled; pr.height = Math.round(o.pregled * H / W); const q = pr.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(cv, 0, 0, pr.width, pr.height); }
      d.strane.push({ blob, w: cv.width, h: cv.height, tx, vz, pregled: pr }); if (o.napredak) o.napredak(d.br, o.ukupno); await pauza();
    };
    d.nova = async nast => { await d.zatvori(); d.br++; d.otvorena = true; tx = []; vz = []; if (!d.suho) { c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); } d.y = 14; if (nast) { d.t(nast, L, d.y + 3.4, { v: 9, t: 600, c: BORDO, w: 130 }); d.t(o.naziv || '', D, d.y + 3.4, { v: 8, c: TIHO, a: 'r', w: 48 }); d.linija(L, d.y + 5.6, D, d.y + 5.6, BORDO, .35); d.y += 9.5; } if (d.ponovi) d.ponovi(); };
    /* ima li mjesta za sljedeći dio; ako nema, otvara novu stranu i ponavlja zaglavlje spiska */
    d.mjesto = async h => { if (d.y + h <= DNO) return false; await d.nova(d.nastavak); return true; };
    d.kraj = () => { cv.width = cv.height = 0; };
    return d;
  }

  /* ---------- tlocrt: SVG sa stranice u sliku za štampu, a slova se pišu posebno da ostanu u našem fontu ---------- */
  const STIL = '#pdf-crtez{position:absolute!important;left:-9999px;top:0;visibility:hidden;pointer-events:none}#pdf-crtez svg{position:static!important;max-width:none!important;max-height:none!important}'
    + '#pdf-crtez .polje{fill:#fff}#pdf-crtez .zid{fill:#25221e}#pdf-crtez .sjaj,#pdf-crtez .hvat,#pdf-crtez .sl-hvat{display:none}#pdf-crtez .kp,#pdf-crtez .pr0,#pdf-crtez .sj circle{fill:#fff}#pdf-crtez .kl{stroke:#6e665b}#pdf-crtez .tk,#pdf-crtez .ts{fill:#25221e}'
    + '#pdf-crtez .sl-el>rect,#pdf-crtez .sl-el>path.tij{fill:#f0ebe1;stroke:#4d463d}#pdf-crtez .sl-el>path{fill:none;stroke:#857c70}#pdf-crtez .sl-el.sl-visok>rect{fill:#dcd3c4}#pdf-crtez .sl-el.sl-pod>rect,#pdf-crtez .sl-el.sl-pod>path.tij{fill:#f8f5ef}#pdf-crtez .sl-el.sl-gore>rect{fill:none}#pdf-crtez .sl-el.sl-tepih>rect{fill:#fff;stroke:#b3a999}'
    + '#pdf-crtez .sl-brk{fill:#fff;stroke:#522b32;stroke-width:1.5px}#pdf-crtez .sl-brt{fill:#522b32;font-weight:700}#pdf-crtez .zn circle{fill:#25221e}#pdf-crtez .zn text,#pdf-crtez .to{fill:#fff}';
  const OSOBINE = ['fill', 'stroke', 'fill-opacity', 'stroke-opacity', 'opacity', 'stroke-linecap', 'stroke-linejoin'];
  async function crtez(svg, wpx, hpx, pxmm) {
    let dr = document.getElementById('pdf-crtez'), st = document.getElementById('pdf-crtez-stil'); if (!st) { st = document.createElement('style'); st.id = 'pdf-crtez-stil'; st.textContent = STIL; document.head.append(st); } if (!dr) { dr = document.createElement('div'); dr.id = 'pdf-crtez'; dr.setAttribute('aria-hidden', 'true'); document.body.append(dr); }
    try {
      dr.innerHTML = svg; const s = dr.firstElementChild; s.setAttribute('width', wpx); s.setAttribute('height', hpx); s.style.cssText = `width:${wpx}px!important;height:${hpx}px!important`; const inv = s.getScreenCTM().inverse(), vb = s.viewBox.baseVal, k = wpx / vb.width, slova = [];
      for (const t of s.querySelectorAll('text')) { const cs = getComputedStyle(t); if (cs.display !== 'none') { const q = inv.multiply(t.getScreenCTM()), x = +t.getAttribute('x'), y = +t.getAttribute('y'); slova.push({ t: t.textContent, x: (q.a * x + q.c * y + q.e - vb.x) * k, y: (q.b * x + q.d * y + q.f - vb.y) * k, u: Math.atan2(q.b, q.a), v: +t.getAttribute('font-size') * Math.hypot(q.a, q.b) * k, c: cs.fill, d: cs.fontWeight }); } }
      s.querySelectorAll('text').forEach(t => t.remove());
      for (const e of [...s.querySelectorAll('path,rect,circle,ellipse,line,polygon,polyline')]) { const cs = getComputedStyle(e); if (cs.display === 'none') { e.remove(); continue; } for (const p of OSOBINE) { const v = cs.getPropertyValue(p); if (v) e.setAttribute(p, v); } const ns = cs.vectorEffect === 'non-scaling-stroke', f = ns ? pxmm : 1; e.setAttribute('stroke-width', parseFloat(cs.strokeWidth) * f || 0); const cr = cs.strokeDasharray; if (cr && cr !== 'none') e.setAttribute('stroke-dasharray', cr.split(/[ ,]+/).map(q => parseFloat(q) * f).join(' ')); }
      s.querySelectorAll('[class],[style],[data-el],[data-zid],[data-otvor]').forEach(e => { e.removeAttribute('class'); e.removeAttribute('style'); }); s.removeAttribute('style'); s.removeAttribute('aria-label');
      const im = new Image(); im.width = wpx; im.height = hpx; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(s)); if (im.decode) await im.decode(); else await new Promise((da, ne) => { im.onload = da; im.onerror = ne; }); return { im, slova, w: wpx, h: hpx };
    } finally { dr.textContent = ''; }
  }
  /* slova i brojevi preko crteža, u fontu stranice */
  function staviCrtez(d, q, x, y, w) {
    const k = w / q.w, c = d.c, l = []; c.drawImage(q.im, x * S, y * S, w * S, q.h * k * S);
    for (const t of q.slova) { const v = t.v * k, X = x + t.x * k, Y = y + t.y * k; c.save(); c.translate(X * S, Y * S); c.rotate(t.u); c.font = `${t.d} ${v * S}px ${SANS}`; c.fillStyle = t.c; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t.t, 0, v * .04 * S); const sw = c.measureText(t.t).width / S; c.restore(); const o = v * .34; l.push({ t: t.t, x: X - Math.cos(t.u) * sw / 2 - Math.sin(t.u) * o, y: Y - Math.sin(t.u) * sw / 2 + Math.cos(t.u) * o, v: v / PT, w: sw, u: t.u }); }
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'; d.dodajTekst(l);
  }

  /* ---------- fotografije radova ---------- */
  const foto = new Map(); let smijeFoto = null;
  function ucitajFoto(src) {
    if (!src) return Promise.resolve(null); if (!foto.has(src)) foto.set(src, new Promise(da => { const im = new Image(), k = setTimeout(() => da(null), 6000); im.onload = () => { clearTimeout(k); da(im); }; im.onerror = () => { clearTimeout(k); da(null); }; im.src = src; })
      /* na nekim uređajima slika otvorena s diska ne smije u platno; tada se izostavlja, a PDF ostaje ispravan */
      .then(im => { if (!im || smijeFoto === false) return null; if (smijeFoto == null || !/^(data|blob):/.test(im.src)) { try { const p = document.createElement('canvas'); p.width = p.height = 2; const q = p.getContext('2d'); q.drawImage(im, 0, 0, 2, 2); q.getImageData(0, 0, 1, 1); smijeFoto = true; } catch (e) { smijeFoto = false; return null; } } return im; })); return foto.get(src);
  }
  const rad = id => id && NA.podaci ? NA.podaci.radovi.find(r => r.id === id) : null;

  /* ---------- podaci jedne prostorije, pripremljeni za spisak ---------- */
  const malo = t => String(t || '').replace(/^./, c => c.toLowerCase());
  function izgledKomada(m, q) {
    const K = NA.katalog, e = K.E[q.kat], i = K.izgled(m, q), t = [], dijelovi = K.dijelovi(m).map(x => x[0]); if (e.dio && i.f) t.push(`fronte: ${malo(i.f.n)}`); if (i.pl && (/^(donji|otok|sank|umivaonik)$/.test(e.tip)) && (dijelovi.includes('pl') || e.tip !== 'donji')) t.push(`ploča: ${malo(i.pl.n)}`);
    if (e.dio && i.ru && !/otvoreni|police|nisa/.test(e.uloga || '') && !/^(garderober|polica|vjesalica|tv|sto|oksto|radni|toaletni|letvice)$/.test(e.tip)) t.push(i.ru.v === 'bez' ? 'bez ručki' : `ručke: ${malo(i.ru.n)}`);
    const st = NA.slaganje.brojStolica ? NA.slaganje.brojStolica(q) : 0; if (st) t.push(`uz njega stolica: ${st}`); if (i.tk && (st || /^(sofa|ugaona|fotelja|stolica|barska|krevet|djkrevet|sprat|galerija)$/.test(e.tip))) t.push(`tkanina: ${malo(i.tk.n)}`); return t;
  }
  function polozaj(m, q, k) {
    const z = q.zid && k.zidovi.find(y => y.id === q.zid); if (z) { const t = [z.ime, q.s < 8 ? `uz ugao ${G.smjerOd(z)}` : `${cm(q.s)} cm ${G.smjerOd(z)}`]; if (q.z0 > 0) t.push(`${cm(q.z0)} cm od poda`); return t; }
    /* slobodan komad: razmak do najbližeg uspravnog i vodoravnog zida */
    const a = (q.rot || 0) % 2, w = a ? q.d : q.w, d = a ? q.w : q.d, r = { x0: q.x - w / 2, x1: q.x + w / 2, y0: q.y - d / 2, y1: q.y + d / 2 }, t = ['U prostoru'], naj = {};
    for (const y of k.zidovi) { const vod = !!y.nx, p = vod ? q.y : q.x, od = vod ? min(y.y1, y.y2) : min(y.x1, y.x2), doo = vod ? max(y.y1, y.y2) : max(y.x1, y.x2); if (p < od || p > doo) continue; const u = y.nx > 0 ? r.x0 - y.x1 : y.nx < 0 ? y.x1 - r.x1 : y.ny > 0 ? r.y0 - y.y1 : y.y1 - r.y1; if (u > -5 && (!naj[vod] || u < naj[vod].u)) naj[vod] = { u, y }; }
    for (const v of [true, false]) if (naj[v]) t.push(naj[v].u < 15 ? `uz ${G.nazivZida(naj[v].y, 'uz')}` : `${cm(naj[v].u)} cm od ${G.nazivZida(naj[v].y, 'od')}`); return t;
  }
  function pripremi(m, naziv) {
    const P = M.provjeri(m), k = P.kontura, R = NA.raspored ? NA.raspored.izracunaj(m, P) : null, broj = {}, l = [], po = new Map((m.elements || []).map(q => [q.id, q])), pb = R && R.problemi || {};
    for (const g of Z.elementi(m, P)) for (const x of g.l) { const q = po.get(x.id); if (!q) continue; broj[x.id] = x.br; l.push({ q, br: x.br, n: x.n, izvor: x.izvor || 'na', kup: (x.izvor || 'na') === 'na' && x.aparat || '', rad: x.rad, izgled: izgledKomada(m, q), gdje: polozaj(m, q, k), pb: pb[x.id] || [] }); }
    const ot = [], br = {}; for (const x of P.lista.slice().sort((a, b) => 'wdp'.indexOf(a.o.type[0]) - 'wdp'.indexOf(b.o.type[0]) || a.o.n - b.o.n)) { const s = { window: 'P', door: 'V', passage: 'O' }[x.o.type]; br[s] = (br[s] || 0) + 1; ot.push({ x, zn: s + (x.o.n || br[s]) }); }
    return { m, naziv, P, k, R, broj, l, ot, kval: m.room.quality, uMj: k.uMjerilu };
  }
  /* otvor na zajedničkom zidu piše u obje prostorije; ovdje jedna drugoj kažu da je to isti */
  function zajednicki(sobe) {
    const par = new Map(); sobe.forEach((q, i) => q.ot.forEach(t => { const v = t.x.o.veza; if (v) par.set(v, (par.get(v) || []).concat({ t, i, n: q.naziv })); }));
    par.forEach(l => { if (l.length === 2) l.forEach((a, k) => { const b = l[1 - k]; a.t.zaj = `${b.i + 1}. ${b.n} (tamo ${b.t.zn})`; }); }); return sobe;
  }
  function upozorenje(q) { return q.kval === 'pocetna' ? [Z.POCETNE, 'Prostor je nacrtan s početnim mjerama. Prave mjere treba uzeti prije ponude i izrade.'] : q.kval === 'unknown' || !q.uMj ? [Z.NEPOZNATE, 'Crtež je skica bez mjerila. Mjere treba uzeti prije ponude i izrade.'] : q.kval === 'approx' ? ['MJERE SU OKVIRNE', 'Kupac je upisao okvirne mjere. Tačne mjere treba uzeti prije izrade.'] : null; }

  /* ---------- sličice elemenata ---------- */
  function Slicice() {
    const mapa = new Map(); let potroseno = 0, stop = false;
    return async (d, m, q, x, y, w, h) => {
      if (d.suho) return; const K = NA.katalog, e = K.E[q.kat], iz = K.izgled(m, q), kl = [q.kat, q.w, q.d, q.h, JSON.stringify(iz)].join('|'); let s = mapa.get(kl);
      if (s === undefined) {
        s = null; if (!stop && NA.maketa && NA.maketa.slicica && NA.maketa.ima()) { const t0 = performance.now(); try { s = NA.maketa.slicica([{ id: 'sl', kat: q.kat, tip: e.tip, uloga: e.uloga || 'element', igra: e.uloga === 'igra', zid: null, s: 0, sir: q.w, dub: q.d, vis: q.h, z0: 0, cx: 0, cy: 0, nx: 0, ny: 1, r: { x0: -q.w / 2, y0: -q.d / 2, x1: q.w / 2, y1: q.d / 2 }, iz }], { w: Math.round(w * 6), h: Math.round(h * 6), dpr: 1.5 }); } catch (g) { console.warn(g); } potroseno += performance.now() - t0; if (potroseno > 25000) stop = true; await pauza(); }
        mapa.set(kl, s);
      }
      if (s) d.slika(s, x, y, w, h); else ikona(d, q, e, x, y, w, h);
    };
  }
  /* bez 3D prikaza: pogled sprijeda u tačnom odnosu širine i visine */
  function ikona(d, q, e, x, y, w, h) {
    const k = min((w - 3) / q.w, (h - 3) / q.h), a = max(1.5, q.w * k), b = max(1, q.h * k), X = x + (w - a) / 2, Y = y + h - 1.5 - b, l = (x0, y0, x1, y1) => d.linija(X + a * x0, Y + b * y0, X + a * x1, Y + b * y1, TAMNA, .18); d.kutija(X, Y, a, b, SVIJ, TINTA, .25);
    if (/ladice|plocal/.test(e.uloga || '')) { l(0, .3, 1, .3); l(0, .62, 1, .62); } else if (/donji|gornji|plakar|visoki|komoda|tvkomoda|kstub/.test(e.tip)) { const n = max(1, Math.round(q.w / 550)); for (let i = 1; i < n; i++) l(i / n, 0, i / n, 1); if (e.tip === 'visoki') l(0, .4, 1, .4); } else if (/polica|garderober/.test(e.tip)) for (let i = 1; i < 5; i++) l(0, i / 5, 1, i / 5);
  }

  /* ---------- 3D slike; null znači da se umjesto njih daje tlocrt ---------- */
  const ima3d = () => !!(NA.maketa && NA.maketa.slikaSobe && NA.maketa.ima && NA.maketa.ima());
  const ima3dDoma = () => ima3d() && !!NA.maketa.slikaDoma;
  const slika3d = (f, a, w, h, x) => { try { const W2 = 920, k = W2 / w; return NA.maketa[f](a, Object.assign({ w: W2, h: Math.round(h * k), dpr: w * S / W2, kompas: true }, x)); } catch (e) { console.warn('slika', e); return null; } };

  /* ---------- dijelovi strana ---------- */
  function traka(d, u) { if (!u) return; const h = 13.5; d.kutija(L, d.y, SIR, h, '#fff', TINTA, .5); d.kutija(L, d.y, 9, h, TINTA); d.t('!', L + 4.5, d.y + 9.6, { v: 20, t: 700, c: '#fff', a: 'c', nevazno: 1 }); d.t(u[0], L + 12.5, d.y + 5.7, { v: 11, t: 700, w: SIR - 15 }); d.t(u[1], L + 12.5, d.y + 10.5, { v: 8.6, w: SIR - 15 }); d.y += h + 4; }
  const podnaslov = (d, t, desno) => { d.t(t, L, d.y + 6, { v: 17, s: 1, w: 130 }); if (desno) d.t(desno, D, d.y + 6, { v: 8.5, c: TIHO, a: 'r', w: 60 }); d.y += 9; };
  function cinjenice(d, l) { const n = l.length, w = SIR / n; d.linija(L, d.y, D, d.y, BORDO, .35); l.forEach(([a, b, x], i) => { const X = L + w * i + (i ? 3 : 0); if (i) d.linija(X - 3, d.y + 3, X - 3, d.y + 14.5, LIN, .2); d.t(a, X, d.y + 5, { v: 7.8, c: TIHO, w: w - 5 }); let v = 17; while (v > 10 && d.sirina(b, { v, s: 1 }) > w - 5) v -= .5; const k = /m²$/.test(b), sw = d.t(k ? b.slice(0, -1) : b, X, d.y + 11.4, { v, s: 1, w: w - 4 }); if (k) d.t('2', X + sw + .2, d.y + 9.2, { v: v * .6, s: 1 }); if (x) d.p(x, X, d.y + 13, w - 4, { v: 7.4, l: 1.22, c: TIHO, redova: 2 }); }); d.y += 20.5; }
  const mjereKratko = q => q.kval === 'unknown' || q.m.room.widthMm == null || q.m.room.depthMm == null ? 'nepoznato' : `${cm(q.m.room.widthMm)} × ${cm(q.m.room.depthMm)} cm`;
  const kratkiKval = q => ({ pocetna: 'početne mjere, nisu izmjerene', approx: 'okvirne mjere', unknown: 'nije izmjereno' }[q.kval] || 'mjere koje je upisao kupac');
  const brojOtvora = q => q.ot.length ? [['window', 'prozor', 'prozora', 'prozora'], ['door', 'vrata', 'vrata', 'vrata'], ['passage', 'prolaz', 'prolaza', 'prolaza']].map(([t, a, b, c]) => { const n = q.ot.filter(o => o.x.o.type === t).length; return n ? Z.mnozina(n, a, b, c) : ''; }).filter(Boolean).join(', ') : 'nisu upisani';
  function izvoriTekst(q) { const n = { na: 0, imam: 0, posebno: 0 }; q.l.forEach(x => n[x.izvor]++); return n.imam || n.posebno ? [`radi NovaAmbienta ${n.na}`, n.imam ? `već imam ${n.imam}` : '', n.posebno ? `drugdje ${n.posebno}` : ''].filter(Boolean).join(', ') : ''; }

  /* materijali kao uzorci s imenom */
  function izgledKutije(d, m, kol) {
    const l = Z.izgled(m); if (!l.length) return; const n = kol || 4, w = SIR / n; l.forEach((x, i) => { const X = L + w * (i % n), Y = d.y + Math.floor(i / n) * 13.5; d.kutija(X, Y, 10, 10, x.b || '#fff', TAMNA, .2, 1); d.t(x.n, X + 12.5, Y + 3, { v: 7.4, c: TIHO, w: w - 15 }); const r = d.prelom(x.v, w - 15, { v: 8.8, t: 600 }); r.slice(0, 2).forEach((q, j) => d.t(q, X + 12.5, Y + 6.8 + j * 3.6, { v: 8.8, t: 600, w: w - 14 })); }); d.y += Math.ceil(l.length / n) * 13.5 + 1;
  }
  const visinaIzgleda = (m, n) => { const l = Z.izgled(m).length; return l ? Math.ceil(l / (n || 4)) * 13.5 + 1 : 0; };

  /* tlocrt jedne prostorije s brojevima, kotama i oznakama otvora */
  async function tlocrt(d, q, y, w, h, x) {
    if (d.suho) return; x = x || {}; const pw = x.pw || 720, ph = Math.round(pw * h / w), T = NA.tlocrt, o = T.okvir(q.m, pw, ph, { rub: 74, rubV: 70 }), nam = !!(q.R && q.R.elementi.length), r = T.nacrtaj(q.m, Object.assign(o, { sirina: pw, visina: ph, provjera: q.P, raspored: q.R, brojevi: {}, namjestaj: nam, stampa: true, fiksno: true, id: 'pdf', mreza: false })), K = Math.round(w * S), c = await crtez(r.svg, K, Math.round(K * ph / pw), o.pxmm);
    /* oznake otvora P1, V1 uz unutrašnju stranu zida */
    const mm = w / pw / o.pxmm, X = p => L + w / 2 + (p[0] - o.cx) * mm, Y = p => y + h / 2 + (p[1] - o.cy) * mm; const Pr = []; staviCrtez(d, c, L, y, w);
    if (q.uMj && x.brojevi !== false) for (const t of q.ot) { const O = t.x.o; if (!t.x.z || O.offsetMm == null || O.widthMm == null || O.offsetMm + O.widthMm > t.x.z.duzina) continue; const p = G.naZidu(t.x.z, O.offsetMm + O.widthMm / 2, 2.9 / mm), sw = d.sirina(t.zn, { v: 7.6, t: 700 }) + 2; Pr.push({ fix: 1, x: X(p), y: Y(p), nx: t.x.z.nx, ny: t.x.z.ny }); d.kutija(X(p) - sw / 2, Y(p) - 1.9, sw, 3.8, '#fff', TINTA, .25, .6); d.t(t.zn, X(p), Y(p) + 1, { v: 7.6, t: 700, a: 'c' }); }
    if (nam && x.brojevi !== false) {
      const R0 = max(1.75, min(2.35, 600 * mm * .3)), gore = e => /^(gornji|ogledalo)$/.test(e.tip), l = q.R.elementi.filter(e => e.id && q.broj[e.id]), ima = (e, f) => l.some(o2 => o2 !== e && f(o2) && o2.r.x0 < e.r.x1 - 5 && o2.r.x1 > e.r.x0 + 5 && o2.r.y0 < e.r.y1 - 5 && o2.r.y1 > e.r.y0 + 5), T2 = l.map(e => { const u = gore(e) ? (e.dub < 200 ? 2.9 / mm - e.dub / 2 : ima(e, z => !gore(z)) ? -60 : 0) : ima(e, gore) ? e.dub * .28 : 0; return { n: q.broj[e.id], x: X([e.cx + e.nx * u]), y: Y([0, e.cy + e.ny * u]), a: X([e.r.x0]) - R0 * .3, b: X([e.r.x1]) + R0 * .3, c: Y([0, e.r.y0]) - R0 * .3, d: Y([0, e.r.y1]) + R0 * .3 }; }); T2.push(...Pr);
      for (let k = 0; k < 40; k++) { let ima2 = false; for (let i = 0; i < T2.length; i++) for (let j = i + 1; j < T2.length; j++) { const a = T2[i], b = T2[j]; let dx = b.x - a.x, dy = b.y - a.y, s = Math.hypot(dx, dy), kol = R0 * 2 + (a.fix || b.fix ? .75 : .25); if (s >= kol || a.fix && b.fix) continue; if (a.fix || b.fix) { const o2 = a.fix ? a : b, z = a.fix ? 1 : -1; dx = dx * .5 + z * o2.nx * s; dy = dy * .5 + z * o2.ny * s; const h2 = Math.hypot(dx, dy); if (h2 > .01) { dx *= s / h2; dy *= s / h2; } } if (s < .01) { dx = 1; dy = 0; s = 1; } const p = kol + .05 - s, pa = a.fix ? 0 : b.fix ? p : p / 2, pb = p - pa; a.x -= dx / s * pa; a.y -= dy / s * pa; b.x += dx / s * pb; b.y += dy / s * pb; ima2 = true; } for (const q2 of T2) if (!q2.fix) { q2.x = max(q2.a, min(q2.b, q2.x)); q2.y = max(q2.c, min(q2.d, q2.y)); } if (!ima2) break; }
      for (const b of T2) if (!b.fix) { d.krug(b.x, b.y, R0, '#fff', BORDO, .4); d.t(b.n, b.x, b.y + R0 * .46, { v: (String(b.n).length > 2 ? 6.8 : 8.4) * R0 / 2.35, t: 700, c: BORDO, a: 'c' }); }
    }
    if (r.kratke.length) d.t(r.kratke.map(k => `(${k.n}) ${k.t}, ${k.k}`).join(' · '), L, y + h + 1, { v: 7.6, c: TIHO, w });
  }
  /* sve prostorije na jednom crtežu */
  const RUB_D = 62, visinaDoma = (dom, naj) => { const o = NA.dom.okvir(dom), a = o.x1 - o.x0, b = o.y1 - o.y0; return max(60, min(naj, SIR * ((900 - 2 * RUB_D) * b / a + 2 * RUB_D) / 900)); };
  async function tlocrtDoma(d, dom, sobe, y, w, h) {
    if (d.suho) return; const vis = Math.round(900 * h / w), br = {}; dom.sobe.forEach((s, i) => { br[s.id] = i + 1; });
    const r = NA.tlocrt.nacrtajDom(dom, { sirina: 900, visina: vis, rub: RUB_D, rubV: RUB_D, brojevi: br, stampa: true, fiksno: true, id: 'pd' }), K = Math.round(w * S); staviCrtez(d, await crtez(r.svg, K, Math.round(K * vis / 900), r.pxmm), L, y, w);
  }
  function sjever(d, x, y, ug) { const c = d.c, r = 5.4; c.save(); c.translate(x * S, y * S); c.rotate(ug * Math.PI / 180); c.beginPath(); c.arc(0, 0, r * S, 0, 7); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = TINTA; c.lineWidth = .25 * S; c.stroke(); c.beginPath(); c.moveTo(0, -r * .72 * S); c.lineTo(r * .38 * S, r * .5 * S); c.lineTo(0, r * .22 * S); c.lineTo(-r * .38 * S, r * .5 * S); c.closePath(); c.fillStyle = TINTA; c.fill(); c.restore(); const a = ug * Math.PI / 180; d.t('S', x + Math.sin(a) * (r + 2.4), y - Math.cos(a) * (r + 2.4) + 1.2, { v: 9, t: 700, a: 'c' }); }

  /* ---------- prva strana ---------- */
  async function naslovna(d, dom, sobe, inf) {
    await d.nova(); const kup = inf.kupac, jedna = sobe.length === 1, zb = Z.zbir(dom); d.y = 14;
    let x = L; x += d.t('Nova', x, d.y + 6, { v: 21, s: 1 }); x += d.t('Ambienta', x, d.y + 6, { v: 21, s: 1, c: BORDO }); d.krug(x + 1.4, d.y + 5.3, .9, BORDO); d.t(datum(inf.datum), D, d.y + 5.6, { v: 9.5, a: 'r' }); d.y += 11; d.linija(L, d.y, D, d.y, BORDO, .5); d.y += 5;
    if (inf.primjer) { d.kutija(D - 27, d.y + 1, 27, 7, '#fff', TINTA, .5); d.t('PRIMJER', D - 13.5, d.y + 5.9, { v: 10.5, t: 700, a: 'c' }); }
    let v = 38; const sn = SIR - (inf.primjer ? 32 : 0); while (v > 22 && d.sirina(inf.naziv, { v, s: 1 }) > sn) v -= 1; d.t(inf.naziv, L - .4, d.y + 12, { v, s: 1, w: sn }); d.y += 18;
    /* podaci o kupcu: upisano ili prazna crta za olovku */
    const po = [['Ime', kup.ime, 70], ['Telefon', kup.telefon, 52], ['Grad', kup.city, 60]]; x = L; po.forEach(([a, b, w]) => { d.t(a, x, d.y + 4, { v: 8, c: TIHO }); const o = d.sirina(a, { v: 8 }) + 2; if (b) d.t(b, x + o, d.y + 4, { v: 10.5, t: 600, w: w - o - 4 }); else d.linija(x + o, d.y + 4.6, x + w - 5, d.y + 4.6, TAMNA, .2); x += w; }); d.y += 9;
    const upoz = sobe.map(upozorenje).filter(Boolean), poc = sobe.filter(q => q.kval === 'pocetna' || q.kval === 'unknown' || !q.uMj); if (jedna) traka(d, upoz[0]); else if (poc.length) traka(d, [poc.length === sobe.length ? 'OVO NISU IZMJERENE MJERE PROSTORA' : `BEZ PRAVIH MJERA: ${poc.length} OD ${sobe.length} PROSTORIJA`, 'Prave mjere treba uzeti prije ponude i izrade. Kod svake prostorije piše kakve su mjere.']);
    /* donji dio strane se mjeri unaprijed, a slika dobije sve što ostane */
    const q0 = sobe[0], red = sobe.length > 14 ? 5.6 : sobe.length > 9 ? 6.6 : 7.8, dole = jedna ? 24 + (visinaIzgleda(q0.m) ? visinaIzgleda(q0.m) + 9 : 0) + 9 : 21 + 7 + red * min(sobe.length, 20) + 9, vs = max(70, DNO - d.y - dole - 3);
    if (!d.suho) { const s = ima3d() ? (jedna ? q0.uMj && slika3d('slikaSobe', q0.m, SIR, vs, { kote: true, kompas: q0.m.room.northDeg != null }) : ima3dDoma() && slika3d('slikaDoma', dom, SIR, vs, { kompas: dom.sobe.some(s => s.m.room.northDeg != null) })) : null; if (s) d.slika(s, L, d.y, SIR, vs); else if (jedna) await tlocrt(d, q0, d.y, SIR, vs, { brojevi: false }); else await tlocrtDoma(d, dom, sobe, d.y, SIR, vs); }
    d.y += vs + 3;
    if (jedna) {
      cinjenice(d, [['Prostor', mjereKratko(q0), kratkiKval(q0)], ['Površina', q0.k.povrsina != null ? G.m2(q0.k.povrsina) : 'nepoznato', Z.oblik(q0.m.room)], ['Visina plafona', q0.m.room.heightMm != null ? cm(q0.m.room.heightMm) + ' cm' : 'nije upisana', ''], ['Elemenata', String(q0.l.length), izvoriTekst(q0)]]);
      if (visinaIzgleda(q0.m)) { const r = rad(q0.m.modelId); d.y += 4; d.t('Izgled', L, d.y + 4, { v: 12, s: 1 }); if (r) d.t(`Polazni rad: ${r.naziv}`, D, d.y + 4, { v: 8.5, c: TIHO, a: 'r', w: 130 }); d.y += 7; izgledKutije(d, q0.m); }
    } else {
      cinjenice(d, [['Prostorija', String(sobe.length), dom.vrsta === 'posao' ? 'poslovni prostor' : ''], ['Ukupna površina', zb.povrsina ? G.m2(zb.povrsina) : 'nepoznato', zb.sve ? '' : 'bez prostorija s nepoznatim mjerama'], ['Elemenata', String(zb.elemenata), ''], ['Radi NovaAmbienta', String(zb.na), [zb.imam ? `već imam ${zb.imam}` : '', zb.posebno ? `kupujem drugdje ${zb.posebno}` : ''].filter(Boolean).join(', ')]]);
      const K = [[L + 8, 'Prostorija'], [92, 'Mjere'], [131, 'Površina'], [157, 'Elemenata']].concat(inf.kratki ? [] : [[D, 'Strana', 'r']]); K.forEach(k => d.t(k[1], k[0], d.y + 3, { v: 7.6, c: TIHO, a: k[2] })); d.y += 5;
      sobe.slice(0, 20).forEach((q, i) => { d.linija(L, d.y, D, d.y, LIN, .2); const y = d.y + red / 2 + 1.2, f = { v: red > 7 ? 10 : 9 }; d.broj(i + 1, L + 2.8, d.y + red / 2, red > 7 ? 2.5 : 2.1); d.t(q.naziv, L + 8, y, Object.assign({ t: 600, w: 68 }, f)); d.t(mjereKratko(q) + (q.kval === 'pocetna' ? ' *' : q.kval === 'approx' ? ' ≈' : ''), 92, y, f); d.t(q.k.povrsina != null ? G.m2(q.k.povrsina) : '', 131, y, f); d.t(q.l.length || 'nema', 157, y, f); d.t(inf.oznake['s' + i] || '', D, y, Object.assign({ t: 600, a: 'r' }, f)); d.veza(L, d.y, SIR, red, { str: inf.oznake['s' + i] }); d.y += red; }); d.linija(L, d.y, D, d.y, LIN, .2); if (sobe.length > 20) d.t(`i još: ${sobe.length - 20}, vidi tlocrt`, D, d.y + 3.4, { v: 7.6, c: TIHO, a: 'r' });
    }
    d.t(`${!jedna && sobe.some(q => q.kval === 'pocetna') ? '* početne mjere, nisu izmjerene. ' : ''}${inf.kratki ? 'Ovo je kratki plan. Detaljan, za salon, preuzima se na istom mjestu u planeru.' : 'Ponesite ovaj plan u salon, odštampan ili na telefonu. Broj uz element je isti na slici, na tlocrtu i u spisku.'}`, L, DNO - .6, { v: 8.4, c: TIHO, w: SIR });
  }

  /* ---------- prostorija: slika i tlocrt s istim brojevima ---------- */
  async function pregledSobe(d, q, i, vise, sl) {
    await d.nova(); d.oznake['s' + i] = d.br; d.nastavak = null; let x = L; if (vise) { d.broj(i + 1, L + 4.2, d.y + 5.6, 4.2); x += 11; } let vn = 26; while (vn > 15 && d.sirina(q.naziv, { v: vn, s: 1 }) > D - 62 - x) vn -= .5; d.t(q.naziv, x, d.y + 8, { v: vn, s: 1, w: D - 60 - x }); d.t(Z.mjere(q.m)[0], D, d.y + 4, { v: 9.5, t: 600, a: 'r', w: 74 }); d.t([q.k.povrsina != null ? G.m2(q.k.povrsina) : '', q.m.room.heightMm != null ? `visina plafona ${cm(q.m.room.heightMm)} cm` : 'visina plafona nije upisana'].filter(Boolean).join(' · '), D, d.y + 8.4, { v: 8.6, c: TIHO, a: 'r', w: 76 }); d.y += 12; d.linija(L, d.y, D, d.y, BORDO, .5); d.y += 4; traka(d, upozorenje(q));
    const dj = Z.dijeloviSobe(q.m.room); if (dj.length) { d.t(Z.oblik(q.m.room), L, d.y + 3, { v: 9, c: TIHO, w: SIR }); d.y += 6; }
    const tri = ima3d() && q.uMj, prazna = !q.l.length, sve = DNO - d.y - (prazna ? min(110, 9 + (q.ot.length ? 24 + q.ot.length * 12 : 0) + (q.kval !== 'measured' || q.m.room.heightMm == null ? 28 : 0)) : 0); let v3 = tri ? sve * .47 : 0;
    if (tri) { if (!d.suho) { const s = slika3d('slikaSobe', q.m, SIR, v3 - 2, { brojevi: q.broj, kompas: q.m.room.northDeg != null }); if (s) d.slika(s, L, d.y, SIR, v3 - 2); else { await tlocrt(d, q, d.y, SIR, sve - 6); d.y += sve; return; } await pauza(); } d.y += v3; d.linija(L, d.y, D, d.y, LIN, .2); d.y += 1.5; }
    const vt = sve - v3 - 7; await tlocrt(d, q, d.y, SIR, vt); d.y += vt + 1.5; d.t(`Tlocrt, mjere su u centimetrima.${q.l.some(e => NA.katalog.E[e.q.kat].gdje === 'gore') ? ' Isprekidano: na zidu, iznad.' : ''}${q.ot.length ? ' P prozor, V vrata, O prolaz.' : ''}${q.m.room.northDeg == null ? ' Sjever nije označen.' : ' S je sjever.'}`, L, d.y + 3, { v: 7.8, c: TIHO, w: SIR }); d.y += 5.5;
  }

  /* ---------- numerisani spisak ---------- */
  const KOL = { br: L, sl: L + 9, n: L + 34, mj: L + 77, gd: L + 103, rad: L + 135, bi: L + 158 };
  const GRUPE = { na: ['Radi NovaAmbienta', ''], imam: ['Već imam', 'NovaAmbienta ovo ne pravi. Upisano je da se mjere uklope.'], posebno: ['Kupujem drugdje', 'NovaAmbienta ovo ne prodaje. Upisano je da se mjere uklope.'] };
  async function spisak(d, q, vise, slicica) {
    const glava = () => { const y = d.y + 3.6; [[KOL.br, 'Br.'], [KOL.n, 'Element'], [KOL.mj, 'Š × D × V, cm'], [KOL.gd, 'Položaj'], [KOL.rad, 'Kao na radu'], [KOL.bi, 'Bilješka salona']].forEach(([x, t]) => d.t(t, x, y, { v: 7.6, c: TIHO, nevazno: 1 })); d.linija(L, d.y + 5.4, D, d.y + 5.4, TINTA, .35); d.y += 5.8; };
    let prva = true;
    for (const iz of ['na', 'imam', 'posebno']) {
      const l = q.l.filter(x => x.izvor === iz).sort((a, b) => a.br - b.br); if (!l.length) continue; d.ponovi = null; if (d.y + 45 > DNO) await d.nova(d.nastavak); else if (!prva) d.y += 5; prva = false;
      const g = GRUPE[iz]; d.kutija(L, d.y, SIR, 8, iz === 'na' ? BORDO : '#fff', iz === 'na' ? null : TINTA, .35); const bo = iz === 'na' ? '#fff' : TINTA; let x = L + 3; x += d.t(g[0], x, d.y + 5.5, { v: 11, t: 700, c: bo }); d.t(g[1], x + 4, d.y + 5.4, { v: 8.2, c: bo, w: D - 28 - x - 4 }); d.t(Z.brojEl(l.length), D - 3, d.y + 5.4, { v: 9, t: 600, c: bo, a: 'r' }); d.y += 9.5; glava(); d.ponovi = () => { d.t(g[0] + ', nastavak', L, d.y + 5, { v: 10.5, t: 700, c: iz === 'na' ? BORDO : TINTA }); d.linija(L, d.y + 7, D, d.y + 7, iz === 'na' ? BORDO : TINTA, .5); d.y += 8; glava(); };
      for (const e of l) {
        const f = { v: 8, l: 1.26 }, w = KOL.mj - KOL.n - 2, ti = d.prelom(e.n, w, { v: 10, t: 700, l: 1.2 }), op = e.izgled, or = op.reduce((a, t) => a.concat(d.prelom(t, w, f)), []), pr = (e.kup ? d.prelom('Posebno se kupuje: ' + malo(e.kup), w, { v: 7.8, t: 600 }) : []).concat(e.pb.length ? d.prelom('Provjeriti: ' + e.pb.join(' '), w, { v: 7.8, t: 600 }) : []), mj = [cm(e.q.w), cm(e.q.d), cm(e.q.h)].join(' × '), gd = e.gdje.reduce((a, t, i) => { const s = { v: i ? 8.2 : 9.4, t: i ? 400 : 600 }; return a.concat(d.prelom(t, KOL.rad - KOL.gd - 1.5, s).map(r => [r, s])); }, []), h = max(20.5, 5.4 + gd.length * 3.9, 3 + ti.length * 4.3 + or.length * 3.6 + pr.length * 3.7 + 2);
        await d.mjesto(h); const y = d.y; d.broj(e.br, L + 3.6, y + 6, 3.3); await slicica(d, q.m, e.q, KOL.sl, y + 1, 23, h - 2);
        let Y = y + 1.8; ti.forEach(t => { d.t(t, KOL.n, Y + 3.6, { v: 10, t: 700 }); Y += 4.3; }); or.forEach(t => { d.t(t, KOL.n, Y + 3, { v: 8, c: TIHO }); Y += 3.6; }); pr.forEach(t => { d.t(t, KOL.n, Y + 3.2, { v: 7.8, t: 600 }); Y += 3.7; });
        const u = d.sirina(mj, { v: 9.4, t: 700 }) > KOL.gd - KOL.mj - 2; if (u) { d.t(`${cm(e.q.w)} × ${cm(e.q.d)}`, KOL.mj, y + 5.4, { v: 9.4, t: 700 }); d.t(`× ${cm(e.q.h)}`, KOL.mj, y + 9.4, { v: 9.4, t: 700 }); } else d.t(mj, KOL.mj, y + 5.4, { v: 9.4, t: 700 });
        gd.forEach(([t, s], i) => d.t(t, KOL.gd, y + 5.4 + i * 3.9, s));
        const r = iz === 'na' && e.rad && rad(e.rad.id); if (r) { const im = d.suho ? null : await ucitajFoto(r.mala); if (im) { d.slika(im, KOL.rad, y + 1.6, 20, 11, true); d.p(r.naziv, KOL.rad, y + 13, 21, { v: 6.4, l: 1.16, redova: 2, c: TIHO }); } else d.p(r.naziv, KOL.rad, y + 2.2, 21, { v: 7.4, l: 1.2, redova: 4 }); } else d.t('–', KOL.rad, y + 5.4, { v: 9, c: TIHO, nevazno: 1 });
        d.kutija(KOL.bi, y + 2, 4.6, 4.6, null, TINTA, .3); d.linija(KOL.bi + 6.5, y + 6.6, D, y + 6.6, TAMNA, .15, [.5, .7]); for (let a = y + 12.4; a < y + h - 1; a += 5.8) d.linija(KOL.bi, a, D, a, TAMNA, .15, [.5, .7]);
        d.y += h; d.linija(L, d.y, D, d.y, LIN, .2);
      }
    }
    d.ponovi = null; d.y += 3;
  }

  /* ---------- vrata i prozori ---------- */
  async function otvori(d, q) {
    if (!q.ot.length) return; const K = [L, L + 12, L + 62, L + 92, L + 118, L + 150]; d.ponovi = null; const vt = 17 + q.ot.length * 13; if (d.y + (vt < 130 ? vt : 32) > DNO) await d.nova(d.nastavak); d.y += 2; podnaslov(d, 'Vrata i prozori', brojOtvora(q));
    const gl = () => { ['Oznaka', 'Vrsta', 'Boja', 'Š × V, cm', 'Položaj', 'Napomena'].forEach((t, i) => d.t(t, K[i], d.y + 3.2, { v: 7.6, c: TIHO, nevazno: 1 })); d.linija(L, d.y + 5, D, d.y + 5, TINTA, .35); d.y += 5.4; }; gl(); d.ponovi = gl;
    for (const { x, zn, zaj } of q.ot) {
      const o = x.o, st = Z.stilOtvora(o), bo = o.type === 'passage' ? null : Z.bojaOtvora(o), vr = { window: 'Prozor', door: 'Vrata', passage: 'Prolaz' }[o.type], n = st ? (new RegExp('^' + vr.slice(0, 4), 'i').test(st.n) || /vrata|prozor|prolaz|luk/i.test(st.n) ? st.n : `${vr}, ${malo(st.n)}`) : vr + (o.sliding ? ', klizna' : ''), nap = [];
      if (o.type === 'window' && o.sillMm != null) nap.push(`od poda ${cm(o.sillMm)} cm`); if (o.type === 'door' && !(o.sliding || /kliz/.test(o.stil || ''))) nap.push(o.swing ? `otvaraju se ${o.swing === 'in' ? 'u prostoriju' : 'iz prostorije'}` : 'smjer otvaranja za provjeru', ...(o.hinge ? [`šarke ${o.hinge === 'start' ? 'lijevo' : 'desno'}, gledano iznutra`] : [])); const su = M.susjed(q.m, o); if (zaj) nap.push(`zajednič${o.type === 'door' ? 'ka' : 'ki'} s: ${zaj}`); else if (su) nap.push(`${o.type === 'window' ? 'gleda prema' : 'vodi u'}: ${su}`); if (o.positionNote) nap.push(o.positionNote); if (o.note) nap.push(o.note); if (x.status === 'provjera' || x.status === 'bezzida') nap.push('provjeriti položaj'); if (o.siteCheck) nap.push('provjeriti na mjerenju');
      const l = d.prelom(nap.join(', '), D - K[5], { v: 8 }), h = max(x.z ? 11.5 : 9.5, 3 + l.length * 3.7 + 1.5); await d.mjesto(h); const y = d.y; d.kutija(L, y + 2, 8.5, 5.2, '#fff', TINTA, .3, .7); d.t(zn, L + 4.25, y + 5.8, { v: 9, t: 700, a: 'c' }); d.t(n, K[1], y + 5.7, { v: 9.4, t: 600, w: 48 });
      if (bo) { d.kutija(K[2], y + 2.4, 4.4, 4.4, bo.b, TAMNA, .2, .6); d.t(bo.n, K[2] + 6, y + 5.7, { v: 8.8, w: 23 }); } else d.t(o.type === 'passage' ? '–' : 'nije upisana', K[2], y + 5.7, { v: 8.4, c: TIHO }); d.t(`${o.widthMm != null ? cm(o.widthMm) : '?'} × ${o.heightMm != null ? cm(o.heightMm) : '?'}`, K[3], y + 5.7, { v: 9.4, t: 700 });
      d.t(x.z ? x.z.ime : 'zid nije izabran', K[4], y + 5.7, { v: 8.6, t: x.z ? 600 : 400, w: 31 }); if (x.z) d.t(o.offsetMm != null ? `${cm(o.offsetMm)} cm ${G.smjerOd(x.z)}` : 'odmak nije mjeren', K[4], y + 9.4, { v: 8.2, c: o.offsetMm != null ? TINTA : TIHO, w: 31 }); l.forEach((t, i) => d.t(t, K[5], y + 5.5 + i * 3.7, { v: 8 })); d.y += h; d.linija(L, d.y, D, d.y, LIN, .2);
    }
    d.ponovi = null; d.y += 3;
  }

  /* ---------- napomene, želje i provjere ---------- */
  async function biljeske(d, q) {
    const m = q.m, zel = [], pro = []; if (m.room.description) zel.push(`Opis prostora: ${m.room.description}`); zel.push(...Z.ideje(m, null)); if (m.brief.installations) zel.push(`Instalacije i prepreke: ${m.brief.installations}`); if (m.servicePreferences.length) zel.push(`Za dogovor: ${m.servicePreferences.join(', ')}`); if (m.brief.timing) zel.push(`Željeni termin: ${m.brief.timing}`); if (m.brief.note) zel.push(`Napomena: ${m.brief.note}`);
    for (const a of m.adjacencies) if (a.wallId && !a.openingId) { const z = q.k.zidovi.find(y => y.id === a.wallId); if (z) zel.push(`${z.ime}, s druge strane: ${a.label}`); }
    if (m.room.helpMeasuring) pro.push('Kupac želi pomoć oko mjerenja.'); if (q.kval !== 'measured') pro.push('Izmjeriti prostor.'); if (m.room.heightMm == null) pro.push('Izmjeriti visinu plafona.'); for (const { x, zn } of q.ot) for (const p of x.poruke) if (p.v !== 'napomena' || /provjer/i.test(p.t)) pro.push(`${zn}: ${p.t}${p.d ? ' ' + p.d : ''}`); q.l.forEach(e => e.pb.forEach(t => pro.push(`Broj ${e.br}, ${malo(e.n)}: ${t}`))); if (q.R) q.R.neStaje.forEach(t => pro.push(t)); if (q.l.some(e => /sudoper|umivaonik|wc|kada|tus|masina|susilica|perilica/.test(e.q.kat))) pro.push('Mjesto dovoda vode i odvoda.'); if (q.l.some(e => /ploca|plocal|sporet|otokploca|stubpec/.test(e.q.kat))) pro.push('Mjesto priključka za ploču i pećnicu.');
    const lista = async (nasl, l, kv) => { if (!l.length) return; d.ponovi = null; if (d.y + 22 > DNO) await d.nova(d.nastavak); d.y += 2; podnaslov(d, nasl); for (const t of [...new Set(l)]) { const r = d.prelom(t, SIR - 8, { v: 9.4 }); await d.mjesto(r.length * 4.5 + 1.6); if (kv) d.kutija(L, d.y + .7, 3.6, 3.6, null, TINTA, .3); else d.linija(L + .6, d.y + 2.4, L + 3, d.y + 2.4, BORDO, .5); r.forEach((s, i) => d.t(s, L + 6.5, d.y + 3.6 + i * 4.5, { v: 9.4 })); d.y += r.length * 4.5 + 1.6; } d.y += 2; };
    await lista('Želje i napomene', zel); await lista('Šta treba provjeriti', pro, true);
    const ref = m.referenceIds.map(rad).filter(Boolean); if (ref.length) { d.ponovi = null; if (d.y + 50 > DNO) await d.nova(d.nastavak); d.y += 2; podnaslov(d, 'Radovi koji se kupcu sviđaju'); const w = (SIR - 10) / 3; for (let i = 0; i < ref.length; i++) { const r = ref[i], X = L + i * (w + 5), im = d.suho ? null : await ucitajFoto(r.mala); if (im) d.slika(im, X, d.y, w, 27, true); else d.kutija(X, d.y, w, 27, SVIJ); d.p(r.naziv, X, d.y + 28, w, { v: 8.4, t: 600, redova: 2, l: 1.2 }); if (m.referenceNotes[r.id]) d.p('Sviđa se: ' + m.referenceNotes[r.id], X, d.y + 35.4, w, { v: 7.8, c: TIHO, redova: 2, l: 1.2 }); } d.y += 43; }
  }
  /* prazni redovi za razgovor u salonu, samo ako na zadnjoj strani ima mjesta */
  function zaOlovku(d) { if (DNO - d.y < 34) return; d.y += 3; podnaslov(d, 'Bilješke iz razgovora'); for (let y = d.y + 7; y < min(DNO - 2, d.y + 72); y += 8) d.linija(L, y, D, y, TAMNA, .15, [.5, .7]); }

  /* koliko čega ima u svim prostorijama zajedno */
  async function zbirno(d, sobe, nasl, uzmi) {
    const g = new Map(); sobe.forEach((q, i) => q.l.forEach(e => { const n = uzmi(e); if (!n) return; const x = g.get(n) || { n, kom: 0, s: new Set() }; x.kom++; x.s.add(i + 1); g.set(n, x); })); const l = [...g.values()].sort((a, b) => b.kom - a.kom || a.n.localeCompare(b.n)); if (!l.length) return; const red = 5.4, w = (SIR - 8) / 2;
    d.ponovi = null; await d.mjesto(32); d.y += 2; podnaslov(d, nasl, Z.brojEl(l.reduce((s, x) => s + x.kom, 0))); d.linija(L, d.y, D, d.y, TINTA, .35); let i = 0;
    while (i < l.length) { const st = min(Math.ceil((l.length - i) / 2), max(1, Math.floor((DNO - d.y - 2) / red))), dio = l.slice(i, i + st * 2); dio.forEach((x, j) => { const X = L + (j >= st ? w + 8 : 0), y = d.y + (j % st) * red; d.t(`${x.kom} ×`, X + 8, y + 3.9, { v: 9, t: 700, a: 'r' }); d.t(x.n, X + 10.5, y + 3.9, { v: 9, w: w - 34 }); const p = [...x.s].join(', '); if (sobe.length > 1) d.t(`${x.s.size > 1 ? 'prostorije' : 'prostorija'} ${p}`, X + w, y + 3.9, { v: 7.8, c: TIHO, a: 'r', w: 25 }); d.linija(X, y + red, X + w, y + red, LIN, .2); }); i += st * 2; d.y += st * red; if (i < l.length) await d.nova(d.nastavak); } d.y += 3;
  }

  async function napomene(d, dom, nasl) {
    const n = (dom.brief && dom.brief.note || '').trim(), t = (dom.brief && dom.brief.timing || '').trim(), l = [t ? `Željeni termin: ${t}` : '', n].filter(Boolean); if (!l.length) return;
    d.ponovi = null; await d.mjesto(24); d.y += 2; podnaslov(d, nasl); for (const s of l) for (const r of d.prelom(s, SIR, { v: 9.4 })) { await d.mjesto(5); d.t(r, L, d.y + 3.6, { v: 9.4 }); d.y += 4.5; }
  }

  /* ---------- kratki plan za kupca: prva strana, pa tlocrt i popis ---------- */
  const uImam = e => e.izvor === 'imam' && e.n;
  async function slozi2(d, dom, sobe, inf) {
    await naslovna(d, dom, sobe, inf); const jedna = sobe.length === 1, vrsta = f => new Set(sobe.reduce((a, q) => a.concat(q.l.map(f).filter(Boolean)), [])).size, vis = f => { const n = vrsta(f); return n ? 13 + 5.4 * Math.ceil(n / 2) : 0; };
    d.ponovi = null; d.nastavak = 'Popis, nastavak'; await d.nova(); d.t(jedna ? 'Tlocrt i popis' : 'Cijeli plan i popis', L, d.y + 8, { v: 26, s: 1 }); d.t(jedna ? 'Mjere su u centimetrima.' : 'Brojevi na crtežu su redni brojevi prostorija.', D, d.y + 8, { v: 8.6, c: TIHO, a: 'r' }); d.y += 12; d.linija(L, d.y, D, d.y, BORDO, .5); d.y += 4;
    const h = min(165, max(92, DNO - d.y - 6 - vis(uNA) - vis(uImam) - vis(uPos))), hh = jedna ? h : visinaDoma(dom, h); if (jedna) await tlocrt(d, sobe[0], d.y, SIR, hh, { brojevi: false }); else await tlocrtDoma(d, dom, sobe, d.y, SIR, hh); d.y += hh + 3;
    await zbirno(d, sobe, 'Radi NovaAmbienta', uNA); await zbirno(d, sobe, 'Već imam', uImam); await zbirno(d, sobe, 'Posebno se kupuje', uPos); await napomene(d, dom, 'Napomene'); await d.zatvori();
  }

  const uNA = e => e.izvor === 'na' && e.n, uPos = e => e.izvor === 'posebno' ? e.n : e.kup;
  async function slozi(d, dom, sobe, inf) {
    await naslovna(d, dom, sobe, inf); const vise = sobe.length > 1, sl = inf.slicice;
    if (vise) {
      d.ponovi = null; d.nastavak = 'Cijeli plan, nastavak'; await d.nova(); d.t('Cijeli plan', L, d.y + 8, { v: 26, s: 1 }); if (ima3dDoma()) d.t('Brojevi na crtežu su redni brojevi prostorija.', D, d.y + 8, { v: 8.6, c: TIHO, a: 'r' }); d.y += 12; d.linija(L, d.y, D, d.y, BORDO, .5); d.y += 4;
      if (ima3dDoma()) { const vrsta = f => Math.ceil(new Set(sobe.reduce((a, q) => a.concat(q.l.map(f).filter(Boolean)), [])).size / 2), h = visinaDoma(dom, min(165, max(80, DNO - d.y - 42 - 5.4 * (vrsta(uNA) + vrsta(uPos))))); await tlocrtDoma(d, dom, sobe, d.y, SIR, h); d.y += h + 3; }
      await zbirno(d, sobe, 'Radi NovaAmbienta, ukupno', uNA); await zbirno(d, sobe, 'Posebno se kupuje, ukupno', uPos); await napomene(d, dom, 'Napomene za cijeli plan');
    }
    const k = Z.kupac(dom); let i = 0;
    for (const q of sobe) {
      await pregledSobe(d, q, i, vise); d.nastavak = `${vise ? i + 1 + '. ' : ''}${q.naziv}, spisak`;
      if (q.l.length) { await d.nova(d.nastavak); const r = rad(q.m.modelId), vi = visinaIzgleda(q.m); if (vi && vise) { d.t('Izgled', L, d.y + 4, { v: 12, s: 1 }); if (r) d.t(`Polazni rad: ${r.naziv}`, D, d.y + 4, { v: 8.5, c: TIHO, a: 'r', w: 130 }); d.y += 7; izgledKutije(d, q.m); d.y += 2; } await spisak(d, q, vise, sl); }
      else { d.t('U ovoj prostoriji još nema elemenata.', L, d.y + 4, { v: 10, t: 600 }); d.y += 7; }
      d.nastavak = `${vise ? i + 1 + '. ' : ''}${q.naziv}, nastavak`; await otvori(d, q); await biljeske(d, q); i++;
    }
    zaOlovku(d); await d.zatvori();
  }

  /* ---------- PDF omotač: slika strane i preko nje nevidljiv tekst za pretragu ---------- */
  function omotaj(strane, inf) {
    const enc = new TextEncoder(), dij = [], poz = []; let duz = 0; const dod = x => { const b = typeof x === 'string' ? enc.encode(x) : x; dij.push(b); duz += b.size != null ? b.size : b.length; }, obj = (n, f) => { poz[n] = duz; dod(`${n} 0 obj\n`); f(); dod('\nendobj\n'); };
    const hex = s => '<FEFF' + [...Array(s.length)].map((_, i) => s.charCodeAt(i).toString(16).padStart(4, '0')).join('').toUpperCase() + '>', b2 = v => (Math.round(v * 100) / 100).toString(), h2 = v => v.toString(16).padStart(2, '0').toUpperCase();
    /* jedan bajt po slovu: osnovna slova na svom mjestu, naša i ostala redom od 128 */
    const kod = new Map(), sl = []; for (let i = 32; i < 127; i++) { kod.set(String.fromCharCode(i), i); sl.push(i); } let sljed = 128; for (const s of strane) for (const t of s.tx) for (const z of t.t) if (!kod.has(z)) { if (sljed > 255 || z.length > 1) kod.set(z, 63); else kod.set(z, sljed++); }
    const mc = document.createElement('canvas').getContext('2d'); mc.font = '400 100px ' + SANS; const sir = Array(256).fill(500); for (const [z, i] of kod) if (i !== 63 || z === '?') sir[i] = Math.round(mc.measureText(z).width * 10);
    const n = strane.length, FONT = 3, CMAP = 4, OPIS = 5, INFO = 6, P0 = 7, U = P0 + n * 4, w2 = W / PT, h2pt = H / PT;
    dod('%PDF-1.4\n%'); dod(new Uint8Array([226, 227, 207, 211])); dod('\n');
    obj(1, () => dod('<</Type/Catalog/Pages 2 0 R/Lang(bs)/ViewerPreferences<</DisplayDocTitle true/PrintScaling/None>>>>')); obj(2, () => dod(`<</Type/Pages/Count ${n}/Kids[${strane.map((_, i) => `${P0 + i * 4} 0 R`).join(' ')}]>>`));
    const raz = [...kod].filter(q => q[1] >= 128).sort((a, b) => a[1] - b[1]), im = z => 'uni' + z.charCodeAt(0).toString(16).padStart(4, '0').toUpperCase();
    obj(FONT, () => dod(`<</Type/Font/Subtype/Type1/BaseFont/Helvetica/FirstChar 0/LastChar 255/Widths[${sir.join(' ')}]/FontDescriptor ${OPIS} 0 R/ToUnicode ${CMAP} 0 R/Encoding<</Type/Encoding/BaseEncoding/WinAnsiEncoding${raz.length ? `/Differences[128${raz.map(q => '/' + im(q[0])).join('')}]` : ''}>>>>`));
    const uni = [...kod].filter(q => q[1] !== 63 || q[0] === '?').sort((a, b) => a[1] - b[1]), dio = []; for (let i = 0; i < uni.length; i += 90) { const g = uni.slice(i, i + 90); dio.push(`${g.length} beginbfchar\n${g.map(q => `<${h2(q[1])}> <${q[0].charCodeAt(0).toString(16).padStart(4, '0').toUpperCase()}>`).join('\n')}\nendbfchar`); }
    const cmap = `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo <</Registry (Adobe) /Ordering (UCS) /Supplement 0>> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<00> <FF>\nendcodespacerange\n${dio.join('\n')}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`;
    obj(CMAP, () => dod(`<</Length ${cmap.length}>>\nstream\n${cmap}\nendstream`)); obj(OPIS, () => dod('<</Type/FontDescriptor/FontName/Helvetica/Flags 32/FontBBox[-166 -225 1000 931]/ItalicAngle 0/Ascent 718/Descent -207/CapHeight 718/StemV 88>>'));
    const dt = inf.datum, dv = v => String(v).padStart(2, '0'); obj(INFO, () => dod(`<</Title${hex(`${inf.naziv}, NovaAmbienta`)}/Author${hex('NovaAmbienta')}/Subject${hex(Z.NAPOMENA)}${inf.plan ? NA.prenos.uPdf(inf.plan) : ''}/CreationDate(D:${dt.getFullYear()}${dv(dt.getMonth() + 1)}${dv(dt.getDate())}${dv(dt.getHours())}${dv(dt.getMinutes())}${dv(dt.getSeconds())})>>`));
    strane.forEach((s, i) => {
      const a = P0 + i * 4, vz = s.vz.filter(v => v.url || v.str);
      obj(a, () => dod(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${b2(w2)} ${b2(h2pt)}]/Resources<</XObject<</S ${a + 2} 0 R>>/Font<</F ${FONT} 0 R>>>>/Contents ${a + 1} 0 R/Annots ${a + 3} 0 R>>`));
      let t = `q ${b2(w2)} 0 0 ${b2(h2pt)} 0 0 cm /S Do Q\n`; if (s.tx.length) { t += 'BT 3 Tr\n'; for (const x of s.tx) { let nat = 0, hx = ''; for (const z of x.t) { const k = kod.get(z) || 63; nat += sir[k]; hx += h2(k); } nat = nat / 1000 * x.v; if (!nat) continue; const c = Math.cos(x.u || 0), si = -Math.sin(x.u || 0); t += `/F ${b2(x.v)} Tf ${b2(x.w / PT / nat * 100)} Tz ${c.toFixed(4)} ${si.toFixed(4)} ${(-si).toFixed(4)} ${c.toFixed(4)} ${b2(x.x / PT)} ${b2((H - x.y) / PT)} Tm <${hx}> Tj\n`; } t += 'ET'; }
      obj(a + 1, () => dod(`<</Length ${t.length}>>\nstream\n${t}\nendstream`)); obj(a + 2, () => { dod(`<</Type/XObject/Subtype/Image/Width ${s.w}/Height ${s.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${s.blob.size}>>\nstream\n`); dod(s.blob); dod('\nendstream'); });
      obj(a + 3, () => dod(`[${vz.map(v => `<</Type/Annot/Subtype/Link/Border[0 0 0]/Rect[${b2(v.x / PT)} ${b2((H - v.y - v.h) / PT)} ${b2((v.x + v.w) / PT)} ${b2((H - v.y) / PT)}]${v.url ? `/A<</S/URI/URI(${v.url})>>` : `/Dest[${P0 + (v.str - 1) * 4} 0 R/Fit]`}>>`).join('')}]`));
    });
    const xr = duz; dod(`xref\n0 ${U}\n0000000000 65535 f \n${Array.from({ length: U - 1 }, (_, i) => String(poz[i + 1]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${U}/Root 1 0 R/Info ${INFO} 0 R>>\nstartxref\n${xr}\n%%EOF`);
    return new Blob(dij, { type: 'application/pdf' });
  }

  /* ---------- javno ---------- */
  const bezKvacica = t => String(t).toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  const imeFajla = (naziv, d) => `NovaAmbienta-${bezKvacica(naziv) || 'plan'}-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.pdf`;
  async function fontovi() { if (!document.fonts || !document.fonts.load) return; const t = 'AaČčĆćŽžŠšĐđ²×'; await Promise.race([Promise.all(['400', '500', '600', '700'].map(w => document.fonts.load(`${w} 20px "Instrument Sans"`, t)).concat(document.fonts.load('400 20px "Instrument Serif"', t))).then(() => document.fonts.ready), pauza(5000)]).catch(() => 0); }
  let tece = null; const zadnji = {}; /* po jedan gotov PDF svake vrste */
  const otisak = x => JSON.stringify([x.naziv, x.vrsta, x.brief, x.sobe.map(s => [s.x, s.y, Object.assign({}, s.m, { step: 0, updatedAt: 0 })])]) + ima3d();
  /* o.napredak(i, n) poslije svake strane; o.pregled = širina sličica strana u rezultatu (0 bez njih) */
  function napravi(ulaz, o) {
    o = o || {}; const dom = Z.kakoDom(ulaz), vr = o.kratki ? 'k' : 'd', kl = vr + otisak(dom), z = zadnji[vr], sloziSve = o.kratki ? slozi2 : slozi; if (z && z.kl === kl && z.dan === new Date().toDateString()) { if (o.napredak) o.napredak(z.r.broj, z.r.broj); return Promise.resolve(z.r); }
    if (tece && tece.kl === kl) { if (o.napredak) tece.slusa.push(o.napredak); return tece.p; } const posao = { kl, slusa: o.napredak ? [o.napredak] : [] };
    posao.p = (async () => {
      const cek = tece; if (cek) await cek.p.catch(() => 0); tece = posao; await pauza(20); await fontovi(); const kop = M.kopija(dom); kop.sobe.forEach(s => { s.m = Object.assign(M.prazan(), s.m); }); const imena = Z.imenaSoba(kop), sobe = zajednicki(kop.sobe.map((s, i) => pripremi(s.m, imena[i]))), inf = { naziv: Z.nazivDoma(kop), datum: new Date(), kupac: Z.kupac(kop), primjer: kop.sobe.some(s => s.m.sample), oznake: {}, slicice: Slicice(), kratki: !!o.kratki, plan: NA.prenos ? await NA.prenos.upakuj(kop).catch(() => '') : '' };
      /* prvi prolaz samo mjeri: tako se unaprijed zna broj strana i strana svake prostorije */
      const p1 = Slog({ suho: true }); await sloziSve(p1, kop, sobe, inf); const ukupno = p1.br; inf.oznake = p1.oznake; p1.kraj();
      const d = Slog({ ukupno, naziv: inf.naziv, pregled: o.pregled == null ? 420 : o.pregled, napredak: (i, n) => posao.slusa.forEach(f => { try { f(i, n); } catch (e) { console.warn(e); } }) }); try { await sloziSve(d, kop, sobe, inf); } finally { d.kraj(); }
      const r = { blob: omotaj(d.strane, inf), ime: imeFajla(inf.naziv, inf.datum).replace(/\.pdf$/, inf.kratki ? '.pdf' : '-za-salon.pdf'), strane: d.strane.map(s => s.pregled).filter(Boolean), slike: d.strane.map(s => s.blob), broj: ukupno, naziv: inf.naziv }; zadnji[vr] = { kl, r, dan: new Date().toDateString() }; return r;
    })(); if (!tece) tece = posao; const kraj = () => { if (tece === posao) tece = null; }; posao.p.then(kraj, kraj); return posao.p;
  }
  function snimi(r) { const a = document.createElement('a'), u = URL.createObjectURL(r.blob); a.href = u; a.download = r.ime; a.style.display = 'none'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
  async function preuzmi(dom, o) { const r = await napravi(dom, o); snimi(r); return r; }

  /* štampaju se iste strane; ostatak stranice je tada sakriven */
  async function stampaj(dom, o) {
    const r = await napravi(dom, o); let k = document.getElementById('pdf-stampa'); if (k) k.remove(); k = document.createElement('div'); k.id = 'pdf-stampa'; k.setAttribute('aria-hidden', 'true');
    const st = document.createElement('style'), a = 'html.pdf-stampa body>#pdf-stampa#pdf-stampa'; st.textContent = `#pdf-stampa{display:none}@media print{@page{size:A4;margin:0}html.pdf-stampa,html.pdf-stampa body{margin:0!important;padding:0!important;background:#fff!important;height:auto!important;overflow:visible!important}html.pdf-stampa body>*:not(#pdf-stampa):not(#pdf-stampa){display:none!important}${a}{display:block!important}${a} div{height:calc(100vh - 1px);overflow:hidden;break-after:page;page-break-after:always;break-inside:avoid}${a} div:last-child{break-after:auto;page-break-after:auto}${a} img{display:block;width:100%;height:100%;object-fit:contain}}`;
    const adr = r.slike.map(b => URL.createObjectURL(b)); k.append(st); const sl = adr.map(u => { const d = document.createElement('div'), im = new Image(); im.alt = ''; im.src = u; d.append(im); k.append(d); return im; }); document.body.append(k); await Promise.race([Promise.all(sl.map(i => i.decode ? i.decode().catch(() => 0) : 0)), pauza(8000)]);
    const t = document.title, html = document.documentElement; let cisto = false; const kraj = () => { if (cisto) return; cisto = true; html.classList.remove('pdf-stampa'); document.title = t; k.remove(); adr.forEach(u => URL.revokeObjectURL(u)); }; html.classList.add('pdf-stampa'); document.title = r.ime.replace(/\.pdf$/, '');
    /* na telefonu se afterprint javi dok pregled još traje, pa se slike sklone tek kad se korisnik vrati stranici */
    addEventListener('afterprint', () => setTimeout(() => { if (matchMedia('(hover:hover)').matches) kraj(); else addEventListener('pointerdown', kraj, { once: true }); }, 500), { once: true }); root.print(); return r;
  }

  /* telefon: sistemsko dijeljenje s prilogom. Inače: preuzimanje i e-mail nacrt. */
  const mozeDijeliti = f => { try { return !!(navigator.canShare && navigator.share && navigator.canShare({ files: [f] })); } catch (e) { return false; } };
  async function podijeli(dom, o) {
    o = o || {}; const r = await napravi(dom, o), dm = Z.kakoDom(dom); let f = null; try { f = new File([r.blob], r.ime, { type: 'application/pdf' }); } catch (e) { /* stari preglednik */ }
    if (f && mozeDijeliti(f)) {
      const posalji = async () => { try { await navigator.share({ files: [f], title: Z.predmet(dm), text: `${Z.predmet(dm)}\n${Z.KONTAKT.posta}` }); return { nacin: 'podijeljeno', r }; } catch (e) { if (e && e.name === 'AbortError') return { nacin: 'otkazano', r }; throw e; } };
      try { return await posalji(); } catch (e) { /* dok se PDF pravio istekao je dodir, pa preglednik traži još jedan */ if (e && e.name === 'NotAllowedError') return (o.naSpremno || pitaj)(posalji, r); }
    }
    snimi(r); const ml = Z.mailtoDoma(dm, { prilog: r.ime }); if (NA.poruka) NA.poruka(`PDF je preuzet. U e-mail koji se otvara priložite: ${r.ime}`); await pauza(700); const a = document.createElement('a'); a.href = ml.url; a.style.display = 'none'; document.body.append(a); a.click(); a.remove(); return { nacin: 'preuzeto', r, mailto: ml.url };
  }
  function pitaj(posalji, r) {
    return new Promise(da => {
      const p = document.createElement('dialog'); p.setAttribute('aria-label', 'PDF je spreman'); p.style.cssText = 'margin:auto;max-width:min(360px,calc(100vw - 40px));padding:24px;border:0;border-radius:12px;background:#fdfaf4;color:#25221e;box-shadow:0 20px 60px rgba(37,34,30,.35)'; p.innerHTML = '<h3 style="margin:0 0 8px">PDF je spreman</h3><p style="margin:0 0 18px">Izaberite e-mail ili drugu aplikaciju. PDF je već priložen.</p><div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" class="dugme" data-d="1">Pošalji PDF</button><button type="button" class="dugme okvir" data-d="0">Zatvori</button></div>';
      let gotovo = false; const kraj = x => { if (gotovo) return; gotovo = true; if (p.open) p.close(); p.remove(); da(x); }; p.addEventListener('close', () => kraj({ nacin: 'otkazano', r })); p.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.d === '0') return kraj({ nacin: 'otkazano', r }); try { kraj(await posalji()); } catch (g) { snimi(r); kraj({ nacin: 'preuzeto', r }); } }); document.body.append(p); if (p.showModal) p.showModal(); else p.setAttribute('open', '');
    });
  }
  NA.pdf = { napravi, preuzmi, stampaj, podijeli, imeFajla, mozeDijeliti: () => { try { return mozeDijeliti(new File([new Uint8Array(4)], 'plan.pdf', { type: 'application/pdf' })); } catch (e) { return false; } }, ima3d };
})(window);
