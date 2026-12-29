/* Sažetak: isti podaci za pregled na ekranu, štampu, e-mail nacrt i kopiranje. */
(function (root) {
  'use strict';
  const NA = root.NA = root.NA || {}, G = NA.geo, M = NA.model, cm = G.cm;
  const POSTA = 'info@novaambienta.com', NAPOMENA = 'Idejna skica. Konačne mjere tim potvrđuje prije izrade.';
  const ref = id => NA.podaci && NA.podaci.radovi.find(r => r.id === id);
  const KONTAKT = { firma: 'NovaAmbienta d.o.o.', adresa: 'Nedima Filipovića 3, Sarajevo', telefon: '+387 33 208 534', tel: '+38733208534', posta: POSTA };
  const POCETNE = 'POČETNE MJERE: OVO NISU IZMJERENE MJERE PROSTORA', NEPOZNATE = 'MJERE PROSTORA NISU POZNATE';
  const tip = m => m.projectType ? (M.TIPOVI[m.projectType] || 'Prostor') + (m.projectType === 'druga' && m.purpose ? ` (${m.purpose})` : '') : 'Prostor';
  /* ime koje je korisnik dao prostoriji, inače njen tip */
  const ime = m => (m.naziv || '').trim() || (m.room.shape === 'spoj' && [...new Set(dijeloviSobe(m.room))].map((t, i) => i ? t.replace(/^./, c => c.toLowerCase()) : t).join(', ').replace(/, ([^,]*)$/, ' i $1')) || tip(m);
  const dijeloviSobe = r => r.shape === 'spoj' ? (r.dijelovi || []).map(d => (d.naziv || '').trim() || M.TIPOVI[d.tip] || 'Prostor') : [];
  const oblik = r => r.shape === 'spoj' ? `Spojene prostorije${dijeloviSobe(r).length ? ': ' + dijeloviSobe(r).join(' + ') : ''}` : r.shape === 'L' ? `L oblik, izrez ${G.UGLOVI[r.notchCorner]}` : 'Pravougaonik';

  function mjere(m) {
    const r = m.room, k = G.kontura(r), t = [], ok = r.quality === 'approx' ? ' · okvirno' : '';
    if (r.quality === 'unknown') t.push('Mjere: nije izmjereno');
    else if (r.quality === 'pocetna' && r.widthMm != null && r.depthMm != null) t.push(`Početne mjere ${cm(r.widthMm)} × ${cm(r.depthMm)} cm, nisu izmjerene`);
    else if (r.widthMm != null && r.depthMm != null) t.push(`Prostor ${cm(r.widthMm)} × ${cm(r.depthMm)} cm${ok}`);
    else if (r.widthMm != null || r.depthMm != null) t.push(`Poznata je samo ${r.widthMm != null ? 'širina ' + cm(r.widthMm) : 'dubina ' + cm(r.depthMm)} cm${ok}. ${r.widthMm != null ? 'Dubina' : 'Širina'} nije izmjerena`);
    else t.push('Mjere: nisu upisane');
    if (r.quality === 'unknown' && (r.widthMm != null || r.depthMm != null)) t.push(`Ranije upisano: ${[r.widthMm != null ? 'širina ' + cm(r.widthMm) + ' cm' : '', r.depthMm != null ? 'dubina ' + cm(r.depthMm) + ' cm' : ''].filter(Boolean).join(', ')} (nije potvrđeno)`);
    if (r.shape === 'L') t.push(r.notchWidthMm != null || r.notchDepthMm != null ? `Izrez ${G.UGLOVI[r.notchCorner]}: ${r.notchWidthMm != null ? cm(r.notchWidthMm) : '?'} × ${r.notchDepthMm != null ? cm(r.notchDepthMm) : '?'} cm${ok}` : `Izrez ${G.UGLOVI[r.notchCorner]}, mjere nisu poznate`);
    if (k.povrsina != null) t.push(`Površina ${G.m2(k.povrsina)}${ok}`);
    if (r.heightMm != null) t.push(`Visina plafona ${cm(r.heightMm)} cm`);
    if (r.northDeg != null) t.push(`Sjever: ${sjever(r.northDeg)}`);
    return t;
  }
  /* vrsta i boja otvora, kad ih model poznaje */
  const stilOtvora = o => ((M.OTVORI || {})[o.type] || {})[o.stil] || null, bojaOtvora = o => (M.BOJE_OTVORA || {})[o.boja] || null;
  const sjever = d => ({ 0: 'prema gornjoj strani tlocrta', 45: 'prema gornjem desnom uglu', 90: 'prema desnoj strani', 135: 'prema donjem desnom uglu', 180: 'prema donjoj strani', 225: 'prema donjem lijevom uglu', 270: 'prema lijevoj strani', 315: 'prema gornjem lijevom uglu' }[d] || d + '°');

  function otvorRed(m, x) {
    const o = x.o, t = [], pr = o.type === 'door' ? 'vode u' : 'vodi u', s = M.susjed(m, o);
    t.push(o.offsetMm != null ? `odmak ${cm(o.offsetMm)} cm` : 'odmak nije izmjeren'); t.push(o.widthMm != null ? `širina ${cm(o.widthMm)} cm` : 'širina nije izmjerena');
    if (o.type === 'window' && o.sillMm != null) t.push(`donja ivica na ${cm(o.sillMm)} cm od poda`);
    if (o.heightMm != null) t.push(`visina ${cm(o.heightMm)} cm`);
    const so = stilOtvora(o), bo = bojaOtvora(o), izg = [so ? so.n.toLowerCase() : '', bo && o.type !== 'passage' ? `boja ${bo.n.toLowerCase()}` : ''].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase());
    if (o.type === 'door') t.push(o.sliding ? 'klizna' : o.hinge || o.swing ? [o.hinge ? `šarke na ${o.hinge === 'start' ? 'početku' : 'kraju'} otvora` : 'šarke za provjeru', o.swing ? `otvaraju se ${o.swing === 'in' ? 'u prostoriju' : 'iz prostorije'}` : 'smjer za provjeru'].join(', ') : 'smjer za provjeru');
    if (s) t.push(o.type === 'window' ? `gleda prema: ${s}` : `${pr}: ${s}`);
    if (o.positionNote) t.push(`položaj: ${o.positionNote}`); if (o.note) t.push(o.note);
    return { naziv: M.naziv(o), tekst: t.join(', '), stanje: x.status === 'provjera' || x.status === 'bezzida' ? 'Traži provjeru' : x.status === 'nepoznato' && (o.offsetMm == null || o.widthMm == null) ? 'Nije izmjereno' : m.room.quality === 'approx' ? 'Okvirna mjera' : m.room.quality === 'pocetna' ? 'Početna mjera' : '', izgled: izg, zajednicki: !!o.veza, problemi: x.poruke.filter(p => p.v !== 'napomena' || p.t === 'Označeno za provjeru na mjerenju.').map(p => p.t + (p.d ? ' ' + p.d : '')) };
  }
  function poZidovima(m, P) {
    const g = P.kontura.zidovi.map(z => {
      const s = M.susjedZida(m, z.id);
      return { zid: z, naslov: `${z.ime}, ${z.duzina != null ? cm(z.duzina) + ' cm' : 'nije izmjeren'}${m.room.quality === 'approx' && z.duzina != null ? ' (okvirno)' : ''}, mjeri se ${G.smjerOd(z)}`, susjed: s ? s.label : '', otvori: P.lista.filter(x => x.z === z).sort((a, b) => (a.o.offsetMm == null ? 1e9 : a.o.offsetMm) - (b.o.offsetMm == null ? 1e9 : b.o.offsetMm)).map(x => otvorRed(m, x)) };
    });
    const bez = P.lista.filter(x => !x.z).map(x => otvorRed(m, x)), bs = m.adjacencies.filter(a => !a.wallId && !a.openingId);
    return { zidovi: g, bez, bezSusjeda: bs };
  }
  function ideje(m, R) {
    const l = m.layoutPreferences, t = [], svoje = m.elements && m.elements.length;
    if (m.projectType === 'kuhinja' && !svoje) {
      if (l.kitchenLayout) t.push(`Željeni raspored: ${M.RASPOREDI[l.kitchenLayout]}`);
      if (l.walls.length) { const z = G.kontura(m.room).zidovi; t.push(`Željeni radni zidovi: ${l.walls.map(w => (z.find(q => q.id === w) || {}).ime).filter(Boolean).join(', ')}`); }
      if (l.island) t.push(`Otok: da${l.islandWidthMm || l.islandDepthMm ? `, ${l.islandWidthMm ? cm(l.islandWidthMm) : '?'} × ${l.islandDepthMm ? cm(l.islandDepthMm) : '?'} cm` : ', mjere otoka nisu zadane'}`);
    }
    if (l.goals.length && !svoje) t.push(`Želje: ${l.goals.join(', ')}`); if (l.priorities.length) t.push(`Najvažnije: ${l.priorities.join(', ')}`);
    if (l.style) t.push(`Vizuelni smjer: ${M.STILOVI[l.style]}`); if (l.placementNote) t.push(`Raspored elemenata: ${l.placementNote}`);
    if (R && R.neStaje.length) t.push(...R.neStaje.map(x => 'Provjeriti: ' + x));
    return t;
  }
  /* složeni elementi i izgled, za sve izlaze isto */
  const imeRada = id => (ref(id) || {}).naziv || '';
  /* ko pravi komad: 'na', 'imam' ili 'posebno' */
  const IZVORI = { na: 'Radi NovaAmbienta', imam: 'Već imam', posebno: 'Kupujem drugdje' };
  function izvor(kom) { const K = NA.katalog, e = K && K.E[kom.kat] || {}; return K && K.izvor ? K.izvor(kom) : kom.izvor || e.nabavka || (e.uredjaj || kom.kat === 'biljka' ? 'posebno' : 'na'); }
  /* rad iz izloga po kojem komad izgleda */
  function porijeklo(m, kom) { const K = NA.katalog; if (K && K.porijeklo) return K.porijeklo(m, kom); const id = kom.iz || m.modelId; return id && imeRada(id) ? { id, naziv: imeRada(id) } : null; }
  function elementi(m, P) {
    if (!(m.elements && m.elements.length && NA.slaganje)) return []; const po = new Map(m.elements.map(q => [q.id, q]));
    return NA.slaganje.popis(m, P).map(g => Object.assign({}, g, { l: g.l.map(x => { const q = po.get(x.id); return q ? Object.assign({}, x, { izvor: izvor(q), rad: porijeklo(m, q) }) : x; }) }));
  }
  const dodatakUzElement = (x, m) => ((x.izvor || 'na') === 'na' && x.aparat ? ` (posebno se kupuje: ${x.aparat.toLowerCase()})` : '') + (x.izvor && x.izvor !== 'na' ? ` [${IZVORI[x.izvor].toLowerCase()}]` : '') + (x.rad && x.rad.id !== m.modelId && (!x.izvor || x.izvor === 'na') ? ` (kao na radu „${x.rad.naziv}“)` : '');
  function izgled(m) {
    if (!NA.slaganje || !(m.elements.length || Object.keys(m.finish).length)) return []; const l = m.elements.length ? NA.slaganje.izgledPopis(m) : NA.katalog.dijelovi(m).filter(([k]) => m.finish[k]).map(([k, n]) => ({ k, n, v: NA.katalog.BIRAJ[k][m.finish[k]].n, b: NA.katalog.BIRAJ[k][m.finish[k]].b, rad: m.finishFrom[k] || null }));
    return l.map(x => Object.assign(x, { izRada: x.rad ? imeRada(x.rad) : '' }));
  }
  const redIzgleda = (x, m) => `${x.n}: ${x.v.replace(/^./, c => c.toLowerCase())}${x.izRada && !(m && m.modelId === x.rad) ? ` (kao na radu „${x.izRada}“)` : ''}`;

  /* Cijeli tekst upita */
  function tekst(m, opc) {
    if (jeDom(m)) return tekstDoma(m, opc);
    opc = opc || {}; const P = M.provjeri(m), R = opc.raspored || (NA.raspored ? NA.raspored.izracunaj(m, P) : null), t = [], red = (n, l) => { if (l.length) t.push('', n.toUpperCase(), ...l); };
    if (m.sample) t.push('PRIMJER, NIJE STVARNI UPIT', '');
    if (m.room.helpMeasuring) t.push('Korisnik želi pomoć oko mjerenja.', '');
    if (m.room.quality === 'pocetna') t.push(POCETNE + '.', '');
    t.push([ime(m) === tip(m) ? '' : ime(m), ime(m) !== tip(m) && (m.projectType === 'druga' || m.room.shape === 'spoj') ? '' : tip(m), m.brief.city].filter(Boolean).join(' · '), ...mjere(m), `Oblik: ${oblik(m.room)}`);
    if (m.room.description) t.push(`Opis prostora: ${m.room.description}`);
    const g = poZidovima(m, P), zl = [];
    for (const z of g.zidovi) { if (!z.otvori.length && !z.susjed && z.zid.duzina == null) continue; zl.push(z.naslov + '.' + (z.susjed ? ` S druge strane: ${z.susjed}.` : '')); for (const o of z.otvori) { zl.push(`  ${o.naziv}: ${o.tekst}.${o.stanje ? ` [${o.stanje}]` : ''}${o.izgled ? ` ${o.izgled}.` : ''}${o.zajednicki ? ' Isti otvor je upisan i kod te prostorije.' : ''}`); o.problemi.forEach(p => zl.push(`    ! ${p}`)); } }
    for (const o of g.bez) zl.push(`${o.naziv}: ${o.tekst}. [Traži provjeru: zid nije izabran]`); g.bezSusjeda.forEach(a => zl.push(`${a.label}: ${a.formerWall ? 'ranije ' + a.formerWall + ', ' : ''}zid za provjeru.`));
    red('Zidovi i otvori', zl); const el = elementi(m, P), pb = R && R.problemi || {}; red('Elementi u prostoru', el.reduce((a, x) => a.concat(x.n + ':', x.l.map(q => `  ${q.br}. ${q.n}, ${q.t}${dodatakUzElement(q, m)}${pb[q.id] ? ' [Provjeriti: ' + pb[q.id].join(' ') + ']' : ''}`)), [])); red('Izgled', (m.modelId ? [`Polazni model iz izloga: ${imeRada(m.modelId)}`] : []).concat(izgled(m).map(x => redIzgleda(x, m)))); red('Ideje', ideje(m, R)); if (m.brief.installations) red('Instalacije i prepreke', [m.brief.installations]);
    red('Inspiracija', m.referenceIds.map(ref).filter(Boolean).map(r => `${r.naziv}${m.referenceNotes[r.id] ? ` (sviđa mi se: ${m.referenceNotes[r.id]})` : ''}`));
    red('Za dogovor', m.servicePreferences.concat(m.brief.timing ? [`Željeni termin: ${m.brief.timing}`] : [])); if (m.brief.note) red('Napomena', [m.brief.note]);
    t.push('', NAPOMENA); return t.join('\n');
  }
  /* ---------- cijeli dom ili poslovni prostor ---------- */
  const jeDom = x => !!(x && Array.isArray(x.sobe));
  const kakoDom = x => jeDom(x) ? x : { v: 1, naziv: '', vrsta: 'dom', sobe: [{ id: 's1', x: 0, y: 0, m: x }], aktivna: 's1', brief: {} };
  /* ista soba dva puta dobije redni broj */
  function imeSobe(dom, s) { if (NA.dom && NA.dom.naziv) { try { const n = NA.dom.naziv(s, dom); if (n) return n; } catch (e) { /* ide rezerva */ } } const n = ime(s.m), l = dom.sobe.filter(q => ime(q.m) === n); return l.length > 1 ? `${n} ${l.indexOf(s) + 1}` : n; }
  const imenaSoba = dom => { const n = dom.sobe.map(s => imeSobe(dom, s)); return n.map((x, i) => n.filter(y => y === x).length > 1 ? `${x} ${n.slice(0, i + 1).filter(y => y === x).length}` : x); };
  const nazivDoma = x => { const d = kakoDom(x); return (d.naziv || '').trim() || (d.sobe.length === 1 ? ime(d.sobe[0].m) : d.vrsta === 'posao' ? 'Poslovni prostor' : 'Cijeli dom'); };
  /* podaci o kupcu: s doma, a kad ih tamo nema iz prve prostorije koja ih ima */
  function kupac(x) { const d = kakoDom(x), b = d.brief || {}, iz = k => (b[k] || '').trim() || (d.sobe.map(s => ((s.m.brief || {})[k] || '').trim()).find(Boolean) || ''); return { ime: iz('ime'), telefon: iz('telefon'), city: iz('city'), timing: iz('timing'), note: (b.note || '').trim() }; }
  const mnozina = (n, a, b, c) => { const d = n % 10, s = n % 100; return `${n} ${d === 1 && s !== 11 ? a : d >= 2 && d <= 4 && (s < 12 || s > 14) ? b : c}`; };
  const brojEl = n => mnozina(n, 'element', 'elementa', 'elemenata');
  function zbir(x) { const d = kakoDom(x), z = { sobe: d.sobe.length, elemenata: 0, na: 0, imam: 0, posebno: 0, povrsina: 0, sve: true, pocetnih: 0 }; for (const s of d.sobe) { const k = G.kontura(s.m.room); if (k.povrsina != null) z.povrsina += k.povrsina; else z.sve = false; if (s.m.room.quality === 'pocetna') z.pocetnih++; for (const q of s.m.elements || []) { z.elemenata++; z[izvor(q)]++; } } return z; }
  function redSobe(dom, s, naz) { const r = s.m.room, k = G.kontura(r), n = (s.m.elements || []).length; return `${naz || imeSobe(dom, s)}: ${r.quality === 'unknown' || r.widthMm == null || r.depthMm == null ? 'mjere nisu poznate' : `${cm(r.widthMm)} × ${cm(r.depthMm)} cm${r.quality === 'pocetna' ? ' (početne mjere)' : r.quality === 'approx' ? ' (okvirno)' : ''}`}${k.povrsina != null ? `, ${G.m2(k.povrsina)}` : ''}, ${n ? brojEl(n) : 'bez elemenata'}`; }
  function glavaDoma(d) { const k = kupac(d), z = zbir(d), t = [nazivDoma(d) + (k.city ? ' · ' + k.city : ''), `${mnozina(z.sobe, 'prostorija', 'prostorije', 'prostorija')}${z.povrsina ? `, ukupno ${G.m2(z.povrsina)}${z.sve ? '' : ' (bez prostorija s nepoznatim mjerama)'}` : ''}, ${brojEl(z.elemenata)}`]; if (z.imam || z.posebno) t.push([z.na ? `radi NovaAmbienta: ${z.na}` : '', z.imam ? `već imam: ${z.imam}` : '', z.posebno ? `kupujem drugdje: ${z.posebno}` : ''].filter(Boolean).join(', ')); if (k.ime) t.push('Ime: ' + k.ime); if (k.telefon) t.push('Telefon: ' + k.telefon); if (k.timing) t.push('Željeni termin: ' + k.timing); if (z.pocetnih) t.push(z.pocetnih === z.sobe ? POCETNE + '.' : `Početne mjere, nisu izmjerene, u prostorijama: ${z.pocetnih} od ${z.sobe}.`); return t; }
  /* kratko: jedan red po prostoriji, za e-mail i dijeljenje */
  function kratko(x) { const d = kakoDom(x), n = imenaSoba(d), k = kupac(d), t = glavaDoma(d); t.push('', ...d.sobe.map((s, i) => `${i + 1}. ${redSobe(d, s, n[i])}`)); if (k.note) t.push('', 'Napomena: ' + k.note); t.push('', NAPOMENA); return t.join('\n'); }
  function tekstDoma(x, opc) {
    const d = kakoDom(x), k = kupac(d), n = imenaSoba(d), t = glavaDoma(d); if (d.sobe.length > 1) t.push('', ...d.sobe.map((s, i) => `${i + 1}. ${redSobe(d, s, n[i])}`)); if (k.note) t.push('', 'NAPOMENA', k.note);
    d.sobe.forEach((s, i) => t.push('', '='.repeat(30), `${i + 1}. ${n[i].toUpperCase()}`, '', tekst(s.m, Object.assign({}, opc, { raspored: null })).replace(new RegExp('\\n+' + NAPOMENA.replace(/[.]/g, '\\.') + '$'), ''))); t.push('', NAPOMENA); return t.join('\n');
  }
  const predmet = m => jeDom(m) ? `Upit: ${nazivDoma(m)}${kupac(m).city ? ', ' + kupac(m).city : ''}` : `Upit: ${tip(m).toLowerCase().replace(/^./, c => c.toUpperCase())}${m.brief.city ? ', ' + m.brief.city : ''}`;
  /* E-mail nacrt je kratak da ga otvori svaki program; puni tekst ide kopiranjem ili kao PDF. */
  function mailto(m, opc) {
    if (jeDom(m)) return mailtoDoma(m, opc);
    const kraj = '\n\nPrije slanja dodajte PDF skice ili fotografije prostora.\n\nIme:\nTelefon:', pun = tekst(m), sl = t => `mailto:${POSTA}?subject=${encodeURIComponent(predmet(m))}&body=${encodeURIComponent('Dobar dan,\n\n' + t + kraj)}`;
    let u = sl(pun), skracen = false; if (u.length > 1900) {
      skracen = true; const l = pun.split('\n'); const rep = '\n\n(Sažetak je skraćen. Cijeli upit je u PDF-u ili u kopiranom tekstu.)'; while (l.length > 3 && sl(l.join('\n') + rep).length > 1900) l.pop(); u = sl(l.join('\n').trimEnd() + rep);
    } return { url: u, skracen };
  }
  /* opc.prilog = ime PDF-a koji je upravo preuzet i treba ga priložiti */
  function mailtoDoma(d, opc) {
    const o = opc || {}, k = kupac(d), kraj = (o.prilog ? `\n\nU prilogu je PDF: ${o.prilog}` : '\n\nPrije slanja dodajte PDF plana.') + (k.ime ? '' : '\n\nIme:') + (k.telefon ? '' : `${k.ime ? '\n' : ''}\nTelefon:`), sl = t => `mailto:${POSTA}?subject=${encodeURIComponent(predmet(d))}&body=${encodeURIComponent('Dobar dan,\n\n' + t + kraj)}`;
    let u = sl(kratko(d)), skracen = false; if (u.length > 1900) { skracen = true; const l = kratko(d).split('\n'), rep = '\n\n(Sažetak je skraćen. Sve je u PDF-u.)'; while (l.length > 3 && sl(l.join('\n') + rep).length > 1900) l.pop(); u = sl(l.join('\n').trimEnd() + rep); } return { url: u, skracen };
  }
  function opisCrteza(m, P) {
    const k = P.kontura, t = [`Tlocrt: ${tip(m)}, ${oblik(m.room).toLowerCase()}`]; if (k.uMjerilu) t.push(k.zidovi.map(z => `${G.nazivZida(z, 'uz')} ${cm(z.duzina)} cm`).join(', ')); else t.push('skica bez mjerila');
    P.lista.forEach(x => t.push(`${M.naziv(x.o)} ${x.z ? 'na ' + G.nazivZida(x.z, 'na') : 'bez zida'}`)); if (m.elements && m.elements.length) t.push(`elemenata u prostoru: ${m.elements.length}`); return t.join('. ');
  }
  NA.sazetak = { POSTA, NAPOMENA, KONTAKT, POCETNE, NEPOZNATE, IZVORI, ime, dijeloviSobe, stilOtvora, bojaOtvora, izvor, porijeklo, jeDom, kakoDom, imeSobe, imenaSoba, nazivDoma, kupac, zbir, mnozina, brojEl, redSobe, kratko, tekstDoma, mailtoDoma, tip, oblik, mjere, sjever, otvorRed, poZidovima, ideje, elementi, izgled, redIzgleda, imeRada, tekst, predmet, mailto, opisCrteza };
})(typeof window !== 'undefined' ? window : globalThis);
