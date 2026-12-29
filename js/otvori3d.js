/* Vrata i prozori u 3D prikazu, prema otvor.stil i otvor.boja.
   NA.otvori3d(q, z, A) crta jedan otvor. q = { o, a, e, y0, y1 } u metrima duž zida, z je zid iz geometrije.
   A = { b, krilo, M, boja, T, L }: b(a, e, y0, y1, d0, d1, r, m, boja, dodatak) je kutija na zidu, d = 0 je unutrašnje lice zida, a -T vanjsko.
   Bez poznatog stila vraća false i ostaje običan crtež otvora. */
(function (root) {
  'use strict';
  const NA = root.NA = root.NA || {}, min = Math.min, max = Math.max, abs = Math.abs;
  const REZERVA = { bijela: { b: '#f4f2ed' }, krem: { b: '#e8dcc4' }, siva: { b: '#9b9c99' }, antracit: { b: '#3c3f42' }, crna: { b: '#232322' }, hrast: { b: '#c08e54', drvo: true }, orah: { b: '#7a4f31', drvo: true }, smedja: { b: '#5a3d2b', drvo: true } };
  const PROZORI = { jednokrilni: 1, dvokrilni: 1, trokrilni: 1, fiksni: 1, klizni: 1, krovni: 1 }, VRATA = { puna: 1, staklo: 1, dvokrilna: 1, klizna: 1, balkonska: 1, ulazna: 1 }, PROLAZI = { otvor: 1, luk: 1 };

  function izgled(o, A) {
    const t = (NA.model && NA.model.BOJE_OTVORA) || REZERVA, q = t[o.boja] || REZERVA[o.boja] || t.bijela || REZERVA.bijela, B = (NA.komadiAlat && NA.komadiAlat.boja) || A.boja, c = B(q.b), M = A.M, sv = c[0] * .3 + c[1] * .6 + c[2] * .1;
    return { c, u: q.drvo ? M.drvoV : M.lak, v: q.drvo ? M.drvo : M.lak, drvo: !!q.drvo, tamno: c.map(x => x * (sv > .3 ? .34 : .22) + .004), rucka: q.drvo ? A.boja('#262422') : A.boja('#b4b6b4'), sv };
  }
  const guma = A => A.boja('#1d1e1e'), STAKLO = '#dbe9ea';

  /* okvir od četiri komada; uspravni idu cijelom visinom, kao u stolariji */
  function ram(k, a, e, y0, y1, s, d0, d1, r, I, x) {
    x = x || {}; const g = x.gore == null ? s : x.gore, d = x.dole == null ? s : x.dole, c = x.c || I.c, u = x.m == null ? I.u : x.m, v = x.m == null ? I.v : x.m;
    k(a, a + s, y0, y1, d0, d1, r, u, c); k(e - s, e, y0, y1, d0, d1, r, u, c); if (g) k(a + s, e - s, y1 - g, y1, d0, d1, r, v, c); if (d) k(a + s, e - s, y0, y0 + d, d0, d1, r, v, c);
  }
  /* staklo s tamnom brtvom po obodu */
  function okno(k, a, e, y0, y1, dm, A, x) {
    const g = .0065, c = guma(A); ram(k, a, e, y0, y1, g, dm - .013, dm + .013, 0, null, { c, m: A.M.mat }); k(a + g, e - g, y0 + g, y1 - g, dm - .003, dm + .003, 0, A.M.okno, A.boja(STAKLO), Object.assign({ a: .99, okno: true }, x));
  }
  /* prozorska ručka: rozeta i poluga prema dolje */
  function rucka(k, u, y, d, I, A) { const m = A.M.metal, c = I.rucka; k(u - .014, u + .014, y - .035, y + .035, d - .001, d + .009, .004, m, c); k(u - .008, u + .008, y - .008, y + .008, d + .006, d + .042, .004, m, c); k(u - .0095, u + .0095, y - .125, y + .012, d + .03, d + .044, .006, m, c); }
  /* kvaka na krilu vrata, s obje strane; s je smjer poluge */
  function kvaka(k, u, y, s, d0, d1, I, A) {
    const m = A.M.metal, c = I.rucka; for (const [d, p] of [[d1, 1], [d0, -1]]) { const n = (q, w) => [min(d + p * q, d + p * w), max(d + p * q, d + p * w)], r = n(-.001, .008), t = n(.006, .05), l = n(.034, .052); k(u - .025, u + .025, y - .025, y + .025, r[0], r[1], .003, m, c, { ob: 2 }); k(u - .009, u + .009, y - .009, y + .009, t[0], t[1], .004, m, c); k(min(u - s * .01, u + s * .125), max(u - s * .01, u + s * .125), y - .01, y + .01, l[0], l[1], .008, m, c); k(u - .02, u + .02, y - .125, y - .085, r[0], r[1], .003, m, c, { ob: 2 }); }
  }

  function klupice(q, I, A) {
    const { b, M, T } = A, k = A.boja('#f1eee7'); b(q.a - .045, q.e + .045, q.y0 - .026, q.y0 + .004, -.036, .062, .006, M.lak, k);
    b(q.a - .02, q.e + .02, q.y0 - .012, q.y0 + .004, -T - .045, -.088, .003, M.metal, A.boja('#a9aaa7'));
  }
  /* jedno krilo prozora ili balkonskih vrata; u fugi oko njega ostaje sjenka */
  function krilo(a, e, y0, y1, I, A, x) {
    const { b, M } = A, s = x.s || .06, D0 = x.d0 == null ? -.086 : x.d0, D1 = x.d1 == null ? -.018 : x.d1, f = .0045, dt = x.fuga == null ? -.0335 : x.fuga; if (dt != null && !x.bezF) ram(b, a - f, e + f, y0 - f, y1 + f, .02, dt - .02, dt, 0, null, { c: I.tamno, m: M.mat });
    ram(b, a, e, y0, y1, s, D0, D1, .005, I, { dole: x.dole }); const g = [a + s, e - s, y0 + (x.dole || s), y1 - s];
    if (x.precka) { const y = x.precka; b(g[0], g[1], y - .035, y + .035, D0 + .006, D1 - .004, .004, I.v, I.c); okno(b, g[0], g[1], g[2], y - .035, (D0 + D1) / 2, A); okno(b, g[0], g[1], y + .035, g[3], (D0 + D1) / 2, A); } else okno(b, g[0], g[1], g[2], g[3], (D0 + D1) / 2, A);
    if (x.r) rucka(b, x.r > 0 ? e - s / 2 : a + s / 2, x.ry || (y0 + y1) / 2 + .02, D1, I, A);
  }
  function prozor(q, stil, I, A) {
    const { b } = A, W = q.e - q.a, F = min(.05, W * .09), D0 = -.1, D1 = -.034, p = .036, H = q.y1 - q.y0; klupice(q, I, A); ram(b, q.a, q.e, q.y0, q.y1, F, D0, D1, .004, I);
    const s = min(.062, W * .1), a = q.a + p, e = q.e - p, y0 = q.y0 + p, y1 = q.y1 - p, desno = q.o.hinge !== 'end', dug = H > 1.75 ? q.y0 + max(.45, .95 - q.y0) : 0, x = (o) => Object.assign({ s, precka: dug }, o);
    if (stil === 'fiksni') { okno(b, q.a + F, q.e - F, q.y0 + F, q.y1 - F, -.066, A); return; }
    if (stil === 'klizni') { const m = (a + e) / 2, pr = s * .62; krilo(a, m + pr, y0, y1, I, A, { s, d0: -.094, d1: -.062, fuga: null, bezF: 1 }); krilo(m - pr, e, y0, y1, I, A, { s, d0: -.056, d1: -.022, bezF: 1 }); const c = I.rucka; for (const [u, d] of [[e - s / 2, -.022], [a + s / 2, -.062]]) b(u - .011, u + .011, (y0 + y1) / 2 - .09, (y0 + y1) / 2 + .09, d - .001, d + .007, .003, A.M.metal, c); b(q.a + F, q.e - F, q.y0 + F - .004, q.y0 + F + .008, -.06, -.03, .002, A.M.metal, A.boja('#8e908e')); return; }
    if (stil === 'dvokrilni') { const m = (a + e) / 2, l = .003; krilo(a, m - l, y0, y1, I, A, x({ r: 0 })); krilo(m + l, e, y0, y1, I, A, x({ r: -1 })); b(m - .021, m + .021, y0 + .012, y1 - .012, -.02, -.009, .004, I.u, I.c); return; }
    if (stil === 'trokrilni') { const n = .072, u = (q.e - q.a - 2 * F - 2 * n) / 3; for (const i of [1, 2]) { const m = q.a + F + i * u + (i - 1) * n; b(m, m + n, q.y0 + F, q.y1 - F, D0, D1, .004, I.u, I.c); } for (let i = 0; i < 3; i++) { const m = q.a + F + i * (u + n), o = .013; krilo(m - o, m + u + o, y0, y1, I, A, x({ r: i === 0 ? 1 : i === 2 ? -1 : 0 })); } return; }
    krilo(a, e, y0, y1, I, A, x({ r: desno ? 1 : -1 }));
  }

  /* štok: obloga cijele debljine zida i ukrasne lajsne s obje strane */
  function stok(q, I, A, t, l) {
    const { b, T } = A, y = q.y1, d = .013, o = l - .022, G = min(y + o, A.H - .004); b(q.a, q.a + t, 0, y - t, -T - .002, .002, .003, I.u, I.c); b(q.e - t, q.e, 0, y - t, -T - .002, .002, .003, I.u, I.c); b(q.a, q.e, y - t, y, -T - .002, .002, .003, I.v, I.c);
    for (const [d0, d1] of [[0, d], [-T - d, -T]]) { b(q.a - o, q.a + .022, 0, G, d0, d1, .004, I.u, I.c); b(q.e - .022, q.e + o, 0, G, d0, d1, .004, I.u, I.c); b(q.a + .022, q.e - .022, y - .022, G, d0, d1, .004, I.v, I.c); }
  }
  /* krilo sobnih vrata u svom sistemu: u od šarke, y, d */
  function list(k, w, y0, y1, d0, d1, I, A, x) {
    const H = y1 - y0, c = I.c, dm = (d0 + d1) / 2; x = x || {};
    if (x.staklo) {
      const s = min(.11, w * .17), dn = .24, gr = .12; ram(k, 0, w, y0, y1, s, d0, d1, .004, I, { gore: gr, dole: dn }); okno(k, s, w - s, y0 + dn, y1 - gr, dm, A);
      if (!x.moderno) for (let i = 1; i < 4; i++) { const y = y0 + dn + i * (H - dn - gr) / 4; k(s, w - s, y - .014, y + .014, d0 + .004, d1 - .004, .003, I.v, c); }
    } else if (I.drvo) {
      /* furnir uspravnog goda s uskim utorima */
      const n = 4, f = .006; for (let i = 0; i < n; i++) k(0, w, y0 + i * H / n + (i ? f / 2 : 0), y0 + (i + 1) * H / n - (i < n - 1 ? f / 2 : 0), d0, d1, .003, I.u, c, { sj: .6 }); k(.003, w - .003, y0 + .01, y1 - .01, d0 + .005, d1 - .005, 0, A.M.mat, I.tamno);
    } else {
      /* dva profilisana polja */
      const s = min(.115, w * .17), sr = y0 + H * .40, p = [[y0 + .2, sr - .055], [sr + .055, y1 - .12]]; k(0, s, y0, y1, d0, d1, .003, I.u, c); k(w - s, w, y0, y1, d0, d1, .003, I.u, c); k(s, w - s, y0, p[0][0], d0, d1, .002, I.v, c); k(s, w - s, p[0][1], p[1][0], d0, d1, .002, I.v, c); k(s, w - s, p[1][1], y1, d0, d1, .002, I.v, c);
      for (const [a, e] of p) { k(s - .004, w - s + .004, a - .004, e + .004, dm - .008, dm + .008, 0, I.u, c); k(s + .038, w - s - .038, a + .038, e - .038, d0 + .006, d1 - .006, .006, I.u, c); }
    }
  }
  function vrata(q, stil, z, I, A) {
    const { b, M, T, L } = A, o = q.o, t = .03, W = q.e - q.a;
    if (stil === 'balkonska') {
      const F = .055, s = min(.075, W * .11), dv = W >= 1.3, a = q.a + .038, e = q.e - .038, y1 = q.y1 - .038; ram(b, q.a, q.e, 0, q.y1, F, -.1, -.034, .004, I, { dole: .035 }); b(q.a, q.e, 0, .018, -T - .01, .004, .003, M.metal, A.boja('#a5a6a3')); const x = { s, dole: .1, ry: 1.05 };
      if (dv) { const m = (a + e) / 2; krilo(a, m - .003, .03, y1, I, A, x); krilo(m + .003, e, .03, y1, I, A, Object.assign({ r: -1 }, x)); b(m - .023, m + .023, .045, y1 - .012, -.02, -.008, .004, I.u, I.c); } else krilo(a, e, .03, y1, I, A, Object.assign({ r: o.hinge === 'end' ? -1 : 1 }, x)); return;
    }
    if (stil === 'klizna') {
      stok(q, I, A, .022, .05); const w = W + .07, des = L == null || L - q.e >= q.a, pom = des ? min(W * .55, max(0, L - q.e - .03)) : -min(W * .55, max(0, q.a - .03)), a = q.a - .035 + pom, e = a + w, vh = min(q.y1 + .045, A.H - .1), cr = A.boja('#242322'), sa = max(.01, des ? q.a - .05 : q.a - W * .62 - .05), se = min((L || 1e3) - .01, des ? q.e + W * .62 + .05 : q.e + .05);
      const k = (u0, u1, y0, y1, d0, d1, r, m, c, x) => b(a + u0, a + u1, y0, y1, d0, d1, r, m, c, x); list(k, w, .012, vh, .024, .062, I, A, { staklo: false }); b(sa, se, vh + .028, vh + .066, .036, .046, .002, M.metal, cr); for (const u of [.13, w - .13]) { k(u - .016, u + .016, vh - .1, vh + .05, .062, .068, .002, M.metal, cr); b(a + u - .032, a + u + .032, vh + .052, vh + .116, .036, .056, .004, M.metal, cr, { ob: 2 }); }
      const u = des ? .06 : w - .06; k(u - .01, u + .01, .86, 1.2, .078, .094, .006, M.metal, I.drvo || I.sv > .3 ? cr : I.rucka); for (const y of [.89, 1.16]) k(u - .008, u + .008, y - .008, y + .008, .06, .082, .003, M.metal, I.drvo || I.sv > .3 ? cr : I.rucka); return;
    }
    if (stil === 'ulazna') {
      stok(q, I, A, .055, .085); const p = -.066, a = q.a + .05, e = q.e - .05, s = o.hinge === 'end' ? -1 : 1, k = (u0, u1, y0, y1, d0, d1, r, m, c, x) => b(s > 0 ? a + u0 : e - u1, s > 0 ? a + u1 : e - u0, y0, y1, d0, d1, r, m, c, x), w = e - a, y0 = .02, y1 = q.y1 - .05, g0 = w - .3, g1 = w - .2, v0 = .32, v1 = y1 - .2, d1 = -.008;
      b(q.a, q.e, 0, .02, -T - .01, .004, .003, M.metal, A.boja('#9b9c99')); ram(b, a - .004, e + .004, y0, y1 + .004, .02, -.03, -.0095, 0, null, { c: I.tamno, m: M.mat, dole: 0 });
      k(0, g0, y0, y1, p, d1, .004, I.u, I.c); k(g1, w, y0, y1, p, d1, .004, I.u, I.c, { sj: .3 }); k(g0, g1, y0, v0, p, d1, 0, I.u, I.c); k(g0, g1, v1, y1, p, d1, 0, I.u, I.c); okno(k, g0, g1, v0, v1, (p + d1) / 2, A);
      const cr = A.boja('#c4c6c4'); for (let i = 1; i < 5; i++) { const y = y0 + i * (y1 - y0) / 5; k(.0, g0 - .05, y - .003, y + .003, d1 - .002, d1 + .0012, 0, M.metal, cr); } const u = w - .1; k(u - .012, u + .012, .55, 1.75, d1 + .04, d1 + .062, .009, M.metal, cr); for (const y of [.68, 1.62]) k(u - .009, u + .009, y - .009, y + .009, d1 - .001, d1 + .046, .004, M.metal, cr); k(u - .022, u + .022, 1.0 - .11, 1.0 - .066, d1 - .001, d1 + .008, .003, M.metal, cr, { ob: 2 }); return;
    }
    /* krila na šarkama */
    stok(q, I, A, t, .075); const un = o.swing !== 'out', otv = o.hinge && o.swing, y0 = .007, y1 = q.y1 - t - .004, f = .003, dv = stil === 'dvokrilna' && W > .9, D = un ? [-.043, -.003] : [.003, .043], x = { staklo: stil === 'staklo' || stil === 'dvokrilna', moderno: I.drvo || stil === 'dvokrilna' };
    /* odbojna letva u štoku */
    const sd = un ? [-.062, -.046] : [-T + .046, -T + .062]; for (const [a, e] of [[q.a + t - .002, q.a + t + .012], [q.e - t - .012, q.e - t + .002]]) b(a, e, 0, q.y1 - t, sd[0], sd[1], .002, I.u, I.c); b(q.a + t, q.e - t, q.y1 - t - .012, q.y1 - t + .002, sd[0], sd[1], .002, I.v, I.c);
    const krila = dv ? [[1, (W - 2 * t) / 2 - 1.5 * f], [-1, (W - 2 * t) / 2 - 1.5 * f]] : [[o.hinge === 'end' ? -1 : 1, W - 2 * t - 2 * f]];
    for (const [s, w] of krila) { const K = A.krilo(s > 0 ? q.a + t + f : q.e - t - f, un ? 0 : -T, otv ? dv ? 1.02 : 1.12 : 0, s, un); list(K, w, y0, y1, D[0], D[1], I, A, x); if (!dv || s > 0 || !otv) kvaka(K, w - .055, 1.03, -1, D[0], D[1], I, A); else kvaka(K, w - .055, 1.03, -1, D[0], D[1], I, A); for (const y of [.24, y1 - .24]) K(-.006, .008, y - .045, y + .045, un ? -.006 : -.006, .006, .005, A.M.metal, I.rucka); }
  }

  NA.otvori3d = function (q, z, A) {
    const o = q.o, t = o.type; if (q.e - q.a < .3 || q.y1 - q.y0 < .25) return false;
    if (t === 'window' && PROZORI[o.stil]) { prozor(q, o.stil, izgled(o, A), A); return true; }
    if (t === 'door' && VRATA[o.stil]) { vrata(q, o.stil, z, izgled(o, A), A); return true; }
    if (t === 'passage' && PROLAZI[o.stil]) { if (o.stil === 'otvor' && o.boja) stok(q, izgled(o, A), A, .022, .06); return true; }
    return false;
  };
  /* visina luka iznad početka zaobljenja */
  NA.otvori3d.luk = q => q.o.type === 'passage' && q.o.stil === 'luk' ? min((q.e - q.a) / 2, (q.y1 - q.y0) * .45) : 0;
})(typeof window !== 'undefined' ? window : globalThis);
