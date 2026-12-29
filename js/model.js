/* Model planera: jedan zapis iz kojeg nastaju tlocrt, 3D prikaz, sažetak i štampa. */
(function (root) {
  'use strict';
  const NA = root.NA = root.NA || {}, G = NA.geo;
  const VERZIJA = 1, KLJUC = 'novaambienta-nacrt', KLJUC_DOM = 'novaambienta-dom';
  const TIPOVI = { kuhinja: 'Kuhinja', dnevni: 'Dnevni boravak', spavaca: 'Spavaća soba', djecija: 'Dječija soba', kupatilo: 'Kupatilo', hodnik: 'Hodnik', garderoba: 'Garderoba', radna: 'Radna soba', druga: 'Druga soba', kancelarija: 'Kancelarija', ugostiteljstvo: 'Kafić ili restoran', hotel: 'Hotelska soba', apoteka: 'Apoteka', optika: 'Optika', zlatara: 'Zlatara', banka: 'Banka', salon: 'Frizerski ili beauty salon', prodavnica: 'Prodavnica' };
  const GRUPE_TIPOVA = { dom: ['kuhinja', 'dnevni', 'spavaca', 'djecija', 'kupatilo', 'hodnik', 'garderoba', 'radna', 'druga'], posao: ['kancelarija', 'ugostiteljstvo', 'hotel', 'apoteka', 'optika', 'zlatara', 'banka', 'salon', 'prodavnica'] };
  const VRSTE = { window: 'Prozor', door: 'Vrata', passage: 'Prolaz' };
  const RASPOREDI = { jedan: 'Jedan zid', L: 'L raspored', U: 'U raspored', paralelno: 'Dva paralelna zida', neznam: 'Ne znam još' };
  const CILJEVI = {
    kuhinja: ['Trpezarijski sto', 'Više radne površine', 'Visoki elementi do plafona', 'Ugradbeni aparati'],
    dnevni: ['TV zona', 'Police', 'Odlaganje', 'Mjesto za sjedenje'],
    spavaca: ['Krevet', 'Ugradbeni plakar', 'Toaletni sto'],
    djecija: ['Krevet', 'Radni kutak', 'Prostor za igru', 'Ormar'],
    druga: ['Ugradbeni plakar', 'Police', 'Radni sto', 'Kupatilski namještaj'],
    kupatilo: ['Kupatilski namještaj', 'Tuš kabina', 'Kada', 'Mjesto za veš mašinu'],
    hodnik: ['Ugradbeni plakar', 'Cipelarnik', 'Mjesto za jakne', 'Ogledalo'],
    garderoba: ['Ugradbeni plakar', 'Otvorene police', 'Ladice', 'Ogledalo'],
    radna: ['Radni sto', 'Police', 'Ormar za dokumente', 'Mjesto za sjedenje'],
    kancelarija: ['Radni sto', 'Sto za sastanke', 'Ormar za dokumente', 'Recepcija'],
    ugostiteljstvo: ['Šank', 'Stolovi i stolice', 'Police za piće', 'Radna kuhinja'],
    hotel: ['Krevet', 'Ugradbeni plakar', 'Radni sto', 'TV zona'],
    apoteka: ['Pult', 'Police', 'Ormari s ladicama', 'Mjesto za razgovor'],
    optika: ['Pult', 'Izložbene police', 'Ogledalo', 'Prostor za pregled'],
    zlatara: ['Pult', 'Staklene vitrine', 'Ormari s ladicama', 'Mjesto za sjedenje'],
    banka: ['Šalteri', 'Sto za razgovor', 'Ormar za dokumente', 'Mjesto za čekanje'],
    salon: ['Radna mjesta s ogledalom', 'Recepcija', 'Mjesto za čekanje', 'Police'],
    prodavnica: ['Pult', 'Police', 'Izlog', 'Skladište']
  };
  /* Vrste otvora s uobičajenim mjerama. Mjere su samo početak i uvijek se mogu prepraviti. */
  const OTVORI = {
    window: {
      jednokrilni: { n: 'Jednokrilni', w: 800, h: 1200, sill: 900 }, dvokrilni: { n: 'Dvokrilni', w: 1400, h: 1400, sill: 900 }, trokrilni: { n: 'Trokrilni', w: 2100, h: 1400, sill: 900 },
      fiksni: { n: 'Fiksni, ne otvara se', w: 1200, h: 1400, sill: 900 }, klizni: { n: 'Klizni', w: 2000, h: 1400, sill: 900 }, krovni: { n: 'Krovni', w: 780, h: 1180, sill: 1100 }
    },
    door: {
      puna: { n: 'Sobna, puna', w: 800, h: 2050, sill: 0 }, staklo: { n: 'Sobna, sa staklom', w: 800, h: 2050, sill: 0 }, dvokrilna: { n: 'Dvokrilna', w: 1400, h: 2050, sill: 0 },
      klizna: { n: 'Klizna', w: 900, h: 2050, sill: 0 }, balkonska: { n: 'Balkonska', w: 900, h: 2200, sill: 0 }, ulazna: { n: 'Ulazna', w: 1000, h: 2100, sill: 0 }
    },
    passage: { otvor: { n: 'Ravan otvor', w: 1000, h: 2100, sill: 0 }, luk: { n: 'Otvor s lukom', w: 1200, h: 2200, sill: 0 } }
  };
  const BOJE_OTVORA = {
    bijela: { n: 'Bijela', b: '#f4f2ec', drvo: false }, krem: { n: 'Krem', b: '#e6dac2', drvo: false }, siva: { n: 'Siva', b: '#9a9a96', drvo: false }, antracit: { n: 'Antracit', b: '#3b4045', drvo: false },
    crna: { n: 'Crna', b: '#222120', drvo: false }, hrast: { n: 'Hrast', b: '#c08a4e', drvo: true }, orah: { n: 'Orah', b: '#6f4a30', drvo: true }, smedja: { n: 'Smeđa', b: '#5a3b2a', drvo: false }
  };
  const STIL0 = { window: 'dvokrilni', door: 'puna', passage: 'otvor' };
  /* stil starog zapisa koji ga nema, prema širini */
  const stilPrema = o => o.type === 'window' ? (o.widthMm == null ? 'dvokrilni' : o.widthMm < 1000 ? 'jednokrilni' : o.widthMm < 1800 ? 'dvokrilni' : 'trokrilni') : o.type === 'door' ? (o.sliding ? 'klizna' : o.widthMm >= 1200 ? 'dvokrilna' : 'puna') : 'otvor';
  const PRIORITETI = ['Više odlaganja', 'Uklopiti postojeći namještaj', 'Lakše čišćenje', 'Očuvati slobodan prolaz'];
  const STILOVI = { drvo: 'Toplo drvo', svijetlo: 'Svijetle mat fronte', tamno: 'Tamni tonovi', biram: 'Još biram' };
  const USLUGE = ['Izlazak na mjerenje', 'Savjet o materijalima', 'Montaža', 'Razgovor o usluzi „Ključ u ruke“'];
  const NAMJENE = ['Garderoba ili plakar', 'Kupatilo', 'Hodnik', 'Radna soba', 'Drugo'];
  const KVALITET = { measured: 'Izmjereno', approx: 'Okvirna mjera', unknown: 'Nije izmjereno', pocetna: 'Početne mjere, još nisu vaše' };

  const kopija = x => JSON.parse(JSON.stringify(x));
  let br = 0;
  const noviId = p => p + '-' + Date.now().toString(36) + (br++).toString(36);

  function prazan() {
    return {
      schemaVersion: VERZIJA, sample: false, naziv: '', projectType: null, purpose: '',
      room: { shape: 'rect', widthMm: null, depthMm: null, notchCorner: 'tr', notchWidthMm: null, notchDepthMm: null, heightMm: null, quality: 'measured', helpMeasuring: false, northDeg: null, description: '', dijelovi: null },
      openings: [], adjacencies: [],
      layoutPreferences: { kitchenLayout: null, island: false, islandWidthMm: null, islandDepthMm: null, walls: [], goals: [], priorities: [], style: null, placementNote: '' },
      elements: [], finish: {}, finishFrom: {}, modelId: null, modelLayout: null, spojeno: null,
      referenceIds: [], referenceNotes: {}, servicePreferences: [],
      brief: { city: '', timing: '', note: '', installations: '' }, step: 1, updatedAt: null
    };
  }
  /* veza = isti otvor viđen iz susjedne prostorije ima isti ključ, odraz = ovo je ta druga strana */
  function otvor(type, x) {
    const o = Object.assign({ id: noviId('o'), type, n: 1, wallId: null, formerWall: '', offsetMm: null, widthMm: null, heightMm: null, sillMm: null, hinge: null, swing: null, sliding: false, stil: null, boja: 'bijela', veza: null, odraz: false, positionNote: '', note: '', siteCheck: false }, x);
    if (!OTVORI[type][o.stil]) o.stil = type === 'door' && o.sliding ? 'klizna' : STIL0[type]; if (type === 'door') o.sliding = o.stil === 'klizna'; else o.sliding = false; return o;
  }
  /* Izbor vrste. Mjere koje su ostale na uobičajenim za staru vrstu prelaze na uobičajene za novu, a upisane ostaju. */
  function postaviStil(o, stil) {
    const n = OTVORI[o.type][stil], s = OTVORI[o.type][o.stil]; if (!n) return o;
    for (const [k, v] of [['widthMm', 'w'], ['heightMm', 'h'], ['sillMm', 'sill']]) { if (k === 'sillMm' && o.type !== 'window') continue; if (o[k] == null || (s && o[k] === s[v])) o[k] = n[v]; }
    o.stil = stil; o.sliding = o.type === 'door' && stil === 'klizna'; return o;
  }
  /* stara prekidač „klizna“ i nova vrsta uvijek govore isto; pobjeđuje ono što je upravo promijenjeno */
  function uskladiStil(o, prije) { if (!OTVORI[o.type][o.stil]) o.stil = stilPrema(o); if (o.type !== 'door' || o.sliding === (o.stil === 'klizna')) return; if (prije && prije.sliding === o.sliding) o.sliding = o.stil === 'klizna'; else o.stil = o.sliding ? 'klizna' : 'puna'; }
  function primjer() {
    const m = prazan(); m.sample = true; m.projectType = 'kuhinja';
    Object.assign(m.room, { widthMm: 4200, depthMm: 3100, heightMm: 2600 });
    m.openings = [
      otvor('window', { id: 'p1', wallId: 'w-top', offsetMm: 1100, widthMm: 1400, sillMm: 950, heightMm: 1200 }),
      otvor('door', { id: 'p2', wallId: 'w-right', offsetMm: 1800, widthMm: 900, heightMm: 2050, hinge: 'end', swing: 'in' }),
      otvor('passage', { id: 'p3', wallId: 'w-bottom', offsetMm: 650, widthMm: 1100, heightMm: 2100 })];
    m.adjacencies = [{ id: 'a1', wallId: null, openingId: 'p2', label: 'Hodnik' }, { id: 'a2', wallId: null, openingId: 'p3', label: 'Trpezarija' }, { id: 'a3', wallId: 'w-left', openingId: null, label: 'Vanjski zid' }];
    Object.assign(m.layoutPreferences, { kitchenLayout: 'L', walls: ['w-top', 'w-left'], goals: ['Trpezarijski sto'], style: 'drvo' });
    return m;
  }

  /* Čitanje zapisa: preuzimaju se samo poznata polja ispravnog tipa. */
  const mm = v => Number.isFinite(v) && v >= 0 && v <= 30000 ? Math.round(v) : null;
  const txt = (v, n) => typeof v === 'string' ? v.slice(0, n || 600) : '';
  const iz = (v, l, d) => l.includes(v) ? v : d;
  function ucitaj(x) {
    if (!x || typeof x !== 'object' || Array.isArray(x)) throw Error('zapis');
    const m = prazan(), r = x.room || {}, l = x.layoutPreferences || {}, b = x.brief || {}, niz = v => Array.isArray(v) ? v : [];
    m.naziv = txt(x.naziv, 60); m.projectType = iz(x.projectType, Object.keys(TIPOVI), null); m.purpose = txt(x.purpose, 80);
    Object.assign(m.room, {
      shape: iz(r.shape, ['rect', 'L'], 'rect'), widthMm: mm(r.widthMm), depthMm: mm(r.depthMm), notchCorner: iz(r.notchCorner, ['tl', 'tr', 'br', 'bl'], 'tr'),
      notchWidthMm: mm(r.notchWidthMm), notchDepthMm: mm(r.notchDepthMm), heightMm: mm(r.heightMm), quality: iz(r.quality, Object.keys(KVALITET), 'measured'),
      helpMeasuring: r.helpMeasuring === true, northDeg: Number.isFinite(r.northDeg) ? ((r.northDeg % 360) + 360) % 360 : null, description: txt(r.description)
    });
    if (r.shape === 'spoj') citajDijelove(m, x, r, niz);
    const zid = v => G.STRANE[v] && G.imaZid(v, m.room) ? v : null, id = new Set();
    m.openings = niz(x.openings).slice(0, 120).filter(o => o && VRSTE[o.type]).map((o, i) => {
      let k = txt(o.id, 60) || 'o' + i; if (id.has(k)) k += '-' + i; id.add(k);
      return otvor(o.type, { id: k, n: Number.isInteger(o.n) && o.n > 0 ? o.n : 1, wallId: zid(o.wallId), formerWall: txt(o.formerWall, 40), offsetMm: mm(o.offsetMm), widthMm: mm(o.widthMm), heightMm: mm(o.heightMm), sillMm: mm(o.sillMm), hinge: iz(o.hinge, ['start', 'end'], null), swing: iz(o.swing, ['in', 'out'], null), sliding: o.sliding === true, stil: OTVORI[o.type][o.stil] ? o.stil : stilPrema({ type: o.type, sliding: o.sliding === true, widthMm: mm(o.widthMm) }), boja: BOJE_OTVORA[o.boja] ? o.boja : 'bijela', veza: txt(o.veza, 60) || null, odraz: !!o.veza && o.odraz === true, positionNote: txt(o.positionNote, 200), note: txt(o.note, 300), siteCheck: o.siteCheck === true });
    });
    m.adjacencies = niz(x.adjacencies).slice(0, 160).filter(a => a && txt(a.label).trim()).map((a, i) => ({ id: txt(a.id, 60) || 'a' + i, wallId: zid(a.wallId), openingId: id.has(a.openingId) ? a.openingId : null, label: txt(a.label, 60), formerWall: txt(a.formerWall, 40), ...(a.auto === true ? { auto: true } : {}) })).filter(a => a.openingId || a.wallId || a.formerWall);
    Object.assign(m.layoutPreferences, {
      kitchenLayout: iz(l.kitchenLayout, Object.keys(RASPOREDI), null), island: l.island === true, islandWidthMm: mm(l.islandWidthMm), islandDepthMm: mm(l.islandDepthMm),
      walls: niz(l.walls).filter(zid), goals: niz(l.goals).filter(g => Object.values(CILJEVI).some(c => c.includes(g))), priorities: niz(l.priorities).filter(p => PRIORITETI.includes(p)), style: iz(l.style, Object.keys(STILOVI), null), placementNote: txt(l.placementNote)
    });
    citajSlaganje(m, x, zid, niz);
    const poznat = NA.podaci ? NA.podaci.radovi : null;
    m.referenceIds = [...new Set(niz(x.referenceIds).filter(q => typeof q === 'string' && (!poznat || poznat.some(p => p.id === q))))].slice(0, 3);
    m.referenceIds.forEach(q => { const t = txt((x.referenceNotes || {})[q], 200); if (t) m.referenceNotes[q] = t; });
    m.servicePreferences = niz(x.servicePreferences).filter(s => USLUGE.includes(s));
    m.brief = { city: txt(b.city, 80), timing: txt(b.timing, 80), note: txt(b.note, 1000), installations: txt(b.installations, 400) };
    m.step = [1, 2, 3, 4, 5].includes(x.step) ? x.step : 1; m.updatedAt = txt(x.updatedAt, 40) || null;
    return m;
  }

  /* spojena prostorija: dijelovi i ono što treba da se kasnije razdvoji */
  function citajDijelove(m, x, r, niz) {
    const ids = new Set(), l = niz(r.dijelovi).slice(0, 40).filter(p => p && [p.x, p.y, p.w, p.d].every(Number.isFinite)).map((p, i) => { let k = /^d\w{1,20}$/.test(p.id) ? p.id : 'd' + (i + 1); while (ids.has(k)) k += 'x'; ids.add(k); return { id: k, tip: iz(p.tip, Object.keys(TIPOVI), 'druga'), naziv: txt(p.naziv, 60), x: Math.round(p.x), y: Math.round(p.y), w: Math.round(p.w), d: Math.round(p.d), soba: txt(p.soba, 40) }; });
    if (G.greskaSpoja(l)) return; const X = Math.min(...l.map(p => p.x)), Y = Math.min(...l.map(p => p.y)); l.forEach(p => { p.x -= X; p.y -= Y; });
    Object.assign(m.room, { shape: 'spoj', dijelovi: l, widthMm: Math.max(...l.map(p => p.x + p.w)), depthMm: Math.max(...l.map(p => p.y + p.d)) });
    const s = niz(x.spojeno).slice(0, 40).filter(q => q && q.m && l.some(p => p.soba === q.id)).map(q => ({ id: txt(q.id, 40), glavna: q.glavna === true, m: Object.assign(ucitaj(q.m), { spojeno: null }) })); m.spojeno = s.length ? s : null;
  }

  /* elementi i izgled: samo poznati iz kataloga, mjere u razumnim granicama */
  function citajSlaganje(m, x, zid, niz) {
    const K = NA.katalog; if (!K) return; const id = new Set(), br = (v, a, b, d) => Number.isFinite(v) ? Math.round(Math.max(a, Math.min(b, v))) : d;
    const pol = v => Number.isFinite(v) ? Math.round(Math.max(0, Math.min(30000, v)) * 2) / 2 : 0, sloboda = q => q.zid == null && q.x > 0 && q.y > 0 && K.E[q.kat].gdje !== 'gore'; /* poslije spajanja element može stajati i bez zida */
    m.elements = niz(x.elements).slice(0, m.room.shape === 'spoj' ? 400 : 120).filter(q => q && K.E[q.kat] && (K.E[q.kat].gdje === 'pod' || zid(q.zid) || sloboda(q))).map((q, i) => {
      const e = K.E[q.kat]; let k = txt(q.id, 40).replace('/', '') || 'k' + i; if (id.has(k)) k += '-' + i; id.add(k);
      return { id: k, kat: q.kat, zid: e.gdje === 'pod' ? null : zid(q.zid), s: br(q.s, 0, 30000, 0), x: pol(q.x), y: pol(q.y), rot: br(q.rot, 0, 3, 0), w: br(q.w, 100, 6000, e.w0), d: br(q.d, 20, 3000, e.d), h: br(q.h, 10, 4000, e.h), z0: br(q.z0, 0, 3000, e.z0), front: K.FRONTE[q.front] ? q.front : null, tkan: K.TKANINE[q.tkan] ? q.tkan : null, st: Number.isInteger(q.st) ? br(q.st, 0, 12, 0) : null, iz: K.MODELI[q.iz] ? q.iz : null, izvor: iz(q.izvor, ['na', 'imam', 'posebno'], null) };
    });
    const f = x.finish || {}, o = x.finishFrom || {}; for (const k in K.BIRAJ) { if (Object.prototype.hasOwnProperty.call(K.BIRAJ[k], f[k])) m.finish[k] = f[k]; if (K.MODELI[o[k]]) m.finishFrom[k] = o[k]; }
    m.modelId = K.MODELI[x.modelId] ? x.modelId : null; m.modelLayout = iz(x.modelLayout, Object.keys(RASPOREDI), null);
  }

  const naziv = o => `${VRSTE[o.type]} ${o.n}`;
  const susjed = (m, o) => { const a = m.adjacencies.find(a => a.openingId === o.id); return a ? a.label : ''; };
  const susjedZida = (m, id) => m.adjacencies.find(a => a.wallId === id && !a.openingId);

  /* Provjera svih otvora. Uneseni podatak se nikad ne mijenja. */
  function provjeri(m) {
    const k = G.kontura(m.room), H = m.room.heightMm, po = {};
    for (const o of m.openings) {
      const z = k.zidovi.find(z => z.id === o.wallId) || null, p = [], rod = o.type === 'window' ? 'Ovaj prozor' : o.type === 'door' ? 'Ova vrata' : 'Ovaj prolaz', prel = o.type === 'door' ? 'prelaze' : 'prelazi';
      const L = z ? z.duzina : null; let st = 'precizno';
      if (!z) { st = 'bezzida'; p.push({ v: 'upozorenje', polje: 'wallId', t: `${naziv(o)}: oblik prostora je promijenjen${o.formerWall ? ` (ranije ${o.formerWall})` : ''}. Izaberite na kojem je zidu sada.` }); }
      else {
        if (o.offsetMm == null || o.widthMm == null) { st = 'nepoznato'; p.push({ v: 'napomena', polje: o.offsetMm == null ? 'offsetMm' : 'widthMm', t: `${naziv(o)} ${o.type === 'door' ? 'su upisana' : 'je upisan'} uz ${G.nazivZida(z, 'uz')}. Položaj ćemo provjeriti pri mjerenju.` }); }
        if (o.widthMm != null && L != null && (o.offsetMm || 0) + o.widthMm > L) {
          st = 'provjera'; const vise = (o.offsetMm || 0) + o.widthMm - L;
          p.push({ v: 'greska', polje: 'offsetMm', t: `${rod} ${prel} kraj zida za ${G.cm(vise)} cm. Provjerite širinu ili odmak.`, d: o.offsetMm != null ? `Počinje na ${G.cm(o.offsetMm)} cm i širina je ${G.cm(o.widthMm)} cm, a ${G.nazivZida(z, 'uz')} ima ${G.cm(L)} cm.` : '' });
        } else if (o.offsetMm != null && L != null && o.offsetMm >= L) { st = 'provjera'; p.push({ v: 'greska', polje: 'offsetMm', t: `Odmak od ${G.cm(o.offsetMm)} cm je izvan ${G.nazivZida(z, 'od')} koji ima ${G.cm(L)} cm.` }); }
        if (st === 'precizno' && !k.uMjerilu) st = 'nepoznato';
      }
      const vis = o.type === 'window' ? (o.sillMm != null && o.heightMm != null ? o.sillMm + o.heightMm : null) : o.heightMm;
      if (H != null && vis != null && vis > H) { if (st === 'precizno') st = 'provjera'; p.push({ v: 'greska', polje: 'heightMm', t: `${o.type === 'window' ? 'Donja ivica i visina prozora zajedno daju' : 'Visina je'} ${G.cm(vis)} cm, a plafon je na ${G.cm(H)} cm.` }); }
      if (o.type === 'door' && !o.sliding && (!o.hinge || !o.swing)) p.push({ v: 'napomena', polje: 'hinge', t: 'Smjer za provjeru.' });
      if (o.siteCheck) p.push({ v: 'napomena', t: 'Označeno za provjeru na mjerenju.' });
      po[o.id] = { o, z, status: st, poruke: p };
    }
    const vert = o => o.type === 'window' ? (o.sillMm != null && o.heightMm != null ? [o.sillMm, o.sillMm + o.heightMm] : null) : (o.heightMm != null ? [0, o.heightMm] : null);
    for (let i = 0; i < m.openings.length; i++) for (let j = i + 1; j < m.openings.length; j++) {
      const a = m.openings[i], b = m.openings[j];
      if (!a.wallId || a.wallId !== b.wallId || [a.offsetMm, a.widthMm, b.offsetMm, b.widthMm].some(v => v == null)) continue;
      const od = Math.max(a.offsetMm, b.offsetMm), doo = Math.min(a.offsetMm + a.widthMm, b.offsetMm + b.widthMm), x = doo - od;
      if (x > 0) {
        const va = vert(a), vb = vert(b), iznad = va && vb && (va[1] <= vb[0] || vb[1] <= va[0]);
        for (const [q, w] of [[a, b], [b, a]]) {
          if (iznad) po[q.id].poruke.push({ v: 'napomena', polje: 'offsetMm', t: `${naziv(w)} je na istom dijelu zida, ali na drugoj visini.` });
          else { if (po[q.id].status === 'precizno') po[q.id].status = 'provjera'; po[q.id].poruke.push({ v: 'upozorenje', polje: 'offsetMm', t: `Preklapa se sa stavkom ${naziv(w)} na ${G.cm(x)} cm (od ${G.cm(od)} do ${G.cm(doo)} cm).` }); }
        }
      } else if (x === 0) for (const [q, w] of [[a, b], [b, a]]) po[q.id].poruke.push({ v: 'napomena', polje: 'offsetMm', t: `Dodiruje se sa stavkom ${naziv(w)}. Provjerite da li između ima mjesta za okvir.` });
    }
    return { kontura: k, otvori: po, lista: m.openings.map(o => po[o.id]), zaProvjeru: Object.values(po).filter(x => x.status === 'provjera' || x.status === 'bezzida').length };
  }

  /* ---------- Izmjene. Svaka mijenja proslijeđeni model. ---------- */
  function dodajOtvor(m, type, wallId, x) {
    const n = Math.max(0, ...m.openings.filter(o => o.type === type).map(o => o.n)) + 1, o = otvor(type, Object.assign({ wallId, n }, x));
    m.openings.push(o); return o;
  }
  function ukloniOtvor(m, id) { m.openings = m.openings.filter(o => o.id !== id); m.adjacencies = m.adjacencies.filter(a => a.openingId !== id); }
  function postaviSusjeda(m, cilj, label) {
    const t = String(label || '').trim().slice(0, 60), isti = a => cilj.openingId ? a.openingId === cilj.openingId : a.wallId === cilj.wallId && !a.openingId, st = m.adjacencies.find(isti);
    if (!t) { m.adjacencies = m.adjacencies.filter(a => !isti(a)); return; }
    if (st) { st.label = t; delete st.auto; } else m.adjacencies.push({ id: noviId('a'), wallId: cilj.openingId ? null : cilj.wallId, openingId: cilj.openingId || null, label: t, formerWall: '' });
  }
  /* Promjena oblika ili ugla izreza. Vraća nazive stavki koje traže novi zid. */
  function promijeniOblik(m, x) {
    const st = kopija(m.room), stari = G.kontura(st).zidovi, bez = []; Object.assign(m.room, x);
    if (st.shape === 'spoj' && m.room.shape !== 'spoj') { const k = G.kontura(st); m.room.dijelovi = null; m.spojeno = null; for (const q of m.elements) if (q.zid) { const z = k.zidovi.find(w => w.id === q.zid); q.zid = z ? { t: 'w-top', r: 'w-right', b: 'w-bottom', l: 'w-left' }[/-([trbl])(-|$)/.exec(z.id)[1]] : 'w-top'; } }
    const ime = id => { const z = stari.find(z => z.id === id); return z ? G.nazivZida(z, 'uz') : ''; };
    for (const o of m.openings) if (o.wallId && (!G.imaZid(o.wallId, m.room) || !G.zadrzavaPocetak(o.wallId, st, m.room))) { o.formerWall = ime(o.wallId); o.wallId = null; bez.push(naziv(o)); }
    for (const a of m.adjacencies) if (a.wallId && !a.openingId && (!G.imaZid(a.wallId, m.room) || (/notch/.test(a.wallId) && !G.zadrzavaPocetak(a.wallId, st, m.room)))) { a.formerWall = ime(a.wallId); a.wallId = null; bez.push(a.label); }
    m.layoutPreferences.walls = m.layoutPreferences.walls.filter(w => G.imaZid(w, m.room));
    if (NA.slaganje) NA.slaganje.poslijeOblika(m);
    return bez;
  }
  function premjesti(m, id, wallId) { const o = m.openings.find(o => o.id === id); if (o) { o.wallId = wallId; o.formerWall = ''; } }
  /* Pripada li element prostoriji. Dok katalog ne poznaje novi tip, vrijede elementi za „Druga soba“. */
  function pripada(e, tipovi) { const E = Object.values(NA.katalog.E); return tipovi.some(t => e.sobe.includes(t) || (e.sobe.includes('druga') && !E.some(q => q.sobe.includes(t)))); }
  function promijeniTip(m, tip) {
    const K = NA.katalog; m.projectType = tip; m.layoutPreferences.goals = m.layoutPreferences.goals.filter(g => (CILJEVI[tip] || []).includes(g)); if (tip !== 'druga') m.purpose = '';
    if (m.modelId && (!K || !K.MODELI[m.modelId] || K.MODELI[m.modelId].soba !== tip)) { m.modelId = null; m.modelLayout = null; m.finish = {}; m.finishFrom = {}; }
    if (K) { const t = [tip].concat(m.room.shape === 'spoj' ? m.room.dijelovi.map(p => p.tip) : []); m.elements = m.elements.filter(q => K.E[q.kat] && pripada(K.E[q.kat], t)); }
  }
  /* Mjera jednog dijela spojene prostorije: otvori i elementi ostaju uz svoj dio. */
  function mjeraDijela(m, id, osa, mm) {
    const st = m.room, r = G.mjeraDijela(st, id, osa, mm); if (!r.ok || r.room === st) return r;
    const po = (w, s) => { const a = G.izSidra(r.room, G.sidro(st, w, s)); return a || { wallId: G.imaZid(w, r.room) ? w : null, s }; };
    for (const o of m.openings) if (o.wallId) { const a = po(o.wallId, o.offsetMm || 0); if (!a.wallId) o.formerWall = 'zid spojene prostorije'; o.wallId = a.wallId; if (o.offsetMm != null) o.offsetMm = Math.round(a.s); }
    for (const a of m.adjacencies) if (a.wallId) a.wallId = po(a.wallId, 1).wallId; m.adjacencies = m.adjacencies.filter(a => a.wallId || a.openingId || a.formerWall);
    m.layoutPreferences.walls = [...new Set(m.layoutPreferences.walls.map(w => po(w, 1).wallId).filter(Boolean))];
    for (const q of m.elements) {
      if (q.zid) { const a = po(q.zid, q.s); if (a.wallId) { q.zid = a.wallId; q.s = Math.round(a.s); } continue; }
      const p = st.dijelovi.find(p => q.x >= p.x && q.x <= p.x + p.w && q.y >= p.y && q.y <= p.y + p.d), n = p && r.room.dijelovi.find(w => w.id === p.id); if (n) { q.x += n.x - p.x; q.y += n.y - p.y; } else { q.x -= r.pomak[0]; q.y -= r.pomak[1]; }
    }
    m.room = r.room; return r;
  }

  const imaSadrzaj = m => !!(m && (m.projectType || m.room.widthMm != null || m.room.depthMm != null || m.room.shape !== 'rect' || m.naziv || m.openings.length || m.adjacencies.length || m.referenceIds.length || m.elements.length || m.modelId || m.room.description || m.room.quality !== 'measured' || Object.values(m.brief).some(Boolean) || m.servicePreferences.length));
  const imaSkicu = m => !!(m && (m.room.widthMm != null || m.room.depthMm != null || m.openings.length || m.adjacencies.length || m.room.quality === 'unknown' || m.room.shape === 'L'));

  /* ---------- Spremnik: dom od jedne ili više prostorija, ogledni plan, historija cijelog doma, čuvanje ----------
     S.m i S.nacrt su uvijek aktivna prostorija, pa sve što radi s jednom sobom radi i dalje. */
  const prazanBrief = () => ({ ime: '', telefon: '', city: '', timing: '', note: '' });
  const novaSoba = (m, x, y) => ({ id: noviId('s'), x: x || 0, y: y || 0, m });
  function prazanDom(vrsta, m) { const s = novaSoba(m || prazan()); return { v: 1, naziv: '', vrsta: vrsta === 'posao' ? 'posao' : 'dom', sobe: [s], aktivna: s.id, brief: prazanBrief() }; }
  const aktivnaSoba = d => d.sobe.find(s => s.id === d.aktivna) || d.sobe[0];
  const imaSadrzajDoma = d => !!d && (d.sobe.length > 1 || !!d.naziv || imaSadrzaj(d.sobe[0].m) || Object.values(d.brief).some(Boolean));

  function Spremnik(skladiste) {
    const POLJA = ['projectType', 'naziv', 'room', 'openings', 'adjacencies', 'elements', 'finish', 'finishFrom', 'modelId', 'modelLayout', 'purpose', 'spojeno'], ZAJ = ['city', 'timing', 'note'];
    const GEO = m => { const g = { walls: m.layoutPreferences.walls }; POLJA.forEach(k => { g[k] = m[k]; }); return JSON.stringify(g); };
    const NEMA = 'Ovaj preglednik ne dozvoljava čuvanje nacrta. Možete nastaviti, a prije zatvaranja kopirajte upit.', slusa = [];
    let nacrt = prazanDom(), ogledni = null, nazad = { n: [], p: [] }, naprijed = { n: [], p: [] }, tajmer = 0, stanje = { vrsta: 'prazno', poruka: '' }, stariKljuc = false, zadnji = {};
    const D = () => ogledni || nacrt, kljuc = () => ogledni ? 'p' : 'n', akt = d => aktivnaSoba(d).m;
    /* snimak dijeli tekst s prethodnim kad se soba nije mijenjala, pa historija ostaje mala */
    const slika = (d, pr) => ({ a: d.aktivna, n: d.naziv, v: d.vrsta, s: d.sobe.map(q => { const g = GEO(q.m), st = pr && pr.s.find(w => w.id === q.id), isto = st && st.g === g; return { id: q.id, x: q.x, y: q.y, g: isto ? st.g : g, j: isto ? st.j : JSON.stringify(q.m) }; }) });
    const isto = (a, b) => a.n === b.n && a.v === b.v && a.s.length === b.s.length && a.s.every((q, i) => { const w = b.s[i]; return q.id === w.id && q.x === w.x && q.y === w.y && q.g === w.g; });
    function vrati(d, x) {
      d.naziv = x.n; d.vrsta = x.v;
      d.sobe = x.s.map(q => { let s = d.sobe.find(w => w.id === q.id); if (!s) s = { id: q.id, m: JSON.parse(q.j) }; else if (GEO(s.m) !== q.g) { const g = JSON.parse(q.g); POLJA.forEach(k => { s.m[k] = g[k]; }); s.m.layoutPreferences.walls = g.walls; } s.x = q.x; s.y = q.y; return s; });
      d.aktivna = d.sobe.some(s => s.id === x.a) ? x.a : d.sobe[0].id;
    }
    /* grad, vrijeme i napomena su isti za cijeli dom, bez obzira gdje su upisani */
    function uskladiBrief(d) { const m = akt(d); ZAJ.forEach(k => { const z = ogledni ? '' : zadnji[k] || '', v = m.brief[k] !== z && m.brief[k] !== d.brief[k] ? m.brief[k] : d.brief[k]; d.brief[k] = v; d.sobe.forEach(s => { s.m.brief[k] = v; }); if (!ogledni) zadnji[k] = v; }); }
    function promjena(f, opis, soba) {
      const d = D(), k = kljuc(), prije = slika(d), s = soba && d.sobe.find(q => q.id === soba), ks = s && G.kontura(s.m.room), st = s && { W: ks.W, D: ks.D, r: kopija(s.m.room), o: kopija(s.m.openings) }, r = f();
      if (s && d.sobe.includes(s)) {
        const m = s.m, R = m.room; m.openings.forEach(o => uskladiStil(o, st.o.find(q => q.id === o.id)));
        if (st.r.quality === 'pocetna' && R.quality === 'pocetna' && ['shape', 'widthMm', 'depthMm', 'notchWidthMm', 'notchDepthMm'].some(p => R[p] !== st.r[p])) R.quality = 'measured';
        if (R.northDeg !== st.r.northDeg) d.sobe.forEach(q => { q.m.room.northDeg = R.northDeg; });
        if (d.sobe.length > 1 && NA.dom) { const n = r && r.pomak; if (n) { s.x += n[0]; s.y += n[1]; } const kn = G.kontura(R); if (kn.W !== st.W || kn.D !== st.D) NA.dom.razmakni(d, s.id, st, n); }
      }
      if (NA.dom && d.sobe.length > 1) NA.dom.uskladi(d, s && d.sobe.includes(s) ? s.id : null); uskladiBrief(d);
      const sad = slika(d, prije); if (!isto(prije, sad)) { nazad[k].push(prije); if (nazad[k].length > 80) nazad[k].shift(); naprijed[k] = []; }
      S.zapisi(); S.javi({ izmjena: true, opis }); return r;
    }
    function dodaj(m, opis) {
      const d = D(), a = aktivnaSoba(d); m.brief = kopija(a.m.brief); m.step = a.m.step; const sj = d.sobe.map(s => s.m.room.northDeg).find(v => v != null); if (sj != null) m.room.northDeg = sj;
      return promjena(() => {
        const s = novaSoba(m); if (d.sobe.length === 1 && !imaSadrzaj(Object.assign({}, a.m, { brief: {} }))) { d.sobe = []; if (GRUPE_TIPOVA.posao.includes(m.projectType)) d.vrsta = 'posao'; }
        if (d.sobe.length) Object.assign(s, NA.dom.mjestoZa(d, s)); d.sobe.push(s); d.aktivna = s.id; return s.id;
      }, opis);
    }
    const S = {
      get dom() { return D(); }, get soba() { return aktivnaSoba(D()); },
      get m() { return akt(D()); }, get nacrt() { return akt(nacrt); }, get jePrimjer() { return !!ogledni; }, get stanje() { return stanje; },
      get mozeNazad() { return nazad[kljuc()].length > 0; }, get mozeNaprijed() { return naprijed[kljuc()].length > 0; },
      naPromjenu(f) { slusa.push(f); }, javi(sta) { slusa.forEach(f => f(sta || {})); },
      /* geometrija, otvori, elementi i raspored prostorija idu u historiju; ostalo se samo čuva */
      izmijeni(f, opis) { const s = aktivnaSoba(D()); return promjena(() => f(s.m), opis, s.id); },
      izmijeniDom(f, opis) { const d = D(); return promjena(() => f(d), opis); },
      izmijeniNacrt(f) { const m = akt(nacrt), r = f(m); m.updatedAt = new Date().toISOString(); S.spremiOdmah(); S.javi({ izmjena: !ogledni, nacrt: true }); return r; },
      korak(smjer) {
        const k = kljuc(), a = smjer < 0 ? nazad : naprijed, b = smjer < 0 ? naprijed : nazad; if (!a[k].length) return false;
        const d = D(); b[k].push(slika(d)); vrati(d, a[k].pop()); S.zapisi(); S.javi({ izmjena: true, historija: true }); return true;
      },

      /* ---------- prostorije ---------- */
      izaberiSobu(id) { const d = D(), s = d.sobe.find(q => q.id === id); if (!s) return false; if (d.aktivna !== id) { s.m.step = akt(d).step; d.aktivna = id; S.zapisi(); S.javi({ izmjena: true, soba: id }); } return true; },
      dodajSobu(tip, x) { x = x || {}; const m = NA.dom.slozenaSoba(tip, x); if (x.naziv) m.naziv = String(x.naziv).slice(0, 60); return dodaj(m, 'soba'); },
      kopirajSobu(id) { const s = D().sobe.find(q => q.id === id); return s ? dodaj(NA.dom.kopijaSobe(s.m), 'soba') : null; },
      ukloniSobu(id) { const d = D(); if (!d.sobe.some(q => q.id === id)) return false; S.izmijeniDom(q => { const i = q.sobe.findIndex(s => s.id === id), [st] = q.sobe.splice(i, 1); if (!q.sobe.length) q.sobe.push(novaSoba(prazan())); if (q.aktivna === id) { const n = q.sobe[Math.min(i, q.sobe.length - 1)]; n.m.step = st.m.step; q.aktivna = n.id; } }, 'soba'); return true; },
      pomjeriSobu(id, x, y) { const s = D().sobe.find(q => q.id === id); if (!s) return null; S.izmijeniDom(() => { s.x = Math.round(x); s.y = Math.round(y); if (NA.dom.sudari(D()).some(q => q.a === id || q.b === id)) Object.assign(s, NA.dom.hvataj(D(), id, s.x, s.y)); }, 'soba'); return { x: s.x, y: s.y }; },
      mjeraDijela(id, idDijela, osa, mm) { const d = D(), s = d.sobe.find(q => q.id === id); return s ? promjena(() => mjeraDijela(s.m, idDijela, osa, mm), 'mjera', id) : { ok: false, poruka: 'Te prostorije više nema.' }; },
      spoji(a, b) { return S.izmijeniDom(d => NA.dom.spoji(d, a, b), 'soba'); },
      razdvoji(id) { return S.izmijeniDom(d => NA.dom.razdvoji(d, id), 'soba'); },
      postaviSjever(deg) { const v = Number.isFinite(deg) ? ((Math.round(deg) % 360) + 360) % 360 : null; S.izmijeniDom(d => { d.sobe.forEach(s => { s.m.room.northDeg = v; }); }, 'sjever'); return v; },
      /* cijeli novi dom umjesto dosadašnjeg; „nazad“ vraća stari */
      otvoriDom(dom) {
        const n = NA.dom.ucitaj(dom); if (ogledni) { ogledni = null; } const prije = slika(nacrt), step = akt(nacrt).step, br = nacrt.brief; if (!Object.values(n.brief).some(Boolean)) n.brief = kopija(br);
        n.sobe.forEach(s => { ZAJ.forEach(k => { s.m.brief[k] = n.brief[k]; }); }); ZAJ.forEach(k => { zadnji[k] = n.brief[k]; }); if (!Number.isFinite(akt(n).step)) akt(n).step = step;
        const imao = imaSadrzajDoma(nacrt); nacrt = n; if (imao) { nazad.n.push(prije); if (nazad.n.length > 80) nazad.n.shift(); } naprijed.n = []; S.spremiOdmah(); S.javi({ izmjena: true, novi: true }); return n;
      },

      zapisi() { if (ogledni) return; akt(nacrt).updatedAt = new Date().toISOString(); clearTimeout(tajmer); tajmer = setTimeout(S.spremiOdmah, 350); },
      spremiOdmah() {
        clearTimeout(tajmer); if (!ogledni) uskladiBrief(nacrt); const ima = imaSadrzajDoma(nacrt);
        try {
          if (!skladiste) throw Error('nema');
          /* stari ključ se briše tek kad je sadržaj sigurno u novom, ili kad korisnik počne ispočetka */
          if (ima) { skladiste.setItem(KLJUC_DOM, JSON.stringify(nacrt)); if (stariKljuc) { skladiste.removeItem(KLJUC); stariKljuc = false; } } else { skladiste.removeItem(KLJUC_DOM); skladiste.removeItem(KLJUC); stariKljuc = false; }
          stanje = { vrsta: ima ? 'sacuvano' : 'prazno', poruka: ima ? 'Nacrt sačuvan na ovom uređaju' : '' };
        } catch (e) { stanje = { vrsta: 'greska', poruka: NEMA }; }
        S.javi({ cuvanje: true });
      },
      otvori() {
        let t = null, novo = true; try { if (!skladiste) throw 0; t = skladiste.getItem(KLJUC_DOM); if (!t) { t = skladiste.getItem(KLJUC); novo = false; } } catch (e) { stanje = { vrsta: 'greska', poruka: NEMA }; return 'nema'; }
        if (!t) return 'prazno';
        try {
          const x = JSON.parse(t), dobar = novo ? x && x.v === 1 && Array.isArray(x.sobe) && x.sobe.every(s => s && s.m && s.m.schemaVersion === VERZIJA) : x && x.schemaVersion === VERZIJA;
          if (novo) nacrt = NA.dom.ucitaj(x); else { const m = ucitaj(x); nacrt = prazanDom(GRUPE_TIPOVA.posao.includes(m.projectType) ? 'posao' : 'dom', m); ZAJ.forEach(k => { nacrt.brief[k] = m.brief[k]; }); stariKljuc = true; }
          ZAJ.forEach(k => { zadnji[k] = nacrt.brief[k]; }); stanje = { vrsta: 'sacuvano', poruka: 'Nacrt sačuvan na ovom uređaju' };
          if (!dobar) { stanje = { vrsta: 'migracija', poruka: 'Nacrt je iz druge verzije planera. Preuzeto je sve što je prepoznato, pa provjerite mjere.' }; return 'migracija'; }
          return imaSadrzajDoma(nacrt) ? 'nacrt' : 'prazno';
        } catch (e) { nacrt = prazanDom(); stanje = { vrsta: 'ostecen', poruka: 'Sačuvani nacrt nije moguće pročitati. Možete početi novi plan, a stari zapis kopirati.', sirovo: String(t).slice(0, 20000) }; return 'ostecen'; }
      },
      novi(tip) { ogledni = null; nacrt = prazanDom(GRUPE_TIPOVA.posao.includes(tip) ? 'posao' : 'dom'); if (tip) akt(nacrt).projectType = tip; zadnji = {}; nazad.n = []; naprijed.n = []; S.spremiOdmah(); S.javi({ izmjena: true, novi: true }); },
      otvoriPrimjer() { const m = primjer(); if (NA.slaganje) NA.slaganje.slozi(m, 'zelena-retro'); ogledni = prazanDom('dom', m); nazad.p = []; naprijed.p = []; S.javi({ izmjena: true, novi: true }); },
      zatvoriPrimjer() { ogledni = null; S.javi({ izmjena: true, novi: true }); }
    };
    return S;
  }

  NA.model = { VERZIJA, KLJUC, KLJUC_DOM, TIPOVI, GRUPE_TIPOVA, VRSTE, OTVORI, BOJE_OTVORA, RASPOREDI, CILJEVI, PRIORITETI, STILOVI, USLUGE, NAMJENE, KVALITET, prazan, prazanDom, novaSoba, noviId, primjer, ucitaj, kopija, naziv, susjed, susjedZida, provjeri, dodajOtvor, ukloniOtvor, postaviStil, uskladiStil, postaviSusjeda, promijeniOblik, premjesti, promijeniTip, mjeraDijela, imaSadrzaj, imaSadrzajDoma, imaSkicu, Spremnik };
})(typeof window !== 'undefined' ? window : globalThis);
