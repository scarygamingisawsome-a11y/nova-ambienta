/* Slaganje: korisnikovi elementi u stvarnim mjerama prostorije.
   Ovdje se traži prvo dobro mjesto, pomjera, mijenja širina, provjerava i slaže cijeli model iz izloga.
   Komad u modelu: { id, kat, zid, s, x, y, rot, w, d, h, z0, front, tkan, st, iz, izvor } u milimetrima. */
(function (root) {
  'use strict';
  const NA = root.NA = root.NA || {}, G = NA.geo, K = NA.katalog, cm = G.cm, PROLAZ = 900, NOR = [[0, 1], [-1, 0], [0, -1], [1, 0]];
  const uzZid = (z, s, w, d, d0) => { const a = G.naZidu(z, s, d0 || 0), b = G.naZidu(z, s + w, (d0 || 0) + d); return { x0: Math.min(a[0], b[0]), y0: Math.min(a[1], b[1]), x1: Math.max(a[0], b[0]), y1: Math.max(a[1], b[1]) }; };
  const sijece = (a, b, t) => a.x0 < b.x1 - (t || 1) && a.x1 > b.x0 + (t || 1) && a.y0 < b.y1 - (t || 1) && a.y1 > b.y0 + (t || 1);
  const sirok = (r, d) => ({ x0: r.x0 - d, y0: r.y0 - d, x1: r.x1 + d, y1: r.y1 + d }), sred = r => [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2];
  const st = (v, a, b) => Math.max(a, Math.min(b, v)), kat = q => K.E[q.kat], naz = q => kat(q).n, visoko = q => q.z0 + q.h;
  let br = 0; const noviId = () => 'k' + Date.now().toString(36) + (br++).toString(36);

  /* ---------- prostor: šta je zid, šta su vrata i prozori ---------- */
  const izrez = (m, k) => { if (k.izvan) return k.izvan; if (!k.nw) return []; const c = m.room.notchCorner, l = c[1] === 'l', t = c[0] === 't'; return [{ x0: l ? 0 : k.W - k.nw, x1: l ? k.nw : k.W, y0: t ? 0 : k.D - k.nd, y1: t ? k.nd : k.D }]; };
  const okvirDijela = d => ({ x0: d.x, y0: d.y, x1: d.x + d.w, y1: d.y + d.d });
  /* jedna nekadašnja soba može imati više pravougaonika (L oblik); oni čine jedan dio */
  const dijeloviSpoja = m => { const g = []; for (const p of m.room.dijelovi) { const k = p.soba || p.id, q = g.find(w => w.k === k); if (q) q.l.push(p); else g.push({ k, id: p.id, tip: p.tip, l: [p] }); }
    return g.map(q => { const r = q.l.map(okvirDijela); return Object.assign(q, { r: { x0: Math.min(...r.map(v => v.x0)), y0: Math.min(...r.map(v => v.y0)), x1: Math.max(...r.map(v => v.x1)), y1: Math.max(...r.map(v => v.y1)), l: r, drugi: m.room.dijelovi.filter(p => !q.l.includes(p)).map(okvirDijela) } }); }); };
  /* dio = pravougaonik jednog dijela spojene prostorije; tada se sve slaže samo u njemu */
  function okolina(m, P0, dio) {
    const P = P0 || NA.model.provjeri(m), k = P.kontura, V = 1e5, H = m.room.heightMm || 2600, okv = dio || { x0: 0, y0: 0, x1: k.W, y1: k.D }, izvan = [{ x0: -V, y0: -V, x1: okv.x0, y1: V }, { x0: okv.x1, y0: -V, x1: V, y1: V }, { x0: -V, y0: -V, x1: V, y1: okv.y0 }, { x0: -V, y0: okv.y1, x1: V, y1: V }].concat(izrez(m, k), (dio && dio.drugi) || []), vrata = [], prozori = [], nepoznati = [];
    for (const x of P.lista) {
      const o = x.o; if (x.status === 'bezzida' || x.status === 'provjera' || o.offsetMm == null || o.widthMm == null) { nepoznati.push(NA.model.naziv(o)); continue; }
      if (o.type === 'window') { const dno = o.sillMm == null ? 900 : o.sillMm; prozori.push({ z: x.z, a: o.offsetMm, b: o.offsetMm + o.widthMm, dno, vrh: dno + (o.heightMm || 1300), n: NA.model.naziv(o) }); }
      else vrata.push({ z: x.z, a: o.offsetMm, b: o.offsetMm + o.widthMm, vrh: o.heightMm || 2100, r: uzZid(x.z, o.offsetMm - 50, o.widthMm + 100, o.type === 'door' && !o.sliding && o.swing !== 'out' ? Math.max(PROLAZ, o.widthMm + 50) : PROLAZ), n: NA.model.naziv(o), vr: o.type });
    }
    const sr = [(okv.x0 + okv.x1) / 2, (okv.y0 + okv.y1) / 2]; if (!dio && k.nw) { const c = m.room.notchCorner; sr[0] += (c[1] === 'l' ? 1 : -1) * k.nw / 4; sr[1] += (c[0] === 't' ? 1 : -1) * k.nd / 4; }
    return { m, P, k, H, Z: k.zidovi, izvan, vrata, prozori, nepoznati, okv, sr, z: id => k.zidovi.find(z => z.id === id) };
  }
  /* tlocrtni trag komada */
  function trag(o, q) {
    if (q.zid) { const z = o.z(q.zid) || o.Z[0], r = uzZid(z, q.s, q.w, q.d), c = sred(r); return { r, cx: c[0], cy: c[1], nx: z.nx, ny: z.ny, z }; }
    const [nx, ny] = NOR[q.rot || 0], a = nx ? q.d : q.w, b = nx ? q.w : q.d; return { r: { x0: q.x - a / 2, y0: q.y - b / 2, x1: q.x + a / 2, y1: q.y + b / 2 }, cx: q.x, cy: q.y, nx, ny, z: null };
  }
  const STO = ['sto', 'oksto', 'radni', 'toaletni', 'sank', 'otok', 'uredsto', 'stosast', 'bar', 'radniug', 'hsto', 'salter', 'recepcija', 'kasa', 'manikir'], STOL = ['stolica', 'barska', 'urstolica'];
  function smije(a, b) { const t = kat(a).tip, u = kat(b).tip, p = (x, y) => x === 'tepih' || (x === 'obloga' && y !== 'obloga') || (STOL.includes(x) && STO.includes(y)) || (x === 'klub' && y === 'ugaona') || (x === 'frizstolica' && y === 'frizmjesto'); return p(t, u) || p(u, t); }
  const uVisini = (a, b) => a.z0 < visoko(b) - 3 && b.z0 < visoko(a) - 3;

  /* slobodni dijelovi zida za komad zadane dubine i visine */
  function intervali(o, z, q, ost) {
    const bl = [], dodaj = r => { const s0 = (r.x0 - z.x1) * z.ux + (r.y0 - z.y1) * z.uy, s1 = (r.x1 - z.x1) * z.ux + (r.y1 - z.y1) * z.uy, d0 = (r.x0 - z.x1) * z.nx + (r.y0 - z.y1) * z.ny, d1 = (r.x1 - z.x1) * z.nx + (r.y1 - z.y1) * z.ny; if (Math.max(d0, d1) > 1 && Math.min(d0, d1) < q.d - 1) bl.push([Math.min(s0, s1), Math.max(s0, s1)]); };
    o.izvan.forEach(dodaj); for (const v of o.vrata) { if (q.z0 < 60) dodaj(v.r); else if (v.z === z && q.z0 < v.vrh) bl.push([v.a, v.b]); }
    for (const p of o.prozori) if (p.z === z && q.z0 < p.vrh - 3 && q.z0 + q.h > p.dno + 3) bl.push([p.a, p.b]);
    for (const e of ost) if (uVisini(q, e) && !(e.kat && q.kat && smije(e, q))) dodaj(trag(o, e).r);
    bl.sort((a, b) => a[0] - b[0]); const r = []; let s = 0; for (const b of bl) { if (b[0] > s) r.push([s, Math.min(z.crtez, b[0])]); s = Math.max(s, b[1]); } if (s < z.crtez) r.push([s, z.crtez]); return r.filter(i => i[1] - i[0] > 1);
  }

  /* ---------- novi komad ---------- */
  function komad(k, x, H) {
    const e = K.E[k], q = Object.assign({ id: noviId(), kat: k, zid: null, s: 0, x: 0, y: 0, rot: 0, w: e.w0, d: e.d, h: e.h, z0: e.z0, front: null, tkan: null, st: null, iz: null }, x);
    if (e.kvadrat) q.d = q.w; if (H && q.z0 + q.h > H - 20) q.h = Math.max(300, H - 20 - q.z0); return q;
  }
  const glavni = (o, l) => { const po = {}; l.filter(q => kat(q).tip === 'donji').forEach(q => (po[q.zid] = po[q.zid] || []).push(q)); const g = Object.values(po).sort((a, b) => b.length - a.length)[0]; if (!g) return null; const t = g.map(q => trag(o, q)); return { nx: t[0].nx, ny: t[0].ny, cx: t.reduce((s, q) => s + q.cx, 0) / t.length, cy: t.reduce((s, q) => s + q.cy, 0) / t.length }; };
  const BLOK = ['donji', 'visoki', 'hladnjak', 'sporet', 'masina', 'drva'];
  const POLICE = ['robapol', 'naocale', 'nakitzid', 'zidodjeca', 'ladicar'], IZA_PULTA = ['kafepult', 'ladicar', 'obloga', 'robapol', 'nakitzid', 'naocale'], PULT = ['bar', 'recepcija', 'salter', 'kasa', 'uredsto', 'vpult'];

  function nadjiZid(o, l, q, manja) {
    const e = kat(q), t = e.tip, u = e.uloga, lp = o.m.layoutPreferences, sud = l.find(x => kat(x).uloga === 'sudoper' && kat(x).tip === 'donji'), plo = l.find(x => /^(ploca|plocal|sporet|otokploca)$/.test(x.kat)), krev = l.filter(x => /krevet|sprat|galerija/.test(kat(x).tip)), kuh = BLOK.includes(t);
    const red = POLICE.includes(t) || t === 'frizmjesto' || t === 'separe' || t === 'zklupa', gl = l.filter(x => PULT.includes(kat(x).tip) || /stosast|krevet$/.test(kat(x).tip)), vr0 = o.vrata[0] && sred(o.vrata[0].r), uzoKat = { ogorm: /umivaonik/, boce: /kafepult/, vjeszid: /klupa|cipelarnik/, ogledalo: /konzola|toaletni/ }[t], uzo = uzoKat && l.find(x => uzoKat.test(kat(x).tip) && !l.some(y => y !== q && kat(y).tip === t && y.zid === x.zid && Math.min(y.s + y.w, x.s + x.w) - Math.max(y.s, x.s) > 50));
    let naj = null;
    for (const prol of t === 'obloga' ? [0] : t === 'frizmjesto' ? [1350, PROLAZ, 0] : kuh || t === 'plakar' || red || t === 'kafepult' ? [PROLAZ, 600, 0] : [600, 0]) {
      for (const w of manja) {
        const p = Object.assign({}, q, { w });
        for (const z of o.Z) {
          const naZ = l.filter(x => x.zid === z.id), slicni = naZ.filter(x => BLOK.includes(kat(x).tip)), pz = o.prozori.filter(x => x.z === z), cilj = [];
          if (e.gdje === 'gore' && plo && plo.zid === z.id && /napa/.test(q.kat)) cilj.push(plo.s + plo.w / 2);
          if ((u === 'sudoper' || t === 'radni' || t === 'radijator') && pz[0]) cilj.push((pz[0].a + pz[0].b) / 2);
          if (uzo && uzo.zid === z.id) cilj.push(uzo.s + uzo.w / 2);
          const osa = x => { const f = trag(o, x), sm = kat(x).tip === 'stosast' ? Math.abs(f.nx * z.nx + f.ny * z.ny) < .5 : (/krevet$/.test(kat(x).tip) ? -1 : 1) * (f.nx * z.nx + f.ny * z.ny) > .5; return sm ? (f.cx - z.x1) * z.ux + (f.cy - z.y1) * z.uy : null; }, ose = t === 'obloga' || t === 'ekran' || t === 'hsto' ? gl.map(osa).filter(v => v != null) : []; ose.forEach(v => cilj.push(v));
          for (const i of intervali(o, z, p, l)) {
            const L = i[1] - i[0]; if (L < w - 1) continue;
            const kan = new Set([i[0], i[1] - w, i[0] + (L - w) / 2]); cilj.forEach(c => kan.add(st(c - w / 2, i[0], i[1] - w)));
            for (let s of kan) {
              s = Math.round(s); const ispred = uzZid(z, s, w, prol || 1, p.d);
              if (e.gdje === 'zid' && prol && (o.izvan.some(r => sijece(ispred, r)) || l.some(x => x.z0 < 1000 && !smije(x, q) && sijece(ispred, trag(o, x).r)))) continue;
              const lij = s - i[0], des = i[1] - s - w, uz = x => Math.abs(x.s + x.w - s) < 3 || Math.abs(s + w - x.s) < 3, rub = (lij < 3 ? 1 : 0) + (des < 3 ? 1 : 0), sr = -Math.abs(lij - des) / 400; let k = Math.min(1.5, L / 4000) - (lij > 3 && lij < 290 ? 1.5 : 0) - (des > 3 && des < 290 ? 1.5 : 0);
              if (kuh) { k += (slicni.length ? 3 : 0) + (slicni.some(uz) ? 6 : 0) + (lp.walls.includes(z.id) ? 2 : 0) + rub * .6; const odS = sud && sud.id !== q.id ? Math.hypot(...sred(uzZid(z, s, w, p.d)).map((v, n) => v - [trag(o, sud).cx, trag(o, sud).cy][n])) : null, podP = pz.some(x => x.a < s + w - 60 && x.b > s + 60);
                if (u === 'sudoper') k += (podP ? 6 : 0) - (rub && slicni.length ? 1 : 0); if (/^ploca/.test(u || '') || t === 'sporet') k += (podP ? -4 : 0) + (odS == null ? 0 : odS < 850 ? -7 : odS < 2600 ? 2 : 0); if (u === 'perilica' && sud && sud.zid === z.id && uz(sud)) k += 8;
                if (t === 'visoki' || t === 'hladnjak') k += (s < 5 || s + w > z.crtez - 5 ? 5 : 0) + (naZ.some(x => /visoki|hladnjak/.test(kat(x).tip) && uz(x)) ? 6 : 0) - (pz.some(x => x.b > s - 100 && x.a < s + w + 100) ? 3 : 0); }
              else if (e.gdje === 'gore') { const ispod = naZ.filter(x => x.z0 < 100 && x.h < 1300 && BLOK.includes(kat(x).tip)).reduce((a, x) => a + Math.max(0, Math.min(x.s + x.w, s + w) - Math.max(x.s, s)), 0) / w; k += ispod * 5 + (naZ.some(x => kat(x).gdje === 'gore' && uz(x)) ? 3 : 0) + rub * .4; if (/napa/.test(q.kat) && plo && plo.zid === z.id) k += 12 - Math.abs(s + w / 2 - plo.s - plo.w / 2) / 40; if (t === 'ogledalo') k += naZ.some(x => /cipelarnik|vjesalica|garderober|plakar/.test(kat(x).tip)) ? 2 : 0; if (uzo && uzo.zid === z.id) k += 12 - Math.abs(s + w / 2 - uzo.s - uzo.w / 2) / 40; if (t === 'radijator') k += pz.length ? 6 - Math.abs(s + w / 2 - (pz[0].a + pz[0].b) / 2) / 300 : 0;
                if (t === 'ekran') { const so = l.find(x => /sofa|ugaona/.test(kat(x).tip)), f = so && trag(o, so); k += sr * 1.5 + (ose.length ? 6 - Math.abs(s + w / 2 - ose[0]) / 300 : 0) + (f && f.nx === -z.nx && f.ny === -z.ny ? 5 - Math.abs((f.cx - z.x1) * z.ux + (f.cy - z.y1) * z.uy - s - w / 2) / 300 : 0) - (naZ.some(x => x.z0 < 100 && x.h > 1200 && x.s < s + w && x.s + x.w > s && kat(x).tip !== 'obloga') ? 20 : 0); } }
              else if (t === 'obloga') k += (ose.length ? 9 - Math.min(...ose.map(v => Math.abs(s + w / 2 - v))) / 250 : 0) - (pz.length ? 2 : 0) - naZ.filter(x => kat(x).tip !== 'obloga' && x.h > 1500 && x.s < s + w - 20 && x.s + x.w > s + 20).length * 3;
              else if (red || t === 'kafepult') { const c = G.naZidu(z, s + w / 2, 0), isti = naZ.filter(x => kat(x).tip === t); k += Math.min(3, L / 2500) + (isti.some(uz) ? 7 : isti.length ? 2 : 0) + rub * 1.2 + (naZ.some(uz) ? 1.5 : 0) + (vr0 ? Math.min(3, Math.hypot(c[0] - vr0[0], c[1] - vr0[1]) / 2000) : 0) + (t === 'kafepult' || t === 'ladicar' ? sr * -.3 + Math.min(3, dubinaIspred(o, z, s + w / 2) / 1500) + (vr0 && o.vrata[0].z.nx === -z.nx && o.vrata[0].z.ny === -z.ny ? 2 : 0) : 0) + (t === 'separe' && pz.length ? 1 : 0) - (/zklupa|separe/.test(t) && naZ.some(x => /kafepult/.test(kat(x).tip)) ? 7 : 0); }
              else if (t === 'cekklupa') { const c = G.naZidu(z, s + w / 2, 0); k += rub * .8 - (vr0 ? Math.abs(Math.hypot(c[0] - vr0[0], c[1] - vr0[1]) - 1800) / 900 : 0); }
              else if (t === 'radniug') k += (s + w > z.crtez - 5 && z.krajIspupcen ? 9 : 0) + (pz.length ? 1 : 0);
              else if (t === 'hsto') k += sr * .3 - (pz.length ? 2 : 0) + (ose.length ? 7 - Math.abs(s + w / 2 - ose[0]) / 350 : 0);
              else if (t === 'bide') k += naZ.some(x => kat(x).tip === 'wc' && Math.min(Math.abs(x.s + x.w - s), Math.abs(s + w - x.s)) < 400) ? 5 : 0;
              else if (t === 'bankomat') { const c = G.naZidu(z, s + w / 2, 0); k += rub - (vr0 ? Math.hypot(c[0] - vr0[0], c[1] - vr0[1]) / 1200 : 0); }
              else if (t === 'nocni') { const uk = krev.find(x => x.zid === z.id && uz(x)); k += uk ? 12 : 0; }
              else if (t === 'tv' || t === 'tvkomoda') { const sofa = l.find(x => /sofa|ugaona/.test(kat(x).tip)); k += sr * 1.2 - (pz.length ? 4 : 0) + Math.min(5, dubinaIspred(o, z, s + w / 2) / 900); if (sofa) { const f = trag(o, sofa); if (f.nx === -z.nx && f.ny === -z.ny) k += 5 - Math.abs((f.cx - z.x1) * z.ux + (f.cy - z.y1) * z.uy - s - w / 2) / 300; } const kr = krev[0]; if (kr) { const f = trag(o, kr); if (f.nx === -z.nx && f.ny === -z.ny) k += 5 - Math.abs((f.cx - z.x1) * z.ux + (f.cy - z.y1) * z.uy - s - w / 2) / 300; } }
              else if (t === 'krevet' || t === 'hkrevet') k += sr * 1.6 - (pz.length ? 6 : 0) + (L >= w + 1000 ? 3 : 0) + (des > 440 && lij > 440 ? 2 : 0);
              else if (t === 'vitrina') { const tv = naZ.find(x => /tv/.test(kat(x).tip)); k += tv && uz(tv) ? 8 : rub; }
              else if (t === 'radni' || t === 'toaletni') { k += pz.length ? 4 - Math.abs(s + w / 2 - (pz[0].a + pz[0].b) / 2) / 500 : rub * .5; }
              else k += rub * 1.6 - (pz.length ? .5 : 0) + (/kada|tus|sprat|galerija|djkrevet/.test(t) ? rub * 2 : 0) + (naZ.some(x => kat(x).tip === t && uz(x)) ? 1 : 0);
              if (!naj || k > naj.k + 1e-6) naj = { k, z, s, w };
            }
          }
        }
        if (naj) return naj;
      }
    }
    return null;
  }
  function dubinaIspred(o, z, s) { const p = G.naZidu(z, s, 0); let d = 6000; for (const q of o.Z) if (q.nx === -z.nx && q.ny === -z.ny) { const a = (p[0] - q.x1) * q.ux + (p[1] - q.y1) * q.uy; if (a >= 0 && a <= q.crtez) { const w = (q.x1 - p[0]) * z.nx + (q.y1 - p[1]) * z.ny; if (w > 0) d = Math.min(d, w); } } return d; }

  /* slobodno na podu: ispred i iza je dodatni prostor za stolice */
  function naPodu(o, l, q, op) {
    const pr = l.filter(x => x.z0 < 1000 && !smije(x, q)).map(x => sirok(trag(o, x).r, op.razmak)), iz = o.izvan.map(r => sirok(r, op.zid)); let naj = null;
    for (const rot of op.rot) { const [nx, ny] = NOR[rot], a = nx ? q.d : q.w, b = nx ? q.w : q.d, i = op.iza || 0, f = op.ispred || 0;
      for (let x = o.okv.x0 + a / 2; x <= o.okv.x1 - a / 2; x += 50) for (let y = o.okv.y0 + b / 2; y <= o.okv.y1 - b / 2; y += 50) {
        const r = { x0: x - a / 2 - (nx > 0 ? i : nx < 0 ? f : 0), x1: x + a / 2 + (nx > 0 ? f : nx < 0 ? i : 0), y0: y - b / 2 - (ny > 0 ? i : ny < 0 ? f : 0), y1: y + b / 2 + (ny > 0 ? f : ny < 0 ? i : 0) }, zr = i ? { x0: x - a / 2, x1: x + a / 2, y0: y - b / 2, y1: y + b / 2 } : r;
        if (o.izvan.some(w => sijece(r, w)) || iz.some(w => sijece(zr, w)) || pr.some(w => sijece(r, w)) || (q.kat !== 'tepih' && o.vrata.some(w => sijece(r, w.r)))) continue;
        const k = -Math.hypot(x - op.cilj[0], y - op.cilj[1]) - (rot !== op.rot[0] ? op.kazna || 0 : 0); if (!naj || k > naj.k) naj = { k, x: Math.round(x), y: Math.round(y), rot };
      } }
    return naj;
  }
  const ROT = (nx, ny) => NOR.findIndex(n => n[0] === nx && n[1] === ny);

  /* pult ispred zida: iza njega ostaje radni prostor, ispred prolaz, licem prema ulazu */
  function pult(o, l, q, op) {
    const pod = l.filter(x => x.z0 < 1000 && kat(x).tip !== 'tepih'), vr = o.vrata.map(v => ({ r: v.r, c: sred(v.r) })), v0 = vr[0], T = kat(q).tip, isti = l.filter(x => kat(x).tip === T), svi = l.filter(x => PULT.includes(kat(x).tip)); let naj = null;
    for (const z of o.Z) {
      const naZ = pod.filter(x => x.zid === z.id && kat(x).tip !== 'obloga'), pz = o.prozori.some(p => p.z === z && p.dno < 1400), poz = new Set([z.crtez / 2, q.w / 2, z.crtez - q.w / 2]); for (let s = q.w / 2; s <= z.crtez - q.w / 2; s += 100) poz.add(s); naZ.forEach(x => poz.add(x.s + x.w / 2)); isti.forEach(x => { const f = trag(o, x), c = (f.cx - z.x1) * z.ux + (f.cy - z.y1) * z.uy; for (const g of [900, 300, 0]) { poz.add(c + (x.w + q.w) / 2 + g); poz.add(c - (x.w + q.w) / 2 - g); } });
      for (const sc of poz) {
        const a = sc - q.w / 2; if (a < -1 || a + q.w > z.crtez + 1) continue; const tu = naZ.filter(x => x.s < a + q.w - 30 && x.s + x.w > a + 30), baza = tu.reduce((s, x) => Math.max(s, x.d), 0), sidro = tu.find(x => IZA_PULTA.includes(kat(x).tip));
        const dub = svi.map(x => { const f = trag(o, x); return f.nx === z.nx && f.ny === z.ny ? Math.round((f.cx - z.x1) * z.nx + (f.cy - z.y1) * z.ny - x.d / 2 - baza) : 0; }).filter(v => v >= op.iza[op.iza.length - 1] && v < 2200);
        for (const iza of [...new Set(dub.concat(op.iza))]) {
          const d0 = baza + iza, r = uzZid(z, a, q.w, q.d, d0), zad = uzZid(z, a, q.w, iza - 10, baza + 5), isp = uzZid(z, a, q.w, op.ispred, d0 + q.d); if ([r, zad, isp].some(p => o.izvan.some(v => sijece(p, v))) || vr.some(v => sijece(r, v.r) || sijece(zad, v.r))) continue;
          if (pod.some(x => { const f = trag(o, x).r; return sijece(r, f) || sijece(zad, f) || sijece(isp, f); })) continue;
          const c = sred(r), bok = [[-1, uzZid(z, a - 650, 640, iza + q.d * .5, baza)], [1, uzZid(z, a + q.w + 10, 640, iza + q.d * .5, baza)]].filter(b => !o.izvan.some(v => sijece(b[1], v)) && !pod.some(x => sijece(b[1], trag(o, x).r))).length;
          const sir = sirok(r, 450), tik = pod.some(x => !x.zid && !svi.includes(x) && sijece(sir, trag(o, x).r)), uzP = o.prozori.some(p => p.dno < 1400 && sijece(r, uzZid(p.z, p.a, p.b - p.a, 700))), krivo = svi.some(x => { const f = trag(o, x), ist = f.nx === z.nx && f.ny === z.ny, red = Math.abs((f.cx - c[0]) * z.nx + (f.cy - c[1]) * z.ny - (x.d - q.d) / 2) < 15; return !(ist && red) && sijece(sirok(r, 800), f.r); });
          let k = (bok ? 0 : -8) + (bok === 1 ? .4 : 0) - (pz ? 2.5 : 0) - (tik ? 2.5 : 0) - (uzP ? 2 : 0) - (krivo ? 4 : 0) + (sidro ? 7 - Math.abs(sidro.s + sidro.w / 2 - sc) / 350 : -Math.abs(sc - z.crtez / 2) / 2500) - Math.max(0, op.iza.indexOf(iza)) * .8 + Math.min(2, z.crtez / 4000);
          for (const g of [a, z.crtez - a - q.w]) if (g > 5 && g < 600) k -= 1;
          if (v0) { const dx = v0.c[0] - c[0], dy = v0.c[1] - c[1], u = Math.hypot(dx, dy) || 1; k += (dx * z.nx + dy * z.ny) / u * 2.2 - (u < 1900 ? (1900 - u) / 400 : 0); }
          for (const x of isti) { const f = trag(o, x), ist = f.nx === z.nx && f.ny === z.ny, red = Math.abs((f.cx - c[0]) * z.nx + (f.cy - c[1]) * z.ny) < 15; k += ist && red ? 4 - Math.hypot(f.cx - c[0], f.cy - c[1]) / 2500 : ist ? .5 : -2; }
          if (!naj || k > naj.k) naj = { k, x: Math.round(c[0]), y: Math.round(c[1]), rot: ROT(z.nx, z.ny) };
        }
      }
    }
    return naj;
  }
  /* pravilna mreža istih komada: koliko ih stane u redove, najviše n */
  function mreza(o, l, q, n, op) {
    const e = kat(q), pr = l.filter(x => x.z0 < 1000 && !smije(x, q)).map(x => sirok(trag(o, x).r, op.razmak)), iz = o.izvan.map(r => sirok(r, op.zid)), F = o.okv, isti = l.filter(x => x.kat === q.kat && !x.zid), cilj = op.cilj || (isti.length ? sred(trag(o, isti[isti.length - 1]).r) : o.sr); let naj = null;
    for (const rot of op.rot || [0, 3]) {
      const nx = NOR[rot][0], a = (nx ? q.d : q.w) + 2 * (nx ? op.sy : op.sx), b = (nx ? q.w : q.d) + 2 * (nx ? op.sx : op.sy), pa = a + op.med, pb = b + op.med, st0 = 100;
      for (let ox = 0; ox < pa; ox += st0) for (let oy = 0; oy < pb; oy += st0) {
        const c = []; for (let x = F.x0 + a / 2 + ox; x <= F.x1 - a / 2; x += pa) for (let y = F.y0 + b / 2 + oy; y <= F.y1 - b / 2; y += pb) { const r = { x0: x - a / 2, y0: y - b / 2, x1: x + a / 2, y1: y + b / 2 }; if (iz.some(w => sijece(r, w)) || pr.some(w => sijece(r, w)) || o.vrata.some(w => sijece(r, w.r))) continue; c.push({ x: Math.round(x), y: Math.round(y), rot, u: Math.hypot(x - cilj[0], y - cilj[1]) }); }
        if (!c.length) continue; c.sort((p, r) => p.u - r.u); const v = c.slice(0, n), k = v.length * 10 - v.reduce((s, p) => s + p.u, 0) / v.length / 1000 - (rot === (op.rot || [0])[0] ? 0 : .2); if (!naj || k > naj.k + 1e-6) naj = { k, l: v };
      }
    }
    return naj ? naj.l : [];
  }
  /* koliko prostora oko komada traže ljudi i stolice; zid i razmak do ostalih */
  const RAZMAK = {
    stosast: { sx: 520, sy: 560, med: 300, razmak: 500, zid: 300 }, sto: { sx: 40, sy: 460, med: 250, razmak: 450, zid: 80 }, oksto: { sx: 40, sy: 470, med: 200, razmak: 350, zid: 80 }, gondola: { sx: 0, sy: 0, med: 1100, razmak: 1050, zid: 1000 }, izlsto: { sx: 0, sy: 0, med: 1100, razmak: 1000, zid: 900 }, nakitstub: { sx: 0, sy: 0, med: 900, razmak: 850, zid: 700 },
    stalak: { sx: 0, sy: 0, med: 900, razmak: 850, zid: 500 }, tretman: { sx: 550, sy: 300, med: 200, razmak: 200, zid: 50 }, manikir: { sx: 100, sy: 560, med: 300, razmak: 350, zid: 100 }, vpult: { sx: 0, sy: 0, med: 1000, razmak: 950, zid: 900 }, uredsto: { sx: 0, sy: 750, med: 400, razmak: 300, zid: 50 }
  };
  const RED = Object.keys(RAZMAK).filter(t => !PULT.includes(t)), uMrezi = e => RED.includes(e.tip) && (e.tip !== 'sto' && e.tip !== 'oksto' || e.uloga === 'kafic' || e.uloga === 'visoki');
  /* kafanski stolovi ispred klupe uz zid: s jedne strane klupa, s druge stolica */
  function uzKlupu(o, l, q) {
    for (const x of l) { if (kat(x).tip !== 'zklupa') continue; const z = o.z(x.zid), n = Math.max(1, Math.floor(x.w / 950)); for (let i = 0; i < n; i++) { const s = x.s + (i + .5) * x.w / n, c = G.naZidu(z, s, x.d + 40 + q.d / 2), p = Object.assign({}, q, { x: Math.round(c[0]), y: Math.round(c[1]), rot: ROT(-z.nx, -z.ny), st: 1 }), r = trag(o, p).r, sa = uzZid(z, s - q.w / 2, q.w, q.d + 520, x.d + 40); if (o.izvan.some(v => sijece(sa, v)) || o.vrata.some(v => sijece(sa, v.r)) || l.some(v => v !== x && v.z0 < 1000 && !smije(v, p) && sijece(sa, trag(o, v).r))) continue; return { x: p.x, y: p.y, rot: p.rot, st: 1, r }; } }
    return null;
  }

  function nadjiPod(o, l, q, sirine, strog) {
    const e = kat(q), t = e.tip, g = glavni(o, l), sr = o.sr.slice();
    const nadji = f => { for (const w of sirine) { const p = Object.assign({}, q, { w, d: e.kvadrat ? w : q.d }), r = f(p); if (r) return Object.assign(r, { w, d: p.d }); } return null; }, sofa = l.find(x => /sofa|ugaona/.test(kat(x).tip)), tv = l.find(x => /^tv|hsto|ekran/.test(kat(x).tip)), krev = l.find(x => /^h?krevet$/.test(kat(x).tip));
    if (e.uloga === 'kafic' && t === 'oksto') { const n = nadji(p => uzKlupu(o, l, p)); if (n) return n; }
    if (PULT.includes(t)) { const r = nadji(p => pult(o, l, p, { iza: t === 'bar' ? [1050, 900] : t === 'vpult' ? [900, 800] : [1050, 900, 800], ispred: t === 'uredsto' ? 700 : t === 'bar' ? 1100 : PROLAZ })) || nadji(p => pult(o, l, p, { iza: [900, 750], ispred: 600 })); if (r) return r; if (t === 'bar') return null; const R = RAZMAK[t] || RAZMAK.uredsto; return nadji(p => mreza(o, l, p, 1, R)[0]) || null; }
    if (uMrezi(e)) { const R = RAZMAK[t], d = t === 'stosast' ? { rot: o.okv.x1 - o.okv.x0 >= o.okv.y1 - o.okv.y0 ? [0, 3] : [3, 0] } : {}; return nadji(p => mreza(o, l, p, 1, Object.assign({}, R, d))[0]) || (strog ? null : nadji(p => mreza(o, l, p, 1, Object.assign({}, R, d, { razmak: Math.min(R.razmak, 300), zid: Math.min(R.zid, 60) }))[0])) || null; }
    if (t === 'frizstolica') { for (const x of l) { if (kat(x).tip !== 'frizmjesto') continue; const z = o.z(x.zid), c = G.naZidu(z, x.s + x.w / 2, x.d + 330 + q.d / 2), p = Object.assign({}, q, { x: Math.round(c[0]), y: Math.round(c[1]), rot: ROT(-z.nx, -z.ny) }), r = trag(o, p).r; if (!o.izvan.some(v => sijece(r, v)) && !l.some(v => sijece(r, trag(o, v).r))) return p; } return naPodu(o, l, q, { razmak: 300, zid: 300, rot: [0], cilj: sr }); }
    if (t === 'puf') { const u = l.find(x => kat(x).tip === 'izlsto'), c = u ? [u.x, u.y] : sr; return nadji(p => naPodu(o, l, p, { razmak: u ? 60 : 600, zid: 600, rot: u ? [u.rot, (u.rot + 1) % 4] : [0, 3], cilj: c })) || nadji(p => naPodu(o, l, p, { razmak: 400, zid: 0, rot: [0, 3], cilj: c })); }
    if (t === 'rashladna') { const b = l.find(x => /bar|kasa/.test(kat(x).tip)); if (b) { const f = trag(o, b); for (const sm of [1, -1]) { const n = nadji(p => { const u = b.w / 2 + p.w / 2 + 5, v = (b.d - p.d) / 2, x = Object.assign({}, p, { x: Math.round(f.cx + f.ny * sm * u + f.nx * v), y: Math.round(f.cy - f.nx * sm * u + f.ny * v), rot: b.rot }), r = trag(o, x).r; return o.izvan.some(w => sijece(r, w)) || o.vrata.some(w => sijece(r, w.r)) || l.some(w => w.z0 < 1000 && sijece(r, trag(o, w).r)) ? null : { x: x.x, y: x.y, rot: x.rot }; }); if (n) return n; } } return nadji(p => naPodu(o, l, p, { razmak: 600, zid: 0, rot: [0, 1, 2, 3], cilj: sr })); }
    if (t === 'pregrada') { const c = sofa && krev ? [(trag(o, sofa).cx + trag(o, krev).cx) / 2, (trag(o, sofa).cy + trag(o, krev).cy) / 2] : sr; return nadji(p => naPodu(o, l, p, { razmak: 60, zid: 0, rot: krev && trag(o, krev).ny ? [1, 0] : [0, 1], kazna: 400, cilj: c })); }
    if (t === 'otok' || t === 'sank') { const v = g || { nx: 0, ny: 1, cx: sr[0], cy: 0 }, iza = t === 'sank' ? 450 : 0, r0 = ROT(-v.nx, -v.ny), r1 = ROT(Math.abs(v.ny), Math.abs(v.nx)); for (const [ra, zi, raz] of [[1000, PROLAZ, 1], [PROLAZ, PROLAZ, 1], [PROLAZ, 0, 1], [750, 0, 0], [600, 0, 0]].slice(0, strog ? 3 : 5)) { const n = nadji(p => { const f = 300 + 1050 + p.d / 2; return naPodu(o, l, p, { razmak: ra, zid: zi, iza, rot: raz ? [r0] : [r0, r1], kazna: 600, cilj: [v.cx + v.nx * f, v.cy + v.ny * f] }); }); if (n) return n; } return null; }
    if (t === 'sto' || t === 'oksto') { const cilj = g ? [sr[0] + g.nx * 500, sr[1] + g.ny * 500] : sofa ? [sr[0] * 2 - trag(o, sofa).cx, sr[1] * 2 - trag(o, sofa).cy] : sr, rot = g && g.nx ? [3, 0] : [0, 3]; for (const [ra, i] of [[600, 420], [350, 420], [120, 400], [60, 0]].slice(0, strog ? 2 : 4)) { const n = nadji(p => naPodu(o, l, p, { razmak: ra, zid: 60, iza: i, ispred: i, rot, cilj })); if (n) return n; } return null; }
    if (t === 'sofa' || t === 'ugaona' || t === 'kadasam') {
      let naj = null; const f = tv && trag(o, tv);
      for (const w of sirine) { for (const z of o.Z) for (const i of intervali(o, z, Object.assign({}, q, { w, z0: 0, h: 800 }), l)) { const L = i[1] - i[0]; if (L < w) continue; const kan = new Set([i[0], i[1] - w, i[0] + (L - w) / 2]); if (f && z.nx === -f.nx && z.ny === -f.ny) kan.add(st((f.cx - z.x1) * z.ux + (f.cy - z.y1) * z.uy - w / 2, i[0], i[1] - w));
        for (const s of kan) { const r = uzZid(z, s, w, q.d), pp = uzZid(z, s, w, 700, q.d); if (o.izvan.some(x => sijece(pp, x)) || l.some(x => x.z0 < 900 && !smije(x, q) && sijece(pp, trag(o, x).r))) continue; const kr = sred(r); let k = -Math.abs(L / 2 - (s - i[0]) - w / 2) / 900; if (t === 'ugaona') k += s + w > z.crtez - 5 ? 6 : 0; if (f) { const naspr = z.nx === -f.nx && z.ny === -f.ny, ud = Math.abs((kr[0] - f.cx) * f.nx + (kr[1] - f.cy) * f.ny); k += naspr ? 8 - Math.abs((kr[0] - f.cx) * z.ux + (kr[1] - f.cy) * z.uy) / 250 - Math.max(0, ud - 3300) / 300 : f.nx * z.nx + f.ny * z.ny ? -4 : 0; } if (!naj || k > naj.k) naj = { k, x: Math.round(kr[0]), y: Math.round(kr[1]), rot: ROT(z.nx, z.ny), w, d: q.d }; } }
        if (f && t === 'sofa') for (const ud of [3000, 2700, 2400]) { const x = f.cx + f.nx * ud, y = f.cy + f.ny * ud, p = Object.assign({}, q, { w, x, y, rot: ROT(-f.nx, -f.ny) }), r = trag(o, p).r; if (o.izvan.some(v => sijece(r, v)) || o.vrata.some(v => sijece(r, v.r)) || l.some(v => sijece(sirok(r, 50), trag(o, v).r))) continue; if (!naj || naj.k < 5) naj = { k: 5, x: Math.round(x), y: Math.round(y), rot: p.rot, w, d: q.d }; }
        if (naj) return naj; }
      return null;
    }
    if (t === 'klub') { const f = sofa && trag(o, sofa), cilj = f ? [f.cx + f.nx * (sofa.d / 2 + 350 + q.d / 2) - (kat(sofa).tip === 'ugaona' ? f.ny * 300 + f.nx * 550 : 0), f.cy + f.ny * (sofa.d / 2 + 350 + q.d / 2) + (kat(sofa).tip === 'ugaona' ? f.nx * 300 - f.ny * 550 : 0)] : sr, rot = [f && f.nx ? 3 : 0]; return nadji(p => naPodu(o, l, p, { razmak: 250, zid: 300, rot, cilj })) || nadji(p => naPodu(o, l, p, { razmak: 60, zid: 100, rot, cilj })); }
    if (t === 'tepih') { const f = sofa ? trag(o, sofa) : krev ? trag(o, krev) : null, kl = l.find(x => kat(x).tip === 'klub'), cilj = kl ? [kl.x, kl.y] : f && sofa ? [f.cx + f.nx * 1000, f.cy + f.ny * 1000] : f ? [f.cx + f.nx * 500, f.cy + f.ny * 500] : sr; return nadji(p => naPodu(o, [], p, { razmak: 0, zid: 50, rot: [f && f.nx ? 3 : 0, f && f.nx ? 0 : 3], kazna: 100, cilj })); }
    if (STOL.includes(t)) { for (const x of l) { const tt = kat(x).tip; if (t !== 'barska' ? !/radni|toaletni|hsto/.test(tt) : !/sank|otok/.test(tt)) continue; if (tt === 'radniug') { const f = trag(o, x), c = [f.cx + f.ny * (x.w / 2 - 1010) - f.nx * (x.d / 2 - 1000), f.cy - f.nx * (x.w / 2 - 1010) - f.ny * (x.d / 2 - 1000)], p = Object.assign({}, q, { x: Math.round(c[0]), y: Math.round(c[1]), rot: ROT(-f.nx, -f.ny) }); if (!l.some(v => STOL.includes(kat(v).tip) && sijece(trag(o, p).r, trag(o, v).r))) return p; continue; } const f = trag(o, x), n = Math.max(1, Math.floor(x.w / 750)), sm = t === 'barska' ? -1 : 1; for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * (x.w / n), ud = x.d / 2 + (t === 'barska' ? 230 : 160), p = Object.assign({}, q, { x: Math.round(f.cx + f.nx * sm * ud + f.ny * u), y: Math.round(f.cy + f.ny * sm * ud - f.nx * u), rot: ROT(-f.nx * sm, -f.ny * sm) }), r = trag(o, p).r; if (!o.izvan.some(v => sijece(r, v)) && !l.some(v => !smije(v, p) && sijece(r, trag(o, v).r)) && !l.some(v => STOL.includes(kat(v).tip) && sijece(r, trag(o, v).r))) return p; } } return naPodu(o, l, q, { razmak: 80, zid: 80, rot: [0], cilj: sr }); }
    if (t === 'fotelja' && !sofa && !l.some(x => kat(x).tip === 'klub')) { let naj = null; o.Z.forEach(z => { if (!z.ispupcen) return; for (const kut of [0, 1]) { const c = kut ? G.naZidu(z, q.d / 2 + 130, q.w / 2 + 130) : G.naZidu(z, q.w / 2 + 130, q.d / 2 + 130), n = naPodu(o, l, q, { razmak: 120, zid: 60, rot: [kut ? ROT(z.ux, z.uy) : ROT(z.nx, z.ny)], cilj: c }); if (n && (!naj || n.k > naj.k)) naj = n; } }); if (naj) return naj; }
    if (t === 'fotelja') { const kl = l.find(x => kat(x).tip === 'klub'), f = sofa && trag(o, sofa); let cilj = sr, rot = 2; if (f) { const c1 = kl ? [kl.x, kl.y] : [f.cx + f.nx * 1100, f.cy + f.ny * 1100]; let nb = null; for (const sm of [1, -1]) { const ux = f.ny * sm, uy = -f.nx * sm, r0 = ROT(-ux, -uy), c2 = [c1[0] + ux * 1300, c1[1] + uy * 1300], n = naPodu(o, l, q, { razmak: 120, zid: 60, rot: [r0], cilj: c2 }); if (n && (!nb || n.k > nb.k)) nb = n; } if (nb) return Object.assign(nb, { w: q.w, d: q.d }); } return naPodu(o, l, q, { razmak: 80, zid: 60, rot: [rot, 0, 1, 3], cilj }); }
    /* biljka i lampa idu u slobodan ugao */
    let naj = null; const isti = l.filter(x => x.kat === q.kat); o.Z.forEach(z => { if (!z.ispupcen) return; const c2 = G.naZidu(z, q.w / 2 + 60, q.d / 2 + 60), rot = t === 'ogproba' ? ROT(z.nx, z.ny) : 0, n = naPodu(o, l, q, { razmak: t === 'ogproba' ? 80 : 20, zid: 20, rot: [rot], cilj: c2 }); if (!n) return; if (isti.some(x => Math.hypot(x.x - n.x, x.y - n.y) < 1500)) n.k -= 1500; if (!naj || n.k > naj.k + 100) naj = n; }); return naj || naPodu(o, l, q, { razmak: 20, zid: 20, rot: [0], cilj: sr });
  }

  const OD = 'Za slaganje upišite širinu i dubinu prostora.';
  function dodaj(m, k, x) {
    x = x || {}; const o = okolina(m, x.P, x.dio), e = K.E[k]; if (!o.k.uMjerilu) return { ok: false, poruka: OD };
    /* u spojenoj prostoriji element prvo traži mjesto u dijelu kojem pripada */
    if (!x.dio && spoj(m)) { for (const d of dijeloviSpoja(m)) if (e.sobe.includes(d.tip)) { const r = dodaj(m, k, Object.assign({}, x, { dio: d.r })); if (r.ok) return r; } }
    const zelja = x.w || e.w0, sir = x.tacno ? [zelja] : [zelja].concat(e.w.filter(v => v < zelja).reverse()), q = komad(k, { w: zelja, iz: x.iz || null }, o.H), n = e.gdje === 'pod' ? nadjiPod(o, m.elements, q, sir) : nadjiZid(o, m.elements, q, sir);
    if (!n) return { ok: false, poruka: `${e.n}: nema slobodnog mjesta ni za najmanju širinu.` };
    if (n.z) Object.assign(q, { zid: n.z.id, s: n.s, w: n.w }); else Object.assign(q, { x: n.x, y: n.y, rot: n.rot, w: n.w || q.w, d: n.d || q.d }, n.st ? { st: n.st } : {});
    m.elements.push(q); return { ok: true, kom: q, manji: q.w < zelja, poruka: `${e.n}${q.zid ? `: dodano na ${G.nazivZida(n.z, 'uz')}` : ': dodano'}${q.w < zelja ? `, širina ${cm(q.w)} cm jer toliko ima mjesta` : ''}.` };
  }

  /* više istih komada odjednom, složenih u red */
  function dodajVise(m, k, n, x) {
    x = x || {}; const e = K.E[k], l = []; if (e.gdje === 'pod' && uMrezi(e) && n > 1) {
      const o = okolina(m, x.P, x.dio); if (!o.k.uMjerilu) return l; if (e.uloga === 'kafic' && e.tip === 'oksto') while (l.length < n) { const q = komad(k, { w: x.w || e.w0, iz: x.iz || null }, o.H), p = uzKlupu(o, m.elements, q); if (!p) break; Object.assign(q, { x: p.x, y: p.y, rot: p.rot, st: p.st }); m.elements.push(q); l.push(q); }
      const red = l.length ? 0 : 1; for (const w of [x.w || e.w0].concat(e.w.filter(v => v < (x.w || e.w0)).reverse())) { if (l.length >= n) break; const q0 = komad(k, { w, iz: x.iz || null }, o.H), p = mreza(o, m.elements, q0, n - l.length, Object.assign({}, RAZMAK[e.tip], e.uloga === 'kafic' && o.prozori[0] ? { cilj: G.naZidu(o.prozori[0].z, (o.prozori[0].a + o.prozori[0].b) / 2, 900) } : {})); if (!p.length || (red && p.length < Math.min(2, n) && w !== e.w[0])) continue; for (const c of p) { const q = Object.assign({}, q0, { id: noviId(), x: c.x, y: c.y, rot: c.rot }); m.elements.push(q); l.push(q); } break; }
      return l;
    }
    for (let i = 0; i < n; i++) { const r = dodaj(m, k, x); if (!r.ok) break; l.push(r.kom); } return l;
  }

  /* ---------- stolice koje idu uz sto, šank ili otok ---------- */
  const IZA = /^(recepcija|salter|kasa)$/, imaStolice = q => /^(sto|oksto|sank|otok|bar|uredsto|stosast|manikir|recepcija|salter|kasa)$/.test(kat(q).tip);
  const najviseStolica = q => { const t = kat(q).tip; return t === 'oksto' ? (q.w >= 1000 ? 4 : 2) : t === 'sto' ? 2 * Math.max(1, Math.floor(q.w / 590)) : t === 'uredsto' ? (q.w >= 1400 ? 3 : 2) : t === 'stosast' ? 2 * Math.max(1, Math.floor(q.w / 660)) + 2 : t === 'manikir' ? 2 : IZA.test(t) ? Math.max(1, Math.floor(q.w / 1000)) : Math.max(1, Math.floor(q.w / 560)); };
  const brojStolica = q => !imaStolice(q) ? 0 : Math.min(najviseStolica(q), q.st == null ? (/^(otok|kasa)$/.test(kat(q).tip) ? 0 : IZA.test(kat(q).tip) ? 1 : 99) : q.st);
  function stolice(o, q, l) {
    const n = brojStolica(q); if (!n) return []; const f = trag(o, q), t = kat(q).tip, r = [], bar = t === 'sank' || t === 'otok' || t === 'bar', k2 = bar || kat(q).uloga === 'visoki' ? 'barska' : 'stolica', stavi = (u, d, sm, k) => r.push({ k, x: f.cx + f.ny * u + f.nx * d * sm, y: f.cy - f.nx * u + f.ny * d * sm, rot: ROT(-f.nx * sm, -f.ny * sm) });
    if (bar) for (let i = 0; i < n; i++) stavi((i - (n - 1) / 2) * Math.min(620, q.w / n), q.d / 2 + 210, t === 'bar' ? 1 : -1);
    else if (IZA.test(t)) for (let i = 0; i < n; i++) stavi((i - (n - 1) / 2) * q.w / n, q.d / 2 + 260, -1, 'urstolica');
    else if (t === 'uredsto') { stavi(0, q.d / 2 + 230, -1, 'urstolica'); for (let i = 1; i < n; i++) stavi(n === 2 ? 0 : (i - 1.5) * Math.min(760, q.w / 2), q.d / 2 + 290, 1); }
    else if (t === 'manikir') { stavi(0, q.d / 2 + 200, 1); if (n > 1) stavi(0, q.d / 2 + 200, -1); }
    else if (t === 'stosast') { const c = Math.min(Math.floor(q.w / 660), Math.ceil(n / 2)), m2 = Math.min(c, n - c), kr = n - c - m2; for (const [k, s] of [[c, 1], [m2, -1]]) for (let i = 0; i < k; i++) stavi((i - (k - 1) / 2) * q.w / k, q.d / 2 + 190, s, 'urstolica'); for (let i = 0; i < kr; i++) { const s = i ? -1 : 1; r.push({ k: 'urstolica', x: f.cx + f.ny * s * (q.w / 2 + 190), y: f.cy - f.nx * s * (q.w / 2 + 190), rot: ROT(-f.ny * s, f.nx * s) }); } }
    else if (t === 'oksto') { for (let i = 0; i < n; i++) { if (i < 2) stavi(0, q.w / 2 + 170, i ? 1 : -1); else { const s = i === 2 ? 1 : -1; r.push({ x: f.cx + f.ny * s * (q.w / 2 + 170), y: f.cy - f.nx * s * (q.w / 2 + 170), rot: ROT(-f.ny * s, f.nx * s) }); } } }
    else { const a = Math.ceil(n / 2), b = n - a; for (const [c, s] of [[a, 1], [b, -1]]) for (let i = 0; i < c; i++) stavi((i - (c - 1) / 2) * (q.w / c), q.d / 2 + 180, s); }
    return r.map((p, i) => { const k3 = p.k || k2; delete p.k; return komad(k3, Object.assign(p, { id: q.id + '/' + (i + 1), tkan: q.tkan, iz: q.iz })); }).filter(p => { const w = trag(o, p).r; return !o.izvan.some(v => sijece(w, v, 20)) && !l.some(v => v !== q && v.z0 < 900 && !smije(v, p) && sijece(w, trag(o, v).r, 20)); });
  }

  /* ---------- provjere: mirne napomene, ništa se ne zabranjuje ---------- */
  function problemi(o, l) {
    const po = {}, T = new Map(l.map(q => [q, trag(o, q)])), pisi = (q, t) => { (po[q.id] = po[q.id] || []).push(t); };
    l.forEach((q, i) => {
      const t = T.get(q), e = kat(q), pod = q.z0 < 60; if (e.tip === 'tepih') return;
      if (q.zid && q.s + q.w > t.z.crtez + 2) pisi(q, `Prelazi kraj zida za ${cm(q.s + q.w - t.z.crtez)} cm.`); else if (o.izvan.some(r => sijece(t.r, r, 5))) pisi(q, 'Dio je izvan prostorije.');
      if (visoko(q) > o.H + 2) pisi(q, `Viši je od plafona za ${cm(visoko(q) - o.H)} cm.`);
      for (let j = 0; j < l.length; j++) { const w = l[j]; if (w !== q && uVisini(q, w) && !smije(q, w) && sijece(t.r, T.get(w).r, 4)) { pisi(q, `Preklapa se: ${naz(w)}.`); break; } }
      if (q.zid) for (const p of o.prozori) if (p.z === t.z && q.z0 < p.vrh - 5 && visoko(q) > p.dno + 5 && Math.min(p.b, q.s + q.w) - Math.max(p.a, q.s) > 5) pisi(q, `Zaklanja: ${p.n}.`);
      for (const v of o.vrata) if (pod ? sijece(t.r, v.r, 5) : q.zid && v.z === t.z && q.z0 < v.vrh && Math.min(v.b, q.s + q.w) - Math.max(v.a, q.s) > 5) pisi(q, `Smeta: ${v.n}.`);
      if (pod && (BLOK.includes(e.tip) || e.tip === 'otok')) { let sl = PROLAZ; const f = { x0: t.r.x0 + (t.nx ? 0 : 60), x1: t.r.x1 - (t.nx ? 0 : 60), y0: t.r.y0 + (t.ny ? 0 : 60), y1: t.r.y1 - (t.ny ? 0 : 60) }; const bl = o.izvan.concat(l.filter(w => w !== q && w.z0 < 1000 && !/stolica|barska|tepih|obloga|radijator/.test(kat(w).tip)).map(w => T.get(w).r)); for (const r of bl) { if (t.nx ? r.y0 < f.y1 && r.y1 > f.y0 : r.x0 < f.x1 && r.x1 > f.x0) { const d = t.nx > 0 ? r.x0 - t.r.x1 : t.nx < 0 ? t.r.x0 - r.x1 : t.ny > 0 ? r.y0 - t.r.y1 : t.r.y0 - r.y1; if (d >= -2 && d < sl) sl = Math.max(0, d); } } if (sl > 25 && sl < PROLAZ - 5) pisi(q, `Ispred ostaje ${cm(sl)} cm. Za prolaz je ugodno oko 90 cm.`); }
    });
    return po;
  }

  /* elementi u obliku koji čitaju tlocrt, 3D i štampa */
  function uElemente(m, P) {
    const o = okolina(m, P), van = { elementi: [], poruke: [], neStaje: [], moguce: o.k.uMjerilu, sudari: [], problemi: {}, vlastiti: true }; if (!o.k.uMjerilu) return van; pamti(m);
    if (o.nepoznati.length) van.poruke.push(`Raspored još ne računa na: ${o.nepoznati.join(', ')}. Položaj nije potvrđen.`);
    const u = q => { const t = trag(o, q), e = kat(q); van.elementi.push({ id: q.id, kat: q.kat, tip: e.tip, uloga: e.uloga || 'element', igra: e.uloga === 'igra', gore: e.gdje === 'gore', korita: e.korita, zid: q.zid, s: q.s, sir: q.w, dub: q.d, vis: q.h, z0: q.z0, cx: t.cx, cy: t.cy, nx: t.nx, ny: t.ny, r: t.r, iz: K.izgled(m, q) }); };
    for (const q of m.elements) { u(q); stolice(o, q, m.elements).forEach(u); } van.problemi = problemi(o, m.elements); return van;
  }

  /* ---------- izmjene jednog komada ---------- */
  const nadji = (m, id) => m.elements.find(q => q.id === id), bez = (m, q) => m.elements.filter(x => x !== q);
  /* koliko mjesta ima oko komada na njegovom zidu */
  function mjestoOko(m, q, P) { if (!q.zid) return null; const o = okolina(m, P), z = o.z(q.zid), l = intervali(o, z, q, bez(m, q)), c = q.s + q.w / 2, i = l.find(i => i[0] <= c && i[1] >= c); return i ? { a: i[0], b: i[1], sir: i[1] - i[0], z } : { a: q.s, b: q.s + q.w, sir: q.w, z }; }
  /* slobodno na zidu za donje i visoke, odnosno gornje elemente */
  function slobodno(m, zid, gore, P) { const o = okolina(m, P), z = o.z(zid); if (!z) return 0; return intervali(o, z, gore ? { d: 350, z0: 1450, h: 800 } : { d: 600, z0: 0, h: 900 }, m.elements).reduce((s, i) => s + (i[1] - i[0] >= 100 ? i[1] - i[0] : 0), 0); }
  function sirina(m, id, w, P) {
    const q = nadji(m, id), e = kat(q); if (e.kvadrat) { q.w = q.d = w; return { ok: true }; } if (!q.zid || w <= q.w) { if (q.zid) { const i = mjestoOko(m, q, P); if (Math.abs(q.s + q.w - i.b) < 3 && q.s - i.a > 3) q.s += q.w - w; } q.w = w; return { ok: true }; }
    const i = mjestoOko(m, q, P); if (w <= i.sir + .5) { if (q.s + w > i.b) q.s = Math.round(i.b - w); q.w = w; return { ok: true }; }
    /* susjedi u istom nizu se pomjere ako iza njih ima mjesta */
    const o = okolina(m, P), niz = bez(m, q).filter(x => x.zid === q.zid && uVisini(x, q)), fali = w - i.sir;
    for (const sm of [1, -1]) { const po = []; let rub = sm > 0 ? q.s + q.w : q.s, pun = true; while (pun) { const n = niz.find(x => !po.includes(x) && Math.abs(sm > 0 ? x.s - rub : x.s + x.w - rub) < 3); if (n) { po.push(n); rub = sm > 0 ? n.s + n.w : n.s; } else pun = false; } if (!po.length) continue; const zad = po[po.length - 1], sl = mjestoOko(m, zad, P), pro = sm > 0 ? sl.b - zad.s - zad.w : zad.s - sl.a; if (pro >= fali - .5) { po.forEach(x => { x.s = Math.round(x.s + sm * fali); }); q.s = Math.round(sm > 0 ? i.a : i.b + 0 - w); if (sm < 0) q.s = Math.round(i.b - w); q.w = w; return { ok: true, pomjereni: po.length }; } }
    return { ok: false, najvise: Math.floor(i.sir), poruka: `Na ovom mjestu stane najviše ${cm(Math.floor(i.sir))} cm.` };
  }
  /* strelice: do slobodnog mjesta, a kad ga nema zamijeni se s prvim susjedom */
  function pomakni(m, id, sm, P) {
    const q = nadji(m, id); if (!q.zid) return { ok: false }; const i = mjestoOko(m, q, P), pro = sm > 0 ? i.b - q.s - q.w : q.s - i.a; if (pro > 2) { q.s = Math.round(q.s + sm * Math.min(50, pro)); return { ok: true }; }
    const n = bez(m, q).find(x => x.zid === q.zid && uVisini(x, q) && kat(x).gdje === kat(q).gdje && Math.abs(sm > 0 ? x.s - q.s - q.w : x.s + x.w - q.s) < 4); if (!n) return { ok: false, poruka: 'Dalje nema mjesta na ovom zidu.' };
    if (sm > 0) { n.s = q.s; q.s = n.s + n.w; } else { q.s = n.s; n.s = q.s + q.w; } return { ok: true, zamjena: naz(n) };
  }
  /* povlačenje: komad uz zid klizi po zidu na kojem je prst, slobodan komad ide po podu */
  function povuci(m, id, p, P, hvat) {
    const q = nadji(m, id), o = okolina(m, P), h = hvat || 0;
    if (q.zid) {
      let naj = null; for (const z of o.Z) { const s = (p[0] - z.x1) * z.ux + (p[1] - z.y1) * z.uy, d = (p[0] - z.x1) * z.nx + (p[1] - z.y1) * z.ny, van = Math.max(0, -s, s - z.crtez), u = Math.hypot(van, d < 0 ? d * .5 : d) - (z.id === q.zid ? 350 : 0); if (z.crtez >= q.w - 1 && (!naj || u < naj.u)) naj = { u, z, s }; } if (!naj) return;
      const L = naj.z.crtez; let s = st(naj.s - h, 0, Math.max(0, L - q.w)), n = null; const rub = [0, L - q.w]; for (const x of bez(m, q)) if (x.zid === naj.z.id && uVisini(x, q)) rub.push(x.s + x.w, x.s - q.w); if (/napa/.test(q.kat)) m.elements.filter(x => x.zid === naj.z.id && /ploca|sporet/.test(x.kat)).forEach(x => rub.push(x.s + x.w / 2 - q.w / 2)); rub.forEach(r => { if (r >= 0 && r <= L - q.w + 1 && Math.abs(r - s) < 70 && (n == null || Math.abs(r - s) < Math.abs(n - s))) n = r; });
      q.zid = naj.z.id; q.s = n != null ? Math.round(n) : Math.round(s / 10) * 10; return;
    }
    let x = p[0], y = p[1]; const t = trag(o, Object.assign({}, q, { x, y })), a = t.r.x1 - t.r.x0, b = t.r.y1 - t.r.y0; x = st(x, a / 2, o.k.W - a / 2); y = st(y, b / 2, o.k.D - b / 2);
    if (x - a / 2 < 80) x = a / 2; if (o.k.W - x - a / 2 < 80) x = o.k.W - a / 2; if (y - b / 2 < 80) y = b / 2; if (o.k.D - y - b / 2 < 80) y = o.k.D - b / 2; q.x = Math.round(x / 10) * 10; q.y = Math.round(y / 10) * 10;
  }
  /* poslije puštanja: mali preklop se sam ispravi na najbliže slobodno mjesto */
  function smjesti(m, id, P) { const q = nadji(m, id); if (!q || !q.zid) return; const o = okolina(m, P), z = o.z(q.zid); let n = null; for (const i of intervali(o, z, q, bez(m, q))) { if (i[1] - i[0] < q.w - .5) continue; const s = st(q.s, i[0], i[1] - q.w); if (n == null || Math.abs(s - q.s) < Math.abs(n - q.s)) n = s; } if (n != null && Math.abs(n - q.s) <= Math.max(450, q.w * .75)) q.s = Math.round(n); }
  /* puštanje poslije povlačenja: slobodno mjesto, pa zamjena reda s komadima koji su tu, a ako ni to ne ide vraća se odakle je krenuo */
  function pusti(m, id, od, P) {
    const q = nadji(m, id); if (!q || !q.zid) return {}; smjesti(m, id, P); const na = () => bez(m, q).filter(x => x.zid === q.zid && uVisini(x, q) && Math.min(x.s + x.w, q.s + q.w) - Math.max(x.s, q.s) > 3), l = na(); if (!l.length) return {};
    if (od.zid === q.zid) {
      const sm = q.s > od.s ? 1 : -1, c = q.s + q.w / 2, ug = x => kat(x).uloga === 'ugaoni', /* ugaoni ostaje u uglu, red se mijenja samo do njega */ red = ug(q) ? [] : bez(m, q).filter(x => x.zid === q.zid && !ug(x) && uVisini(x, q) && (sm > 0 ? x.s >= od.s + q.w - 3 && x.s + x.w / 2 <= c + x.w / 2 - 1 : x.s + x.w <= od.s + 3 && x.s + x.w / 2 >= c - x.w / 2 + 1)).sort((a, b) => sm * (a.s - b.s)), stari = red.map(x => x.s);
      if (red.length && red.every(x => kat(x).gdje === kat(q).gdje)) { const z = red[red.length - 1], kraj = sm > 0 ? z.s + z.w : z.s; red.forEach(x => { x.s -= sm * q.w; }); q.s = Math.round(sm > 0 ? kraj - q.w : kraj); if (!na().length && red.every(x => x.s > -2)) return { zamjena: red.length }; red.forEach((x, i) => { x.s = stari[i]; }); }
    }
    q.zid = od.zid; q.s = od.s; return { vraceno: true, poruka: `Tu nema mjesta za: ${naz(q)}. Vraćeno je na staro mjesto.` };
  }
  /* početni raspored za prostorije za koje u izlogu nema rada */
  function pocetni(m, P) { const p = P || NA.model.provjeri(m), nije = []; m.elements = []; m.modelId = m.modelLayout = null; for (const [k, w] of K.POCETNI[m.purpose] || (K.POCETNE[m.projectType] || {}).lista || []) { const r = dodaj(m, k, { w, P: p }); if (!r.ok) nije.push(K.E[k].n); } return nije.length ? [`Nije stalo: ${[...new Set(nije)].join(', ')}.`] : []; }
  function dupliraj(m, id, P) { const q = nadji(m, id), o = okolina(m, P), n = Object.assign({}, q, { id: noviId() }); if (q.zid) { const naZ = intervali(o, o.z(q.zid), q, m.elements).filter(i => i[1] - i[0] >= q.w - .5).map(i => st(q.s + q.w, i[0], i[1] - q.w)).sort((a, b) => Math.abs(a - q.s) - Math.abs(b - q.s))[0]; if (naZ != null) { n.s = Math.round(naZ); m.elements.push(n); return { ok: true, kom: n }; } const r = dodaj(m, q.kat, { w: q.w, tacno: 1, P }); if (r.ok) Object.assign(r.kom, { front: q.front, tkan: q.tkan, h: q.h, d: q.d }); return r; } const f = trag(o, q), p = naPodu(o, m.elements, q, { razmak: 50, zid: 20, rot: [q.rot], cilj: [q.x + f.ny * (q.w + 60), q.y - f.nx * (q.w + 60)] }); if (!p) return { ok: false, poruka: `${naz(q)}: nema slobodnog mjesta za još jedan.` }; Object.assign(n, { x: p.x, y: p.y }); m.elements.push(n); return { ok: true, kom: n }; }
  const zamjene = q => { const e = kat(q), gr = BLOK.includes(e.tip) && e.h < 1300 ? x => BLOK.includes(x.tip) && x.h < 1300 : BLOK.includes(e.tip) ? x => BLOK.includes(x.tip) && x.h > 1300 : x => x.tip === e.tip || (x.grupa === e.grupa && x.gdje === e.gdje && Math.abs(x.d - e.d) < 120); return Object.values(K.E).filter(x => x.gdje === e.gdje && x.id !== e.id && gr(x) && x.sobe.some(s => e.sobe.includes(s)) && (x.uredjaj ? x.w.some(w => Math.abs(w - q.w) < 11) : q.w >= x.w[0] - 1 && q.w <= (x.max || 1200))); };
  function zamijeni(m, id, k) { const q = nadji(m, id), e = K.E[k], s = kat(q); q.kat = k; q.d = e.d; q.z0 = e.z0; q.h = (e.h === s.h || (e.h > 2000 && s.h > 2000)) && e.z0 === s.z0 ? q.h : e.h; const H = m.room.heightMm || 2600; if (q.z0 + q.h > H - 20) q.h = Math.max(300, H - 20 - q.z0); return q; }
  /* zid koji je nestao promjenom oblika */
  function poslijeOblika(m, stara) { const s = stara ? { room: stara, openings: m.openings } : ZAD.get(m); if (m.elements && m.elements.length) { const r = prilagodi(m, s); return r; } return { ok: true, poruke: [] }; }

  /* ---------- nove mjere: sve ostaje uz svoj zid i ugao, stisne se ili pomjeri ---------- */
  const ZAD = new WeakMap(), spoj = m => m.room.shape === 'spoj' && Array.isArray(m.room.dijelovi) && m.room.dijelovi.length > 0, pamti = m => { ZAD.set(m, { room: JSON.parse(JSON.stringify(m.room)), openings: JSON.parse(JSON.stringify(m.openings)) }); };
  const OTISAK = q => [q.kat, q.zid, q.s, q.x, q.y, q.rot, q.w, q.d, q.h, q.z0].join(), mjereIste = (a, b) => ['shape', 'widthMm', 'depthMm', 'notchCorner', 'notchWidthMm', 'notchDepthMm', 'heightMm'].every(k => a[k] === b[k]) && JSON.stringify(a.dijelovi || 0) === JSON.stringify(b.dijelovi || 0);
  const SIDRO = { klub: /sofa|ugaona/, tepih: /klub|sofa|ugaona|krevet/, fotelja: /klub|sofa|ugaona/, stolica: /radni|toaletni|sto/, urstolica: /radni/, barska: /otok|sank|bar/, frizstolica: /frizmjesto/, oksto: /zklupa/, bar: /kafepult/, kasa: /ladicar|robapol|nakitzid/, vpult: /nakitzid/, recepcija: /obloga/, puf: /izlsto|garderober/, lampa: /sofa|fotelja/ };
  function prilagodi(m, stara, P0) {
    const P = P0 || NA.model.provjeri(m), k1 = P.kontura, por = [], van = { ok: true, poruke: por, izbaceni: [] }, S = stara && stara.room ? stara : stara ? { room: stara, openings: m.openings } : ZAD.get(m); if (!k1.uMjerilu || !m.elements.length) return van;
    for (const q of m.elements) if (q.zid && !k1.zidovi.some(z => z.id === q.zid)) q.zid = q.zid === 'w-notch-h' && k1.zidovi.some(z => z.id === 'w-top') ? 'w-top' : k1.zidovi.some(z => z.id === 'w-right') ? 'w-right' : k1.zidovi[0].id;
    const H = m.room.heightMm || 2600, vec = ZAD.get(m); if (vec && mjereIste(vec.room, m.room) && JSON.stringify(vec.openings) === JSON.stringify(m.openings)) return van;      /* već prilagođeno */
    if (spoj(m)) { stani(H); popravi(m, P, S && S.room.shape === 'spoj' ? problemi(okolina(Object.assign({}, m, { room: S.room, openings: S.openings }), null), m.elements) : {}, van); pamti(m); return van; }     /* tu elemente uz dijelove već vodi model */
    if (!S || (mjereIste(S.room, m.room) && JSON.stringify(S.openings) === JSON.stringify(m.openings))) { stani(H); popravi(m, P, {}, van); pamti(m); return van; }
    const m0 = Object.assign({}, m, { room: S.room, openings: S.openings }), P1 = NA.model.provjeri(m0), k0 = P1.kontura; if (!k0.uMjerilu) { stani(H); popravi(m, P, {}, van); pamti(m); return van; }
    /* rad iz izloga koji korisnik nije dirao slaže se iznova za nove mjere: to je uvijek ljepše od rastezanja */
    if (m.modelId && !spoj(m) && !spoj(m0)) {
      const pr = Object.assign({}, m0, { elements: [], finish: {}, finishFrom: {} }), r0 = slozi(pr, m.modelId, { ras: m.modelLayout, P: P1 }); if (r0.ok && pr.elements.length === m.elements.length && pr.elements.every((q, i) => OTISAK(q) === OTISAK(m.elements[i]))) {
        const nm = Object.assign({}, m, { elements: [], finish: {}, finishFrom: {} }), r = slozi(nm, m.modelId, { ras: m.modelLayout, P }); if (r.ok && nm.elements.length) { const st = m.elements.slice(); m.elements = nm.elements.map(q => { const i = st.findIndex(x => x.kat === q.kat); if (i > -1) { const x = st.splice(i, 1)[0]; for (const c of ['id', 'front', 'tkan', 'iz', 'izvor']) q[c] = x[c]; } return q; }); m.modelLayout = nm.modelLayout; pamti(m); van.iznova = true; por.push(...r.poruke); return van; }
      }
    }
    const o0 = okolina(m0, P1), prije = problemi(o0, m.elements), T0 = new Map(m.elements.map(q => [q.id, trag(o0, Object.assign({}, q))])), staro = new Map(m.elements.map(q => [q.id, Object.assign({}, q)])), visak = new Set();
    stani(H);
    for (const z0 of k0.zidovi) {
      const z1 = k1.zidovi.find(z => z.id === z0.id); if (!z1 || z1.crtez === z0.crtez) continue; const L0 = z0.crtez, L1 = z1.crtez;
      for (const gore of [0, 1]) {
        const l = m.elements.filter(q => q.zid === z0.id && kat(q).tip !== 'obloga' && (q.z0 >= 1000) === !!gore).sort((a, b) => a.s - b.s), lanci = []; for (const q of l) { const c = lanci[lanci.length - 1]; if (c && q.s < c.b - 3) { c.l.push(q); c.b = Math.max(c.b, q.s + q.w); c.kup = 1; } else if (c && q.s - c.b < 80) { c.g.push(q.s - c.b); c.l.push(q); c.b = q.s + q.w; } else lanci.push({ a: q.s, b: q.s + q.w, l: [q], g: [0] }); }
        for (const c of lanci) {
          const dub = Math.max(...c.l.map(q => q.d)), pros = intervali(o0, z0, { d: dub, z0: gore ? 1450 : 0, h: gore ? 600 : 850 }, m.elements.filter(q => !c.l.includes(q)).map(q => staro.get(q.id))).find(i => i[0] < (c.a + c.b) / 2 && i[1] > (c.a + c.b) / 2) || [c.a, c.b], otv = v => o0.vrata.some(x => x.z.id === z0.id && (Math.abs(x.a - v) < 60 || Math.abs(x.b - v) < 60)) || o0.prozori.some(x => x.z.id === z0.id && (Math.abs(x.a - v) < 60 || Math.abs(x.b - v) < 60));
          const A = pros[0], B = otv(pros[1]) ? pros[1] : L1 - (L0 - pros[1]), a = c.a - A, b = pros[1] - c.b, T = c.b - c.a, puni = a < 30 && b < 30, mj = B - A; if (mj < 100) { c.l.forEach(q => visak.add(q)); continue; }
          if (c.kup) { const p = b < a ? B - b - T : c.a; c.l.forEach(q => { q.s = Math.round(q.s - c.a + st(p, 0, Math.max(0, L1 - T))); }); continue; }
          let W = c.l.map(q => q.w); const raz = c.g.map(v => v < 4 ? 0 : v), uk = () => W.reduce((s, v) => s + v, 0) + raz.reduce((s, v) => s + v, 0), rast = (q, i, sm) => { const e = kat(q); if (e.uredjaj || e.kvadrat || e.uloga === 'ugaoni') return 0; return sm < 0 ? Math.max(0, W[i] - e.w[0]) : Math.max(0, (e.max || Math.max(...e.w)) - W[i]); };
          const treba = puni ? mj - uk() : Math.min(0, mj - uk()); let ost = treba; for (let g = 0; g < 6 && Math.abs(ost) > 1; g++) { const sm = Math.sign(ost), moze = c.l.map((q, i) => rast(q, i, sm)), M = sm < 0 ? moze.reduce((s, v) => s + v, 0) : moze.filter(v => v > 0).length; if (!M) break; let d = 0; W = W.map((w, i) => { const v = Math.min(moze[i], sm < 0 ? -ost * moze[i] / M : ost / M); d += v; return w + sm * v; }); ost -= sm * d; }
          while (uk() > mj + 1 && c.l.length) { const red = c.l.map((q, i) => [kat(q).uredjaj || kat(q).aparat || kat(q).uloga === 'ugaoni' ? 1 : 0, b < a ? i : -i, i]).sort((p, r) => p[0] - r[0] || p[1] - r[1]), i = red[0][2]; visak.add(c.l[i]); c.l.splice(i, 1); W.splice(i, 1); raz.splice(i, 1); raz[0] = 0; } if (!c.l.length) continue;
          if (visak.size && puni && uk() < mj - 1) { const f = c.l.map((q, i) => [rast(q, i, 1), i]).sort((p, r) => r[0] - p[0])[0]; W[f[1]] += Math.min(f[0], mj - uk()); }
          let s = a < 30 ? A : b < 30 ? B - uk() : b < a ? B - b - uk() : c.a; s = st(s, A, Math.max(A, B - uk())); c.l.forEach((q, i) => { const w = Math.floor(W[i]); s += raz[i] || 0; q.s = Math.round(s); q.w = w; s += W[i]; });
        }
      }
      for (const q of m.elements) if (q.zid === z0.id && kat(q).tip === 'obloga') { const kr = L0 - q.s - q.w; if (q.s < 30 && kr < 30) q.w = L1; else { q.w = Math.min(q.w, L1); q.s = Math.round(st(kr < q.s ? L1 - kr - q.w : q.s, 0, L1 - q.w)); } }
    }
    const o1 = okolina(m, P), pom = new Map(), pomak = q => { const a = T0.get(q.id), b = trag(o1, q); return [b.cx - a.cx, b.cy - a.cy]; }; m.elements.forEach(q => { if (q.zid && !visak.has(q)) pom.set(q.id, pomak(q)); });
    const os = (c, a, L0, L1) => { const g = c - a / 2, h = L0 - c - a / 2; return g <= h && g < 700 ? c : h < 700 ? L1 - h - a / 2 : c * L1 / L0; };
    for (const krug of [0, 1, 2]) for (const q of m.elements) { if (q.zid || pom.has(q.id)) continue; const s = SIDRO[kat(q).tip], t = T0.get(q.id), a = s && m.elements.filter(x => x !== q && s.test(kat(x).tip)).map(x => ({ x, u: Math.hypot(T0.get(x.id).cx - t.cx, T0.get(x.id).cy - t.cy) })).filter(x => x.u < 3200).sort((p, r) => p.u - r.u)[0]; if (a && !pom.has(a.x.id) && krug < 2) continue; if (a && pom.has(a.x.id)) { const p = pom.get(a.x.id); q.x = Math.round(q.x + p[0]); q.y = Math.round(q.y + p[1]); } else { q.x = Math.round(os(q.x, t.r.x1 - t.r.x0, k0.W, k1.W)); q.y = Math.round(os(q.y, t.r.y1 - t.r.y0, k0.D, k1.D)); } pom.set(q.id, pomak(q)); }
    popravi(m, P, prije, van, visak); pamti(m); return van;
    function stani(H2) { for (const q of m.elements) if (q.z0 + q.h > H2) { const e = kat(q); if (q.z0 + 300 > H2) q.z0 = Math.max(0, H2 - 20 - q.h); q.h = Math.max(Math.min(300, q.h), Math.min(q.h, H2 - 20 - q.z0)); if (e.gdje === 'gore' && q.h < 250) { q.h = Math.min(e.h, H2 - 40); q.z0 = H2 - 20 - q.h; } } }
  }
  /* ono što se poslije promjene mjera sudara dobija najbliže slobodno mjesto, po potrebi u manjoj širini */
  function popravi(m, P, prije, van, visak) {
    const o = okolina(m, P), tezi = /izvan|Prelazi|Preklapa|Smeta|Zaklanja/, l0 = m.elements.slice(), vaznost = q => { const e = kat(q); return (e.dio ? 4 : 0) + (q.zid ? 2 : 0) + (e.uredjaj ? 1 : 0); };
    for (let krug = 0; krug < 4; krug++) {
      const p = problemi(o, m.elements), lo = m.elements.filter(q => (visak && visak.has(q)) || (p[q.id] || []).some(t => tezi.test(t) && !(prije[q.id] || []).includes(t))).sort((a, b) => vaznost(a) - vaznost(b) || a.w - b.w); if (!lo.length) break; let rad = 0;
      for (const q of lo) {
        const sad = problemi(o, m.elements)[q.id] || []; if (!(visak && visak.has(q)) && !sad.some(t => tezi.test(t) && !(prije[q.id] || []).includes(t))) continue; const ost = m.elements.filter(x => x !== q), e = kat(q), sir = [q.w].concat(e.w.filter(v => v < q.w).reverse()); if (visak) visak.delete(q); let ok = false;
        if (q.zid) { const z = o.z(q.zid); for (const w of sir) { let n = null; const pr = Object.assign({}, q, { w }); for (const i of intervali(o, z, pr, ost)) { if (i[1] - i[0] < w - .5) continue; const s = st(q.s, i[0], i[1] - w); if (n == null || Math.abs(s - q.s) < Math.abs(n - q.s)) n = s; } if (n != null) { q.s = Math.round(n); q.w = w; ok = true; break; } } if (!ok) { const n = nadjiZid(o, ost, q, sir); if (n) { q.zid = n.z.id; q.s = n.s; q.w = n.w; ok = true; } } }
        else { const n0 = naPodu(o, ost, q, { razmak: 40, zid: 0, rot: [q.rot], cilj: [q.x, q.y] }), n = n0 || nadjiPod(o, ost, q, sir); if (n) { Object.assign(q, { x: n.x, y: n.y, rot: n.rot }, n0 ? {} : { w: n.w || q.w, d: n.d || q.d }); ok = true; } }
        if (!ok) { m.elements = ost; van.izbaceni.push({ id: q.id, n: naz(q) }); } rad++;
      }
      if (!rad) break;
    }
    /* sto koji je ostao preblizu kuhinji se pomjera ili smanji */
    const usko = l => Object.values(problemi(o, l)).flat().filter(t => /^Ispred/.test(t)).length; let u0 = usko(m.elements);
    if (u0 && u0 > Object.values(prije).flat().filter(t => /^Ispred/.test(t)).length) for (const q of m.elements.filter(x => !x.zid && /^(sto|oksto|otok|sank)$/.test(kat(x).tip))) { const ost = m.elements.filter(x => x !== q), n = nadjiPod(o, ost, q, [q.w].concat(kat(q).w.filter(v => v < q.w).reverse()), 1); if (!n) continue; const p = Object.assign({}, q, { x: n.x, y: n.y, rot: n.rot, w: n.w || q.w, d: n.d || q.d }, n.st ? { st: n.st } : {}), u1 = usko(ost.concat(p)); if (u1 < u0) { Object.assign(q, p); u0 = u1; } }
    if (van.izbaceni.length) van.poruke.push(`Više ne staje: ${[...new Set(van.izbaceni.map(x => x.n))].join(', ')}.`); return l0.length - m.elements.length;
  }

  /* ---------- kuhinja iz izloga u korisnikovim mjerama ---------- */
  const REZERVA = { jedan: ['jedan', 'L', 'paralelno'], L: ['L', 'jedan', 'paralelno'], U: ['U', 'L', 'jedan'], paralelno: ['paralelno', 'L', 'jedan'] };
  function nizovi(o, ras) {
    const Z = o.Z, n = Z.length, lp = o.m.layoutPreferences, prob = { kat: 'vrata', d: 600, z0: 0, h: 880 }, slob = (z, l) => intervali(o, z, prob, l).filter(i => i[1] - i[0] >= 600), duz = z => slob(z, []).reduce((s, i) => s + i[1] - i[0], 0), komb = [];
    if (ras === 'jedan') Z.forEach(z => komb.push([z])); if (ras === 'L') Z.forEach((z, i) => { if (z.krajIspupcen) komb.push([z, Z[(i + 1) % n]]); }); if (ras === 'U') Z.forEach((z, i) => { const b = Z[(i + 1) % n]; if (z.krajIspupcen && b.krajIspupcen) komb.push([z, b, Z[(i + 2) % n]]); }); if (ras === 'paralelno') Z.forEach((z, i) => Z.slice(i + 1).forEach(q => { if (q.nx === -z.nx && q.ny === -z.ny) komb.push([z, q]); }));
    const vr = l => l.reduce((s, z) => s + Math.min(5000, duz(z)) + (lp.walls.includes(z.id) ? 3000 : 0) + (o.prozori.some(p => p.z === z) ? 300 : 0), 0), l = komb.filter(c => c.every(z => duz(z) >= 600)).sort((a, b) => vr(b) - vr(a))[0]; if (!l) return null;
    const N = [], zauz = []; for (const z of l.slice().sort((a, b) => duz(b) - duz(a))) { for (const i of slob(z, zauz)) { const r = uzZid(z, i[0], i[1] - i[0], 600 + PROLAZ - 20); if (zauz.some(q => { const f = trag(o, q); return f.nx === -z.nx && f.ny === -z.ny && sijece(r, f.r); })) continue; const q = { kat: 'vrata', zid: z.id, s: i[0], w: i[1] - i[0], d: 600, h: 900, z0: 0 }; zauz.push(q); N.push({ z, a: i[0], b: i[1] }); } }
    if (!N.length || N.reduce((s, q) => s + q.b - q.a, 0) < (ras === 'jedan' ? 2300 : 1800)) return null; if ((ras === 'L' || ras === 'U') && new Set(N.map(q => q.z)).size < (ras === 'U' ? 3 : 2)) return null;
    /* ugao pripada nizu koji ide do kraja zida */
    for (const q of N) for (const w of N) { if (q === w) continue; if (w.z.x1 === q.z.x2 && w.z.y1 === q.z.y2) { if (q.b > q.z.crtez - 5 && w.a > 590 && w.a < 625) { q.ugB = 1; w.susA = 1; } else if (w.a < 5 && q.b < q.z.crtez - 590 && q.b > q.z.crtez - 625) { w.ugA = 1; q.susB = 1; } } }
    return N;
  }
  function kuhinja(m, P, plan, ras0, dio) {
    const o = okolina(m, P, dio), por = []; let ras = null, N = null; for (const r of REZERVA[ras0 || plan.ras]) { N = nizovi(o, r); if (N) { ras = r; break; } }
    if (!N) return { el: [], ras: null, poruke: ['Uz ove zidove i otvore nema dovoljno slobodne dužine za kuhinju. Provjerite mjere ili otvore.'] };
    if (ras !== (ras0 || plan.ras)) por.push(`${NA.model.RASPOREDI[ras0 || plan.ras]} ne staje u ovaj prostor, pa je složeno: ${NA.model.RASPOREDI[ras].toLowerCase()}.`);
    const probaj = saOtokom => slozi1(o, m, plan, N.map(n => Object.assign({}, n)), saOtokom); let r = plan.otok ? probaj(true) : null; if (!r || !r.otok) { r = probaj(false); if (plan.otok) por.push('Otok ne staje uz prolaz od 90 cm, pa nije dodan.'); }
    return { el: r.el, ras, poruke: por.concat(r.por) };
  }
  function slozi1(o, m, plan, N, saOt) {
    const el = [], por = [], K2 = (k, z, s, w, x) => { const q = komad(k, Object.assign({ zid: z.id, s: Math.round(s), w: Math.round(w) }, x), o.H); el.push(q); return q; }, ot = saOt ? plan.otok[2] : '', bezPloce = ot === 'otokploca', bezSud = ot === 'otoksudoper', uk = N.reduce((s, n) => s + n.b - n.a, 0);
    /* visoki elementi na slobodnom kraju, nikad preko prozora */
    let vis = Math.min(plan.visoki + (plan.visvit ? 1 : 0), uk >= 4800 ? 3 : uk >= 3000 ? 2 : uk >= 2000 ? 1 : 0);
    for (; vis; vis--) { const W = vis * 600, kan = []; for (const n of N) for (const kraj of [0, 1]) { if (kraj ? n.ugB : n.ugA) continue; const a = kraj ? n.b - W : n.a, ost = n.b - n.a - W; if (ost < -1 || (ost > 1 && ost < 600)) continue; if (o.prozori.some(p => p.z === n.z && p.a < a + W && p.b > a)) continue; kan.push({ n, kraj, a, k: ost / 1500 - ((kraj ? n.susB : n.susA) ? 3 : 0) - (N.length > 1 && ost < 1 ? 1 : 0) }); } kan.sort((a, b) => b.k - a.k); const c = kan[0]; if (!c) continue;
      const red = ['ugfriz', 'stubpec', plan.visvit ? 'visvitrina' : 'ostava'].slice(0, vis); (c.kraj ? red.slice().reverse() : red).forEach((k, i) => K2(k, c.n.z, c.a + i * 600, 600)); if (c.kraj) { c.n.b -= W; c.n.visB = 1; } else { c.n.a += W; c.n.visA = 1; } break; }
    if (!vis) por.push('Za visoke elemente nema mjesta. Frižider možete dodati iz uređaja.'); const stub = vis >= 2;
    N = N.filter(n => n.b - n.a > 250);
    /* ugaoni element, pa sudoper i ploča na najboljim mjestima */
    const blok = []; for (const n of N) { n.a0 = n.a; n.b0 = n.b; const L = n.b - n.a, w = L >= 2400 ? 1000 : 900; if (L < 1500) continue; if (n.ugA) { blok.push({ n, s: n.a, w, k: 'ugaoni' }); n.a0 += w; } if (n.ugB && n.b0 - n.a0 >= w + 300) { blok.push({ n, s: n.b - w, w, k: 'ugaoni' }); n.b0 -= w; } }
    const sl = N.filter(n => n.b0 - n.a0 >= 590), pw = uk >= 4200 && stub ? 800 : 600, kanS = [{ d: null, k: 0 }], kanP = [{ d: null, k: 0 }], ok = g => g < 1 || g >= 300, sP = [], pP = [];
    for (const n of sl) { const pz = o.prozori.find(p => p.z === n.z && p.dno < 1450), poz = w => { const r = new Set([n.a0, n.b0 - w]); for (let s = Math.ceil(n.a0 / 100) * 100; s <= n.b0 - w; s += 100) r.add(s); return [...r].filter(s => s >= n.a0 && s <= n.b0 - w + 1 && ok(s - n.a0) && ok(n.b0 - s - w)); }; const mid = (n.a0 + n.b0) / 2;
      for (const per of uk >= 2700 ? [600, -600] : [0]) for (const s of poz(600 + Math.abs(per))) { const ss = per < 0 ? s + 600 : s, c = ss + 300; sP.push({ n, a: s, w: 600 + Math.abs(per), ss, per, c: G.naZidu(n.z, c, 300), k: pz ? -Math.abs(c - (pz.a + pz.b) / 2) / 500 + 1.5 : -Math.abs(c - mid) / 1500 }); }
      if (!sP.some(q => q.n === n) && n.b0 - n.a0 >= 600) for (const s of poz(600)) sP.push({ n, a: s, w: 600, ss: s, per: 0, c: G.naZidu(n.z, s + 300, 300), k: -.5 });
      for (const w of [...new Set([pw, 600])]) for (const s of poz(w)) { const c = s + w / 2; pP.push({ n, a: s, w, c: G.naZidu(n.z, c, 300), k: (pz && pz.a < s + w - 60 && pz.b > s + 60 ? -5 : 0) - (w === pw ? 0 : .6) - Math.abs(c - mid) / 3000 - (s - n.a0 < 250 && n.visA ? .4 : 0) }); } }
    let naj = null; for (const a of bezSud ? [null] : sP) for (const b of bezPloce ? [null] : pP) { let k = (a ? a.k : 0) + (b ? b.k : 0); if (a && b) { if (a.n === b.n) { const g = b.a >= a.a + a.w - 1 ? b.a - a.a - a.w : a.a >= b.a + b.w - 1 ? a.a - b.a - b.w : -1; if (g < 0 || !ok(g)) continue; } const d = Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1]); k -= d < 850 ? 6 : Math.abs(d - 1700) / 900; } if (!naj || k > naj.k) naj = { k, a, b }; }
    if (!naj) { naj = { a: sP.sort((a, b) => b.k - a.k)[0], b: null }; if (!bezPloce) por.push('Sudoper i ploča ne staju zajedno na ovoj dužini. Ploču dodajte tamo gdje vam odgovara.'); }
    if (naj.a) { blok.push({ n: naj.a.n, s: naj.a.ss, w: 600, k: 'sudoper' }); if (naj.a.per) blok.push({ n: naj.a.n, s: naj.a.per > 0 ? naj.a.ss + 600 : naj.a.ss - 600, w: 600, k: 'perilica' }); } if (naj.b) blok.push({ n: naj.b.n, s: naj.b.a, w: naj.b.w, k: stub ? 'plocal' : 'ploca', pl: 1 });
    const hob = blok.find(b => b.pl); let rb = 0;
    for (const n of N) { const B = blok.filter(b => b.n === n).sort((a, b) => a.s - b.s); let s = n.a; const puni = (a, b) => { const g = b - a; if (g < 100) return; const c = Math.max(1, Math.round(g / 720)); for (let i = 0; i < c; i++) { const w = g / c, uzP = hob && hob.n === n && (Math.abs(a + i * w + w - hob.s) < 3 || Math.abs(a + i * w - hob.s - hob.w) < 3); K2(w < 290 ? 'otvoreni' : uzP || rb++ % 2 ? 'ladice' : 'vrata', n.z, a + i * w, w); } }; for (const b of B) { puni(s, b.s); K2(b.k, n.z, b.s, b.w); s = b.s + b.w; } puni(s, n.b); }
    /* gornji: poravnati s pločom, bez prozora */
    const VG = Math.min(2250, o.H - 20) - 1450; let vit = plan.gore === 'vitrine', nisa = plan.gore === 'nisa', zatv = plan.gore === 'police';
    if (VG >= 350) for (const n of N) {
      const A = n.susA || (n.a > 590 && n.a < 625 && !n.visA) ? 0 : n.a, Bk = n.susB ? n.z.crtez : n.b, sv = intervali(o, n.z, { kat: 'gvrata', d: 350, z0: 1450, h: VG }, el).map(i => [Math.max(A, i[0]), Math.min(Bk, i[1])]).filter(i => i[1] - i[0] >= 250); let dij = [];
      for (const i of sv) { const pz = o.prozori.filter(p => p.z === n.z), a = i[0] + (pz.some(p => Math.abs(p.b - i[0]) < 3) ? 50 : 0), b = i[1] - (pz.some(p => Math.abs(p.a - i[1]) < 3) ? 50 : 0); if (hob && hob.n === n && plan.napa && hob.s >= a - 1 && hob.s + hob.w <= b + 1) { const w = plan.napa === 'napa' ? Math.min(900, hob.w) : hob.w; K2(plan.napa, n.z, hob.s + (hob.w - w) / 2, w, plan.napa === 'napa' ? { h: Math.min(o.H - 20, 2600) - 1600 } : {}); dij.push([a, hob.s], [hob.s + hob.w, b]); } else dij.push([a, b]); }
      dij = dij.filter(d => d[1] - d[0] >= 280).sort((p, q) => q[1] - q[0] - p[1] + p[0]);
      for (const [a, b] of dij) { const g = b - a, X = { h: VG };
        if (plan.gore === 'police') { let p = a; if (zatv && g > 1700) { K2('gvrata', n.z, a, 600, X); p += 600; zatv = false; } const c = Math.max(1, Math.ceil((b - p) / 1800)); for (let i = 0; i < c; i++) K2('gpolice', n.z, p + i * (b - p) / c, (b - p) / c, { h: Math.min(700, VG) }); continue; }
        if (nisa && g >= 900 && VG > 700) { nisa = false; const w = Math.min(1200, g >= 1500 ? 1200 : g), p = a + (g - w) / 2 < a + 300 ? a : a + (g - w) / 2; K2('gnisa', n.z, p, w, { h: 400 }); K2('gvrata', n.z, p, w / 2, { z0: 1850, h: VG - 400 }); K2('gvrata', n.z, p + w / 2, w / 2, { z0: 1850, h: VG - 400 }); for (const [e, f] of [[a, p], [p + w, b]]) if (f - e >= 280) { const c = Math.max(1, Math.round((f - e) / 650)); for (let i = 0; i < c; i++) K2('gvrata', n.z, e + i * (f - e) / c, (f - e) / c, X); } continue; }
        const c = Math.max(1, Math.round(g / 680)), iv = vit && g > 550 ? Math.floor(c / 2) : -1; if (iv >= 0) vit = false; for (let i = 0; i < c; i++) K2(i === iv ? 'gvitrina' : 'gvrata', n.z, a + i * g / c, g / c, X); }
    }
    /* na sredinu ide samo ono što ne stvara nijednu novu napomenu; ako treba, u manjoj širini */
    const brN = () => Object.values(problemi(o, el)).reduce((s, l) => s + l.length, 0), pod = (k, w, d) => { const n0 = brN(); for (const v of [w].concat(K.E[k].w.filter(v => v < w).reverse())) { const q = komad(k, Object.assign({ w: v }, d ? { d } : {}), o.H), p = nadjiPod(o, el, q, [v], true); if (!p) continue; Object.assign(q, { x: p.x, y: p.y, rot: p.rot, w: p.w, d: p.d }); el.push(q); if (brN() === n0) return true; el.pop(); } return false; };
    const otok = saOt && pod(ot, plan.otok[0], plan.otok[1]); if (saOt && !otok) return { el, por, otok: false };
    if (plan.sank && !pod('sank', plan.sank)) por.push('Šank ne staje uz slobodan prolaz, pa nije dodan.');
    if ((plan.sto || plan.oksto) && !(plan.oksto ? pod('oksto', plan.oksto) : pod('sto', plan.sto[0], plan.sto[1]))) por.push('Trpezarijski sto ne staje uz slobodan prolaz, pa nije dodan.');
    return { el, por, otok };
  }

  /* cijeli model iz izloga; mijenja m i vraća kratak opis ishoda */
  function slozi(m, id, x) {
    x = x || {}; const d = K.MODELI[id], P = x.P || NA.model.provjeri(m); if (!d) return { ok: false, poruke: [] }; if (!P.kontura.uMjerilu) return { ok: false, poruke: [OD] };
    if (spoj(m)) return sloziSpoj(m, id, d, P, x);
    const prije = m.elements; m.elements = []; const r = sadrzaj(m, d, P, x.ras); if (!r.ok) { m.elements = prije; return { ok: false, poruke: r.poruke }; } const { ras, poruke } = r; if (d.stara && m.projectType === 'druga' && !m.purpose) m.purpose = d.stara;
    m.finish = Object.assign({}, d.iz); m.finishFrom = {}; Object.keys(d.iz).forEach(k => { m.finishFrom[k] = id; }); m.modelId = id; m.modelLayout = ras; pamti(m); return { ok: true, poruke, ras };
  }
  /* elementi jednog rada u prostoriji ili u jednom njenom dijelu; dodaje ih na ono što već stoji */
  function sadrzaj(m, d, P, ras0, dio, iz) {
    if (d.soba === 'kuhinja') { const r = kuhinja(m, P, d.plan, ras0, dio); if (!r.el.length) return { ok: false, poruke: r.poruke }; r.el.forEach(q => { q.iz = iz || null; }); m.elements = m.elements.concat(r.el); return { ok: true, ras: r.ras, poruke: r.poruke }; }
    const nije = [], n0 = m.elements.length; const K0 = K.POCETNE[d.soba], pov = dio ? (dio.x1 - dio.x0) * (dio.y1 - dio.y0) : P.kontura.povrsina, vise = K.POSAO.includes(d.soba) && d.soba !== 'hotel' && K0 ? st(pov / (K0.w * K0.d), 1, 2.4) : 1; /* u većem poslovnom prostoru ide više istih komada */
    for (const [k, w, n] of d.plan.lista) if (!dodajVise(m, k, n > 1 ? Math.round(n * (/biljka|bankomat|obloga/.test(k) ? 1 : vise)) : 1, { w, P, dio, iz }).length) nije.push(K.E[k].n); ocisti(m, P, n0);
    return { ok: m.elements.length > n0, ras: null, poruke: nije.length ? [`Nije stalo: ${[...new Set(nije)].join(', ')}.`] : [] };
  }
  /* gotov prostor ne smije imati nijednu napomenu: ono što smeta se ne stavlja */
  function ocisti(m, P, od) { const o = okolina(m, P); for (let i = 0; i < 12; i++) { const p = problemi(o, m.elements), l = m.elements.slice(od).filter(q => p[q.id]); if (!l.length) return; const q = l[l.length - 1]; m.elements = m.elements.filter(x => x !== q); } }
  /* spojena prostorija: rad se slaže u dijelu kojem pripada, ostali dijelovi zadrže svoje ili dobiju početni raspored */
  function sloziSpoj(m, id, d, P, x) {
    const D = dijeloviSpoja(m), cilj = D.filter(p => x.dio ? p.id === x.dio || p.k === x.dio : p.tip === d.soba), o = okolina(m, P), u = (q, R) => { const t = trag(o, q); return R.l.some(r => t.cx >= r.x0 && t.cx <= r.x1 && t.cy >= r.y0 && t.cy <= r.y1); }, prije = m.elements, stari = m.modelId, por = []; let ras = null, sve = true; if (!cilj.length) return { ok: false, poruke: ['Ovaj rad ne pripada nijednom dijelu spojenog prostora.'] };
    const ciljR = cilj.map(p => p.r); m.elements = prije.filter(q => !ciljR.some(r => u(q, r))).map(q => q.iz || !stari || stari === id ? q : Object.assign({}, q, { iz: stari }));
    for (const p of D) {
      const r = p.r, nas = cilj.includes(p); if (!nas && m.elements.some(q => u(q, r))) continue; const mid = nas ? id : (K.POCETNE[p.tip] || {}).model, md = K.MODELI[mid] || { soba: p.tip, plan: { lista: (K.POCETNE[p.tip] || {}).lista || [] } }, R = sadrzaj(m, md, P, nas ? x.ras : null, r, nas || !K.MODELI[mid] ? null : mid); if (nas) { sve = sve && R.ok; ras = ras || R.ras; por.push(...R.poruke); }
    }
    if (!sve && !m.elements.length) { m.elements = prije; return { ok: false, poruke: por }; }
    m.finish = Object.assign({}, d.iz); m.finishFrom = {}; Object.keys(d.iz).forEach(k => { m.finishFrom[k] = id; }); m.modelId = id; m.modelLayout = ras; pamti(m); return { ok: true, poruke: por, ras };
  }
  /* cijela gotova prostorija: početne mjere, vrata, prozor i složen rad. x: { w, d, h, model, otvori, naziv } */
  function pocetna(tip, x) {
    x = x || {}; const M = NA.model, t = K.POCETNE[tip] ? tip : 'druga', p = K.POCETNE[t], m = M.prazan(), W = x.w || p.w, D = x.d || p.d; m.projectType = tip; if (x.naziv) m.naziv = x.naziv;
    Object.assign(m.room, { shape: 'rect', widthMm: W, depthMm: D, heightMm: x.h || p.h, quality: 'pocetna' });
    for (const q of (x.otvori || p.otvori).slice().sort((a, b) => (a.type === 'window') - (b.type === 'window'))) {
      const L = /top|bottom/.test(q.wallId || q.zid) ? W : D; let w = Math.min(q.widthMm || q.w || 900, Math.max(600, L - (q.type === 'window' ? 500 : 250))), s = q.offsetMm != null ? q.offsetMm : L * (q.sred == null ? .5 : q.sred) - w / 2, h = Math.min(q.heightMm || q.h || (q.type === 'window' ? 1300 : 2050), m.room.heightMm - 100 - (q.type === 'window' ? (q.sillMm == null ? 900 : q.sillMm) : 0)); let of = Math.round(st(s, Math.min(120, (L - w) / 2), Math.max(0, L - w - 120)));
      /* prozor se suzi da pored vrata ostane zid */
      if (q.type === 'window') for (const y of m.openings) if (y.wallId === (q.wallId || q.zid) && y.offsetMm < of + w + 200 && y.offsetMm + y.widthMm > of - 200) { const lij = of + w / 2 < y.offsetMm + y.widthMm / 2, a = lij ? Math.min(of, 200) : y.offsetMm + y.widthMm + 200, b = lij ? y.offsetMm - 200 : Math.min(L - 200, Math.max(of + w, L - 200)); w = Math.min(w, Math.max(0, b - a)); of = Math.round(lij ? Math.max(a, Math.min(of, b - w)) : Math.min(b - w, Math.max(a, of))); }
      if (w < 400) continue;
      if (m.openings.some(y => y.wallId === (q.wallId || q.zid) && y.offsetMm < of + w + 80 && y.offsetMm + y.widthMm > of - 80)) continue;
      M.dodajOtvor(m, q.type || 'door', q.wallId || q.zid, Object.assign({ offsetMm: of, widthMm: w, heightMm: h, stil: q.stil || null, boja: q.boja || null }, q.type === 'window' ? { sillMm: q.sillMm == null ? 900 : q.sillMm } : q.type === 'passage' ? {} : { hinge: q.hinge || (of + w / 2 < L / 2 ? 'start' : 'end'), swing: q.swing || 'in', sliding: q.sliding === true || q.stil === 'klizna' }));
    }
    const P = M.provjeri(m), zelja = K.MODELI[x.model] && K.MODELI[x.model].soba === t ? x.model : p.model, svi = [zelja].concat(Object.keys(K.MODELI).filter(id => id !== zelja && K.MODELI[id].soba === t)).filter(Boolean); m.elements = [];
    const cist = () => { const o = okolina(m, P); return !Object.keys(problemi(o, m.elements)).length; }; let dobar = null;
    for (const id of svi) { const r = slozi(m, id, { P }); if (!r.ok || !m.elements.length) continue; if (cist()) return m; if (!dobar) dobar = id; }
    if (dobar) { slozi(m, dobar, { P }); ocisti(m, P, 0); if (m.elements.length) return m; }
    sadrzaj(m, { soba: t, plan: { lista: p.lista || [['regal', 800], ['komoda', 800], ['biljka', 450]] } }, P); pamti(m); return m;
  }
  /* element kao na drugom radu; null ili izabrani rad ga vraća na izgled cijele prostorije */
  function izRada(m, id, rad) { const q = nadji(m, id); if (!q || (rad && !K.MODELI[rad])) return { ok: false }; q.iz = rad && rad !== m.modelId ? rad : null; q.front = q.tkan = null; return { ok: true, kom: q, naziv: K.imeRada(rad || m.modelId) }; }
  /* jedan dio s jednog rada */
  function uzmiDio(m, id, dio) { const d = K.MODELI[id]; if (!d || !d.iz[dio]) return false; m.finish = Object.assign({}, m.finish, { [dio]: d.iz[dio] }); m.finishFrom = Object.assign({}, m.finishFrom, { [dio]: id }); return true; }
  const uzmiBoju = (m, dio, k) => { m.finish = Object.assign({}, m.finish, { [dio]: k }); m.finishFrom = Object.assign({}, m.finishFrom, { [dio]: K.BIRAJ[dio][k].rad }); };

  /* razmaci odabranog komada do prvog zida ili komada sa svake strane */
  function razmaci(m, id, P) {
    const q = nadji(m, id); if (!q) return []; const o = okolina(m, P), t = trag(o, q), r = t.r, c = [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2], bl = o.izvan.concat(m.elements.filter(x => x !== q && uVisini(x, q) && !smije(x, q)).map(x => trag(o, x).r)), l = [];
    for (const [dx, dy] of NOR) { if (q.zid && dx === -t.nx && dy === -t.ny) continue; const p = [dx ? (dx > 0 ? r.x1 : r.x0) : c[0], dy ? (dy > 0 ? r.y1 : r.y0) : c[1]]; let d = Infinity; for (const b of bl) { if (dx ? b.y0 < p[1] && b.y1 > p[1] : b.x0 < p[0] && b.x1 > p[0]) { const g = dx > 0 ? b.x0 - p[0] : dx < 0 ? p[0] - b.x1 : dy > 0 ? b.y0 - p[1] : p[1] - b.y1; if (g > -2 && g < d) d = g; } } if (d < 1e4 && d > 15) l.push({ a: p, b: [p[0] + dx * d, p[1] + dy * d], mm: Math.round(d), naprijed: !!q.zid && dx === t.nx && dy === t.ny }); }
    return l;
  }
  /* šta je pod prstom na tlocrtu; gornji i donji stoje jedan nad drugim pa ponovljen dodir bira sljedeći */
  function pogodi(m, p, prije, P, tol) {
    const o = okolina(m, P), g = tol || 0, u = (r, d) => p[0] >= r.x0 - d && p[0] <= r.x1 + d && p[1] >= r.y0 - d && p[1] <= r.y1 + d, red = q => (kat(q).tip === 'tepih' ? 3 : kat(q).gdje === 'gore' ? 2 : kat(q).gdje === 'pod' ? 0 : 1), nadj = d => m.elements.filter(q => u(trag(o, q).r, d) || stolice(o, q, m.elements).some(s => u(trag(o, s).r, d))).sort((a, b) => red(a) - red(b));
    let l = nadj(0); if (!l.length && g) l = nadj(g); if (!l.length) return null; const i = l.findIndex(q => q.id === prije); return l[(i + 1) % l.length].id;
  }

  /* popis za pregled, upit i štampu */
  function popis(m, P) {
    let br2 = 0; const o = okolina(m, P), g = [], red = q => { const e = kat(q); br2++; const t = [`${cm(q.w)} × ${cm(q.d)} × ${cm(q.h)} cm`], n = brojStolica(q); if (q.front) t.push(K.FRONTE[q.front].n.toLowerCase()); if (n) t.push(`stolica: ${n}`); return { id: q.id, br: br2, n: e.n, t: t.join(', '), uredjaj: !!e.uredjaj, izvor: K.izvor(q), aparat: e.aparat || '', rad: K.porijeklo(m, q) }; };
    for (const z of o.Z) for (const gore of [0, 1]) { const l = m.elements.filter(q => q.zid === z.id && (kat(q).gdje === 'gore') === !!gore).sort((a, b) => a.s - b.s || a.z0 - b.z0); if (l.length) g.push({ n: `${z.ime}, ${gore ? 'gore' : 'dolje'}, ${G.smjerOd(z)}`, l: l.map(red) }); }
    const s = m.elements.filter(q => !q.zid); if (s.length) g.push({ n: 'U prostoru', l: s.map(red) }); return g;
  }
  function izgledPopis(m) { const o = K.osnova(m.projectType), f = Object.assign(o, m.finish); return K.dijelovi(m).filter(([k]) => m.elements.some(q => k === 'pl' ? /donji|otok|sank|umivaonik|recepcija|salter|kasa|bar$|kafepult|hsto|vpult/.test(kat(q).tip) : k === 'ob' ? kat(q).tip === 'donji' : k === 'tk' ? /sofa|ugaona|fotelja|stolica|krevet|sprat|galerija|klupa|puf|separe|tretman/.test(kat(q).tip) || brojStolica(q) : k === 'ru' ? true : kat(q).dio === k)).map(([k, n]) => ({ k, n, v: (K.BIRAJ[k][f[k]] || {}).n || '', b: (K.BIRAJ[k][f[k]] || {}).b, rad: (m.finishFrom || {})[k] || null })); }

  NA.slaganje = { okolina, trag, dodaj, dodajVise, uElemente, problemi, mjestoOko, slobodno, sirina, pomakni, povuci, smjesti, pusti, pocetni, pocetna, prilagodi, izRada, dupliraj, zamjene, zamijeni, poslijeOblika, slozi, uzmiDio, uzmiBoju, popis, izgledPopis, razmaci, pogodi, intervali, imaStolice, najviseStolica, brojStolica, nadji, komad, OD };
})(typeof window !== 'undefined' ? window : globalThis);
