/* Geometrija prostorije. Čiste funkcije, sve mjere su cijeli milimetri.
   Ishodište je gore lijevo, x raste desno, y dolje. Zidovi idu u smjeru kazaljke na satu. */
(function (root) {
  'use strict';
  const NA = root.NA = root.NA || {};
  const RASPON = {
    soba: [800, 20000], izrez: [100, 19000], visina: [1800, 6000],
    otvor: [200, 12000], odmak: [0, 20000], visinaOtvora: [200, 6000], parapet: [0, 4000], otok: [400, 5000]
  };

  /* Unos je u centimetrima. Prazno znači nepoznato. */
  function procitaj(tekst, raspon) {
    const t = String(tekst == null ? '' : tekst).trim().toLowerCase().replace(/\u00a0/g, ' ');
    if (!t) return { mm: null, greska: '' };
    const m = /^([+-]?)(\d+(?:[.,]\d+)?|[.,]\d+)\s*(mm|cm|m)?$/.exec(t);
    if (!m) return { mm: null, greska: 'Upišite broj u centimetrima, npr. 320 ili 320,5.' };
    const mm = Math.round(parseFloat(m[2].replace(',', '.')) * ({ mm: 1, cm: 10, m: 1000 }[m[3] || 'cm']));
    if (m[1] === '-') return { mm: null, greska: 'Mjera ne može biti negativna.' };
    if (raspon) {
      if (mm === 0 && raspon[0] > 0) return { mm: null, greska: 'Mjera mora biti veća od nule. Ako je ne znate, ostavite prazno.' };
      if (mm < raspon[0] || mm > raspon[1]) return { mm: null, greska: `Ovo polje prima od ${cm(raspon[0])} do ${cm(raspon[1])} cm.` };
    }
    return { mm, greska: '' };
  }
  const cm = mm => mm == null ? '' : (Math.round(mm) / 10).toFixed(1).replace(/\.0$/, '').replace('.', ',');
  const cmj = mm => mm == null ? '' : cm(mm) + ' cm';
  const m2 = mm2 => mm2 == null ? '' : (mm2 / 1e6).toFixed(2).replace('.', ',') + ' m²';

  /* Zid spojene prostorije: w-<dio>-<strana>, a kad ne počinje u uglu svog dijela dodaje se i dio iza kojeg počinje. Zato id preživi promjenu mjera. */
  const SPOJ = /^w-(d\w+)-([trbl])(?:-(d\w+))?$/, STR_SPOJ = { t: 'gornji', r: 'desni', b: 'donji', l: 'lijevi' };
  const STRANE = new Proxy({
    'w-top': 'gornji', 'w-right': 'desni', 'w-bottom': 'donji', 'w-left': 'lijevi',
    'w-notch-h': 'vodoravni u izrezu', 'w-notch-v': 'uspravni u izrezu'
  }, { get(o, k) { if (typeof k !== 'string' || k in o) return o[k]; const m = SPOJ.exec(k); return m ? STR_SPOJ[m[2]] : undefined; } });
  const UGLOVI = { tl: 'gore lijevo', tr: 'gore desno', br: 'dolje desno', bl: 'dolje lijevo' };
  /* ugao od kojeg zid počinje kad nema izreza */
  const POCETAK = { 'w-top': 'tl', 'w-right': 'tr', 'w-bottom': 'br', 'w-left': 'bl' };

  function tacke(shape, W, D, ugao, nw, nd) {
    if (shape !== 'L') return [['w-top', 0, 0], ['w-right', W, 0], ['w-bottom', W, D], ['w-left', 0, D]];
    switch (ugao) {
      case 'tl': return [['w-top', nw, 0], ['w-right', W, 0], ['w-bottom', W, D], ['w-left', 0, D], ['w-notch-h', 0, nd], ['w-notch-v', nw, nd]];
      case 'br': return [['w-top', 0, 0], ['w-right', W, 0], ['w-notch-h', W, D - nd], ['w-notch-v', W - nw, D - nd], ['w-bottom', W - nw, D], ['w-left', 0, D]];
      case 'bl': return [['w-top', 0, 0], ['w-right', W, 0], ['w-bottom', W, D], ['w-notch-v', nw, D], ['w-notch-h', nw, D - nd], ['w-left', 0, D - nd]];
      default: return [['w-top', 0, 0], ['w-notch-v', W - nw, 0], ['w-notch-h', W - nw, nd], ['w-right', W, nd], ['w-bottom', W, D], ['w-left', 0, D]];
    }
  }

  /* Greške unosa cijele prostorije, po polju. */
  function greskeSobe(r) {
    const g = {};
    if (r.shape === 'L') {
      if (r.widthMm != null && r.notchWidthMm != null && r.notchWidthMm > r.widthMm - 300)
        g.notchWidthMm = `Izrez od ${cm(r.notchWidthMm)} cm ne ostavlja dovoljno od strane koja ima ${cm(r.widthMm)} cm. Mora ostati najmanje 30 cm.`;
      if (r.depthMm != null && r.notchDepthMm != null && r.notchDepthMm > r.depthMm - 300)
        g.notchDepthMm = `Izrez od ${cm(r.notchDepthMm)} cm ne ostavlja dovoljno od strane koja ima ${cm(r.depthMm)} cm. Mora ostati najmanje 30 cm.`;
    }
    return g;
  }

  /* Kontura za crtanje. uMjerilu je true samo kad su poznate sve mjere konture. */
  function kontura(r) {
    if (r.shape === 'spoj') return konturaSpoja(r);
    const L = r.shape === 'L', gr = greskeSobe(r);
    const puno = r.quality !== 'unknown' && r.widthMm > 0 && r.depthMm > 0 && (!L || (r.notchWidthMm > 0 && r.notchDepthMm > 0)) && !Object.keys(gr).length;
    let W = r.widthMm, D = r.depthMm, nw = r.notchWidthMm, nd = r.notchDepthMm;
    if (!puno) {
      W = 4000; D = 3000; nw = 1400; nd = 1200;
    }
    const t = tacke(r.shape, W, D, r.notchCorner || 'tr', nw || 0, nd || 0);
    const znaDuz = {
      'w-top': r.widthMm, 'w-bottom': r.widthMm, 'w-left': r.depthMm, 'w-right': r.depthMm,
      'w-notch-h': r.notchWidthMm, 'w-notch-v': r.notchDepthMm
    };
    if (L) {
      const c = r.notchCorner || 'tr', dv = c[0] === 't' ? 'w-top' : 'w-bottom', dh = c[1] === 'l' ? 'w-left' : 'w-right';
      znaDuz[dv] = r.widthMm != null && r.notchWidthMm != null ? r.widthMm - r.notchWidthMm : null;
      znaDuz[dh] = r.depthMm != null && r.notchDepthMm != null ? r.depthMm - r.notchDepthMm : null;
    }
    const zidovi = t.map((p, i) => {
      const q = t[(i + 1) % t.length], dx = q[1] - p[1], dy = q[2] - p[2], l = Math.abs(dx) + Math.abs(dy), ux = Math.sign(dx), uy = Math.sign(dy);
      const pr = t[(i + t.length - 1) % t.length], px = Math.sign(p[1] - pr[1]), py = Math.sign(p[2] - pr[2]);
      return {
        id: p[0], oznaka: 'ABCDEF'[i], strana: STRANE[p[0]], x1: p[1], y1: p[2], x2: q[1], y2: q[2], ux, uy,
        nx: -uy, ny: ux,                      /* normala prema unutra */
        crtez: l, duzina: puno ? l : (znaDuz[p[0]] > 0 ? znaDuz[p[0]] : null),
        ispupcen: px * uy - py * ux > 0       /* ugao na početku zida je običan, a ne uvučen */
      };
    });
    zidovi.forEach((z, i) => { z.krajIspupcen = zidovi[(i + 1) % zidovi.length].ispupcen; }); imenuj(zidovi);
    return { uMjerilu: puno, W, D, nw: L ? nw : 0, nd: L ? nd : 0, tacke: t.map(p => [p[1], p[2]]), zidovi, povrsina: puno ? W * D - (L ? nw * nd : 0) : null, greske: gr, ...podL(L, W, D, r.notchCorner || 'tr', nw, nd) };
  }
  /* pod kao nepreklopljeni pravougaonici i dijelovi okvira koji nisu pod */
  function podL(L, W, D, c, nw, nd) {
    if (!L || !(nw > 0 && nd > 0)) return { podovi: [{ x0: 0, y0: 0, x1: W, y1: D }], izvan: [] };
    const l = c[1] === 'l', t = c[0] === 't', x0 = l ? nw : 0, x1 = l ? W : W - nw;
    return {
      podovi: [t ? { x0, y0: 0, x1, y1: nd } : { x0: 0, y0: 0, x1: W, y1: D - nd }, t ? { x0: 0, y0: nd, x1: W, y1: D } : { x0, y0: D - nd, x1, y1: D }],
      izvan: [{ x0: l ? 0 : W - nw, y0: t ? 0 : D - nd, x1: l ? nw : W, y1: t ? nd : D }]
    };
  }

  /* ---------- više prostorija spojenih u jednu ---------- */
  const slovo = i => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26);
  function mreza(l) {
    const niz = f => [...new Set(l.flatMap(f))].sort((a, b) => a - b), xs = niz(p => [p.x, p.x + p.w]), ys = niz(p => [p.y, p.y + p.d]), nx = xs.length - 1, ny = ys.length - 1, c = new Array(Math.max(0, nx * ny)).fill(-1); let preklop = false;
    l.forEach((p, n) => { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (xs[i] >= p.x && xs[i + 1] <= p.x + p.w && ys[j] >= p.y && ys[j + 1] <= p.y + p.d) { if (c[j * nx + i] >= 0) preklop = true; else c[j * nx + i] = n; } });
    return { xs, ys, nx, ny, c, preklop, u: (i, j) => i < 0 || j < 0 || i >= nx || j >= ny ? -1 : c[j * nx + i] };
  }
  /* Prazan tekst kad dijelovi čine jednu cjelinu bez rupa. */
  function greskaSpoja(l) {
    if (!Array.isArray(l) || !l.length) return 'Nema nijednog dijela.';
    if (l.some(p => ![p.x, p.y, p.w, p.d].every(Number.isFinite) || p.w < 300 || p.d < 300)) return 'Svaki dio mora imati bar 30 cm širine i dubine.';
    const M = mreza(l); if (M.preklop) return 'Dijelovi se preklapaju.';
    const puni = (i, j, uslov, vid) => { const red = [[i, j]]; let n = 0; vid.add(i + ',' + j); while (red.length) { const [a, b] = red.pop(); n++; for (const [x, y] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]]) { const k = x + ',' + y; if (!vid.has(k) && uslov(x, y)) { vid.add(k); red.push([x, y]); } } } return n; };
    const f = M.c.findIndex(v => v >= 0), ukupno = M.c.filter(v => v >= 0).length;
    if (puni(f % M.nx, Math.floor(f / M.nx), (x, y) => M.u(x, y) >= 0, new Set()) !== ukupno) return 'Dijelovi se ne dodiruju cijelom stranom.';
    if (puni(-1, -1, (x, y) => x >= -1 && y >= -1 && x <= M.nx && y <= M.ny && M.u(x, y) < 0, new Set()) !== (M.nx + 2) * (M.ny + 2) - ukupno) return 'U sredini bi ostao zatvoren prazan prostor.';
    return '';
  }
  function konturaSpoja(r) {
    const gr = greskaSpoja(r.dijelovi); if (gr) return Object.assign(kontura({ shape: 'rect', quality: 'unknown' }), { greske: { dijelovi: gr } });
    const X0 = Math.min(...r.dijelovi.map(p => p.x)), Y0 = Math.min(...r.dijelovi.map(p => p.y)), l = X0 || Y0 ? r.dijelovi.map(p => Object.assign({}, p, { x: p.x - X0, y: p.y - Y0 })) : r.dijelovi;
    const M = mreza(l), { xs, ys, u } = M, puno = r.quality !== 'unknown', iv = new Map(), dodaj = (x1, y1, x2, y2, str, vl, prije, nj) => iv.set(x1 + ',' + y1, { x1, y1, x2, y2, str, vl, prije, nj });
    for (let j = 0; j < M.ny; j++) for (let i = 0; i < M.nx; i++) {
      const v = u(i, j); if (v < 0) continue; const a = xs[i], b = xs[i + 1], c = ys[j], d = ys[j + 1];
      if (u(i, j - 1) < 0) dodaj(a, c, b, c, 't', v, u(i - 1, j), u(i - 1, j - 1)); if (u(i + 1, j) < 0) dodaj(b, c, b, d, 'r', v, u(i, j - 1), u(i + 1, j - 1));
      if (u(i, j + 1) < 0) dodaj(b, d, a, d, 'b', v, u(i + 1, j), u(i + 1, j + 1)); if (u(i - 1, j) < 0) dodaj(a, d, a, c, 'l', v, u(i, j + 1), u(i - 1, j + 1));
    }
    const prvi = [...iv.values()].filter(e => e.str === 't').sort((a, b) => a.y1 - b.y1 || a.x1 - b.x1)[0], Z = []; let e = prvi;
    do { const z = Z[Z.length - 1]; if (z && z.str === e.str) { z.x2 = e.x2; z.y2 = e.y2; } else Z.push(Object.assign({}, e)); e = iv.get(e.x2 + ',' + e.y2); } while (e !== prvi);
    const zidovi = Z.map((q, i) => {
      const p = l[q.vl], ugao = q.str === 't' ? q.x1 === p.x : q.str === 'r' ? q.y1 === p.y : q.str === 'b' ? q.x1 === p.x + p.w : q.y1 === p.y + p.d;
      const pr = Z[(i + Z.length - 1) % Z.length], ux = Math.sign(q.x2 - q.x1), uy = Math.sign(q.y2 - q.y1), px = Math.sign(pr.x2 - pr.x1), py = Math.sign(pr.y2 - pr.y1), d = Math.abs(q.x2 - q.x1) + Math.abs(q.y2 - q.y1);
      return { id: `w-${p.id}-${q.str}` + (ugao || q.nj < 0 ? '' : '-' + l[q.nj].id), oznaka: slovo(i), strana: STR_SPOJ[q.str], dio: p.id, x1: q.x1, y1: q.y1, x2: q.x2, y2: q.y2, ux, uy, nx: -uy, ny: ux, crtez: d, duzina: puno ? d : null, ispupcen: px * uy - py * ux > 0 };
    });
    zidovi.forEach((z, i) => { z.krajIspupcen = zidovi[(i + 1) % zidovi.length].ispupcen; }); imenuj(zidovi);
    const izvan = []; for (let j = 0; j < M.ny; j++) for (let i = 0; i < M.nx; i++) { if (u(i, j) >= 0) continue; let k = i; while (k + 1 < M.nx && u(k + 1, j) < 0) k++; const q = { x0: xs[i], y0: ys[j], x1: xs[k + 1], y1: ys[j + 1] }, g = izvan.find(w => w.x0 === q.x0 && w.x1 === q.x1 && w.y1 === q.y0); if (g) g.y1 = q.y1; else izvan.push(q); i = k; }
    return { uMjerilu: puno, W: xs[M.nx], D: ys[M.ny], nw: 0, nd: 0, tacke: zidovi.map(z => [z.x1, z.y1]), zidovi, povrsina: puno ? l.reduce((s, p) => s + p.w * p.d, 0) : null, greske: {}, podovi: l.map(p => ({ x0: p.x, y0: p.y, x1: p.x + p.w, y1: p.y + p.d, dio: p.id })), izvan };
  }
  /* Početak strane jednog dijela i smjer zida na njoj. */
  const stranaDijela = (p, s) => s === 't' ? [p.x, p.y, 1, 0, p.w] : s === 'r' ? [p.x + p.w, p.y, 0, 1, p.d] : s === 'b' ? [p.x + p.w, p.y + p.d, -1, 0, p.w] : [p.x, p.y + p.d, 0, -1, p.d];
  /* Mjesto na zidu spojene prostorije vezano za dio kojem pripada, da ostane isto kad se drugi dio promijeni. */
  function sidro(r, idZida, s) {
    if (r.shape !== 'spoj') return null; const z = kontura(r).zidovi.find(q => q.id === idZida), str = z && SPOJ.exec(z.id)[2]; if (!z) return null;
    const x = z.x1 + z.ux * s, y = z.y1 + z.uy * s; let naj = null;
    for (const p of r.dijelovi) { const a = stranaDijela(p, str); if (Math.abs((x - a[0]) * z.nx + (y - a[1]) * z.ny) > 1) continue; const t = (x - a[0]) * z.ux + (y - a[1]) * z.uy, van = t < 0 ? -t : t >= a[4] ? t - a[4] + 1 : 0; if (!naj || van < naj.van) naj = { van, dio: p.id, str, s: t }; }
    return naj && { dio: naj.dio, str, s: naj.s };
  }
  function izSidra(r, q) {
    const p = q && r.shape === 'spoj' && r.dijelovi.find(p => p.id === q.dio); if (!p) return null; const a = stranaDijela(p, q.str), x = a[0] + a[2] * q.s, y = a[1] + a[3] * q.s; let naj = null;
    for (const z of kontura(r).zidovi) { if (z.ux !== a[2] || z.uy !== a[3] || Math.abs((x - z.x1) * z.nx + (y - z.y1) * z.ny) > 1) continue; const s = (x - z.x1) * z.ux + (y - z.y1) * z.uy, van = Math.max(0, -s, s - z.crtez); if (!naj || van < naj.van) naj = { van, wallId: z.id, s: Math.max(0, Math.min(z.crtez, s)) }; }
    return naj && { wallId: naj.wallId, s: naj.s };
  }
  const dodir = (a, b) => { const x = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), y = Math.min(a.y + a.d, b.y + b.d) - Math.max(a.y, b.y); return (x === 0 && y > 0) || (y === 0 && x > 0); };
  /* Nova širina ('w') ili dubina ('d') jednog dijela. Susjedni dijelovi se pomjere da ostanu spojeni. Ništa ne mijenja, vraća novu prostoriju. */
  function mjeraDijela(room, id, osa, mm) {
    const st = room.dijelovi || [], a0 = st.find(p => p.id === id); if (!a0) return { ok: false, poruka: 'Tog dijela više nema.' };
    if (!Number.isFinite(mm) || mm < 300 || mm > RASPON.soba[1]) return { ok: false, poruka: `Ovo polje prima od ${cm(300)} do ${cm(RASPON.soba[1])} cm.` };
    const V = osa === 'd' ? 'd' : 'w', P = osa === 'd' ? 'y' : 'x', raz = Math.round(mm) - a0[V], S = a0[P], E = S + a0[V], parovi = []; if (!raz) return { ok: true, room, pomak: [0, 0], poruka: '' };
    st.forEach((p, i) => st.forEach((q, j) => { if (j > i && dodir(p, q)) parovi.push([i, j]); }));
    const uz = (p, kraj) => p === a0 || (a0.soba && p.soba === a0.soba && (kraj ? p[P] + p[V] === E : p[P] === S)), iza = (p, kraj) => kraj ? p[P] >= E : p[P] + p[V] <= S;
    const lanac = kraj => { const l = new Set(st.filter(p => uz(p, kraj))); let n = -1; while (n !== l.size) { n = l.size; for (const p of st) if (!l.has(p) && iza(p, kraj) && [...l].some(q => dodir(p, q))) l.add(p); } return l; };
    let rez = null;
    for (const kraj of [1, 0]) for (const nacin of [0, 1, 2]) {
      const la = nacin === 1 ? lanac(kraj) : null, l = st.map(p => { const q = Object.assign({}, p); if (uz(p, kraj)) { q[V] += raz; if (!kraj) q[P] -= raz; } else if (nacin < 2 && iza(p, kraj) && (!la || la.has(p))) q[P] += kraj ? raz : -raz; return q; });
      if (greskaSpoja(l)) continue; const cijeli = parovi.every(([i, j]) => dodir(l[i], l[j])); if (!rez || (cijeli && !rez.cijeli)) rez = { l, cijeli }; if (cijeli) break;
    }
    if (!rez) return { ok: false, poruka: 'S tom mjerom dijelovi se više ne bi dodirivali. Promijenite prvo susjedni dio.' };
    const dx = Math.min(...rez.l.map(p => p.x)), dy = Math.min(...rez.l.map(p => p.y)); rez.l.forEach(p => { p.x -= dx; p.y -= dy; });
    return { ok: true, room: Object.assign({}, room, { dijelovi: rez.l, widthMm: Math.max(...rez.l.map(p => p.x + p.w)), depthMm: Math.max(...rez.l.map(p => p.y + p.d)) }), pomak: [dx, dy], poruka: '' };
  }

  /* Zid se zove po mjestu na tlocrtu. Dva zida na istoj strani razlikuju se po tome koji je lijevo ili gore, a kad ih je više dobijaju broj. */
  const PRIDJEV = { '1,0': ['Gornji', 'gornji', 'gornjem', 'gornjeg'], '0,1': ['Desni', 'desni', 'desnom', 'desnog'], '-1,0': ['Donji', 'donji', 'donjem', 'donjeg'], '0,-1': ['Lijevi', 'lijevi', 'lijevom', 'lijevog'] };
  function imenuj(zidovi) {
    for (const k in PRIDJEV) {
      const l = zidovi.filter(z => z.ux + ',' + z.uy === k), v = k[k.length - 1] === '0', od = z => v ? Math.min(z.x1, z.x2) : Math.min(z.y1, z.y2), po = z => v ? z.y1 : z.x1;
      l.sort((a, b) => od(a) - od(b) || po(a) - po(b));
      const dva = l.length === 2 && od(l[0]) + l[0].crtez <= od(l[1]);
      l.forEach((z, i) => { z.pridjev = PRIDJEV[k]; z.broj = l.length > 1 && !dva ? i + 1 : 0; z.dodatak = l.length < 2 ? '' : dva ? (v ? [' lijevo', ' desno'] : [' gore', ' dolje'])[i] : ' ' + (i + 1); z.ime = nazivZida(z); z.kratko = z.pridjev[0] + z.dodatak; });
    }
  }
  /* pad: '' Gornji zid, 'uz' gornji zid, 'na' gornjem zidu, 'od' gornjeg zida */
  const nazivZida = (z, pad) => pad === 'uz' ? `${z.pridjev[1]} zid${z.dodatak}` : pad === 'na' ? `${z.pridjev[2]} zidu${z.dodatak}` : pad === 'od' ? `${z.pridjev[3]} zida${z.dodatak}` : `${z.pridjev[0]} zid${z.dodatak}`;
  const smjerOd = z => ({ '1,0': 'slijeva', '-1,0': 'zdesna', '0,1': 'odozgo', '0,-1': 'odozdo' }[z.ux + ',' + z.uy]);
  const ugaoOpis = (z, kraj) => {
    const x = kraj ? z.x2 : z.x1, y = kraj ? z.y2 : z.y1, ux = z.ux, uy = z.uy;
    if (ux) return ((kraj ? ux > 0 : ux < 0) ? 'desnog' : 'lijevog') + ' ugla';
    return ((kraj ? uy > 0 : uy < 0) ? 'donjeg' : 'gornjeg') + ' ugla';
  };
  const naZidu = (z, s, d) => [z.x1 + z.ux * s + z.nx * (d || 0), z.y1 + z.uy * s + z.ny * (d || 0)];
  const odDrugog = (duzina, udaljenost, sirina) => duzina - udaljenost - sirina;

  /* Koji zidovi pri promjeni oblika zadržavaju isti početni ugao. */
  function zadrzavaPocetak(id, staro, novo) {
    if (staro.shape === 'spoj' || novo.shape === 'spoj') return staro.shape === novo.shape && imaZid(id, staro) && imaZid(id, novo);
    const izrez = r => r.shape === 'L' ? (r.notchCorner || 'tr') : null, a = izrez(staro), b = izrez(novo);
    if (id === 'w-notch-h' || id === 'w-notch-v') return a === b;
    if (a === b) return true;
    return a !== POCETAK[id] && b !== POCETAK[id];
  }
  const imaZid = (id, r) => r.shape === 'spoj' ? SPOJ.test(id) && kontura(r).zidovi.some(z => z.id === id) : !SPOJ.test(id) && (r.shape === 'L' || !/notch/.test(id));

  NA.geo = { RASPON, UGLOVI, STRANE, procitaj, cm, cmj, m2, kontura, greskeSobe, nazivZida, smjerOd, ugaoOpis, naZidu, odDrugog, zadrzavaPocetak, imaZid, greskaSpoja, mjeraDijela, sidro, izSidra };
})(typeof window !== 'undefined' ? window : globalThis);
