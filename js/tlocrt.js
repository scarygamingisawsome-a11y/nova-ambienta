/* Tlocrt kao SVG iz istog modela: ekran, štampa i mali prikazi.
   Crta se u milimetrima; pxmm je broj milimetara u jednoj tački ekrana, pa slova i linije ostaju iste veličine pri zumiranju. */
(function (root) {
  'use strict';
  const NA = root.NA = root.NA || {}, G = NA.geo;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const f = v => Math.round(v * 10) / 10;
  const sirT = (t, v) => String(t).length * v * .54;

  /* koliko vrata koja se otvaraju van strše iza zida; kote tog zida idu iza njih */
  const uvuceni = (m, z) => /notch/.test(z.id) || (m.room.shape === 'spoj' && (!z.ispupcen || !z.krajIspupcen));
  const vani = (m, k, z) => !k.uMjerilu || uvuceni(m, z) ? 0 : m.openings.reduce((d, q) => q.type !== 'door' || q.wallId !== z.id || q.swing !== 'out' || !q.hinge || q.sliding || q.offsetMm == null || !(q.widthMm > 0) || q.offsetMm + q.widthMm > z.duzina ? d : Math.max(d, q.stil === 'dvokrilna' || (q.stil === 'balkonska' && q.widthMm >= 1500) ? q.widthMm / 2 : q.widthMm), 0);

  /* na uskom ekranu jednake mjere nasuprotnih zidova pišu jednom, gore i lijevo, pa crtež dobije mjesto */
  const jednom = (m, o, sir) => !!o.jednom && sir < 520 && m.room.shape !== 'L' && (m.room.shape !== 'spoj' || G.kontura(m.room).zidovi.length === 4);
  /* okvir crteža i odgovarajuće mjerilo za zadanu površinu u tačkama */
  function okvir(m, sir, vis, o) {
    o = o || {}; const k = G.kontura(m.room), mali = sir < 520, sus = m.adjacencies.length > 0, r = o.rub || (o.mali ? 30 : mali ? (sus ? 66 : 53) : 80), rv = o.rubV || (o.mali ? 30 : mali ? (sus ? 64 : 50) : 78);
    const v = { l: 0, r: 0, t: 0, b: 0 }; if (!o.mali) for (const z of k.zidovi) { const s = z.nx > 0 ? 'l' : z.nx < 0 ? 'r' : z.ny > 0 ? 't' : 'b'; v[s] = Math.max(v[s], vani(m, k, z)); }
    /* mjesto za ime susjedne prostorije ostavlja se samo na strani na kojoj ona stoji */
    const jed = jednom(m, o, sir), kod = n => m.adjacencies.some(a => { const ot = a.openingId && m.openings.find(q => q.id === a.openingId), z = k.zidovi.find(q => q.id === (a.wallId || (ot && ot.wallId))); return !z || z.pridjev[0] === n; });
    const rl = jed ? (kod('Lijevi') ? 66 : 53) : r, rg = jed ? (kod('Gornji') ? 64 : 50) : rv, rd = jed ? (kod('Desni') ? 48 : 34) : r, rn = jed ? (kod('Donji') ? 46 : 32) : rv;
    const pxmm = Math.max((k.W + v.l + v.r) / Math.max(60, sir - rl - rd), (k.D + v.t + v.b) / Math.max(60, vis - rg - rn));
    return { pxmm, cx: (k.W + v.r - v.l + (rd - rl) * pxmm) / 2, cy: (k.D + v.b - v.t + (rn - rg) * pxmm) / 2 };
  }

  const ptt = p => f(p[0]) + ' ' + f(p[1]), slovo = (p, t, v, x) => { x = x || {}; return `<text x="${f(p[0])}" y="${f(p[1])}" class="${x.c || 'tk'}" font-size="${f(v)}" text-anchor="middle" dominant-baseline="central"${x.r ? ` transform="rotate(${x.r} ${f(p[0])} ${f(p[1])})"` : ''}${x.s ? ` style="${x.s}"` : ''}>${esc(t)}</text>`; };
  const mreza = (x0, y0, w, h, px) => { const kor = 500, X0 = Math.floor(x0 / kor) * kor, Y0 = Math.floor(y0 / kor) * kor; let a = '', b = ''; if (w / kor < 120) { for (let x = X0; x < x0 + w; x += kor) (x % 1000 ? a += `M${f(x)} ${f(y0)}v${f(h)}` : b += `M${f(x)} ${f(y0)}v${f(h)}`); for (let y = Y0; y < y0 + h; y += kor) (y % 1000 ? a += `M${f(x0)} ${f(y)}h${f(w)}` : b += `M${f(x0)} ${f(y)}h${f(w)}`); } return `<g class="mreza"><path d="${a}" stroke-width="${f(px(.5))}" opacity=".5"/><path d="${b}" stroke-width="${f(px(.7))}"/></g>`; };
  /* strane svijeta: igla pokazuje sjever, a slova ostaju uspravna; bez poznatog sjevera blijedo i bez slova */
  function ruza(c, r, deg, px) {
    const zna = deg != null, a = (deg || 0) * Math.PI / 180, sm = (u, d) => [c[0] + Math.sin(a + u * Math.PI / 2) * d, c[1] - Math.cos(a + u * Math.PI / 2) * d], q = (u, d, b) => { const s = Math.sin(a + u * Math.PI / 2), k = Math.cos(a + u * Math.PI / 2); return [c[0] + s * d + k * b, c[1] - k * d + s * b]; };
    const igla = (u, d, st) => `<path d="M${ptt(q(u, d, 0))}L${ptt(q(u, 0, r * .24))}L${ptt(q(u, 0, -r * .24))}Z" style="${st}"/>`; let crt = ''; for (const u of [1, 3]) crt += `M${ptt(q(u, r * .58, 0))}L${ptt(q(u, r * .84, 0))}`;
    return `<g class="sj"${zna ? '' : ' opacity=".35"'} aria-hidden="true"><circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(r)}" stroke-width="${f(px(1))}"/><path d="${crt}" style="fill:none;stroke:#8b8276" stroke-width="${f(px(1))}"/>${igla(2, r * .78, `fill:#fdfaf4;stroke:#25221e;stroke-width:${f(px(.9))}`)}${igla(0, r * .84, 'fill:#522b32')}${zna ? ['S', 'I', 'J', 'Z'].map((t, u) => slovo(sm(u, r + px(u ? 6.5 : 7.5)), t, px(u ? 9.5 : 12.5), { c: 'to2', s: u ? 'fill:#6b6459;font-weight:600' : 'fill:#522b32' })).join('') : slovo(sm(0, r + px(7.5)), '?', px(11), { c: 'to2' })}</g>`;
  }

  /* prozor, vrata i prolaz po vrsti i boji. T(w, a, d) je tačka uz zid, d0 unutrašnja i d1 vanjska ivica zida */
  const BOJE = () => (NA.model && NA.model.BOJE_OTVORA) || {}, tamna = b => { const n = parseInt(String(b).slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 < 120; };
  function otvorSvg(w, O, d0, d1, px, x) {
    const T = (a, d) => G.naZidu(w, a, d), pt = ptt, a = O.offsetMm, b = a + O.widthMm, L = O.widthMm, lw = px(x.mali ? 1.1 : 1.4), sred = (d0 + d1) / 2, deb = d0 - d1, D = u => d0 - deb * u, pol = (s0, s1, e0, e1) => `M${pt(T(s0, e0))}L${pt(T(s1, e0))}L${pt(T(s1, e1))}L${pt(T(s0, e1))}Z`, crta = (s0, s1, d) => `M${pt(T(s0, d))}L${pt(T(s1, d))}`;
    const bo = (BOJE()[O.boja] || {}).b || '#f4f2ec', ram = d => `<path d="${d}" class="ln" style="fill:${bo}" stroke-width="${f(px(x.mali ? .8 : 1))}"/>`, st = O.stil, ln = (d, v, c) => `<path d="${d}" class="ln" stroke-width="${f(px(v))}"${c ? ` stroke-dasharray="${f(px(c[0]))} ${f(px(c[1]))}"` : ''}/>`; let h = '';
    const dov = Math.min(px(4.5), L * .09), rub = Math.max(Math.min(px(3.2), 60), Math.min(px(2), L * .06));
    /* staklo u ramu: krila razdvaja prečka u boji rama */
    const staklo = n => { h += `<path d="${pol(a, b, d0, d1)}" class="ok" stroke-width="${f(lw)}"/>`; h += st === 'klizni' ? ln(crta(a, a + L * .54, D(.36)), 1.5) + ln(crta(b - L * .54, b, D(.64)), 1.5) : st === 'fiksni' ? ln(crta(a, b, sred), 1.6) : ln(crta(a, b, D(.38)) + crta(a, b, D(.62)), x.mali ? 1 : 1.4); let k = pol(a, a + rub, d0, d1) + pol(b - rub, b, d0, d1); for (let i = 1; i < n; i++) k += pol(a + L * i / n - rub / 2, a + L * i / n + rub / 2, d0, d1); h += ram(k); };
    if (O.type === 'window') {
      if (st === 'krovni') h += `<path d="${pol(a, b, d0, d1)}" class="ok" stroke-width="${f(lw)}"/>` + ln(pol(a + rub, b - rub, D(.25), D(.75)), 1.2, [3, 2.5]) + ram(pol(a, a + rub, d0, d1) + pol(b - rub, b, d0, d1)); else staklo({ dvokrilni: 2, trokrilni: 3 }[st] || 1);
      return h;
    }
    const doprozor = ln(`M${pt(T(a, d0))}L${pt(T(a, d1))}M${pt(T(b, d0))}L${pt(T(b, d1))}`, x.mali ? 1.8 : 2.4);
    if (O.type === 'passage') return `<path d="${pol(a, b, d0, d1)}" class="pr0"/>` + ln(crta(a, b, d0) + crta(a, b, d1), x.mali ? 1 : 1.4, [5, 3.5]) + (st === 'luk' ? `<path d="M${pt(T(a, sred))}Q${pt(T((a + b) / 2, sred + Math.min(deb * .9, px(9))))} ${pt(T(b, sred))}" class="ln" style="stroke:#522b32" stroke-width="${f(px(1.2))}"/>` : '') + doprozor;
    if (st === 'balkonska') staklo(L >= 1500 ? 2 : 1); else h += `<path d="${pol(a, b, d0, d1)}" class="pr0"/>`;
    h += doprozor; if (st === 'ulazna') h += ln(crta(a, b, d0) + crta(a, b, d1), 1);
    const deblj = Math.max(px(x.mali ? 2.2 : st === 'ulazna' ? 4.4 : 3.4), st === 'ulazna' ? 60 : 40);
    if (O.sliding || st === 'klizna') {
      const e = D(.32), q = px(4), v = d0 + px(9), s0 = a + L * .22, s1 = b - L * .22; h += ram(pol(a, b, e + deblj / 2, e - deblj / 2)); if (!x.mali) h += ln(`${crta(s0, s1, v)}M${pt(T(s1 - q, v - q))}L${pt(T(s1, v))}L${pt(T(s1 - q, v + q))}M${pt(T(s0 + q, v - q))}L${pt(T(s0, v))}L${pt(T(s0 + q, v + q))}`, 1.4); return h;
    }
    if (O.hinge && O.swing) {
      const un = O.swing === 'in', e0 = un ? d0 : d1, sg = un ? 1 : -1, krilo = (A, B) => {
        const R = Math.abs(B - A), sm = Math.sign(B - A), vr = T(A, e0 + sg * R), kr = T(B, e0), c = T(A, e0), kz = (vr[0] - c[0]) * (kr[1] - c[1]) - (vr[1] - c[1]) * (kr[0] - c[0]) > 0 ? 1 : 0;
        h += `<path d="M${pt(c)}L${pt(vr)}A${f(R)} ${f(R)} 0 0 ${kz} ${pt(kr)}Z" class="luk" stroke-width="${f(px(x.mali ? .7 : 1))}"/>` + ram(pol(A, A + sm * deblj, e0, e0 + sg * R)); if ((st === 'staklo' || st === 'balkonska') && !x.mali) h += `<path d="${pol(A + sm * deblj * .3, A + sm * deblj * .7, e0 + sg * R * .16, e0 + sg * R * .9)}" style="fill:#cfe0e2;stroke:${tamna(bo) ? '#fff' : '#25221e'}" stroke-width="${f(px(.5))}"/>`;
      };
      if (st === 'dvokrilna' || (st === 'balkonska' && L >= 1500)) { krilo(a, (a + b) / 2); krilo(b, (a + b) / 2); } else if (O.hinge === 'start') krilo(a, b); else krilo(b, a);
    } else h += ln(crta(a, b, sred), 2.6, [6, 3]) + (x.mali ? '' : slovo(T((a + b) / 2, d0 + px(13)), '?', px(13), { c: 'tn' }));
    return h;
  }

  /* sve što visi na zidu crta se isprekidano; razred je isti na crtežu i u legendi */
  const naZidu2 = e => !!e.gore || e.tip === 'gornji' || e.tip === 'ogledalo', VISOKI = /^(visoki|hladnjak|plakar|kstub|masormar|registri|fripice|ladicar|robapol|naocale|nakitzid|zidodjeca)$/, razred = e => naZidu2(e) ? 'sl-gore' : VISOKI.test(e.tip) ? 'sl-visok' : /^(donji|otok|sporet|masina)$/.test(e.tip) ? '' : 'sl-pod';

  /* Znakovi za ostale vrste. W i D su pola širine i pola dubine, +b je prema sobi (kod pultova prema gostu). */
  function znak(e, W, D, { P2, pv, kr, el }) {
    const L = (a, b, c, d) => `M${P2(a, b)}L${P2(c, d)}`, po = (kor, b0, b1) => { const n = Math.max(1, Math.round(2 * W / kor)); let s = ''; for (let i = 1; i < n; i++) s += L(-W + 2 * W * i / n, b0, -W + 2 * W * i / n, b1); return s; }, sipka = () => { let s = L(-W + 60, 0, W - 60, 0); for (let a = -W + 150; a < W - 100; a += 160) s += L(a, -D * .6, a, D * .6); return s; };
    switch (e.tip) {
      case 'stolica': return L(-W + 70, -D + 85, W - 70, -D + 85);
      case 'barska': return kr(0, 0, W * .55);
      case 'urstolica': case 'frizstolica': return kr(0, 40, W * .58) + L(-W * .55, -D + 60, W * .55, -D + 60);
      case 'stosast': return W > 700 ? L(-W + 420, 0, W - 420, 0) : '';
      case 'kadasam': return el(0, 0, W - 60, D - 60) + kr(0, 0, 32) + kr(W - 60, -D + 60, 26);
      case 'bide': return el(0, 50, W * .8, D - 90) + kr(0, -D + 80, 26);
      case 'ogorm': return po(400, -D, D);
      case 'bojler': return kr(0, 0, Math.min(W, D) - 25);
      case 'vjeszid': return po(200, -D, D * .4);
      case 'radijator': return po(200, -D, D);
      case 'klima': return L(-W + 60, D - 60, W - 60, D - 60);
      case 'boce': return po(300, -D, D);
      case 'masormar': { const dva = W > 550; return kr(dva ? -325 : 0, 0, 190) + (dva ? L(W - 650, -D, W - 650, D) : ''); }
      case 'konzola': return L(-W + 50, D - 60, W - 50, D - 60);
      case 'klupa': return pv(-W + 45, -D + 45, W - 45, D - 45);
      case 'cekklupa': return po(600, -D, D);
      case 'puf': return L(0, -D + 60, 0, D - 60);
      case 'zklupa': return L(-W, -D + 150, W, -D + 150) + po(620, -D + 150, D);
      case 'separe': { const s = Math.min(620, W * .68); return pv(-W, -D, -W + s, D) + pv(W - s, -D, W, D) + L(-W + 140, -D, -W + 140, D) + L(W - 140, -D, W - 140, D) + pv(-W + s + 30, -D + 40, W - s - 30, D - 60); }
      case 'radniug': return L(-W * .7, -D + 130, -W * .1, -D + 130);
      case 'registri': return po(400, -D, D) + L(-W, D - 60, W, D - 60);
      case 'robapol': return L(-W, 0, W, 0) + po(600, -D, D);
      case 'naocale': { let s = L(-W, -D + 90, W, -D + 90); const n = Math.max(2, Math.round(W / 220)); for (let i = 0; i < n; i++) { const a = -W + 2 * W * (i + .5) / n; s += kr(a - 62, 40, 50) + kr(a + 62, 40, 50); } return s; }
      case 'ladicar': return po(300, -D, D) + L(-W, D - 60, W, D - 60);
      case 'nakitzid': case 'nakitstub': return pv(-W + 55, -D + 55, W - 55, D - 55) + L(-W + 55, D - 55, W - 55, -D + 55);
      case 'zidodjeca': case 'stalak': return sipka();
      case 'stampac': return pv(-W + 70, -D + 70, W - 70, D - 190) + L(-W * .6, D - 90, W * .6, D - 90);
      case 'skrinja': return pv(-W + 60, -D + 60, W - 60, D - 60) + L(-W * .25, D - 120, W * .25, D - 120);
      case 'drva': return kr(-W * .52, 0, 120) + kr(W * .2, 0, 90) + kr(W * .72, -D + 110, 45);
      case 'pec': return kr(0, -D + 140, 75) + L(-W + 50, D - 70, W - 50, D - 70);
      case 'klavir': return L(-W + 40, D - 200, W - 40, D - 200) + po(150, D - 200, D - 30);
      case 'bicikl': return el(-W + 347, 0, 335, 45) + el(W - 347, 0, 335, 45) + L(-W + 347, 0, W - 347, 0) + L(W - 420, -D + 40, W - 420, D - 40);
      case 'krevetac': return pv(-W + 50, -D + 50, W - 50, D - 50) + pv(-W + 100, -D + 120, -W + 330, D - 120);
      case 'uredsto': return L(-W * .38, D - 180, W * .38, D - 180) + pv(-230, -D + 130, 230, -D + 280);
      case 'recepcija': return L(-W, D - 340, W, D - 340) + pv(-230, -D + 90, 230, -D + 230);
      case 'salter': return L(-W, D - 190, W, D - 190) + L(-W, D - 150, W, D - 150) + pv(-230, -D + 130, 230, -D + 280);
      case 'kasa': return pv(-190, -D + 90, 190, -D + 370) + L(-120, -D + 290, 120, -D + 290);
      case 'vpult': case 'rashladna': return pv(-W + 55, -D + 55, W - 55, D - 55) + L(-W + 160, D - 150, -W + 160 + 2 * D - 300, -D + 150) + L(-W + 290, D - 150, -W + 290 + 2 * D - 300, -D + 150);
      case 'izlsto': return pv(-W + 130, -D + 130, W - 130, D - 130);
      case 'bankomat': return L(-W, D - 120, W, D - 120) + pv(-W * .5, D - 320, W * .4, D - 180);
      case 'bar': { const q = -D + Math.min(300, D * .92); return L(-W, q, W, q); }
      case 'kafepult': { const a = Math.min(380, W - 80); return pv(-a, -D + 60, a, -D + 460) + kr(-a * .45, -D + 370, 55) + kr(a * .45, -D + 370, 55); }
      case 'fripice': return L(-W, -D, W, D) + L(W, -D, -W, D);
      case 'minibar': return L(-W, -D, W, D);
      case 'hkrevet': { const sam = W < 600; return (sam ? pv(-W + 130, -D + 150, W - 130, -D + 520) : pv(-W + 110, -D + 150, -40, -D + 520) + pv(40, -D + 150, W - 110, -D + 520)) + L(-W, -D + 90, W, -D + 90) + L(-W, -D + 700, W, -D + 700); }
      case 'hsto': { const k = W - Math.min(500, W * .54); return L(k, -D, k, D) + L(-W + 120, -D + 80, k - 120, -D + 80); }
      case 'kofer': return po(190, -D + 50, D - 50);
      case 'gondola': return L(-W, 0, W, 0) + po(600, -D, D);
      case 'kabina': { let s = `M${P2(-W + 40, D - 60)}`, n = 6, k = (2 * W - 80) / n; for (let i = 0; i < n; i++) s += `Q${P2(-W + 40 + (i + .5) * k, D - 60 + (i % 2 ? 90 : -90))} ${P2(-W + 40 + (i + 1) * k, D - 60)}`; return s + L(-W * .66, -D + 60, W * .26, -D + 60); }
      case 'ogproba': return pv(-W + 20, -50, W - 20, 0);
      case 'frizmjesto': return L(-Math.min(340, W - 130), -D + 60, Math.min(340, W - 130), -D + 60) + L(-W, D - 60, W, D - 60);
      case 'pranje': return el(0, -D + 250, W * .72, 170) + kr(0, -D + 250, 28) + pv(-W + 70, -D + 540, W - 70, D - 60);
      case 'manikir': return pv(-150, -D + 130, 150, D - 130);
      case 'tretman': return el(0, -D + 170, 130, 105) + L(-W, -D + 740, W, -D + 740);
      case 'pregrada': return e.uloga === 'staklo' ? L(-W, 0, W, 0) : '';
    }
    return '';
  }

  /* elementi koje je korisnik složio: donji puni, gornji isprekidani, odabrani zadnji da ostane iznad */
  function vlastiti(o, px, tekst, fs) {
    const pt = p => f(p[0]) + ' ' + f(p[1]), l = o.raspored.elementi, sel = o.element, pr = o.raspored.problemi || {}, gore = naZidu2, red = e => (e.tip === 'tepih' ? 0 : gore(e) ? 2 : 1) + (e.id === sel ? 3 : 0), h = [];
    for (const e of l.filter(e => !o.bezGornjih || !gore(e)).sort((a, b) => red(a) - red(b))) {
      const R = e.r, w = R.x1 - R.x0, v = R.y1 - R.y0, W = e.sir / 2, D = e.dub / 2, okr = /^(oksto|biljka|lampa)$/.test(e.tip), r = okr ? w / 2 : Math.min(/sofa|stolica|barska|krevet|sto$|ugaona|fotelja|kada|puf|klupa/.test(e.tip) ? 70 : 8, w / 3, v / 3), c = [e.cx, e.cy];
      /* lokalno: a udesno gledano iz elementa prema sobi, b od zida prema sobi, isto kao u 3D prikazu */
      const P2 = (a, b) => pt([c[0] + e.ny * a + e.nx * b, c[1] - e.nx * a + e.ny * b]), pv = (a0, b0, a1, b1) => `M${P2(a0, b0)}L${P2(a1, b0)}L${P2(a1, b1)}L${P2(a0, b1)}Z`, kr = (a, b, q) => { const s = [c[0] + e.ny * a + e.nx * b, c[1] - e.nx * a + e.ny * b]; return `M${f(s[0] - q)} ${f(s[1])}a${q} ${q} 0 1 0 ${2 * q} 0a${q} ${q} 0 1 0 ${-2 * q} 0`; }, el = (a, b, ra, rb) => { const s = [c[0] + e.ny * a + e.nx * b, c[1] - e.nx * a + e.ny * b], u = f(Math.max(10, e.ny ? ra : rb)), w2 = f(Math.max(10, e.ny ? rb : ra)); return `M${f(s[0] - u)} ${f(s[1])}a${u} ${w2} 0 1 0 ${2 * u} 0a${u} ${w2} 0 1 0 ${-2 * u} 0`; }; let d = '';
      if (e.uloga === 'sudoper' || e.tip === 'umivaonik') { const v2 = Math.min(190, D - 100), dva = e.korita === 2 || e.uloga === 'dupli', o2 = e.korita === 'o', s2 = o2 ? Math.min(230, W * .46) : dva ? Math.min(260, W * .4) : Math.min(260, W * .8); for (const a of dva ? [-W / 2, W / 2] : [o2 ? -W + 60 + s2 : 0]) d += pv(a - s2, -v2 + 25, a + s2, v2 + 25) + (dva && e.uloga !== 'dupli' ? '' : kr(a, -v2 - 25, 26)); if (dva && e.uloga !== 'dupli') d += kr(0, -v2 - 25, 26); if (o2) for (let i = 0; i < 4; i++) d += `M${P2(-W + 100 + 2 * s2, -v2 + 70 + i * (2 * v2 - 90) / 3)}L${P2(W - 60, -v2 + 70 + i * (2 * v2 - 90) / 3)}`; }
      else if (/^(ploca|plocal)$/.test(e.uloga) || e.tip === 'sporet') { const a = Math.min(175, W * .58), b = Math.min(140, D * .5); d = kr(-a, -b, 85) + kr(a, -b, 85) + kr(-a, b, 85) + kr(a, b, 85); }
      else if (e.tip === 'visoki' || e.tip === 'hladnjak') { d = `M${P2(-W, -D)}L${P2(W, D)}`; if (/frizider|dva/.test(e.uloga) || e.tip === 'hladnjak') d += `M${P2(W, -D)}L${P2(-W, D)}`; }
      else if (e.uloga === 'ugaoni') d = `M${P2(-W, D)}L${P2(W, -D)}`;
      else if (e.uloga === 'perilica') d = `M${P2(-W + 70, D - 80)}L${P2(W - 70, D - 80)}`;
      else if (e.tip === 'masina') d = kr(0, 0, Math.min(190, W * .7));
      else if (e.tip === 'krevet') d = pv(-W + 60, -D + 90, -40, -D + 470) + pv(40, -D + 90, W - 60, -D + 470) + `M${P2(-W, -D + 640)}L${P2(W, -D + 640)}`;
      else if (/^(djkrevet|sprat|galerija)$/.test(e.tip)) d = pv(-W + 70, -D + 90, -W + 480, D - 90) + (e.tip === 'djkrevet' ? '' : `M${P2(W - 420, D)}L${P2(W - 420, D - 160)}L${P2(W - 60, D - 160)}L${P2(W - 60, D)}`);
      else if (e.tip === 'plakar') d = `M${P2(-W, e.uloga === 'klizni' ? D - 60 : 0)}L${P2(W, e.uloga === 'klizni' ? D - 60 : 0)}`;
      else if (e.tip === 'garderober' || e.tip === 'vjesalica') { d = `M${P2(-W + 60, 0)}L${P2(W - 60, 0)}`; for (let a = -W + 150; a < W - 100; a += 160) d += `M${P2(a, -D * .6)}L${P2(a, D * .6)}`; }
      else if (e.tip === 'sofa' || e.tip === 'fotelja') { const a = Math.min(180, W * .24); d = `M${P2(-W + a, D)}L${P2(-W + a, -D + 240)}L${P2(W - a, -D + 240)}L${P2(W - a, D)}` + (e.sir > 1500 ? `M${P2(0, D)}L${P2(0, -D + 240)}` : ''); }
      else if (e.tip === 'ugaona') d = `M${P2(-W + 170, -D + 950)}L${P2(-W + 170, -D + 240)}L${P2(W - 240, -D + 240)}L${P2(W - 240, D)}`;
      else if (e.tip === 'wc') d = pv(-W, -D, W, -D + 170) + kr(0, D - W, W * .82);
      else if (e.tip === 'kada') d = pv(-W + 70, -D + 70, W - 70, D - 70) + kr(W - 220, 0, 32);
      else if (e.tip === 'tus') d = `M${P2(-W, -D)}L${P2(W, D)}M${P2(W, -D)}L${P2(-W, D)}` + kr(0, 0, 55) + (e.uloga === 'staklo' ? `M${P2(-W, D - 50)}L${P2(W * .24, D - 50)}` : '');
      else if (e.tip === 'tv' || e.tip === 'tvkomoda') d = `M${P2(-Math.min(600, W * .7), -D + 90)}L${P2(Math.min(600, W * .7), -D + 90)}`;
      else if (e.tip === 'biljka' || e.tip === 'lampa') d = kr(0, 0, w * .2);
      else if (e.tip === 'polica' || e.tip === 'vitrina') { const n = Math.max(1, Math.round(e.sir / 600)); for (let i = 1; i < n; i++) d += `M${P2(-W + i * e.sir / n, -D)}L${P2(-W + i * e.sir / n, D)}`; } else d = znak(e, W, D, { P2, pv, kr, el });
      let tijelo = `<rect x="${f(R.x0)}" y="${f(R.y0)}" width="${f(w)}" height="${f(v)}" rx="${f(r)}"/>`;
      if (e.tip === 'ugaona') tijelo = `<path class="tij" d="M${P2(-W, -D)}L${P2(W, -D)}L${P2(W, D)}L${P2(W - 950, D)}L${P2(W - 950, -D + 950)}L${P2(-W, -D + 950)}Z"/>`;
      if (e.tip === 'radniug') { const a = -D + Math.min(680, D), k = W - Math.min(600, W * .8); tijelo = `<path class="tij" d="M${P2(-W, -D)}L${P2(W, -D)}L${P2(W, D)}L${P2(k, D)}L${P2(k, a)}L${P2(-W, a)}Z"/>`; }
      const id = String(e.id || ''), kl = ['sl-el', razred(e), e.tip === 'tepih' ? 'sl-tepih' : '', pr[id] ? 'pr' : '', id === sel ? 'sel' : ''].filter(Boolean).join(' ');
      h.push(`<g class="${kl}"${o.bezId ? '' : ` data-el="${esc(id)}"`}>${tijelo}${d ? `<path d="${d}"/>` : ''}${o.brojevi && o.brojevi[id] ? `<circle class="sl-brk" cx="${f(gore(e) ? c[0] - e.nx * 60 : c[0] + e.nx * D * .45)}" cy="${f(gore(e) ? c[1] - e.ny * 60 : c[1] + e.ny * D * .45)}" r="${f(px(9))}"/>${tekst(gore(e) ? [c[0] - e.nx * 60, c[1] - e.ny * 60] : [c[0] + e.nx * D * .45, c[1] + e.ny * D * .45], o.brojevi[id], { v: px(11), c: 'sl-brt' })}` : ''}</g>`);
    }
    return `<g class="raspored">${h.join('')}</g>`;
  }

  function nacrtaj(m, o) {    const P = o.provjera || NA.model.provjeri(m), k = P.kontura, s = o.pxmm, px = v => v * s, sir = o.sirina, vis = o.visina, x0 = o.cx - sir * s / 2, y0 = o.cy - vis * s / 2;
    const odab = o.odabir || {}, deb = Math.max(px(o.mali ? 5 : 8), 100), fs = px(o.font || (o.mali ? 11 : sir < 520 ? 12.5 : 14)), mj = k.uMjerilu, okv = m.room.quality === 'approx', g = [], id = o.id || 't', st = o.stampa;
    const jed = jednom(m, o, sir), z = k.zidovi, T = (z, a, d) => G.naZidu(z, a, d), pt = p => f(p[0]) + ' ' + f(p[1]);
    const tekst = (p, t, x) => { x = x || {}; const v = x.v || fs; return `<text x="${f(p[0])}" y="${f(p[1])}" class="${x.c || 'tk'}" font-size="${f(v)}" text-anchor="middle" dominant-baseline="central"${x.r ? ` transform="rotate(${x.r} ${f(p[0])} ${f(p[1])})"` : ''}>${esc(t)}</text>`; };
    const uvucen = z => uvuceni(m, z);
    const uspr = z => z.ux === 0, rot = z => uspr(z) ? -90 : 0;
    const pol = (z, a, b, d0, d1) => `M${pt(T(z, a, d0))}L${pt(T(z, b, d0))}L${pt(T(z, b, d1))}L${pt(T(z, a, d1))}Z`;

    if (o.mreza) g.push(mreza(x0, y0, sir * s, vis * s, px));
    const kont = 'M' + k.tacke.map(p => pt(p)).join('L') + 'Z';
    g.push(`<path d="${kont}" class="polje"/>`);

    /* željeni raspored */
    if (o.namjestaj && o.raspored && o.raspored.vlastiti) g.push(vlastiti(o, px, tekst, fs));
    else if (o.namjestaj && o.raspored) {
      const l = o.raspored.elementi, boja = e => /donji|visoki|otok/.test(e.tip) ? 'nm nm1' : e.tip === 'tepih' ? 'nm nmt' : 'nm nm2'; let h = '';
      for (const e of l.filter(e => e.tip === 'tepih').concat(l.filter(e => e.tip !== 'tepih' && e.tip !== 'gornji'))) {
        const R = e.r, w = R.x1 - R.x0, v = R.y1 - R.y0, r = Math.min(/sofa|stolica|barska|krevet|sto/.test(e.tip) ? 70 : 8, w / 3); h += `<rect x="${f(R.x0)}" y="${f(R.y0)}" width="${f(w)}" height="${f(v)}" rx="${r}" class="${boja(e)}" stroke-width="${f(px(1))}"/>`;
        const c = [e.cx, e.cy], u = [-e.ny, e.nx], P2 = (a, b) => pt([c[0] + u[0] * a + e.nx * b, c[1] + u[1] * a + e.ny * b]), ln = d => h += `<path d="${d}" class="nml" stroke-width="${f(px(1))}"/>`;
        if (e.uloga === 'sudoper') ln(`M${P2(-190, -150)}L${P2(190, -150)}L${P2(190, 170)}L${P2(-190, 170)}Z`);
        if (e.uloga === 'ploca') for (const [a, b] of [[-130, -110], [130, -110], [-130, 130], [130, 130]]) h += `<circle cx="${f(c[0] + u[0] * a + e.nx * b)}" cy="${f(c[1] + u[1] * a + e.ny * b)}" r="85" class="nml" stroke-width="${f(px(1))}"/>`;
        if (e.tip === 'visoki') ln(`M${P2(-e.sir / 2, -e.dub / 2)}L${P2(e.sir / 2, e.dub / 2)}M${P2(e.sir / 2, -e.dub / 2)}L${P2(-e.sir / 2, e.dub / 2)}`);
        if (e.tip === 'krevet') ln(`M${P2(-e.sir / 2, -420)}L${P2(e.sir / 2, -420)}`); if (e.tip === 'plakar') ln(`M${P2(-e.sir / 2, 0)}L${P2(e.sir / 2, 0)}`);
        if (e.tip === 'sofa') ln(`M${P2(-e.sir / 2 + 180, e.dub / 2)}L${P2(-e.sir / 2 + 180, -e.dub / 2 + 260)}L${P2(e.sir / 2 - 180, -e.dub / 2 + 260)}L${P2(e.sir / 2 - 180, e.dub / 2)}`);
      }
      for (const e of l) if (e.tip === 'gornji') { const c = [e.cx, e.cy], u = [-e.ny, e.nx], q = (a, b) => pt([c[0] + u[0] * a + e.nx * b, c[1] + u[1] * a + e.ny * b]); h += `<path d="M${q(-e.sir / 2, e.dub / 2)}L${q(e.sir / 2, e.dub / 2)}" class="nmg" stroke-width="${f(px(1))}" stroke-dasharray="${f(px(4))} ${f(px(3))}"/>`; }
      g.push(`<g class="raspored">${h}</g>`);
    }

    if (m.room.shape === 'spoj' && mj) g.push(dijeloviSpoja(m, !o.mali && o.namjestaj && o.raspored ? o.raspored.elementi.filter(e => e.tip !== 'tepih').map(e => e.r) : [], px, fs, { bezImena: o.mali }));

    /* zidovi s prekidima na otvorima */
    const naZ = {}; for (const zz of z) naZ[zz.id] = P.lista.filter(q => q.z && q.z.id === zz.id);
    const tacan = q => mj && (q.status === 'precizno' || (q.status === 'provjera' && q.o.offsetMm != null && q.o.widthMm != null && q.o.offsetMm + q.o.widthMm <= q.z.duzina));
    let zid = '', aktivan = '', sjaj = '', simb = '', kote = '', ozn = '', hvat = '', mjer = '', upoz = ''; const kratke = [];
    for (const w of z) {
      const L = w.crtez, kraj = w.krajIspupcen ? deb : -deb, ot = naZ[w.id].filter(tacan).map(q => [q.o.offsetMm, q.o.offsetMm + q.o.widthMm]).sort((a, b) => a[0] - b[0]);
      let a = 0, d = ''; for (const i of ot) { if (i[0] > a) d += pol(w, a, i[0], 0, -deb); a = Math.max(a, i[1]); } if (a < L + kraj) d += pol(w, a, L + kraj, 0, -deb);
      if (odab.wallId === w.id && !st) aktivan += d; else zid += d;
      hvat += `<path d="${pol(w, 0, L, px(16), -px(26))}" class="hvat" data-zid="${w.id}"/>`;
    }
    g.push(`<path d="${zid}" class="zid${mj ? '' : ' bezm'}"${mj ? '' : ` stroke-width="${f(px(1.2))}" stroke-dasharray="${f(px(5))} ${f(px(4))}"`}/>`);
    if (aktivan) g.push(`<path d="${aktivan}" class="zid akt${mj ? '' : ' bezm'}"/>`);

    for (const w of z) {
      const L = w.crtez, akt = odab.wallId === w.id && !st;
      const van = o.mali ? 0 : vani(m, k, w), r1 = px(o.mali ? 0 : sir < 520 ? 16 : 19) + deb * .6, iza = van ? Math.max(0, van + deb + px(8) - r1) : 0, red3 = [], R1 = r1 + iza, R2 = px(o.mali ? 14 : sir < 520 ? 35 : 41) + deb * .6 + iza, drugi = jed && (w.pridjev[0] === 'Desni' || w.pridjev[0] === 'Donji'), R3 = px(drugi ? 33 : sir < 520 ? 51 : 62) + deb * .6 + iza;
      if (iza && !drugi) kote += `<path d="M${pt(T(w, 0, -deb - px(4)))}L${pt(T(w, 0, -R2))}M${pt(T(w, L, -deb - px(4)))}L${pt(T(w, L, -R2))}" class="kl" opacity=".55" stroke-width="${f(px(.8))}"/>`;
      let nep = 0;
      for (const q of naZ[w.id]) {
        const O = q.o, a = O.offsetMm, b = a + O.widthMm, sel = odab.openingId === O.id && !st, sus = NA.model.susjed(m, O), ime = NA.model.naziv(O);
        if (!tacan(q)) {
          /* nepotpuna ili neriješena stavka: oznaka uz zid, bez izmišljenog položaja */
          const vr = { window: 'P', door: 'V', passage: 'O' }[O.type] + O.n, pr = q.status === 'provjera', sv = L * (.5 + (nep % 2 ? 1 : -1) * Math.ceil(nep / 2) * .2), c = T(w, Math.max(px(20), Math.min(L - px(20), sv)), px(20)); nep++;
          upoz += `<g data-otvor="${esc(O.id)}" class="nep${pr ? ' pr' : ''}${sel ? ' sel' : ''}"><circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(px(14))}" stroke-width="${f(px(1.5))}" stroke-dasharray="${f(px(3))} ${f(px(2.5))}"/>${tekst(c, vr + (pr ? '!' : '?'), { v: px(11.5), c: 'tn' })}</g>`;
          if (sus) red3.push({ s: sv, t: (O.type === 'window' ? '' : '→ ') + sus, k: ime }); continue;
        }
        const kl = `data-otvor="${esc(O.id)}" class="ot${sel ? ' sel' : ''}${q.status === 'provjera' ? ' pr' : ''}"`, lw = px(1.4); let h = '';
        h = otvorSvg(w, O, 0, -deb, px, { mali: o.mali });
        if (O.type === 'window') {
          const dub = Math.min(px(o.mali ? 16 : 26), 700), kr = Math.min(px(12), O.widthMm * .16), gid = `${id}g${O.id}`.replace(/[^\w-]/g, ''), p1 = T(w, a, 0), p2 = T(w, a, dub);
          sjaj += `<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${f(p1[0])}" y1="${f(p1[1])}" x2="${f(p2[0])}" y2="${f(p2[1])}"><stop offset="0" stop-color="#E9A94B" stop-opacity="${sel ? .95 : .62}"/><stop offset="1" stop-color="#E9A94B" stop-opacity="0"/></linearGradient><path class="sjaj${sel ? ' sel' : ''}" d="M${pt(T(w, a, 0))}L${pt(T(w, b, 0))}L${pt(T(w, b + kr, dub))}L${pt(T(w, a - kr, dub))}Z" fill="url(#${gid})"/>`;
        }
        simb += `<g ${kl}>${h}<path d="${pol(w, a, b, px(18), -px(18) - deb * .5)}" class="hvat" data-otvor="${esc(O.id)}"/></g>`;
        if (sus) red3.push({ s: (a + b) / 2, t: (O.type === 'window' ? '' : '→ ') + sus, k: ime });
      }

      /* kote */
      const lt = v => `M${pt(T(w, v, 0))}`, kota = (a, b, d, t, c, v) => {
        const A = T(w, a, -d), B = T(w, b, -d), q = px(3.4), C = T(w, (a + b) / 2, -d), dg = Math.abs(b - a), w2 = sirT(t, v) + px(7), ukl = dg > w2 + px(4);
        const tik = p => `M${f(p[0] - q)} ${f(p[1] + q)}L${f(p[0] + q)} ${f(p[1] - q)}`;
        let h = `<path d="M${pt(A)}L${pt(B)}${tik(A)}${tik(B)}" class="kl ${c}" stroke-width="${f(px(1))}"/>`;
        if (ukl || t.length > 6) h += `<rect x="${f(C[0] - (uspr(w) ? v * .7 : w2 / 2))}" y="${f(C[1] - (uspr(w) ? w2 / 2 : v * .7))}" width="${f(uspr(w) ? v * 1.4 : w2)}" height="${f(uspr(w) ? w2 : v * 1.4)}" class="kp"/>` + tekst(C, t, { r: rot(w), v, c: 'tk ' + c });
        return h;
      };
      const du = w.duzina, okT = okv && du != null ? '≈ ' : '', dt = du == null ? '?' : okT + G.cm(du) + (o.mali || (sir < 520 && L / s < 90) || (uvucen(w) && L / px(1) < 120) ? '' : ' cm');
      if (!o.mali) {
        const lanac = naZ[w.id].filter(tacan).sort((a, b) => a.o.offsetMm - b.o.offsetMm);
        if (lanac.length && (st || akt || sir >= 520)) {
          const cv = [0]; lanac.forEach(q => cv.push(q.o.offsetMm, q.o.offsetMm + q.o.widthMm)); cv.push(L);
          for (let i = 0; i < cv.length - 1; i++) if (cv[i + 1] - cv[i] > 5) kote += kota(cv[i], cv[i + 1], R1, G.cm(cv[i + 1] - cv[i]), akt ? 'akt' : 'mala', fs * .88);
        }
        /* ime zida i dužina stoje zajedno gdje ima mjesta; broj u krugu ima samo zid koji dijeli stranu s više drugih */
        if (!drugi) {
        const Rz = uvucen(w) && !lanac.length ? R1 : R2, puni = `${w.ime} · ${dt}`, nat = !w.broj && (st || sir >= 520) && sirT(puni, fs) + px(26) < L ? puni : dt, tw = sirT(nat, fs), smj = w.ux > 0 || w.uy < 0 ? 1 : -1, uk = (w.broj ? px(21 + 5) : 0) + tw, gA = T(w, 0, -Rz), gB = T(w, L, -Rz), q3 = px(3.4), sr = uvucen(w) ? L / 2 + (w.krajIspupcen ? 1 : -1) * Math.max(0, Math.min(px(40), L / 2 - uk / 2 - (m.room.shape === 'spoj' ? px(9) : 0))) : L / 2, kA = sr - uk / 2 - px(5), kB = sr + uk / 2 + px(5), tk3 = p => `M${f(p[0] - q3)} ${f(p[1] + q3)}L${f(p[0] + q3)} ${f(p[1] - q3)}`;
        kote += `<path d="${kA > 0 ? `M${pt(gA)}L${pt(T(w, kA, -Rz))}M${pt(T(w, kB, -Rz))}L${pt(gB)}` : ''}${tk3(gA)}${tk3(gB)}" class="kl ${akt ? 'akt' : ''}" stroke-width="${f(px(1))}"/>`;
        ozn += tekst(T(w, sr + (w.broj ? smj * px(13) : 0), -Rz), nat, { r: rot(w), v: fs, c: 'tk ' + (akt ? 'akt' : '') });
        const bc = T(w, sr - smj * (uk / 2 - px(10.5)), -Rz);
        if (w.broj) ozn += `<g data-zid="${w.id}" class="zn${akt ? ' akt' : ''}"><circle cx="${f(bc[0])}" cy="${f(bc[1])}" r="${f(px(10.5))}"/>${tekst(bc, w.broj, { v: px(12.5), c: 'to' })}</g>`;
        }
      } else if (o.kote) kote += kota(0, L, R2, dt, '', fs);

      /* susjedni prostori, izvana uz tačan zid ili otvor */
      const sz = NA.model.susjedZida(m, w.id); if (sz && !o.mali) red3.push({ s: L / 2, t: sz.label, zid: 1 });
      if (!o.mali || o.susjedi) {
        const v = fs * .94, stavljeni = [];
        red3.sort((a, b) => (a.zid || 0) - (b.zid || 0));
        for (const e of red3) {
          let w2 = sirT(e.t, v) + px(8), sred = e.s; const kan = [sred].concat(e.zid ? [L * .25, L * .75, L * .12, L * .88] : [sred - px(16), sred + px(16)]), ok = kan.find(c => stavljeni.every(q => Math.abs(q.s - c) > (q.w + w2) / 2)); let t = e.t;
          if (ok == null || w2 > L + px(110)) { kratke.push({ n: kratke.length + 1, t: e.t, k: e.k || w.ime }); t = '(' + kratke.length + ')'; w2 = sirT(t, v) + px(8); const sl = q => stavljeni.every(n => Math.abs(n.s - q) > (n.w + w2) / 2), q0 = sred; let kr = ok; for (let i = 0; kr == null && i < 60; i++) { const q = q0 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * px(6); if (sl(q)) kr = q; } sred = kr == null ? L * (.1 + .8 * ((stavljeni.length % 5) / 5)) : kr; } else sred = ok;
          stavljeni.push({ s: sred, w: w2 }); ozn += tekst(T(w, sred, -(o.mali ? px(14) + deb : R3)), t, { r: rot(w), v, c: 'ts' });
        }
      }

      /* odabrani zid: početni ugao i smjer mjerenja */
      if (akt) {
        const p = T(w, 0, 0), v = px(5), a = T(w, px(14), px(11)), b = T(w, Math.min(px(52), L * .4), px(11)), q = T(w, Math.min(px(52), L * .4) - v, px(11) - v), r = T(w, Math.min(px(52), L * .4) - v, px(11) + v), sel = naZ[w.id].find(x => x.o.id === odab.openingId && tacan(x)) || (o.probni && o.probni.wallId === w.id ? { o: o.probni } : null);
        if (sel && sel.o.offsetMm > 0) {
          const od = o.odDrugog ? [L, sel.o.offsetMm + sel.o.widthMm] : [0, sel.o.offsetMm], e = px(12), A = T(w, od[0], e), B = T(w, od[1], e), C = T(w, (od[0] + od[1]) / 2, e + px(13)), pc = T(w, od[0], 0), ttt = G.cm(Math.abs(od[1] - od[0])) + ' cm';
          mjer += `<path d="M${pt(pc)}L${pt(A)}L${pt(B)}L${pt(T(w, od[1], 0))}" pathLength="1" class="mj${o.animiraj ? ' an' : ''}" stroke-width="${f(px(1.8))}"/>`; if (Math.abs(od[1] - od[0]) / s > 26) mjer += `<g class="mjt${o.animiraj ? ' an' : ''}">${tekst(C, ttt, { r: rot(w), v: fs, c: 'tm' })}</g>`;
          mjer += `<circle cx="${f(pc[0])}" cy="${f(pc[1])}" r="${f(px(6.5))}" class="ug"/>`;
        } else mjer += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(px(6.5))}" class="ug"/><path d="M${pt(a)}L${pt(b)}M${pt(q)}L${pt(b)}L${pt(r)}" class="mj" stroke-width="${f(px(1.8))}"/>`;
      }
    }
    if (o.razmaci && !st) for (const q of o.razmaci) {
      if (q.mm / s < 9) continue; const c = [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2], tt = G.cm(q.mm), w2 = sirT(tt, fs) + px(8), us = q.a[0] === q.b[0], e = px(3.4), tk = p => `M${f(p[0] - e)} ${f(p[1] + e)}L${f(p[0] + e)} ${f(p[1] - e)}`;
      mjer += `<path d="M${pt(q.a)}L${pt(q.b)}${tk(q.a)}${tk(q.b)}" class="mj" stroke-width="${f(px(1.6))}"/>`; if (q.mm / s > (us ? fs / s * 1.6 : w2 / s + 4)) mjer += `<rect x="${f(c[0] - w2 / 2)}" y="${f(c[1] - fs * .7)}" width="${f(w2)}" height="${f(fs * 1.4)}" rx="${f(px(3))}" class="mjp"/>${tekst(c, tt, { v: fs, c: 'tm' })}`;
    }
    g.push(sjaj, `<g class="hvatovi">${hvat}</g>`, simb, kote, ozn, upoz, mjer);

    if (!mj && !o.mali) g.push(tekst([k.W / 2 + (k.nw ? (m.room.notchCorner[1] === 'l' ? k.nw / 2.4 : -k.nw / 2.4) : 0), k.D / 2 + (k.nd ? (m.room.notchCorner[0] === 't' ? k.nd / 2.4 : -k.nd / 2.4) : 0)], 'Skica bez mjerila', { c: 'tb', v: fs * 1.15 }));
    if ((m.room.northDeg != null || o.kompas) && !o.mali) g.push(ruza([x0 + px(sir < 520 ? 27 : 31), y0 + px(sir < 520 ? 27 : 31)], px(sir < 520 ? 13 : 15), m.room.northDeg, px));
    const opis = NA.sazetak ? NA.sazetak.opisCrteza(m, P) : 'Tlocrt';
    return { svg: `<svg xmlns="http://www.w3.org/2000/svg" class="tl${o.mali ? ' mali' : ''}" viewBox="${f(x0)} ${f(y0)} ${f(sir * s)} ${f(vis * s)}"${o.fiksno ? '' : ` width="${f(sir)}" height="${f(vis)}"`} role="img" aria-label="${esc(opis)}">${g.join('')}</svg>`, kratke, provjera: P };
  }

  /* granice nekadašnjih prostorija i njihova imena u spojenoj prostoriji */
  function dijeloviSpoja(m, el, px, v, x) {
    const D = m.room.dijelovi || [], h = []; let gr = '';
    for (let i = 0; i < D.length; i++) for (let j = i + 1; j < D.length; j++) {
      const a = D[i], b = D[j]; if (a.soba && a.soba === b.soba) continue;
      for (const [p, q] of [[a, b], [b, a]]) { if (Math.abs(p.x + p.w - q.x) < 2) { const u = Math.max(p.y, q.y), w = Math.min(p.y + p.d, q.y + q.d); if (w - u > 20) gr += `M${f(q.x)} ${f(u)}V${f(w)}`; } if (Math.abs(p.y + p.d - q.y) < 2) { const u = Math.max(p.x, q.x), w = Math.min(p.x + p.w, q.x + q.w); if (w - u > 20) gr += `M${f(u)} ${f(q.y)}H${f(w)}`; } }
    }
    if (gr) h.push(`<path d="${gr}" style="fill:none;stroke:#8b8276" stroke-width="${f(px(1.2))}" stroke-dasharray="${f(px(2))} ${f(px(5))}" stroke-linecap="round"/>`);
    if (!x || !x.bezImena) { const vid = new Set(); for (const p of D.slice().sort((a, b) => b.w * b.d - a.w * a.d)) { if (vid.has(p.soba || p.id)) continue; vid.add(p.soba || p.id); const n = natpis([{ x0: p.x, y0: p.y, x1: p.x + p.w, y1: p.y + p.d }], [p.naziv || NA.model.TIPOVI[p.tip] || ''], el, px, v, { v2: v, lijepo: 'tb' }); if (n) h.push(n.svg); } }
    return h.join('');
  }

  /* Natpis u prostoriji: tamo gdje je najmanje namještaja. Prvo cijeli, pa u dva reda, pa uspravno; null ako ne stane. */
  function natpis(podovi, redovi, el, px, v, x) {
    x = x || {}; const v2 = x.v2 || v * .92, rub = px(3), duz = (r, i) => sirT(r, i && !x.isto ? v2 : v) * 1.04; let naj = null; const kan = [[redovi, 0, 1]], n0 = redovi[0], rz = n0.replace(/ (\d+)$/, '\u00a0$1').split(' ');
    if (rz.length > 1) { let b = null; for (let i = 1; i < rz.length; i++) { const q = [rz.slice(0, i).join(' '), rz.slice(i).join(' ')], d = Math.max(q[0].length, q[1].length); if (!b || d < b.d) b = { d, q }; } kan.push([b.q.concat(redovi.slice(1)), 0, 2]); }
    kan.push([redovi, -90, 1]); if (redovi.length > 1) kan.push([[n0], 0, 1], [[n0], -90, 1]); kan.push([[n0], 0, 1, .86]);
    const v0 = v; for (const [r, rot, gl, sm] of kan) { v = v0 * (sm || 1); if (sm && naj) break;
      const w = Math.max(...r.map((t, i) => sirT(t, i < gl ? v : v2) * 1.04)) + px(6), h = r.reduce((s, t, i) => s + (i < gl ? v : v2) * 1.22, 0) + px(3), a = rot ? h : w, b = rot ? w : h;
      for (const p of podovi) {
        const W = p.x1 - p.x0 - 2 * rub - a, H = p.y1 - p.y0 - 2 * rub - b; if (W < 0 || H < 0) continue;
        for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const X = p.x0 + rub + W * i / 8, Y = p.y0 + rub + H * j / 8; let c = Math.hypot(i - 4, j - 4) * .012 - (p.x1 - p.x0) * (p.y1 - p.y0) * 1e-10; for (const e of el) { const u = Math.min(X + a, e.x1) - Math.max(X, e.x0), z = Math.min(Y + b, e.y1) - Math.max(Y, e.y0); if (u > 0 && z > 0) c += u * z / (a * b); } if (rot) c += .3; if (gl === 2) c += .02; if (r.length < redovi.length) c += .3; if (!naj || c < naj.c - 1e-9) naj = { c, X, Y, a, b, r, rot, gl, v }; }
      }
      if (naj && naj.c < .04) break;
    }
    if (!naj) return null; v = naj.v; const cx = naj.X + naj.a / 2, cy = naj.Y + naj.b / 2; let y = -naj.b / 2, s = ''; const vis = naj.r.reduce((q, t, i) => q + (i < naj.gl ? v : v2) * 1.22, 0); y = -vis / 2;
    naj.r.forEach((t, i) => { const q = i < naj.gl ? v : v2, d = y + q * .61; y += q * 1.22; s += slovo(naj.rot ? [cx + d, cy] : [cx, cy + d], t, q, { r: naj.rot, c: x.lijepo || (i < naj.gl ? 'tk' : 'tk mala'), s: i < naj.gl && !x.lijepo ? 'font-weight:600' : '' }); });
    return { svg: (naj.c > .05 || x.podloga ? `<rect x="${f(naj.X)}" y="${f(naj.Y)}" width="${f(naj.a)}" height="${f(naj.b)}" rx="${f(px(4))}" style="fill:${x.papir ? '#fff' : '#fdfaf4'};fill-opacity:.88"/>` : '') + s, cx, cy };
  }

  /* ---------- cijeli dom ---------- */
  const okvirD = dom => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const s of dom.sobe) { const k = G.kontura(s.m.room); x0 = Math.min(x0, s.x); y0 = Math.min(y0, s.y); x1 = Math.max(x1, s.x + k.W); y1 = Math.max(y1, s.y + k.D); } return { x0, y0, x1, y1 }; };
  function okvirDom(dom, sir, vis, o) {
    o = o || {}; const q = okvirD(dom), r = o.rub || (o.mali ? 12 : sir < 520 ? 34 : 52), rv = o.rubV || (o.mali ? 12 : sir < 520 ? 34 : 52), w = q.x1 - q.x0, d = q.y1 - q.y0;
    return { pxmm: Math.max(w / Math.max(60, sir - 2 * r), d / Math.max(60, vis - 2 * rv)), cx: (q.x0 + q.x1) / 2, cy: (q.y0 + q.y1) / 2 };
  }
  /* o: sirina, visina (tačke), aktivna, pxmm/cx/cy (inače se samo uklopi), namjestaj (podrazumijevano da), oznake, kote, mreza, mali, kompas, dodir, brojevi:{id:broj}, stampa, fiksno, id */
  function nacrtajDom(dom, o) {
    o = o || {}; const sir = o.sirina, vis = o.visina, F = o.pxmm ? o : okvirDom(dom, sir, vis, o), s = F.pxmm, px = v => v * s, x0 = F.cx - sir * s / 2, y0 = F.cy - vis * s / 2, g = [], uski = sir < 520, id = o.id || 'd', fs = px(o.font || (o.mali ? 10 : uski ? 12 : 13.5)), Dm = NA.dom, kratke = [], pt = ptt, st = o.stampa;
    const deb = Math.max(px(o.mali ? 3 : 5), 110), pol2 = Math.max(px(o.mali ? 1.2 : 1.7), 45), boka = Dm ? new Set(Dm.sudari(dom).flatMap(q => [q.a, q.b])) : new Set();
    const L = dom.sobe.map(q => { const P = NA.model.provjeri(q.m), k = P.kontura, zid = k.zidovi.map(z => Object.assign({}, z, { x1: z.x1 + q.x, y1: z.y1 + q.y, x2: z.x2 + q.x, y2: z.y2 + q.y })), R = o.namjestaj !== false && k.uMjerilu && NA.slaganje && q.m.elements.length ? NA.slaganje.uElemente(q.m, P) : null; return { q, P, k, zid, R, ime: Dm ? Dm.naziv(q, dom) : NA.model.TIPOVI[q.m.projectType] || '', put: 'M' + k.tacke.map(p => pt([p[0] + q.x, p[1] + q.y])).join('L') + 'Z', po: k.podovi.map(p => ({ x0: p.x0 + q.x, y0: p.y0 + q.y, x1: p.x1 + q.x, y1: p.y1 + q.y })) }; });
    const nadji = id => L.find(l => l.q.id === id), pol = (z, a, b, d0, d1) => `M${pt(G.naZidu(z, a, d0))}L${pt(G.naZidu(z, b, d0))}L${pt(G.naZidu(z, b, d1))}L${pt(G.naZidu(z, a, d1))}Z`;
    if (o.mreza) g.push(mreza(x0, y0, sir * s, vis * s, px));

    /* 1 vanjski zid svake prostorije, 2 podovi preko njega, 3 zajednički zidovi po sredini */
    let van = '', bez = ''; for (const l of L) for (const z of l.zid) { const d = pol(z, 0, z.crtez + (z.krajIspupcen ? deb : 0), 0, -deb); if (l.k.uMjerilu) van += d; else bez += d; }
    if (van) g.push(`<path d="${van}" class="zid"/>`); if (bez) g.push(`<path d="${bez}" class="zid bezm" stroke-width="${f(px(1))}" stroke-dasharray="${f(px(4))} ${f(px(3))}"/>`);
    for (const l of L) {
      const akt = l.q.id === o.aktivna && !st, los = boka.has(l.q.id); let h = `<path d="${l.put}" class="polje"${los ? ' style="fill:#f8dfd9"' : akt ? ' style="fill:#f7ebe4"' : ''}/>`;
      if (l.R) h += `<g transform="translate(${f(l.q.x)} ${f(l.q.y)})"${o.mali ? ' opacity=".7"' : ''} style="pointer-events:none">${vlastiti({ raspored: Object.assign({}, l.R, { problemi: {} }), bezId: true, bezGornjih: o.mali }, px, slovo, fs)}</g>`;
      if (l.q.m.room.shape === 'spoj') h += `<g transform="translate(${f(l.q.x)} ${f(l.q.y)})">${dijeloviSpoja(l.q.m, [], px, fs, { bezImena: true })}</g>`;
      g.push(`<g data-soba="${esc(l.q.id)}">${h}</g>`);
    }
    const sus = Dm ? Dm.susjedi(dom) : []; let zaj = ''; for (const q of sus) { const u = q.x0 === q.x1; zaj += u ? `M${f(q.x0 - pol2)} ${f(q.y0 - pol2)}H${f(q.x0 + pol2)}V${f(q.y1 + pol2)}H${f(q.x0 - pol2)}Z` : `M${f(q.x0 - pol2)} ${f(q.y0 - pol2)}H${f(q.x1 + pol2)}V${f(q.y0 + pol2)}H${f(q.x0 - pol2)}Z`; }
    if (zaj) g.push(`<path d="${zaj}" class="zid"/>`);

    /* izabrana prostorija, ispod otvora da vrata ostanu čitljiva */
    for (const l of L) if ((l.q.id === o.aktivna || boka.has(l.q.id)) && !st) g.push(`<path d="${l.put}" style="fill:none;stroke:${boka.has(l.q.id) ? '#9c2a22' : '#522b32'};pointer-events:none" stroke-width="${f(px(o.mali ? 1.6 : 2.6))}" stroke-linejoin="round"/>`);

    /* 4 otvori; onaj na zajedničkom zidu crta se jednom */
    let sjaj = '', simb = ''; const lukovi = new Map(L.map(l => [l, []]));
    for (const l of L) for (const x of l.P.lista) {
      const O = x.o; if (O.odraz || !x.z || !l.k.uMjerilu || O.offsetMm == null || !(O.widthMm > 0) || O.offsetMm + O.widthMm > x.z.duzina + 1) continue; const z = l.zid.find(w => w.id === x.z.id), a = O.offsetMm, b = a + O.widthMm;
      const c = G.naZidu(z, (a + b) / 2, 0), un = O.veza || sus.some(q => (q.x0 === q.x1 ? z.ux === 0 && Math.abs(c[0] - q.x0) < 2 && c[1] > q.y0 && c[1] < q.y1 : z.uy === 0 && Math.abs(c[1] - q.y0) < 2 && c[0] > q.x0 && c[0] < q.x1)); simb += `<g class="ot${x.status === 'provjera' ? ' pr' : ''}">${otvorSvg(z, O, un ? pol2 : 0, un ? -pol2 : -deb, px, { mali: s > 14 || o.mali })}</g>`;
      if (O.type === 'window') { const d = Math.min(px(o.mali ? 9 : 16), 700), gid = `${id}g${l.q.id}${O.id}`.replace(/[^\w-]/g, ''), p1 = G.naZidu(z, a, 0), p2 = G.naZidu(z, a, d), kr = Math.min(px(6), O.widthMm * .12); sjaj += `<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${f(p1[0])}" y1="${f(p1[1])}" x2="${f(p2[0])}" y2="${f(p2[1])}"><stop offset="0" stop-color="#E9A94B" stop-opacity=".55"/><stop offset="1" stop-color="#E9A94B" stop-opacity="0"/></linearGradient><path class="sjaj" d="M${pt(p1)}L${pt(G.naZidu(z, b, 0))}L${pt(G.naZidu(z, b + kr, d))}L${pt(G.naZidu(z, a - kr, d))}Z" fill="url(#${gid})" style="pointer-events:none"/>`; }
      else if (O.type === 'door' && !O.sliding && O.swing) { const u = O.swing === 'in' ? 1 : -1, A = G.naZidu(z, a, 0), B = G.naZidu(z, b, u * O.widthMm * (/dvokrilna/.test(O.stil) ? .5 : 1)), r = { x0: Math.min(A[0], B[0]), y0: Math.min(A[1], B[1]), x1: Math.max(A[0], B[0]), y1: Math.max(A[1], B[1]) }; lukovi.forEach(v => v.push(r)); }
    }
    g.push(sjaj, `<g style="pointer-events:none">${simb}</g>`);

    /* 5 ime i površina; što ne stane dobije broj i ide u popis ispod */
    if (o.oznake !== false) for (const l of L) {
      const m2 = l.k.povrsina == null ? '' : (l.q.m.room.quality === 'approx' ? '≈ ' : '') + G.m2(l.k.povrsina), br = o.brojevi && o.brojevi[l.q.id], el = (l.R ? l.R.elementi.filter(e => e.tip !== 'tepih' && !naZidu2(e)).map(e => ({ x0: e.r.x0 + l.q.x, y0: e.r.y0 + l.q.y, x1: e.r.x1 + l.q.x, y1: e.r.y1 + l.q.y })) : []).concat(lukovi.get(l)), n = natpis(l.po, [(br ? br + '. ' : '') + l.ime].concat(m2 && !o.mali ? m2 : []), el, px, fs, { papir: st });
      if (n) { g.push(`<g style="pointer-events:none">${n.svg}</g>`); continue; }
      const p = l.po.slice().sort((a, b) => (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0))[0]; if (!p) continue; const c = [(p.x0 + p.x1) / 2, (p.y0 + p.y1) / 2], nn = br || kratke.length + 1; kratke.push({ n: nn, t: l.ime, k: m2, id: l.q.id }); g.push(`<g style="pointer-events:none"><circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(px(9.5))}" style="fill:#fdfaf4;stroke:#25221e" stroke-width="${f(px(1))}"/>${slovo(c, nn, px(11.5), { c: 'to2' })}</g>`);
    }

    /* 6 ukupne mjere i sjever */
    const q = okvirD(dom); if (o.kote !== false && !o.mali && L.every(l => l.k.uMjerilu)) {
      const d = deb + px(uski ? 13 : 20), kv = fs * .95, e = px(3.4), tk = p => `M${f(p[0] - e)} ${f(p[1] + e)}L${f(p[0] + e)} ${f(p[1] - e)}`, kota = (A, B, t, r) => { const c = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], w = sirT(t, kv) + px(10), h = kv * 1.5; return `<path d="M${pt(A)}L${pt(B)}${tk(A)}${tk(B)}" class="kl" stroke-width="${f(px(1))}"/><rect x="${f(c[0] - (r ? h : w) / 2)}" y="${f(c[1] - (r ? w : h) / 2)}" width="${f(r ? h : w)}" height="${f(r ? w : h)}" class="kp"/>${slovo(c, t, kv, { r })}`; };
      g.push(kota([q.x0, q.y1 + d], [q.x1, q.y1 + d], G.cm(q.x1 - q.x0) + ' cm', 0), kota([q.x1 + d, q.y0], [q.x1 + d, q.y1], G.cm(q.y1 - q.y0) + ' cm', -90));
    }
    const sj = dom.sobe.map(q => q.m.room.northDeg).find(v => v != null); if ((sj != null || o.kompas) && !o.mali) g.push(ruza([x0 + px(uski ? 27 : 32), y0 + px(uski ? 27 : 32)], px(uski ? 13 : 16), sj == null ? null : sj, px));
    /* 7 cijela prostorija kao meta za prst */
    if (o.dodir) for (const l of L) g.push(`<path d="${l.put}" class="hvat" data-soba="${esc(l.q.id)}" tabindex="0" role="button" aria-pressed="${l.q.id === o.aktivna}" aria-label="${esc(l.ime + (l.k.povrsina == null ? '' : ', ' + G.m2(l.k.povrsina)))}"/>`);
    const opis = `Tlocrt, prostorija: ${L.length}. ${L.map(l => l.ime + (l.k.povrsina == null ? '' : ' ' + G.m2(l.k.povrsina))).join(', ')}.`;
    return { svg: `<svg xmlns="http://www.w3.org/2000/svg" class="tl tl-dom${o.mali ? ' mali' : ''}" viewBox="${f(x0)} ${f(y0)} ${f(sir * s)} ${f(vis * s)}"${o.fiksno ? '' : ` width="${f(sir)}" height="${f(vis)}"`} role="${o.dodir ? 'group' : 'img'}" aria-label="${esc(opis)}">${g.join('')}</svg>`, pxmm: s, cx: F.cx, cy: F.cy, x0, y0, kratke, sudari: [...boka] };
  }

  /* legenda: samo ono što se vidi na ovom planu */
  function legenda(m, o) {
    const v = t => m.openings.some(q => q.type === t), l = [], s = c => `<svg class="tl lg" viewBox="0 0 34 20" width="34" height="20" aria-hidden="true">${c}</svg>`;
    if (v('window')) l.push([s('<defs><linearGradient id="lgp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9A94B" stop-opacity=".8"/><stop offset="1" stop-color="#E9A94B" stop-opacity="0"/></linearGradient></defs><path d="M5 8H29L31 20H3Z" fill="url(#lgp)"/><path d="M5 2H29V8H5Z" class="ok" stroke-width="1.2"/><path d="M5 5H29" class="ln" stroke-width="1.2"/>'), 'Prozor, topla strana je prostorija']);
    if (v('door')) l.push([s('<path d="M7 17V3A14 14 0 0 1 21 17Z" class="luk" stroke-width="1"/><path d="M7 17V3" class="ln" stroke-width="2.4"/><path d="M1 17H7M21 17H33" class="ln" stroke-width="3.4"/>'), 'Vrata i smjer otvaranja']);
    if (v('passage')) l.push([s('<path d="M1 10H8M26 10H33" class="ln" stroke-width="5"/><path d="M8 8H26M8 12.500H26" class="ln" stroke-width="1.200" stroke-dasharray="4 3"/>'), 'Prolaz']);
    if (m.adjacencies.length) l.push([s('<text x="17" y="11" class="ts" font-size="12" text-anchor="middle" dominant-baseline="central">→ Aa</text>'), 'Susjedni prostor']);
    if (o && o.namjestaj && o.raspored && o.raspored.vlastiti && o.raspored.elementi.length) { const e = o.raspored.elementi, sl = (k, t) => l.push([s(`<g class="sl-el ${k}"><rect x="4" y="3" width="26" height="14"/></g>`), t]); if (e.some(q => razred(q) === '')) sl('', 'Donji element'); if (e.some(q => razred(q) === 'sl-visok')) sl('sl-visok', 'Visoki element'); if (e.some(naZidu2)) sl('sl-gore', 'Na zidu, iznad'); if (e.some(q => razred(q) === 'sl-pod' && !/^(tepih|lampa|biljka|umivaonik|wc|bide|kada|kadasam|tus|obloga|pregrada)$/.test(q.tip))) sl('sl-pod', 'Namještaj'); if (Object.keys(o.raspored.problemi).length) sl('pr', 'Provjerite mjesto'); }
    else if (o && o.namjestaj && o.raspored && o.raspored.elementi.length) l.push([s('<rect x="4" y="3" width="26" height="14" class="nm nm1" stroke-width="1"/>'), 'Željeni raspored (ideja)']);
    if (o && o.nepotpuno) l.push([s('<g class="nep"><circle cx="17" cy="10" r="8.500" stroke-width="1.300" stroke-dasharray="3 2.500"/></g><text x="17" y="10.500" class="tn" font-size="8" text-anchor="middle" dominant-baseline="central">P1?</text>'), 'Položaj nije potvrđen']);
    return `<ul class="legenda">${l.map(x => `<li>${x[0]}<span>${x[1]}</span></li>`).join('')}</ul>`;
  }
  NA.tlocrt = { okvir, nacrtaj, okvirDom, nacrtajDom, legenda, ruza, esc };
})(typeof window !== 'undefined' ? window : globalThis);
