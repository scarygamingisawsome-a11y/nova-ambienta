/* Željeni raspored: idejne zone namještaja iz stvarnih mjera prostorije.
   Element se postavi samo ako stane, ne siječe drugi element i ostavlja prolaz. Ono što ne stane se napiše. */
(function (root) {
  'use strict';
  const NA = root.NA = root.NA || {}, G = NA.geo, cm = G.cm;
  const DUB = 600, GOR = 350, PROLAZ = 900;

  const uzZid = (z, s, sir, dub, d0) => { const a = G.naZidu(z, s, d0 || 0), b = G.naZidu(z, s + sir, (d0 || 0) + dub); return { x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), y1: Math.max(a[1], b[1]) }; };
  const sijece = (a, b, t) => a.x0 < b.x1 - (t || 1) && a.x1 > b.x0 + (t || 1) && a.y0 < b.y1 - (t || 1) && a.y1 > b.y0 + (t || 1);
  const sirok = (r, d) => ({ x0: r.x0 - d, y0: r.y0 - d, x1: r.x1 + d, y1: r.y1 + d });
  const presjek = (a, b) => Math.min(a[1], b[1]) - Math.max(a[0], b[0]);

  function izracunaj(m, provjera) {
    /* čim korisnik ima vlastite elemente, crta se samo ono što je sam složio */
    if (m.elements && m.elements.length && NA.slaganje) return NA.slaganje.uElemente(m, provjera);
    const P = provjera || NA.model.provjeri(m), k = P.kontura, el = [], poruke = [], neStaje = [];
    const van = { elementi: el, poruke, neStaje, moguce: k.uMjerilu };
    if (!k.uMjerilu) return van;
    const Z = k.zidovi, H = m.room.heightMm || 2600, lp = m.layoutPreferences, cilj = g => lp.goals.includes(g);
    /* sve što je izvan konture je prepreka */
    const V = 1e5, izvan = [{ x0: -V, y0: -V, x1: 0, y1: V }, { x0: k.W, y0: -V, x1: V, y1: V }, { x0: -V, y0: -V, x1: V, y1: 0 }, { x0: -V, y0: k.D, x1: V, y1: V }];
    if (k.izvan) izvan.push(...k.izvan); else if (k.nw) { const c = m.room.notchCorner, l = c[1] === 'l', t = c[0] === 't'; izvan.push({ x0: l ? 0 : k.W - k.nw, x1: l ? k.nw : k.W, y0: t ? 0 : k.D - k.nd, y1: t ? k.nd : k.D }); }
    const vrata = [], prozori = {}, nepoznati = [];
    for (const x of P.lista) {
      const o = x.o; if (x.status === 'bezzida' || x.status === 'provjera' || o.offsetMm == null || o.widthMm == null) { nepoznati.push(NA.model.naziv(o)); continue; }
      if (o.type === 'window') (prozori[x.z.id] = prozori[x.z.id] || []).push({ a: o.offsetMm, b: o.offsetMm + o.widthMm, dno: o.sillMm == null ? 900 : o.sillMm, vrh: (o.sillMm == null ? 900 : o.sillMm) + (o.heightMm || 1300) });
      else vrata.push(uzZid(x.z, o.offsetMm - 50, o.widthMm + 100, o.type === 'door' && !o.sliding && o.swing !== 'out' ? Math.max(PROLAZ, o.widthMm + 50) : PROLAZ));
    }
    if (nepoznati.length) poruke.push(`Raspored još ne računa na: ${nepoznati.join(', ')}. Položaj nije potvrđen.`);
    const pod = [];                                                   /* zauzeto na podu */
    const slobodno = (r, dod) => !izvan.some(q => sijece(r, q)) && !vrata.some(q => sijece(r, q)) && !pod.some(q => sijece(r, q)) && !(dod || []).some(q => sijece(r, q));
    /* tačni slobodni intervali duž zida za traku zadane dubine */
    function intervali(z, dub, prep, dodatno) {
      const L = z.crtez, bl = (dodatno || []).slice();
      for (const q of prep) {
        const s0 = (q.x0 - z.x1) * z.ux + (q.y0 - z.y1) * z.uy, s1 = (q.x1 - z.x1) * z.ux + (q.y1 - z.y1) * z.uy, d0 = (q.x0 - z.x1) * z.nx + (q.y0 - z.y1) * z.ny, d1 = (q.x1 - z.x1) * z.nx + (q.y1 - z.y1) * z.ny;
        if (Math.max(d0, d1) > 1 && Math.min(d0, d1) < dub - 1) bl.push([Math.min(s0, s1), Math.max(s0, s1)]);
      }
      bl.sort((a, b) => a[0] - b[0]); const r = []; let s = 0;
      for (const b of bl) { if (b[0] > s) r.push([s, Math.min(L, b[0])]); s = Math.max(s, b[1]); }
      if (s < L) r.push([s, L]); return r.filter(i => i[1] - i[0] > 1);
    }
    const prepreke = () => izvan.concat(vrata, pod);
    const stavi = (tip, z, s, sir, dub, vis, x) => {
      const r = uzZid(z, s, sir, dub), e = Object.assign({ tip, zid: z.id, s, sir, dub, vis, z0: 0, cx: (r.x0 + r.x1) / 2, cy: (r.y0 + r.y1) / 2, nx: z.nx, ny: z.ny, r }, x);
      el.push(e); if (!e.z0 && tip !== 'tepih') pod.push(r); return e;
    };
    const samostalno = (tip, cx, cy, sir, dub, nx, ny, vis, x) => {
      const a = nx ? dub : sir, b = nx ? sir : dub, r = { x0: cx - a / 2, y0: cy - b / 2, x1: cx + a / 2, y1: cy + b / 2 }, e = Object.assign({ tip, zid: null, sir, dub, vis, z0: 0, cx, cy, nx, ny, r }, x);
      el.push(e); if (tip !== 'tepih') pod.push(r); return e;
    };
    /* najbolje mjesto uz zid za jedan komad */
    function mjesto(o) {
      let naj = null;
      for (const z of (o.zidovi || Z)) for (const sir of o.sirine) {
        const pr = (prozori[z.id] || []).filter(p => p.dno < o.vis).map(p => [p.a, p.b]);
        for (const i of intervali(z, o.dub, prepreke(), pr)) {
          if (i[1] - i[0] < sir - 1) continue;
          for (const s of [...new Set([i[0], (i[0] + i[1] - sir) / 2, i[1] - sir].concat(o.uz ? [Math.min(i[1] - sir, Math.max(i[0], o.uz(z) - sir / 2))] : []))]) {
            const r = uzZid(z, s, sir, o.dub), isp = uzZid(z, s, sir, o.ispred || 600, o.dub);
            if (!slobodno(r) || izvan.some(q => sijece(isp, q)) || pod.some(q => sijece(isp, q)) || (o.bezVrata && vrata.some(q => sijece(isp, q)))) continue;
            const sk = sir / 100 + (o.skor ? o.skor(z, s, sir, i) : 0); if (!naj || sk > naj.sk) naj = { z, s, sir, sk };
          }
        }
      }
      return naj;
    }
    const sredinaProzora = z => { const p = (prozori[z.id] || [])[0]; return p ? (p.a + p.b) / 2 : z.crtez / 2; };
    const imaProzor = z => !!(prozori[z.id] || []).length;

    /* najbolje slobodno mjesto na podu za komad s razmakom */
    function naPodu(a, b, razmak, zidRazmak, cilj) {
      const pr = pod.map(q => sirok(q, razmak)), iz = izvan.map(q => sirok(q, zidRazmak)); let naj = null;
      for (let x = a / 2; x <= k.W - a / 2; x += 50) for (let y = b / 2; y <= k.D - b / 2; y += 50) {
        const r = { x0: x - a / 2, y0: y - b / 2, x1: x + a / 2, y1: y + b / 2 };
        if (iz.some(q => sijece(r, q)) || pr.some(q => sijece(r, q)) || vrata.some(q => sijece(r, q))) continue;
        const sk = -Math.hypot(x - cilj[0], y - cilj[1]); if (!naj || sk > naj.sk) naj = { x, y, sk };
      }
      return naj;
    }

    if (m.projectType === 'kuhinja') kuhinja(); else if (m.projectType) soba();
    van.sudari = sudari(el);
    return van;

    function kuhinja() {
      const ras = lp.kitchenLayout;
      if (ras && ras !== 'neznam') {
        const niski = z => (prozori[z.id] || []).filter(p => p.dno < 880).map(p => [p.a, p.b]);
        const duz = z => intervali(z, DUB, prepreke(), niski(z)).filter(i => i[1] - i[0] >= 450).reduce((s, i) => s + i[1] - i[0], 0);
        const zelja = z => lp.walls.includes(z.id) ? 1e6 : 0, komb = [], n = Z.length, vr = l => l.reduce((s, z) => s + duz(z) + zelja(z), 0);
        if (ras === 'jedan') Z.forEach(z => komb.push([z]));
        if (ras === 'L') Z.forEach((z, i) => { if (z.krajIspupcen) komb.push([z, Z[(i + 1) % n]]); });
        if (ras === 'U') Z.forEach((z, i) => { const b = Z[(i + 1) % n], c = Z[(i + 2) % n]; if (z.krajIspupcen && b.krajIspupcen) komb.push([z, b, c]); });
        if (ras === 'paralelno') Z.forEach((z, i) => Z.slice(i + 1).forEach(q => { if (q.nx === -z.nx && q.ny === -z.ny) komb.push([z, q]); }));
        komb.sort((a, b) => vr(b) - vr(a)); const izbor = komb.find(l => l.every(z => duz(z) >= 600)) || null;
        if (!izbor) neStaje.push(`${NA.model.RASPOREDI[ras]} ne staje uz ove zidove i otvore. Tim može predložiti drugo rješenje.`);
        else {
          if (lp.walls.some(w => !izbor.some(z => z.id === w)) && lp.walls.length) poruke.push('Neki od željenih radnih zidova nisu iskorišteni jer na njima nema dovoljno slobodne dužine.');
          linije(izbor.slice().sort((a, b) => duz(b) - duz(a)), niski, ras);
        }
      }
      if (lp.island) otok(); if (cilj('Trpezarijski sto')) sto();
    }

    function linije(zz, niski, ras) {
      const nizovi = [];
      for (const z of zz) for (const i of intervali(z, DUB, prepreke(), niski(z))) {
        if (i[1] - i[0] < 450) continue;
        if (ras === 'U' || ras === 'paralelno') { const isp = uzZid(z, i[0], i[1] - i[0], PROLAZ, DUB); const naspram = pod.some(q => sijece(isp, q)) && !nizovi.every(n => n.z.nx * z.nx + n.z.ny * z.ny === 0); if (naspram && nizovi.some(n => n.z.nx === -z.nx && n.z.ny === -z.ny && sijece(isp, uzZid(n.z, n.a, n.b - n.a, DUB)))) { neStaje.push(`Uz ${G.nazivZida(z, 'uz')} ne bi ostalo ${cm(PROLAZ)} cm prolaza između elemenata.`); continue; } }
        const nz = { z, a: i[0], b: i[1] }; nizovi.push(nz); pod.push(uzZid(z, nz.a, nz.b - nz.a, DUB));
      }
      nizovi.forEach(() => pod.pop());
      if (!nizovi.length) { neStaje.push('Uz odabrane zidove nema slobodnog mjesta za elemente.'); return; }
      const uk = nizovi.reduce((s, n) => s + n.b - n.a, 0), PZ = z => prozori[z.id] || [], drugiUz = (n, kraj) => nizovi.some(q => q !== n && Math.abs(q.z.nx * n.z.nx + q.z.ny * n.z.ny) < .5 && (kraj ? n.b > n.z.crtez - DUB - 20 : n.a < DUB + 20) && (kraj ? q.z.x1 === n.z.x2 && q.z.y1 === n.z.y2 : q.z.x2 === n.z.x1 && q.z.y2 === n.z.y1));
      const visina = cilj('Visoki elementi do plafona') ? Math.max(2100, H - 20) : Math.min(2300, H - 20);
      /* visoki: frižider i pećnica, na kraju niza, nikad preko prozora */
      let vis = uk >= 3600 ? 2 : uk >= 2100 ? 1 : 0;
      while (vis) {
        const kand = []; for (const n of nizovi) for (const kraj of [0, 1]) { const w = vis * 600, a = kraj ? n.b - w : n.a; if (n.b - n.a < w + (nizovi.length > 1 && n.b - n.a - w < 1 ? 0 : 600)) continue; if (PZ(n.z).some(p => presjek([p.a, p.b], [a, a + w]) > 0)) continue; kand.push({ n, kraj, a, sk: (n.b - n.a) / 1000 - (drugiUz(n, kraj) ? 5 : 0) }); }
        kand.sort((p, q) => q.sk - p.sk); if (!kand.length) { vis--; continue; }
        const c = kand[0]; for (let i = 0; i < vis; i++) stavi('visoki', c.n.z, c.a + i * 600, 600, DUB, visina, { uloga: (c.kraj ? i === vis - 1 : i === 0) ? 'frizider' : 'pecnica' });
        if (c.kraj) c.n.b -= vis * 600; else c.n.a += vis * 600; break;
      }
      const mod = [];
      for (const n of nizovi) { const L = n.b - n.a; if (L < 300) continue; const br = Math.max(1, Math.round(L / 600)), w = L / br; for (let i = 0; i < br; i++) mod.push({ z: n.z, n, s: n.a + i * w, w }); }
      if (!mod.length) return;
      const c = q => { const p = G.naZidu(q.z, q.s + q.w / 2, 300); return p; }, podProz = q => PZ(q.z).some(p => presjek([p.a, p.b], [q.s, q.s + q.w]) > 60);
      const uglu = q => (q.s < 20 && drugiUz(q.n, 0)) || (q.s + q.w > q.z.crtez - 20 && drugiUz(q.n, 1));
      const sud = mod.slice().sort((a, b) => sk1(b) - sk1(a))[0];
      function sk1(q) { const p = PZ(q.z)[0]; return (podProz(q) && p ? 4 - Math.abs(q.s + q.w / 2 - (p.a + p.b) / 2) / 1000 : 0) - (uglu(q) ? 6 : 0) - Math.abs(q.s + q.w / 2 - (q.n.a + q.n.b) / 2) / 4000 + (q.w > 500 ? 1 : 0); }
      const raz = q => Math.hypot(c(q)[0] - c(sud)[0], c(q)[1] - c(sud)[1]);
      const plo = mod.filter(q => q !== sud && raz(q) >= 850).sort((a, b) => sk2(b) - sk2(a))[0];
      function sk2(q) { return (podProz(q) ? -4 : 0) - (uglu(q) ? 6 : 0) - Math.abs(raz(q) - 1500) / 1000 + (q.w > 540 ? 1 : 0); }
      for (const q of mod) stavi('donji', q.z, q.s, q.w, DUB, 900, { uloga: q === sud ? 'sudoper' : q === plo ? 'ploca' : 'element' });
      if (!plo) poruke.push('Za ploču za kuhanje i sudoper na ovoj dužini nema dovoljno razmaka. To rješava tim uz tačne mjere.');
      /* gornji: isti raster, bez prozora i bez sudara u uglu */
      const gore = [];
      for (const q of mod) {
        let a = q.s, b = q.s + q.w;
        if (q.s > 20 && Math.abs(q.s - q.n.a) < 1 && q.n.a <= DUB + 20 && drugiUz(q.n, 0)) a = GOR; if (Math.abs(b - q.n.b) < 1 && q.n.b >= q.z.crtez - DUB - 20 && b < q.z.crtez - 20 && drugiUz(q.n, 1)) b = q.z.crtez - GOR;
        const pr = PZ(q.z).filter(p => p.vrh > 1400).map(p => [p.a - 60, p.b + 60]);
        for (const i of intervali(q.z, GOR, izvan.concat(gore, el.filter(e => e.tip === 'visoki').map(e => e.r)), pr)) {
          const s = Math.max(i[0], a), t = Math.min(i[1], b); if (t - s < 300) continue; const r = uzZid(q.z, s, t - s, GOR); gore.push(r);
          el.push({ tip: 'gornji', zid: q.z.id, s, sir: t - s, dub: GOR, z0: 1450, vis: Math.max(600, visina - 1450), cx: (r.x0 + r.x1) / 2, cy: (r.y0 + r.y1) / 2, nx: q.z.nx, ny: q.z.ny, r, uloga: q === plo ? 'napa' : 'element' });
        }
      }
    }

    function glavni() { const d = el.filter(e => e.tip === 'donji'); if (!d.length) return null; const po = {}; d.forEach(e => (po[e.zid] = po[e.zid] || []).push(e)); const l = Object.values(po).sort((a, b) => b.length - a.length)[0]; return { nx: l[0].nx, ny: l[0].ny, cx: l.reduce((s, e) => s + e.cx, 0) / l.length, cy: l.reduce((s, e) => s + e.cy, 0) / l.length }; }
    function otok() {
      const A = lp.islandWidthMm || 1800, B = lp.islandDepthMm || 900, g = glavni() || { nx: 0, ny: 1, cx: k.W / 2, cy: 0 };
      const c = [g.cx + g.nx * (300 + 1100 + B / 2), g.cy + g.ny * (300 + 1100 + B / 2)];
      for (const [r, nx, ny] of [[1000, g.nx, g.ny], [900, g.nx, g.ny], [900, g.ny, g.nx]]) {
        const a = nx ? B : A, b = nx ? A : B, p = naPodu(a, b, r, PROLAZ, c); if (!p) continue;
        const e = samostalno('otok', p.x, p.y, A, B, -nx, -ny, 900); const br = Math.min(3, Math.floor(A / 600));
        const st = []; for (let i = 0; i < br; i++) { const u = (i - (br - 1) / 2) * 600; st.push([p.x + nx * (B / 2 + 230) + ny * u, p.y + ny * (B / 2 + 230) + nx * u]); }
        const rr = st.map(q => ({ x0: q[0] - 210, y0: q[1] - 210, x1: q[0] + 210, y1: q[1] + 210 })); if (rr.every(q => slobodno(sirok(q, 0)) && !izvan.some(w => sijece(sirok(q, 550), w)))) st.forEach(q => samostalno('barska', q[0], q[1], 420, 420, -nx, -ny, 950));
        return e;
      }
      neStaje.push(`Otok ${cm(A)} × ${cm(B)} cm ne staje uz slobodan prolaz od ${cm(PROLAZ)} cm sa svih strana. Želja ostaje zapisana u upitu.`);
    }
    function sto() {
      const g = glavni(), ot = el.some(e => e.tip === 'otok'), c = g ? [k.W / 2 + g.nx * 500, k.D / 2 + g.ny * 500] : [k.W / 2, k.D / 2];
      if (k.nw) { const u = m.room.notchCorner; c[0] += (u[1] === 'l' ? 1 : -1) * k.nw / 3; c[1] += (u[0] === 't' ? 1 : -1) * k.nd / 3; }
      for (const [A, B, n] of (ot ? [[1400, 800, 2], [1200, 750, 2]] : [[1800, 900, 3], [1400, 800, 2], [1200, 750, 2], [800, 700, 1]])) for (const v of [0, 1]) {
        const a = A + 100, b = B + 2 * 420, p = naPodu(v ? b : a, v ? a : b, 600, 250, c); if (!p) continue;
        const nx = v, ny = v ? 0 : 1; samostalno('sto', p.x, p.y, A, B, nx, ny, 750); pod.pop();
        for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * (A / n), d = B / 2 + 180; samostalno('stolica', p.x + (v ? s * d : u), p.y + (v ? u : s * d), 460, 480, v ? -s : 0, v ? 0 : -s, 820); pod.pop(); }
        pod.push({ x0: p.x - (v ? b : a) / 2, x1: p.x + (v ? b : a) / 2, y0: p.y - (v ? a : b) / 2, y1: p.y + (v ? a : b) / 2 }); return;
      }
      neStaje.push('Trpezarijski sto ne staje uz slobodan prolaz. Želja ostaje zapisana u upitu.');
    }

    function soba() {
      const t = m.projectType, vp = Math.min(2400, H - 30), nije = x => neStaje.push(`${x} ne staje uz ove zidove i otvore. Želja ostaje zapisana u upitu.`);
      const naspram = (z, s) => { let d = Infinity; const p = G.naZidu(z, s, 0); for (const q of Z) if (q.nx === -z.nx && q.ny === -z.ny) { const a = (p[0] - q.x1) * q.ux + (p[1] - q.y1) * q.uy; if (a >= 0 && a <= q.crtez) { const w = (q.x1 - p[0]) * z.nx + (q.y1 - p[1]) * z.ny; if (w > 0 && w < d) d = w; } } return d; };
      if (t === 'dnevni') {
        let tv = null;
        if (cilj('TV zona')) { const p = mjesto({ sirine: [2400, 1800, 1400], dub: 450, vis: 1500, ispred: 1600, skor: (z, s, w, i) => -Math.abs(s + w / 2 - (i[0] + i[1]) / 2) / 400 - (imaProzor(z) ? 4 : 0) + Math.min(8, naspram(z, s + w / 2) / 500) }); if (p) tv = stavi('tv', p.z, p.s, p.sir, 450, 450); else nije('TV zona'); }
        if (cilj('Mjesto za sjedenje')) {
          let ok = false;
          if (tv) { const z = Z.find(z => z.id === tv.zid), d = naspram(z, tv.s + tv.sir / 2);
            for (const sir of [2400, 2000, 1600]) for (const uda of [d - 500, 3400, 2900, 2500]) { if (ok || uda > d - 470 + 1 || uda < 2100) continue; const x = tv.cx + z.nx * (uda - 225), y = tv.cy + z.ny * (uda - 225), a = z.nx ? 950 : sir, b = z.nx ? sir : 950, r = { x0: x - a / 2, y0: y - b / 2, x1: x + a / 2, y1: y + b / 2 }; if (!slobodno(r)) continue; samostalno('sofa', x, y, sir, 950, -z.nx, -z.ny, 800); ok = true;
              const mx = tv.cx + z.nx * (uda - 225 - 475) * .62 + z.nx * 60, my = tv.cy + z.ny * (uda - 225 - 475) * .62 + z.ny * 60, rr = { x0: mx - (z.nx ? 300 : 500), x1: mx + (z.nx ? 300 : 500), y0: my - (z.nx ? 500 : 300), y1: my + (z.nx ? 500 : 300) }; if (slobodno(rr) && !el.some(e => e.tip === 'sofa' && sijece(sirok(rr, 300), e.r))) { samostalno('klub', mx, my, 1000, 600, z.nx, z.ny, 360); const tx = (tv.cx + z.nx * 225 + x) / 2, ty = (tv.cy + z.ny * 225 + y) / 2; const ta = z.nx ? 850 : sir / 2, tb = z.nx ? sir / 2 : 850; if (!izvan.some(q => sijece({ x0: tx - ta, y0: ty - tb, x1: tx + ta, y1: ty + tb }, q))) samostalno('tepih', tx, ty, sir, 1700, z.nx, z.ny, 15); } } }
          if (!ok) { const p = mjesto({ sirine: [2200, 1800, 1500], dub: 950, vis: 800, ispred: 700, skor: (z, s, w, i) => -Math.abs(s + w / 2 - (i[0] + i[1]) / 2) / 500 }); if (p) stavi('sofa', p.z, p.s, p.sir, 950, 800); else nije('Mjesto za sjedenje'); }
        }
        if (cilj('Police')) { const p = mjesto({ sirine: [1600, 1200, 800], dub: 350, vis: vp, ispred: 600 }); if (p) stavi('polica', p.z, p.s, p.sir, 350, vp); else nije('Polica'); }
        if (cilj('Odlaganje')) { const p = mjesto({ sirine: [2000, 1600, 1200, 800], dub: 450, vis: 1100, ispred: 600 }); if (p) stavi('komoda', p.z, p.s, p.sir, 450, 1000); else nije('Komoda'); }
      }
      if (t === 'spavaca' || t === 'djecija') {
        if (cilj('Krevet')) {
          if (t === 'spavaca') { const p = mjesto({ sirine: [2700, 1700], dub: 2100, vis: 1050, ispred: 600, skor: (z, s, w, i) => -(imaProzor(z) ? 6 : 0) - Math.abs(s + w / 2 - (i[0] + i[1]) / 2) / 300 }); if (p) { const pun = p.sir > 2000, s = p.s + (pun ? 500 : 0); stavi('krevet', p.z, s, 1700, 2100, 1050); if (pun) { stavi('nocni', p.z, p.s, 450, 400, 480); stavi('nocni', p.z, p.s + 2250, 450, 400, 480); } } else nije('Krevet 160 × 200 cm'); }
          else { const p = mjesto({ sirine: [2060], dub: 960, vis: 700, ispred: 600, skor: (z, s, w, i) => -(imaProzor(z) ? 1 : 0) - (s - i[0] > 5 && i[1] - s - w > 5 ? 3 : 0) }); if (p) stavi('djkrevet', p.z, p.s, 2060, 960, 700); else nije('Krevet 90 × 200 cm'); }
        }
      }
      if (cilj('Ugradbeni plakar') || cilj('Ormar')) { const p = mjesto({ sirine: t === 'djecija' ? [1600, 1200, 800] : [3000, 2400, 2000, 1600, 1200, 800], dub: 600, vis: vp, ispred: 700, skor: (z, s, w, i) => (s - i[0] > 5 && i[1] - s - w > 5 ? -3 : 0) }); if (p) stavi('plakar', p.z, p.s, p.sir, 600, vp); else nije(t === 'djecija' ? 'Ormar' : 'Ugradbeni plakar'); }
      if (cilj('Radni kutak') || cilj('Radni sto')) { const p = mjesto({ sirine: [1400, 1200, 1000], dub: 600, vis: 740, ispred: 1010, bezVrata: true, uz: sredinaProzora, skor: (z, s, w) => imaProzor(z) ? 6 - Math.abs(s + w / 2 - sredinaProzora(z)) / 500 : 0 }); if (p) { stavi('radni', p.z, p.s, p.sir, 600, 740); const c = G.naZidu(p.z, p.s + p.sir / 2, 760); samostalno('stolica', c[0], c[1], 460, 480, -p.z.nx, -p.z.ny, 820); } else nije('Radni sto'); }
      if (cilj('Toaletni sto')) { const p = mjesto({ sirine: [1100, 900], dub: 450, vis: 760, ispred: 700, skor: z => imaProzor(z) ? 2 : 0 }); if (p) stavi('toaletni', p.z, p.s, p.sir, 450, 760); else nije('Toaletni sto'); }
      if (t === 'druga' && cilj('Police')) { const p = mjesto({ sirine: [1600, 1200, 800], dub: 350, vis: vp, ispred: 600 }); if (p) stavi('polica', p.z, p.s, p.sir, 350, vp); else nije('Polica'); }
      if (cilj('Kupatilski namještaj')) { const p = mjesto({ sirine: [1200, 900, 600], dub: 480, vis: 860, ispred: 700 }); if (p) stavi('umivaonik', p.z, p.s, p.sir, 480, 860); else nije('Kupatilski element'); }
      if (cilj('Prostor za igru')) { let ok = false; for (const a of [1800, 1400, 1100]) { const p = naPodu(a, a, 100, 100, [k.W / 2, k.D / 2]); if (p) { samostalno('tepih', p.x, p.y, a, a, 0, 1, 15, { igra: true }); ok = true; break; } } if (!ok) nije('Prostor za igru'); }
    }
  }

  /* Provjera za testove: nijedan element ne prolazi kroz drugi (stolica smije pod sto, tepih je na podu). */
  function sudari(el) {
    const s = [], smije = (a, b) => a.tip === 'tepih' || b.tip === 'tepih' || (a.tip === 'stolica' && (b.tip === 'sto' || b.tip === 'radni')) || (b.tip === 'stolica' && (a.tip === 'sto' || a.tip === 'radni'));
    for (let i = 0; i < el.length; i++) for (let j = i + 1; j < el.length; j++) { const a = el[i], b = el[j]; if (!smije(a, b) && sijece(a.r, b.r, 3) && a.z0 < b.z0 + b.vis - 3 && b.z0 < a.z0 + a.vis - 3) s.push(a.tip + ' / ' + b.tip); }
    return s;
  }
  const NAZIVI = { donji: 'Donji elementi', gornji: 'Gornji elementi', visoki: 'Visoki elementi', otok: 'Otok', sto: 'Trpezarijski sto', sofa: 'Sofa', tv: 'TV zona', polica: 'Police', komoda: 'Odlaganje', krevet: 'Krevet', djkrevet: 'Krevet', plakar: 'Plakar', radni: 'Radni sto', toaletni: 'Toaletni sto', umivaonik: 'Kupatilski element', klub: 'Klub sto' };
  NA.raspored = { izracunaj, sudari, sijece, NAZIVI };
})(typeof window !== 'undefined' ? window : globalThis);
