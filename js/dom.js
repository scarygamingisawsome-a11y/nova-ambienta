/* Dom: više prostorija na zajedničkom tlocrtu, spajanje i razdvajanje, zajednička vrata i gotovi primjeri.
   Funkcije mijenjaju samo dom koji dobiju. x i y su gornji lijevi ugao prostorije u milimetrima.
   Prostorije naliježu tačno jedna na drugu, pa je zajednički zid jedna linija. */
(function (root) {
  'use strict';
  const NA = root.NA = root.NA || {}, G = NA.geo, M = NA.model;
  const NOR = [[0, 1], [-1, 0], [0, -1], [1, 0]], HVAT = 350, st = (v, a, b) => Math.max(a, Math.min(b, v));
  const soba = (d, id) => d.sobe.find(s => s.id === id), kon = s => G.kontura(s.m.room), malo = t => t.charAt(0).toLowerCase() + t.slice(1);
  const broj = (n, a, b, c) => { const j = n % 10, d = n % 100; return n + ' ' + (j === 1 && d !== 11 ? a : j > 1 && j < 5 && (d < 12 || d > 14) ? b : c); };
  const podovi = (s, x, y) => { const X = x == null ? s.x : x, Y = y == null ? s.y : y; return kon(s).podovi.map(p => ({ x0: p.x0 + X, y0: p.y0 + Y, x1: p.x1 + X, y1: p.y1 + Y })); };
  const sijece = (a, b, t) => a.x0 < b.x1 - t && a.x1 > b.x0 + t && a.y0 < b.y1 - t && a.y1 > b.y0 + t, sudar = (a, b) => a.some(p => b.some(q => sijece(p, q, 2)));

  /* ---------- osnovno ---------- */
  const prazan = vrsta => M.prazanDom(vrsta);
  const cijeli = v => Number.isFinite(v) ? Math.round(st(v, -200000, 200000)) : 0;
  function ucitaj(j) {
    const x = typeof j === 'string' ? JSON.parse(j) : j; if (!x || typeof x !== 'object') throw Error('zapis');
    if (x.room && !x.sobe) return M.prazanDom('dom', M.ucitaj(x)); if (!Array.isArray(x.sobe)) throw Error('zapis');
    const d = M.prazanDom(x.vrsta === 'posao' ? 'posao' : 'dom'), ids = new Set(), t = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
    const l = x.sobe.slice(0, 40).filter(s => s && s.m && typeof s.m === 'object').map((s, i) => { let id = t(s.id, 40).replace(/[^\w-]/g, '') || 's' + i; while (ids.has(id)) id += 'x'; ids.add(id); return { id, x: cijeli(s.x), y: cijeli(s.y), m: M.ucitaj(s.m) }; });
    if (l.length) { d.sobe = l; d.aktivna = ids.has(x.aktivna) ? x.aktivna : l[0].id; }
    d.naziv = t(x.naziv, 60); const b = x.brief || {}; d.brief = { ime: t(b.ime, 80), telefon: t(b.telefon, 40), city: t(b.city, 80), timing: t(b.timing, 80), note: t(b.note, 1000) };
    if (l.length > 1) uskladi(d, null); vezi(d); return d;
  }
  /* naziv(soba) sam zna kojem domu soba pripada, da može dodati broj istima */
  const kuci = new WeakMap(), vezi = d => { d.sobe.forEach(s => kuci.set(s, d)); return d; };
  const nabroji = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' i ' + l[l.length - 1];
  function ime(m) {
    if (m.naziv) return m.naziv; if (m.room.shape === 'spoj') { const v = new Set(), l = m.room.dijelovi.filter(p => !v.has(p.soba || p.id) && v.add(p.soba || p.id)).map(p => p.naziv || M.TIPOVI[p.tip]); return l.length > 3 ? 'Spojena prostorija' : nabroji(l.map((t, i) => i ? malo(t) : t)); }
    return m.projectType === 'druga' && m.purpose && m.purpose !== 'Drugo' ? m.purpose : M.TIPOVI[m.projectType] || 'Prostorija';
  }
  function naziv(s, dom) { const t = ime(s.m), d = dom || kuci.get(s); if (!d) return t; const isti = d.sobe.filter(q => ime(q.m) === t); return isti.length > 1 && isti.includes(s) ? `${t} ${isti.indexOf(s) + 1}` : t; }
  function okvir(d) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const s of d.sobe) { const k = kon(s); x0 = Math.min(x0, s.x); y0 = Math.min(y0, s.y); x1 = Math.max(x1, s.x + k.W); y1 = Math.max(y1, s.y + k.D); } return { x0, y0, x1, y1, w: x1 - x0, d: y1 - y0 }; }
  const povrsina = d => d.sobe.reduce((z, s) => { const p = kon(s).povrsina; return p == null || z == null ? null : z + p; }, 0);

  /* ---------- zajednički zidovi ---------- */
  function dodiri(a, ka, ax, ay, b, kb, bx, by, tol) {
    const r = []; for (const z of ka.zidovi) for (const w of kb.zidovi) {
      if (z.nx !== -w.nx || z.ny !== -w.ny || Math.abs((w.x1 + bx - z.x1 - ax) * z.nx + (w.y1 + by - z.y1 - ay) * z.ny) > (tol || 1)) continue;
      const p = v => (v[0] - z.x1 - ax) * z.ux + (v[1] - z.y1 - ay) * z.uy, s0 = Math.max(0, p([w.x2 + bx, w.y2 + by])), s1 = Math.min(z.crtez, p([w.x1 + bx, w.y1 + by])); if (s1 - s0 < 50) continue;
      const A = [z.x1 + ax + z.ux * s0, z.y1 + ay + z.uy * s0], B = [z.x1 + ax + z.ux * s1, z.y1 + ay + z.uy * s1];
      r.push({ a, b, x0: Math.min(A[0], B[0]), y0: Math.min(A[1], B[1]), x1: Math.max(A[0], B[0]), y1: Math.max(A[1], B[1]), duzina: s1 - s0, zidA: z.id, zidB: w.id, odA: s0, doA: s1 });
    } return r;
  }
  function susjedi(d) { const k = d.sobe.map(kon), r = []; d.sobe.forEach((a, i) => d.sobe.forEach((b, j) => { if (j > i) r.push(...dodiri(a.id, k[i], a.x, a.y, b.id, k[j], b.x, b.y)); })); return r; }
  function sudari(d) { const p = d.sobe.map(s => podovi(s)), r = []; d.sobe.forEach((a, i) => d.sobe.forEach((b, j) => { if (j > i && sudar(p[i], p[j])) r.push({ a: a.id, b: b.id }); })); return r; }

  /* Povlačenje prostorije: ivice se hvataju za ivice susjeda, a preklapanje se nikad ne vraća. */
  function hvataj(d, id, x, y) {
    const s = soba(d, id); if (!s) return { x, y }; const k = kon(s), ost = d.sobe.filter(q => q !== s), P = ost.map(q => podovi(q)), K = ost.map(kon), R = v => Math.round(v / 10) * 10;
    const ose = (l, X, Y) => { const a = new Set(), b = new Set(); l.zidovi.forEach(z => { if (z.ux) b.add(z.y1 + Y); else a.add(z.x1 + X); }); return [[...a], [...b]]; }, [ma, mb] = ose(k, 0, 0), kx = new Set(), ky = new Set();
    ost.forEach((q, i) => { const [a, b] = ose(K[i], q.x, q.y); a.forEach(v => ma.forEach(w => kx.add(v - w))); b.forEach(v => mb.forEach(w => ky.add(v - w))); });
    const dobro = (X, Y) => { const p = k.podovi.map(q => ({ x0: q.x0 + X, y0: q.y0 + Y, x1: q.x1 + X, y1: q.y1 + Y })); return !P.some(q => sudar(p, q)); }, uz = (X, Y) => ost.some((q, i) => dodiri(0, k, X, Y, 0, K[i], q.x, q.y).length);
    const probaj = (lx, ly, dod) => { let n = null; for (const X of lx) for (const Y of ly) { const u = Math.hypot(X - x, Y - y); if (n && u - HVAT >= n.u) continue; if (!dobro(X, Y)) continue; const c = u - (uz(X, Y) ? HVAT : 0) - (kx.has(X) ? 40 : 0) - (ky.has(Y) ? 40 : 0); if ((!dod || uz(X, Y)) && (!n || c < n.u)) n = { u: c, x: X, y: Y }; } return n; };
    const blizu = (l, v) => [...l].filter(q => Math.abs(q - v) <= HVAT).concat(R(v)), n = probaj(blizu(kx, x), blizu(ky, y)) || probaj([...kx, R(x)], [...ky, R(y)], true) || probaj([...kx, R(x)], [...ky, R(y)]);
    return n ? { x: n.x, y: n.y } : { x: R(x), y: R(y) };
  }

  /* Mjesto za novu prostoriju: uz postojeće, bez preklapanja, najradije tako da vrata vode u susjednu, a prozori ostanu vani. */
  function mjestoZa(d, s) {
    const k = kon(s), S = NA.slaganje, ost = d.sobe.filter(q => q !== s), K = ost.map(kon), P = ost.map(q => podovi(q)), pov = r => (r.x1 - r.x0) * (r.y1 - r.y0), F = P.flat().reduce((z, r) => z + pov(r), 0) + k.podovi.reduce((z, r) => z + pov(r), 0), O = okvir({ sobe: ost }); if (!ost.length) return { x: 0, y: 0 };
    const otv = m => m.openings.filter(o => o.wallId && o.offsetMm != null && o.widthMm != null), moji = otv(s.m), kand = new Map();
    ost.forEach((q, i) => { for (const z of K[i].zidovi) for (const w of k.zidovi) {
      if (z.nx !== -w.nx || z.ny !== -w.ny) continue; const L = z.crtez, l = w.crtez, t = [0, L - l, Math.round((L - l) / 20) * 10];
      const nj = otv(q.m).filter(o => o.type !== 'window' && o.wallId === z.id), nas = moji.filter(o => o.type !== 'window' && o.wallId === w.id); nj.forEach(a => nas.forEach(b => t.push(Math.round(a.offsetMm + a.widthMm / 2 - (l - b.offsetMm - b.widthMm / 2)))));
      /* t je gdje na zidu z počinje kraj zida w */
      for (const v of t) { const X = q.x + z.x1 + z.ux * v - w.x2, Y = q.y + z.y1 + z.uy * v - w.y2; kand.set(X + ',' + Y, [X, Y]); }
    } });
    /* prostor ispred prozora i ulaza, da ga druga prostorija ne zakloni ni kad stoji malo dalje */
    const vidik = (m, kk, X, Y) => otv(m).filter(o => o.type === 'window' || /ulazna|balkonska/.test(o.stil)).flatMap(o => { const z = kk.zidovi.find(q => q.id === o.wallId); if (!z) return []; const a = G.naZidu(z, o.offsetMm, -40), b = G.naZidu(z, o.offsetMm + o.widthMm, -1500); return [{ x0: Math.min(a[0], b[0]) + X, y0: Math.min(a[1], b[1]) + Y, x1: Math.max(a[0], b[0]) + X, y1: Math.max(a[1], b[1]) + Y }]; }), njihov = ost.flatMap((q, i) => vidik(q.m, K[i], q.x, q.y));
    let naj = null; const el = ost.map(q => { if (!S || !q.m.elements.length) return []; const o = S.okolina(q.m); return q.m.elements.filter(e => e.z0 < 1000).map(e => { const r = S.trag(o, e).r; return { x0: r.x0 + q.x, y0: r.y0 + q.y, x1: r.x1 + q.x, y1: r.y1 + q.y }; }); }), om = S && s.m.elements.length ? (o => s.m.elements.filter(e => e.z0 < 1000).map(e => S.trag(o, e).r))(S.okolina(s.m)) : [];
    for (const [X, Y] of kand.values()) {
      const p = k.podovi.map(q => ({ x0: q.x0 + X, y0: q.y0 + Y, x1: q.x1 + X, y1: q.y1 + Y })); if (P.some(q => sudar(p, q))) continue;
      const dd = ost.flatMap((q, i) => dodiri(i, K[i], q.x, q.y, 0, k, X, Y)), W = Math.max(O.x1, X + k.W) - Math.min(O.x0, X), D = Math.max(O.y1, Y + k.D) - Math.min(O.y0, Y); let c = Math.min(6000, dd.reduce((z, q) => z + q.duzina, 0)) / 1500 - (W * D - F) / 8e6 - Math.max(0, Math.max(W, D) / Math.min(W, D) - 1.6) * 2;
      c -= 7 * (njihov.filter(q => p.some(f => sijece(f, q, 20))).length + vidik(s.m, k, X, Y).filter(q => P.some(l => l.some(f => sijece(f, q, 20)))).length);
      let veza = false; const pred = (z, a, b, ox, oy) => { const u = G.naZidu(z, a, 0), v = G.naZidu(z, b, 800); return { x0: Math.min(u[0], v[0]) + ox, y0: Math.min(u[1], v[1]) + oy, x1: Math.max(u[0], v[0]) + ox, y1: Math.max(u[1], v[1]) + oy }; };
      for (const q of dd) {
        const zA = K[q.a].zidovi.find(z => z.id === q.zidA), zB = k.zidovi.find(z => z.id === q.zidB), naB = v => zB.crtez - ((zA.x1 + ost[q.a].x + zA.ux * v - X - zB.x2) * zA.ux + (zA.y1 + ost[q.a].y + zA.uy * v - Y - zB.y2) * zA.uy);
        const nji = otv(ost[q.a].m).filter(o => o.wallId === q.zidA && o.offsetMm < q.doA - 20 && o.offsetMm + o.widthMm > q.odA + 20), b0 = naB(q.doA), b1 = naB(q.odA), na = moji.filter(o => o.wallId === q.zidB && o.offsetMm < b1 - 20 && o.offsetMm + o.widthMm > b0 + 20);
        for (const o of nji) { const pun = o.offsetMm >= q.odA - 1 && o.offsetMm + o.widthMm <= q.doA + 1; if (o.type === 'window' || !pun || /ulazna|balkonska/.test(o.stil)) c -= 7; else { const isti = na.find(n => n.type !== 'window' && Math.abs(naB(o.offsetMm + o.widthMm / 2) - n.offsetMm - n.widthMm / 2) < 60); if (!o.veza) { c += isti ? 7 : 3; veza = true; } const r = pred(zB, naB(o.offsetMm + o.widthMm), naB(o.offsetMm), 0, 0); if (!isti && om.some(e => sijece(e, r, 5))) c -= 4; } }
        for (const o of na) { const pun = o.offsetMm >= b0 - 1 && o.offsetMm + o.widthMm <= b1 + 1; if (o.type === 'window' || !pun || /ulazna|balkonska/.test(o.stil)) c -= 7; else { veza = true; c += 4; const s0 = zA.crtez - ((zB.x1 + X + zB.ux * o.offsetMm - ost[q.a].x - zA.x2) * zB.ux + (zB.y1 + Y + zB.uy * o.offsetMm - ost[q.a].y - zA.y2) * zB.uy), r = pred(zA, s0 - o.widthMm, s0, ost[q.a].x, ost[q.a].y); if (el[q.a].some(e => sijece(e, r, 5))) c -= 3.5; if (nji.some(n => n.type !== 'window' && Math.abs(n.offsetMm + n.widthMm / 2 - s0 + o.widthMm / 2) > 60 && n.offsetMm < s0 && n.offsetMm + n.widthMm > s0 - o.widthMm)) c -= 5; } }
        if (ost[q.a].m.projectType === 'hodnik') c += 1.5; if (ost[q.a].id === d.aktivna) c += .4;
      }
      if (!veza) c -= 3; if (!naj || c > naj.c + 1e-6) naj = { c, x: X, y: Y };
    }
    return naj ? { x: Math.round(naj.x), y: Math.round(naj.y) } : { x: O.x1, y: O.y0 };
  }

  /* Kad prostorija promijeni mjeru, susjedi iza pomjerene ivice idu za njom. st = { W, D } prije izmjene. */
  function razmakni(d, id, stara, pomak) {
    const s = soba(d, id), k = kon(s), ost = d.sobe.filter(q => q !== s), prije = sudari(d).length;
    for (const [P, V, n] of [['x', 'W', 0], ['y', 'D', 1]]) {
      const lij = pomak ? pomak[n] : 0, des = lij + k[V] - stara[V], S0 = s[P] - lij, E = S0 + stara[V], K = new Map(ost.map(q => [q, kon(q)[V]]));
      for (const [kraj, raz] of [[1, des], [0, lij]]) {
        if (!raz) continue; const iza = ost.filter(q => kraj ? q[P] >= E - 1 : q[P] + K.get(q) <= S0 + 1), polozaj = ost.map(q => q[P]);
        const lanac = () => { const l = new Set(), svi = [s]; const r0 = s[P], blizu = (a, b) => dodiri(0, kon(a), a.x, a.y, 0, kon(b), b.x, b.y, a === s || b === s ? Math.abs(raz) + 1 : 1).length; for (let i = 0; i < svi.length; i++) for (const q of iza) if (!l.has(q) && blizu(svi[i], q)) { l.add(q); svi.push(q); } s[P] = r0; return [...l]; };
        for (const l of [() => iza, lanac]) { const g = l(); g.forEach(q => { q[P] += raz; }); if (sudari(d).length <= prije) break; ost.forEach((q, i) => { q[P] = polozaj[i]; }); }
      }
    }
    /* ako je ipak ostalo preklapanje, sklanja se susjed, a ne prostorija koja se mijenja */
    for (const q of ost) if (sudar(podovi(s), podovi(q))) Object.assign(q, hvataj(d, q.id, q.x, q.y));
  }

  /* ---------- vrata koja se vide iz obje prostorije ----------
     Otvor na zajedničkom zidu postoji u obje sobe s istim ključem „veza“. Mijenja se bilo koji, a druga strana ga prati.
     Kad se sobe razmaknu, ostaje samo u sobi u kojoj je nastao; kad se opet spoje, druga strana se vrati. */
  const obrni = { start: 'end', end: 'start', in: 'out', out: 'in' }, PRATI = ['type', 'widthMm', 'heightMm', 'sillMm', 'stil', 'boja', 'sliding', 'siteCheck'];
  function uskladi(d, izvor) {
    const K = new Map(d.sobe.map(s => [s, kon(s)])), po = new Map(), zid = (s, o) => K.get(s).zidovi.find(z => z.id === o.wallId);
    const gdje = (s, o) => { const z = zid(s, o); if (!z || !K.get(s).uMjerilu || o.offsetMm == null || !(o.widthMm > 0) || o.offsetMm + o.widthMm > z.crtez + 1) return null; return { z, x: s.x + z.x1 + z.ux * (o.offsetMm + o.widthMm), y: s.y + z.y1 + z.uy * (o.offsetMm + o.widthMm), w: o.widthMm }; };
    const preko = (t, g) => { if (!K.get(t).uMjerilu) return null; for (const w of K.get(t).zidovi) { if (w.nx !== -g.z.nx || w.ny !== -g.z.ny || Math.abs((g.x - t.x - w.x1) * w.nx + (g.y - t.y - w.y1) * w.ny) > 1) continue; const s = (g.x - t.x - w.x1) * w.ux + (g.y - t.y - w.y1) * w.uy; if (s >= -1 && s + g.w <= w.crtez + 1) return { wallId: w.id, offsetMm: Math.round(st(s, 0, Math.max(0, w.crtez - g.w))) }; } return null; };
    const otkaci = x => { x.o.veza = null; x.o.odraz = false; }, brisi = x => M.ukloniOtvor(x.s.m, x.o.id), preslikaj = (o, n, c) => { PRATI.forEach(k => { n[k] = o[k]; }); n.hinge = obrni[o.hinge] || null; n.swing = obrni[o.swing] || null; n.wallId = c.wallId; n.offsetMm = c.offsetMm; n.formerWall = ''; };
    for (const s of d.sobe) for (const o of s.m.openings) if (o.veza) { if (!po.has(o.veza)) po.set(o.veza, []); po.get(o.veza).push({ s, o }); }
    for (const l of po.values()) {
      if (l.length > 2 || (l.length === 2 && l[0].s === l[1].s)) { l.forEach(otkaci); continue; }
      if (l.length < 2) { if (izvor && l[0].s.id !== izvor) brisi(l[0]); else otkaci(l[0]); continue; }
      const gl = (izvor && l.find(x => x.s.id === izvor)) || l.find(x => !x.o.odraz) || l[0], dr = l.find(x => x !== gl), g = gdje(gl.s, gl.o), c = g && preko(dr.s, g); if (c) preslikaj(gl.o, dr.o, c); else { brisi(dr); otkaci(gl); }
    }
    for (const s of d.sobe) for (const o of s.m.openings.slice()) {
      if (o.veza) continue; const g = gdje(s, o); if (!g) continue;
      for (const t of d.sobe) {
        if (t === s) continue; const c = preko(t, g); if (!c) continue;
        const na = t.m.openings.filter(q => q.wallId === c.wallId && q.offsetMm != null && q.widthMm != null && Math.min(q.offsetMm + q.widthMm, c.offsetMm + o.widthMm) - Math.max(q.offsetMm, c.offsetMm) > 1), veza = M.noviId('v');
        if (!na.length) { const n = M.dodajOtvor(t.m, o.type, c.wallId, {}); preslikaj(o, n, c); o.veza = n.veza = veza; o.odraz = false; n.odraz = true; break; }
        const q = na[0]; if (na.length > 1 || q.veza || (q.type === 'window') !== (o.type === 'window') || Math.min(q.offsetMm + q.widthMm, c.offsetMm + o.widthMm) - Math.max(q.offsetMm, c.offsetMm) < Math.min(q.widthMm, o.widthMm) / 2) break;
        const g2 = gdje(t, q); if (izvor === t.id && g2 && preko(s, g2)) { preslikaj(q, o, preko(s, g2)); o.odraz = true; q.odraz = false; } else { preslikaj(o, q, c); q.odraz = true; o.odraz = false; } o.veza = q.veza = veza; break;
      }
    }
    /* „vrata vode u“ se samo popuni imenom susjedne prostorije, osim gdje je korisnik upisao svoje */
    const par = new Map(); for (const s of d.sobe) for (const o of s.m.openings) if (o.veza) par.set(o.veza, (par.get(o.veza) || []).concat(s));
    for (const s of d.sobe) { const m = s.m; for (const o of m.openings) { const dr = o.veza && par.get(o.veza).find(q => q !== s), a = m.adjacencies.find(q => q.openingId === o.id); if (dr) { const t = naziv(dr, d).slice(0, 60); if (!a) m.adjacencies.push({ id: M.noviId('a'), wallId: null, openingId: o.id, label: t, formerWall: '', auto: true }); else if (a.auto) a.label = t; } else if (a && a.auto) m.adjacencies = m.adjacencies.filter(q => q !== a); } }
    vezi(d); return d;
  }

  /* ---------- spajanje i razdvajanje ---------- */
  /* zid iste normale koji sadrži cijeli odsječak; p je početak odsječka u smjeru zida */
  function zidZa(k, p, nx, ny, duz, tol) { for (const z of k.zidovi) { if (z.nx !== nx || z.ny !== ny || Math.abs((p[0] - z.x1) * nx + (p[1] - z.y1) * ny) > tol) continue; const s = (p[0] - z.x1) * z.ux + (p[1] - z.y1) * z.uy; if (s >= -tol && s + duz <= z.crtez + tol) return { z, s: Math.round(st(s, 0, Math.max(0, z.crtez - duz))) }; } return null; }
  /* zid s najvećim zajedničkim dijelom */
  function zidPreklop(k, p, nx, ny, duz) { let n = null; for (const z of k.zidovi) { if (z.nx !== nx || z.ny !== ny || Math.abs((p[0] - z.x1) * nx + (p[1] - z.y1) * ny) > 2) continue; const s = (p[0] - z.x1) * z.ux + (p[1] - z.y1) * z.uy, c = Math.min(z.crtez, s + duz) - Math.max(0, s); if (c > 20 && (!n || c > n.c)) n = { z, s, c }; } return n; }
  const naZ = (s, k, id, v) => { const z = k.zidovi.find(q => q.id === id); return z && { p: [s.x + z.x1 + z.ux * v, s.y + z.y1 + z.uy * v], nx: z.nx, ny: z.ny, z }; };
  /* gdje je komad u prostoru: početak leđa, normala i sredina */
  function polozaj(s, k, q) {
    if (q.zid) { const a = naZ(s, k, q.zid, q.s); if (a) return { p: a.p, nx: a.nx, ny: a.ny, c: [a.p[0] + a.z.ux * q.w / 2 + a.nx * q.d / 2, a.p[1] + a.z.uy * q.w / 2 + a.ny * q.d / 2], z: a.z }; }
    const [nx, ny] = NOR[q.rot || 0], c = [q.x + s.x, q.y + s.y]; return { p: [c[0] - nx * q.d / 2 - ny * q.w / 2, c[1] - ny * q.d / 2 + nx * q.w / 2], nx, ny, c, z: null };
  }
  const slobodan = (q, g, x, y) => { q.zid = null; q.s = 0; q.x = g.c[0] - x; q.y = g.c[1] - y; q.rot = NOR.findIndex(n => n[0] === g.nx && n[1] === g.ny); };
  const gdjeStoji = q => { const e = NA.katalog && NA.katalog.E[q.kat]; return e ? e.gdje : q.zid ? 'zid' : 'pod'; };

  /* pravougaonik, L ili složeniji oblik iz dijelova, i ishodište */
  function oblikIz(l) {
    const x = Math.min(...l.map(p => p.x)), y = Math.min(...l.map(p => p.y)), dij = l.map(p => Object.assign({}, p, { x: p.x - x, y: p.y - y })), W = Math.max(...dij.map(p => p.x + p.w)), D = Math.max(...dij.map(p => p.y + p.d)), r = { shape: 'spoj', widthMm: W, depthMm: D, notchWidthMm: null, notchDepthMm: null, notchCorner: 'tr', dijelovi: dij }, k = G.kontura(r);
    if (k.zidovi.length === 4) Object.assign(r, { shape: 'rect', dijelovi: null }); else if (k.zidovi.length === 6 && k.izvan.length === 1) { const q = k.izvan[0]; Object.assign(r, { shape: 'L', dijelovi: null, notchCorner: (q.y0 ? 'b' : 't') + (q.x0 ? 'r' : 'l'), notchWidthMm: q.x1 - q.x0, notchDepthMm: q.y1 - q.y0 }); }
    return { r, x, y };
  }
  const ljuska = m => { const n = M.kopija(m); n.openings = []; n.elements = []; n.adjacencies = []; n.spojeno = null; n.room.dijelovi = null; return n; };
  /* dijelovi prostorije u zajedničkim mjerama, svaki zna iz koje je prvobitne prostorije */
  function rastavi(s) {
    const r = s.m.room; if (r.shape === 'spoj') { const im = new Set((s.m.spojeno || []).map(q => q.id)); return { dij: r.dijelovi.map(p => Object.assign({}, p, { x: p.x + s.x, y: p.y + s.y, soba: im.has(p.soba) ? p.soba : s.id })), izv: s.m.spojeno ? s.m.spojeno.map(q => Object.assign({}, q, { m: M.kopija(q.m) })) : [{ id: s.id, glavna: true, m: ljuska(s.m) }] }; }
    return { dij: kon(s).podovi.map(p => ({ id: '', tip: s.m.projectType || 'druga', naziv: s.m.naziv, x: p.x0 + s.x, y: p.y0 + s.y, w: p.x1 - p.x0, d: p.y1 - p.y0, soba: s.id })), izv: [{ id: s.id, glavna: true, m: ljuska(s.m) }] };
  }
  function mozeSpojiti(d, a, b) {
    const A = soba(d, a), B = soba(d, b), ne = t => ({ ok: false, poruka: t }); if (!A || !B || A === B) return ne('Izaberite dvije različite prostorije.');
    const n = [A, B].find(s => !kon(s).uMjerilu); if (n) return ne(`${naziv(n, d)}: za spajanje treba širina i dubina.`);
    if (sudar(podovi(A), podovi(B))) return ne('Prostorije se preklapaju. Pomjerite jednu pa je naslonite uz drugu.');
    if (Math.max(0, ...dodiri(a, kon(A), A.x, A.y, b, kon(B), B.x, B.y).map(q => q.duzina)) < 300) return ne('Ove dvije prostorije nemaju zajednički zid. Prvo ih naslonite jednu uz drugu.');
    const g = G.greskaSpoja(rastavi(A).dij.concat(rastavi(B).dij)); return g ? ne(g) : { ok: true, poruka: '' };
  }

  function spoji(d, a, b) {
    const moze = mozeSpojiti(d, a, b); if (!moze.ok) return { ok: false, id: null, poruka: moze.poruka };
    const A = soba(d, a), B = soba(d, b), imena = [naziv(A, d), naziv(B, d)], ra = rastavi(A), rb = rastavi(B), G0 = A.m.projectType !== 'kuhinja' && B.m.projectType === 'kuhinja' ? B : A;
    /* id dijela ostaje isti, da i id zida ostane isti */
    const ids = new Set(ra.dij.map(p => p.id).filter(Boolean)), dij = ra.dij.concat(rb.dij), staro = new Map(); let nn = 1; const novi = () => { while (ids.has('d' + nn)) nn++; ids.add('d' + nn); return 'd' + nn; };
    ra.dij.forEach(p => { if (!p.id) p.id = novi(); }); rb.dij.forEach(p => { const s = p.id; if (!s || ids.has(s)) p.id = novi(); else ids.add(s); staro.set(p, s); });
    const izv = ra.izv.map(q => Object.assign(q, { glavna: q.glavna && G0 === A })).concat(rb.izv.map(q => Object.assign(q, { glavna: q.glavna && G0 === B })));
    const X = Math.min(...dij.map(p => p.x)), Y = Math.min(...dij.map(p => p.y)); dij.forEach(p => { p.x -= X; p.y -= Y; });
    const m = M.kopija(G0.m), n = { id: A.id, x: X, y: Y, m }; Object.assign(m.room, { shape: 'spoj', dijelovi: dij, widthMm: Math.max(...dij.map(p => p.x + p.w)), depthMm: Math.max(...dij.map(p => p.y + p.d)), notchWidthMm: null, notchDepthMm: null });
    m.openings = []; m.elements = []; m.adjacencies = []; m.spojeno = izv; m.naziv = [A, B].filter(s => s.m.room.shape === 'spoj').map(s => s.m.naziv).find(Boolean) || '';
    const q0 = [A, B].map(s => s.m.room.quality), h = [A, B].map(s => s.m.room.heightMm).filter(v => v != null); m.room.quality = ['unknown', 'pocetna', 'approx', 'measured'].find(v => q0.includes(v)) || 'measured'; m.room.heightMm = h.length ? Math.min(...h) : null; m.room.description = [A, B].map(s => s.m.room.description).filter(Boolean).join(' '); m.room.helpMeasuring = A.m.room.helpMeasuring || B.m.room.helpMeasuring;
    const lp = m.layoutPreferences; for (const k of ['goals', 'priorities']) lp[k] = [...new Set(A.m.layoutPreferences[k].concat(B.m.layoutPreferences[k]))]; m.referenceIds = [...new Set(A.m.referenceIds.concat(B.m.referenceIds))].slice(0, 3); m.referenceNotes = Object.assign({}, B.m.referenceNotes, A.m.referenceNotes); m.servicePreferences = [...new Set(A.m.servicePreferences.concat(B.m.servicePreferences))];
    const k = G.kontura(m.room), lok = p => [p[0] - X, p[1] - Y], orig = izv.map(q => { const o = oblikIz(dij.filter(p => p.soba === q.id)); return { q, k: G.kontura(o.r), x: o.x, y: o.y }; });
    /* zid prvobitne prostorije na kojem je ovo stajalo */
    const kodKuce = (g, duz) => { const p = lok(g.p); for (const o of orig) { const z = zidZa(o.k, [p[0] - o.x, p[1] - o.y], g.nx, g.ny, duz, 2); if (z) return { m: o.q.m, z: z.z, s: z.s }; } return null; };
    const uzeti = new Set(), uklonjeni = [], skinuti = [], el = new Set(); let slob = 0, prem = 0, skin = 0; lp.walls = [];
    for (const s of [A, B]) {
      const ks = kon(s), max = {}; m.openings.forEach(o => { max[o.type] = Math.max(max[o.type] || 0, o.n); });
      for (const o0 of s.m.openings) {
        const o = M.kopija(o0), ad = s.m.adjacencies.filter(x => x.openingId === o0.id).map(M.kopija); if (uzeti.has(o.id)) o.id = M.noviId('o'); uzeti.add(o.id); ad.forEach(x => { x.openingId = o.id; }); if (s === B) o.n += max[o.type] || 0;
        const w = ks.zidovi.find(z => z.id === o.wallId), zna = w && o.offsetMm != null && o.widthMm != null, g = w && naZ(s, ks, w.id, zna ? o.offsetMm : 0); let c = null;
        if (g) { c = zidZa(k, lok(g.p), g.nx, g.ny, zna ? o.widthMm : w.crtez, 2); if (!c && !zna) c = zidPreklop(k, lok(g.p), g.nx, g.ny, w.crtez); if (!c && zna && o.offsetMm + o.widthMm > w.crtez + 2) { c = zidZa(k, lok(g.p), g.nx, g.ny, 1, 2); if (c) c.s = o.offsetMm - w.crtez + c.z.crtez > 0 ? c.s : o.offsetMm; } }
        if (w && !c) { if (!uklonjeni.some(u => u.veza && u.veza === o.veza)) uklonjeni.push(o); const kk = kodKuce(g, zna ? o.widthMm : 1); if (kk) { o.wallId = kk.z.id; if (zna) o.offsetMm = kk.s; kk.m.openings.push(o); kk.m.adjacencies.push(...ad); } continue; }
        if (c) { o.wallId = c.z.id; if (zna) o.offsetMm = c.s; } m.openings.push(o); m.adjacencies.push(...ad);
      }
      for (const x of s.m.adjacencies) if (!x.openingId) { const w = ks.zidovi.find(z => z.id === x.wallId), g = w && naZ(s, ks, w.id, 0), c = g && zidPreklop(k, lok(g.p), g.nx, g.ny, w.crtez), nx = Object.assign(M.kopija(x), { id: M.noviId('a') }); if (c) { if (!m.adjacencies.some(y => y.wallId === c.z.id && !y.openingId)) m.adjacencies.push(Object.assign(nx, { wallId: c.z.id })); } else if (g) { const kk = kodKuce(g, 1); if (kk) kk.m.adjacencies.push(Object.assign(nx, { wallId: kk.z.id })); } }
      for (const id of s.m.layoutPreferences.walls) { const w = ks.zidovi.find(z => z.id === id), g = w && naZ(s, ks, id, 0), c = g && zidPreklop(k, lok(g.p), g.nx, g.ny, w.crtez); if (c && !lp.walls.includes(c.z.id)) lp.walls.push(c.z.id); }
      for (const q0 of s.m.elements) {
        const q = M.kopija(q0), g = polozaj(s, ks, q); if (el.has(q.id)) q.id = M.noviId('k'); el.add(q.id); if (s !== G0) sacuvajIzgled(q, s.m);
        if (!g.z) { q.x += s.x - X; q.y += s.y - Y; m.elements.push(q); continue; }
        let c = zidZa(k, lok(g.p), g.nx, g.ny, q.w, 2); if (!c && q0.s + q.w > g.z.crtez + 2) { c = zidZa(k, lok(g.p), g.nx, g.ny, 1, 2); if (c) c.s = Math.round((lok(g.p)[0] - c.z.x1) * c.z.ux + (lok(g.p)[1] - c.z.y1) * c.z.uy); }
        if (c) { q.zid = c.z.id; q.s = c.s; m.elements.push(q); continue; }
        if (gdjeStoji(q) !== 'gore') { slobodan(q, g, X, Y); m.elements.push(q); slob++; continue; }
        const kk = kodKuce(g, q.w); if (kk) kk.m.elements.push(Object.assign(M.kopija(q), { zid: kk.z.id, s: kk.s })); skinuti.push([q, lok(g.c)]);
      }
    }
    /* viseći elementi ne mogu visiti bez zida: na najbliži slobodan zid, a ako ga nema čekaju razdvajanje */
    const S = NA.slaganje; if (skinuti.length && S) { const o = S.okolina(m); for (const [q, c] of skinuti) { let naj = null; for (const z of o.Z) for (const i of S.intervali(o, z, q, m.elements)) { if (i[1] - i[0] < q.w - .5) continue; const s = st((c[0] - z.x1) * z.ux + (c[1] - z.y1) * z.uy - q.w / 2, i[0], i[1] - q.w), p = G.naZidu(z, s + q.w / 2, q.d / 2), u = Math.hypot(p[0] - c[0], p[1] - c[1]); if (u < 3000 && (!naj || u < naj.u)) naj = { u, z, s }; } if (naj) { q.zid = naj.z.id; q.s = Math.round(naj.s); m.elements.push(q); prem++; } else skin++; } } else skin += skinuti.length;
    d.sobe[d.sobe.indexOf(A)] = n; d.sobe.splice(d.sobe.indexOf(B), 1); if (d.aktivna === a || d.aktivna === b) d.aktivna = n.id; if (G0 !== A || A.m.step !== m.step) m.step = A.m.step; uskladi(d, null);
    const t = [`Spojeno: ${imena[0]} i ${malo(imena[1])}.`]; if (uklonjeni.length) t.push(`Sa zajedničkim zidom uklonjeno je: ${nabroji([...new Set(uklonjeni.map(o => M.VRSTE[o.type].toLowerCase()))])}.`);
    if (slob) t.push(`${broj(slob, 'element koji je bio uz taj zid sada stoji slobodno', 'elementa koja su bila uz taj zid sada stoje slobodno', 'elemenata koji su bili uz taj zid sada stoji slobodno')}, na istom mjestu.`); if (prem) t.push(`Premješteno na najbliži zid: ${broj(prem, 'viseći element', 'viseća elementa', 'visećih elemenata')}.`); if (skin) t.push(`Bez mjesta na zidu: ${broj(skin, 'viseći element', 'viseća elementa', 'visećih elemenata')}. ${skin === 1 ? 'Vraća' : 'Vraćaju'} se ako prostorije razdvojite.`);
    return { ok: true, id: n.id, poruka: t.join(' '), uklonjeno: uklonjeni.length, slobodni: slob, premjesteni: prem, skinuti: skin };
  }
  /* element iz druge prostorije zadržava svoj izgled i kad postane dio spojene */
  function sacuvajIzgled(q, m) {
    const K = NA.katalog; if (!K) return; if (!q.iz && m.modelId) q.iz = m.modelId; const e = K.E[q.kat], izr = q.iz && K.MODELI[q.iz] ? K.MODELI[q.iz].iz : {}, f = e && e.dio && (m.finish || {})[e.dio], t = (m.finish || {}).tk;
    if (f && !q.front && K.FRONTE[f] && izr[e.dio] !== f) q.front = f; if (t && !q.tkan && K.TKANINE[t] && izr.tk !== t && (/sofa|ugaona|fotelja|stolica|barska|krevet|sprat|galerija/.test(e.tip) || (NA.slaganje && NA.slaganje.imaStolice(q)))) q.tkan = t;
  }

  function razdvoji(d, id) {
    const R = soba(d, id), ne = t => ({ ok: false, ids: [], poruka: t }); if (!R || R.m.room.shape !== 'spoj' || !R.m.spojeno || R.m.spojeno.length < 2) return ne('Ova prostorija nije spojena od više prostorija.');
    const m = R.m, k = kon(R), K = NA.katalog, zauz = new Set(d.sobe.filter(s => s !== R).map(s => s.id)), dio = p => m.room.dijelovi.filter(q => q.soba === p);
    const N = m.spojeno.filter(q => dio(q.id).length).map(q => {
      const o = oblikIz(dio(q.id)), n = M.kopija(q.m), s = { id: zauz.has(q.id) ? M.noviId('s') : q.id, x: R.x + o.x, y: R.y + o.y, m: n }, r = n.room, cek = { o: n.openings, e: n.elements, a: n.adjacencies }; Object.assign(r, o.r, { northDeg: m.room.northDeg }); if (r.heightMm == null) r.heightMm = m.room.heightMm; if (m.room.quality === 'measured' || m.room.quality === 'approx') r.quality = m.room.quality;
      n.openings = []; n.elements = []; n.adjacencies = []; n.brief = M.kopija(m.brief); n.step = m.step; if (q.glavna) { for (const p of ['finish', 'finishFrom', 'modelId', 'modelLayout', 'referenceIds', 'referenceNotes', 'servicePreferences']) n[p] = M.kopija(m[p]); }
      return { s, k: G.kontura(r), cek, glavna: q.glavna };
    });
    const lok = (n, p) => [p[0] - n.s.x, p[1] - n.s.y]; let pomak = 0;
    for (const o0 of m.openings) {
      const o = M.kopija(o0), w = k.zidovi.find(z => z.id === o.wallId), zna = w && o.offsetMm != null && o.widthMm != null, g = w && naZ(R, k, w.id, zna ? o.offsetMm : 0); let c = null, kod = N[0];
      if (g) { for (const n of N) { const q = zidZa(n.k, lok(n, g.p), g.nx, g.ny, zna ? o.widthMm : w.crtez, 2); if (q) { c = q; kod = n; break; } } if (!c) { let naj = null; for (const n of N) { const q = zidPreklop(n.k, lok(n, g.p), g.nx, g.ny, zna ? o.widthMm : w.crtez); if (q && (!naj || q.c > naj.q.c)) naj = { n, q }; } if (naj) { kod = naj.n; c = { z: naj.q.z, s: zna ? Math.round(st(naj.q.s, 0, Math.max(0, naj.q.z.crtez - o.widthMm))) : null }; if (zna) pomak++; } } }
      if (c) { o.wallId = c.z.id; if (zna) o.offsetMm = c.s; } else if (w) { o.wallId = null; o.formerWall = 'zid spojene prostorije'; } kod.s.m.openings.push(o); m.adjacencies.filter(a => a.openingId === o0.id).forEach(a => kod.s.m.adjacencies.push(M.kopija(a)));
    }
    for (const a of m.adjacencies) if (!a.openingId && a.wallId) { const w = k.zidovi.find(z => z.id === a.wallId), g = w && naZ(R, k, w.id, 0); let naj = null; if (g) for (const n of N) { const q = zidPreklop(n.k, lok(n, g.p), g.nx, g.ny, w.crtez); if (q && (!naj || q.c > naj.q.c)) naj = { n, q }; } if (naj) naj.n.s.m.adjacencies.push(Object.assign(M.kopija(a), { wallId: naj.q.z.id })); }
    /* viseći koji su čekali svoj zid imaju prednost nad mjestom na koje su bili sklonjeni */
    const vracaju = new Set(N.flatMap(n => n.cek.e.map(q => q.id)));
    for (const q0 of m.elements) {
      if (vracaju.has(q0.id)) continue; const q = M.kopija(q0), g = polozaj(R, k, q), a = g.nx ? q.d : q.w, b = g.nx ? q.w : q.d, r = { x0: g.c[0] - a / 2, y0: g.c[1] - b / 2, x1: g.c[0] + a / 2, y1: g.c[1] + b / 2 }; let naj = null;
      for (const n of N) { const u = n.k.podovi.reduce((z, p) => z + Math.max(0, Math.min(r.x1, p.x1 + n.s.x) - Math.max(r.x0, p.x0 + n.s.x)) * Math.max(0, Math.min(r.y1, p.y1 + n.s.y) - Math.max(r.y0, p.y0 + n.s.y)), 0); if (!naj || u > naj.u) naj = { n, u }; }
      const n = naj.n, p = lok(n, g.p), uz = gdjeStoji(q) !== 'pod'; let c = uz ? zidZa(n.k, p, g.nx, g.ny, q.w, 2) : null;
      if (!c && q.zid) { const f = zidPreklop(n.k, p, g.nx, g.ny, q.w); if (f) { c = { z: f.z, s: Math.round(st(f.s, 0, Math.max(0, f.z.crtez - q.w))) }; if (Math.abs(f.s - c.s) > 2) pomak++; } }
      if (c) { q.zid = c.z.id; q.s = c.s; q.x = q.y = q.rot = 0; } else {
        slobodan(q, g, n.s.x, n.s.y); const x = q.x, y = q.y; let pr = null; for (const f of n.k.podovi) { if (f.x1 - f.x0 < a || f.y1 - f.y0 < b) continue; const xx = st(x, f.x0 + a / 2, f.x1 - a / 2), yy = st(y, f.y0 + b / 2, f.y1 - b / 2), u = Math.hypot(xx - x, yy - y); if (!pr || u < pr.u) pr = { u, x: xx, y: yy }; }
        const rub = [r.x0 - n.s.x, r.y0 - n.s.y, r.x1 - n.s.x, r.y1 - n.s.y]; if (pr && pr.u > 2 && (n.k.izvan.some(v => sijece({ x0: rub[0], y0: rub[1], x1: rub[2], y1: rub[3] }, v, 2)) || rub[0] < -2 || rub[1] < -2 || rub[2] > n.k.W + 2 || rub[3] > n.k.D + 2)) { q.x = pr.x; q.y = pr.y; pomak++; }
      }
      if (!n.glavna && K) { const nm = n.s.m, e = K.E[q.kat]; if (q.iz && q.iz === nm.modelId) q.iz = null; if (q.front && e && q.front === nm.finish[e.dio]) q.front = null; if (q.tkan && q.tkan === nm.finish.tk) q.tkan = null; }
      n.s.m.elements.push(q);
    }
    for (const n of N) {
      const nm = n.s.m; for (const o of n.cek.o) { const z = n.k.zidovi.find(q => q.id === o.wallId); if (!z || (o.offsetMm != null && o.widthMm != null && (o.offsetMm + o.widthMm > z.crtez + 2 || nm.openings.some(q => q.wallId === z.id && q.offsetMm != null && q.offsetMm < o.offsetMm + o.widthMm && q.offsetMm + q.widthMm > o.offsetMm)))) continue; nm.openings.push(o); nm.adjacencies.push(...n.cek.a.filter(a => a.openingId === o.id)); }
      n.cek.a.forEach(a => { if (!a.openingId && G.imaZid(a.wallId, nm.room) && !nm.adjacencies.some(q => q.wallId === a.wallId && !q.openingId)) nm.adjacencies.push(a); });
      for (const q of n.cek.e) if (G.imaZid(q.zid, nm.room)) nm.elements.push(q); else { const w = m.elements.find(e => e.id === q.id); if (w) pomak++; }
      for (const t of Object.keys(M.VRSTE)) nm.openings.filter(o => o.type === t).sort((a, b) => a.n - b.n).forEach((o, i) => { o.n = i + 1; });
    }
    d.sobe.splice(d.sobe.indexOf(R), 1, ...N.map(n => n.s)); const gl = N.find(n => n.glavna) || N[0]; if (d.aktivna === id || !soba(d, d.aktivna)) d.aktivna = gl.s.id; uskladi(d, null);
    return { ok: true, ids: N.map(n => n.s.id), poruka: `Razdvojeno: ${nabroji(N.map((n, i) => i ? malo(naziv(n.s, d)) : naziv(n.s, d)))}. Zid između je vraćen.${pomak ? ` Malo je pomjereno da stane uz zid: ${pomak}.` : ''}`, pomjereno: pomak };
  }

  /* ---------- nova prostorija i kopija ---------- */
  const REZ = { kuhinja: [3600, 3000], dnevni: [5000, 4000], spavaca: [4000, 3600], djecija: [3600, 3200], kupatilo: [2600, 2200], hodnik: [3600, 1500], garderoba: [2800, 2200], radna: [3400, 3000], druga: [3400, 3000], kancelarija: [4400, 3800], ugostiteljstvo: [8000, 6000], hotel: [3800, 4600], apoteka: [6400, 5000], optika: [6000, 4600], zlatara: [5000, 4200], banka: [7000, 5000], salon: [6000, 4600], prodavnica: [7000, 5200] };
  /* namještaj u praznu prostoriju; u gotovom domu ne ostaje ništa što ima napomenu */
  function opremi(m, model, lista) {
    const K = NA.katalog, S = NA.slaganje; if (!K || !S) return m; const P = M.provjeri(m), t = m.projectType, rad = model && K.MODELI[model] ? model : null;
    const popis = l => { for (const [k, w, n] of l) if (K.E[k]) S.dodajVise(m, k, n || 1, { w, P }); };
    if (lista) { if (rad) { const iz = K.MODELI[rad].iz; m.finish = Object.assign({}, iz); m.finishFrom = {}; Object.keys(iz).forEach(k => { m.finishFrom[k] = rad; }); m.modelId = rad; } popis(lista); }
    else {
      const poc = K.POCETNE && K.POCETNE[t], red = [...new Set([rad, poc && poc.model].concat(Object.keys(K.MODELI).filter(id => K.MODELI[id].soba === t)).filter(Boolean))]; let ok = false;
      for (const id of red) if (S.slozi(m, id, { P }).ok && m.elements.length) { ok = true; break; } if (!ok && poc && poc.lista) popis(poc.lista);
    }
    for (let i = 0; i < 20; i++) { const p = S.problemi(S.okolina(m, P), m.elements), l = m.elements.filter(q => p[q.id]); if (!l.length) break; m.elements = m.elements.filter(q => q !== l[l.length - 1]); } return m;
  }
  function osnovna(tip, w, d, naz) { const m = M.prazan(), r = REZ[tip] || REZ.druga; m.projectType = tip; m.naziv = naz || ''; Object.assign(m.room, { widthMm: w || r[0], depthMm: d || r[1], quality: 'pocetna' }); return m; }
  function slozenaSoba(tip, x) {
    x = x || {}; const S = NA.slaganje; let m = null; if (S && S.pocetna) { try { m = S.pocetna(tip, { w: x.w, d: x.d, model: x.model }); } catch (e) { m = null; } }
    if (!m) { m = osnovna(tip, x.w, x.d); const W = m.room.widthMm; if (W > 1400) M.dodajOtvor(m, 'door', 'w-bottom', { offsetMm: Math.min(300, W - 1000), widthMm: 800, heightMm: 2050, hinge: 'start', swing: 'in' }); if (!/hodnik|garderoba/.test(tip) && W > 2000) { const v = Math.min(1400, W - 1000); M.dodajOtvor(m, 'window', 'w-top', { offsetMm: Math.round((W - v) / 20) * 10, widthMm: v, heightMm: 1400, sillMm: 900 }); } opremi(m, x.model); }
    if (x.naziv) m.naziv = x.naziv; return m;
  }
  function kopijaSobe(m0) { const m = M.ucitaj(M.kopija(m0)), id = new Map(); m.openings.forEach(o => { const n = M.noviId('o'); id.set(o.id, n); o.id = n; o.veza = null; o.odraz = false; }); m.adjacencies = m.adjacencies.filter(a => !a.auto).map(a => Object.assign(a, { id: M.noviId('a'), openingId: a.openingId ? id.get(a.openingId) : null })); m.elements.forEach(q => { q.id = M.noviId('k'); }); if (m.spojeno) { const s = new Map(); m.spojeno.forEach(q => { const n = M.noviId('s'); s.set(q.id, n); q.id = n; }); m.room.dijelovi.forEach(p => { p.soba = s.get(p.soba) || p.soba; }); } return m; }

  /* ---------- gotovi domovi i poslovni prostori ----------
     Vrata su upisana u sobu u koju se otvaraju, a susjedna ih dobije sama. Odmak ide u smjeru zida: gore slijeva, desno odozgo, dolje zdesna, lijevo odozdo. */
  const Z = { t: 'w-top', r: 'w-right', b: 'w-bottom', l: 'w-left' }, otv = type => (stil, zid, od, w, x) => { const s = M.OTVORI[type][stil]; return Object.assign({ type, stil, wallId: Z[zid], offsetMm: od, widthMm: w || s.w, heightMm: s.h }, type === 'window' ? { sillMm: s.sill } : type === 'door' ? { hinge: 'start', swing: 'in' } : {}, x); };
  const Pr = otv('window'), Vr = otv('door'), Ot = otv('passage'), KUP = { heightMm: 600, sillMm: 1500 }, IZLOG = { heightMm: 2200, sillMm: 300 }, KRAJ = { hinge: 'end' };
  const s = (tip, naz, x, y, w, d, otvori, o) => Object.assign({ tip, naziv: naz, x, y, w, d, model: null, otvori }, o);
  const WC = [['wc', 370], ['umivaonik', 600], ['ogorm', 600]], POLICE = [['regal', 2000, 2], ['regal', 1600], ['regal', 1200]], BK = 'kupatilo-bijelo';
  const PRIMJERI = {
    garsonjera: { n: 'Garsonjera', opis: 'Dnevni boravak, kuhinja, kupatilo i hodnik', vrsta: 'dom', sobe: [
      s('dnevni', '', 2400, 0, 4200, 5400, [Pr('trokrilni', 't', 1000), Pr('dvokrilni', 'r', 1900), Vr('staklo', 'l', 300)], { model: 'dnevni-svijetli' }),
      s('kuhinja', '', 0, 0, 2400, 2200, [Pr('dvokrilni', 't', 600, 1200, { heightMm: 1200, sillMm: 1000 }), Ot('otvor', 'r', 1100)], { model: 'bijela-l' }),
      s('kupatilo', '', 0, 2200, 2400, 1800, [Vr('puna', 'b', 200), Pr('jednokrilni', 'l', 600, 600, KUP)]),
      s('hodnik', '', 0, 4000, 2400, 1400, [Vr('ulazna', 'l', 200)])] },
    jednosoban: { n: 'Jednosoban stan', opis: 'Dnevni boravak, spavaća soba, kuhinja, kupatilo, hodnik i garderoba', vrsta: 'dom', sobe: [
      s('dnevni', '', 0, 0, 4600, 4000, [Pr('trokrilni', 't', 1200), Vr('staklo', 'b', 300, 800, KRAJ), Ot('otvor', 'b', 2400, 1400)], { model: 'dnevni-drvo' }),
      s('kuhinja', '', 0, 4000, 3000, 3200, [Pr('dvokrilni', 'b', 800, 1400, { heightMm: 1200, sillMm: 1000 })], { model: 'siva-hrast' }),
      s('spavaca', '', 4600, 0, 3400, 4000, [Pr('dvokrilni', 't', 1000), Vr('puna', 'b', 2400)], { model: 'spavaca-topla' }),
      s('hodnik', '', 3000, 4000, 5000, 1400, [Vr('ulazna', 'r', 200)]),
      s('kupatilo', '', 3000, 5400, 2600, 1800, [Vr('puna', 't', 200), Pr('jednokrilni', 'b', 1000, 600, KUP)]),
      s('garderoba', '', 5600, 5400, 2400, 1800, [Vr('puna', 't', 800, 800, { swing: 'out' })])] },
    dvosoban: { n: 'Dvosoban stan', opis: 'Dnevni boravak s kuhinjom, spavaća i dječija soba, kupatilo, garderoba i hodnik', vrsta: 'dom', sobe: [
      s('dnevni', '', 6600, 0, 4400, 5200, [Pr('trokrilni', 't', 1100), Vr('balkonska', 'r', 1200), Vr('staklo', 'l', 300), Ot('otvor', 'b', 300, 1600)], { model: 'dnevni-drvo' }),
      s('kuhinja', '', 6600, 5200, 4400, 2600, [Pr('dvokrilni', 'b', 1500, 1400, { heightMm: 1200, sillMm: 1000 })], { model: 'siva-zlatna' }),
      s('spavaca', '', 0, 0, 3600, 3800, [Pr('dvokrilni', 't', 1100), Vr('puna', 'b', 200, 800, KRAJ)], { model: 'spavaca-zid' }),
      s('djecija', '', 3600, 0, 3000, 3800, [Pr('dvokrilni', 't', 800), Vr('puna', 'b', 2000)], { model: 'djecija-kreveti' }),
      s('hodnik', '', 0, 3800, 6600, 1400, [Vr('ulazna', 'l', 200)]),
      s('kupatilo', '', 0, 5200, 3000, 2600, [Vr('puna', 't', 1900, 800, KRAJ), Pr('jednokrilni', 'b', 1200, 600, KUP)]),
      s('garderoba', '', 3000, 5200, 3600, 2600, [Vr('puna', 't', 300)])] },
    trosoban: { n: 'Trosoban stan', opis: 'Dnevni boravak s kuhinjom, tri sobe, radna soba, kupatilo, WC i hodnik', vrsta: 'dom', sobe: [
      s('dnevni', '', 8600, 3800, 4600, 4200, [Pr('trokrilni', 'b', 1200), Vr('balkonska', 'r', 1400), Vr('staklo', 'l', 2900)], { model: 'biblioteka' }),
      s('kuhinja', '', 10400, 0, 2800, 3800, [Pr('dvokrilni', 't', 700, 1400, { heightMm: 1200, sillMm: 1000 }), Ot('otvor', 'b', 600, 1500)], { model: 'zelenkasta' }),
      s('spavaca', '', 0, 0, 4000, 3800, [Pr('dvokrilni', 't', 1300), Vr('puna', 'b', 200, 800, KRAJ)], { model: 'spavaca-topla' }),
      s('djecija', '', 4000, 0, 3200, 3800, [Pr('dvokrilni', 't', 900), Vr('puna', 'b', 2200)], { model: 'djecija-kreveti' }),
      s('djecija', '', 7200, 0, 3200, 3800, [Pr('dvokrilni', 't', 900), Vr('puna', 'b', 2200)], { model: 'djecija-galerija' }),
      s('hodnik', '', 0, 3800, 8600, 1500, [Vr('ulazna', 'l', 250)]),
      s('kupatilo', '', 0, 5300, 2800, 2700, [Vr('puna', 't', 1700, 800, KRAJ), Pr('jednokrilni', 'b', 1100, 600, KUP)]),
      s('kupatilo', 'WC', 2800, 5300, 1500, 2700, [Vr('puna', 't', 400, 700, { swing: 'out' }), Pr('jednokrilni', 'b', 450, 600, KUP)], { lista: WC, model: BK }),
      s('radna', '', 4300, 5300, 4300, 2700, [Vr('puna', 't', 300), Pr('dvokrilni', 'b', 1400)])] },
    kuca: { n: 'Kuća, prizemlje', opis: 'Dnevni boravak, trpezarija, kuhinja, radna soba, kupatilo, ostava i ulazni hodnik', vrsta: 'dom', sobe: [
      s('dnevni', '', 0, 0, 5400, 4600, [Pr('trokrilni', 't', 1000), Vr('balkonska', 'l', 1800), Ot('otvor', 'r', 2600, 1600), Vr('staklo', 'b', 500)], { model: 'dnevni-drvo' }),
      s('dnevni', 'Trpezarija', 5400, 0, 3200, 4600, [Pr('dvokrilni', 't', 900), Ot('luk', 'r', 2800, 1400)], { lista: [['sto', 1600], ['komoda', 1200], ['biljka', 450]] }),
      s('kuhinja', '', 8600, 0, 3600, 4600, [Pr('dvokrilni', 't', 1100, 1400, { heightMm: 1200, sillMm: 1000 })], { model: 'klasicna' }),
      s('radna', '', 0, 4600, 3400, 3400, [Vr('puna', 'r', 300), Pr('dvokrilni', 'l', 1000)]),
      s('hodnik', '', 3400, 4600, 3200, 3400, [Vr('ulazna', 'b', 1000, 1100)]),
      s('kupatilo', '', 6600, 4600, 2600, 3400, [Vr('puna', 'l', 1500), Pr('jednokrilni', 'b', 1000, 600, KUP)]),
      s('druga', 'Ostava', 9200, 4600, 3000, 3400, [Vr('puna', 't', 400), Pr('jednokrilni', 'r', 1400)], { lista: [['regal', 2000], ['susilica', 600], ['regal', 1200]] })] },
    ured: { n: 'Ured s recepcijom', opis: 'Recepcija, dvije kancelarije, sala za sastanke, čajna kuhinja, toalet i arhiva', vrsta: 'posao', sobe: [
      s('kancelarija', 'Recepcija', 0, 4000, 5200, 3600, [Vr('dvokrilna', 'b', 1800, 1600, { heightMm: 2200 }), Pr('fiksni', 'l', 900, 1800, { heightMm: 1800, sillMm: 600 }), Ot('otvor', 'r', 200)], { model: 'taylor' }),
      s('kancelarija', '', 0, 0, 4000, 4000, [Pr('dvokrilni', 't', 1200, 1600), Vr('puna', 'b', 300, 900)], { model: 'kancelarija-zelena' }),
      s('kancelarija', '', 4000, 0, 4000, 4000, [Pr('dvokrilni', 't', 1200, 1600), Vr('puna', 'b', 1500, 900)], { model: 'kancelarija-zelena' }),
      s('kancelarija', 'Sala za sastanke', 8000, 0, 4800, 4000, [Pr('trokrilni', 't', 1400), Vr('dvokrilna', 'b', 1700, 1600)], { model: 'ipsa' }),
      s('hodnik', '', 5200, 4000, 7600, 1400, [], { lista: [] }),
      s('kuhinja', 'Čajna kuhinja', 5200, 5400, 3200, 2200, [Vr('puna', 't', 300), Pr('dvokrilni', 'b', 900, 1200, { heightMm: 1200, sillMm: 1000 })], { model: 'siva-hrast' }),
      s('kupatilo', 'Toalet', 8400, 5400, 2200, 2200, [Vr('puna', 't', 700), Pr('jednokrilni', 'b', 800, 600, KUP)], { lista: WC, model: BK }),
      s('druga', 'Arhiva', 10600, 5400, 2200, 2200, [Vr('puna', 't', 700, 800, { swing: 'out' })], { lista: POLICE })] },
    kafic: { n: 'Kafić', opis: 'Sala sa šankom, kuhinja, hodnik i dva toaleta', vrsta: 'posao', sobe: [
      s('ugostiteljstvo', 'Sala', 0, 0, 8000, 6400, [Vr('dvokrilna', 'b', 5700, 1600, { heightMm: 2200 }), Pr('fiksni', 'b', 700, 2200, IZLOG), Pr('fiksni', 'b', 3200, 2200, IZLOG), Pr('fiksni', 'l', 1200, 2000, IZLOG), Ot('otvor', 'r', 1300), Vr('puna', 'r', 3800, 900, { swing: 'out' })], { model: 'octans' }),
      s('kuhinja', '', 8000, 0, 3200, 3600, [Pr('dvokrilni', 't', 900, 1400, { heightMm: 1200, sillMm: 1000 })], { model: 'siva-hrast' }),
      s('hodnik', '', 8000, 3600, 3200, 1200, [], { lista: [] }),
      s('kupatilo', 'Toalet, žene', 8000, 4800, 1600, 1600, [Vr('puna', 't', 500, 700, { swing: 'out' }), Pr('jednokrilni', 'b', 500, 600, KUP)], { lista: WC, model: BK }),
      s('kupatilo', 'Toalet, muškarci', 9600, 4800, 1600, 1600, [Vr('puna', 't', 500, 700, { swing: 'out' }), Pr('jednokrilni', 'b', 500, 600, KUP)], { lista: WC, model: BK })] },
    prodavnica: { n: 'Prodavnica', opis: 'Prodajni prostor s izlogom, skladište i toalet', vrsta: 'posao', sobe: [
      s('prodavnica', 'Prodajni prostor', 0, 0, 7600, 5600, [Vr('dvokrilna', 'b', 3000, 1600, { heightMm: 2200 }), Pr('fiksni', 'b', 400, 2400, IZLOG), Pr('fiksni', 'b', 4800, 2400, IZLOG)], { model: 'gema' }),
      s('druga', 'Skladište', 7600, 0, 2800, 3400, [Vr('puna', 'l', 700, 900)], { lista: POLICE }),
      s('kupatilo', 'Toalet', 7600, 3400, 2800, 2200, [Vr('puna', 't', 1000)], { lista: WC, model: BK })] },
    apoteka: { n: 'Apoteka', opis: 'Prostor za kupce, kancelarija i skladište', vrsta: 'posao', sobe: [
      s('apoteka', '', 0, 0, 6800, 5200, [Vr('dvokrilna', 'b', 2600, 1600, { heightMm: 2200 }), Pr('fiksni', 'b', 300, 2100, IZLOG), Pr('fiksni', 'b', 4400, 2100, IZLOG)]),
      s('kancelarija', '', 6800, 0, 3000, 2600, [Vr('puna', 'l', 200), Pr('dvokrilni', 't', 900, 1200)], { model: 'kancelarija-zelena' }),
      s('druga', 'Skladište', 6800, 2600, 3000, 2600, [Vr('puna', 'l', 900, 900)], { lista: POLICE })] },
    hotel: { n: 'Hotelska soba', opis: 'Soba, predsoblje i kupatilo', vrsta: 'posao', sobe: [
      s('hotel', '', 0, 2200, 3800, 4600, [Ot('otvor', 't', 2400, 1200), Pr('dvokrilni', 'b', 400, 1600), Vr('balkonska', 'b', 2300)]),
      s('kupatilo', '', 0, 0, 2200, 2200, [Vr('puna', 'r', 1200, 800)]),
      s('hodnik', 'Predsoblje', 2200, 0, 1600, 2200, [Vr('ulazna', 't', 350, 900)])] }
  };
  function izPrimjera(id) {
    const p = PRIMJERI[id]; if (!p) return null; const d = M.prazanDom(p.vrsta); d.naziv = p.n;
    d.sobe = p.sobe.map(q => { const m = osnovna(q.tip, q.w, q.d, q.naziv); m.room.heightMm = p.vrsta === 'posao' ? 2800 : 2600; q.otvori.forEach(o => { const x = Object.assign({}, o); delete x.type; delete x.wallId; M.dodajOtvor(m, o.type, o.wallId, x); }); return M.novaSoba(m, q.x, q.y); });
    d.aktivna = d.sobe[0].id; uskladi(d, null); d.sobe.forEach((q, i) => opremi(q.m, p.sobe[i].model, p.sobe[i].lista)); return d;
  }

  NA.dom = { prazan, ucitaj, naziv, okvir, povrsina, hvataj, sudari, susjedi, mozeSpojiti, spoji, razdvoji, PRIMJERI, izPrimjera, uskladi, razmakni, mjestoZa, slozenaSoba, kopijaSobe, opremi, podovi };
})(typeof window !== 'undefined' ? window : globalThis);
