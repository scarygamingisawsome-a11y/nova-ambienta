/* Katalog: elementi i uređaji s uobičajenim mjerama, materijali očitani s fotografija radova i recept za svaki rad iz izloga.
   Sve mjere su u milimetrima. Nazivi materijala opisuju izgled, ne proizvođača. */
(function (root) {
  'use strict';
  const NA = root.NA = root.NA || {};

  /* ---------- izgled fronti: b boja, m materijal, v vrsta fronte ---------- */
  const FRONTE = {
    'siva': { n: 'Siva', b: '#8b8d88', m: 'mat', v: 'ravne', rad: 'siva-hrast' },
    'hrast-svijetli': { n: 'Svijetlo drvo', b: '#c9a06c', m: 'drvo', v: 'ravne', rad: 'siva-hrast' },
    'drvo-prirodno': { n: 'Prirodno drvo', b: '#bd8a52', m: 'drvo', v: 'ravne', rad: 'drvo' },
    'tamnosiva': { n: 'Tamnosiva', b: '#5a5654', m: 'mat', v: 'ravne', rad: 'tamna' },
    'bez-siva': { n: 'Sivobež', b: '#a89c8f', m: 'mat', v: 'ravne', rad: 'tamna' },
    'bez-okvir': { n: 'Bež s okvirom', b: '#cfc5b4', m: 'mat', v: 'okvir', rad: 'kamen' },
    'bijela': { n: 'Bijela glatka', b: '#f0efeb', m: 'mat', v: 'ravne', rad: 'bijela-l' },
    'bijela-okvir': { n: 'Bijela s okvirom', b: '#f1eee8', m: 'mat', v: 'okvir', rad: 'klasicna' },
    'zelena-okvir': { n: 'Zelena s okvirom', b: '#4f7d65', m: 'mat', v: 'okvir', rad: 'zelena-retro' },
    'crna': { n: 'Crna', b: '#262625', m: 'mat', v: 'ravne', rad: 'crna-drvo' },
    'drvo-toplo': { n: 'Toplo drvo', b: '#b67c3f', m: 'drvo', v: 'ravne', rad: 'hrast-mermer' },
    'tamnozelena-okvir': { n: 'Tamnozelena s okvirom', b: '#46604c', m: 'mat', v: 'okvir', rad: 'zelena-trpezarija' },
    'sivozelena': { n: 'Sivozelena', b: '#8ea39b', m: 'mat', v: 'ravne', rad: 'zelenkasta' },
    'siva-okvir': { n: 'Siva s okvirom', b: '#77767b', m: 'mat', v: 'okvir', rad: 'siva-zlatna' },
    'drvo-orah': { n: 'Drvo TV zida', b: '#b0743c', m: 'drvo', v: 'ravne', rad: 'dnevni-drvo' },
    'beton': { n: 'Izgled betona', b: '#8f887d', m: 'beton', v: 'ravne', rad: 'dnevni-drvo' },
    'tamno-drvo': { n: 'Tamno drvo', b: '#5b483c', m: 'drvo', v: 'ravne', rad: 'garderoba' },
    'svijetli-uzorak': { n: 'Svijetla s uzorkom', b: '#ddd8cd', m: 'mat', v: 'ravne', rad: 'plakar-staklo' },
    'letvice': { n: 'Drvene letvice', b: '#b57a3c', m: 'drvo', v: 'letvice', rad: 'kupatilo-letvice' },
    'roza': { n: 'Svijetloroza', b: '#e3bdb6', m: 'mat', v: 'ravne', rad: 'djecija-kreveti' },
    'orah': { n: 'Tamniji orah', b: '#7c5234', m: 'drvo', v: 'ravne', rad: 'taylor' },
    'smedja-okvir': { n: 'Pješčana s okvirom', b: '#9c8a6a', m: 'mat', v: 'okvir', rad: 'kancelarija-zelena' }
  };
  const PLOCE = {
    'svijetli-kamen': { n: 'Svijetli kamen', b: '#d6d1c8', m: 'mermer', rad: 'siva-hrast' },
    'mermer': { n: 'Bijela, mramorni izgled', b: '#efe9df', m: 'mermer', rad: 'kamen' },
    'crna-tanka': { n: 'Tanka crna', b: '#22211f', m: 'mat', deb: 14, rad: 'bijela-l' },
    'tamnosmedja': { n: 'Tamnosmeđa', b: '#3d2b25', m: 'drvo', rad: 'retro-otok' },
    'bijela': { n: 'Bijela', b: '#f2efe9', m: 'mat', rad: 'klasicna' },
    'drvena': { n: 'Drvena', b: '#b98a5a', m: 'drvo', rad: 'zelena-retro' },
    'tamni-kamen': { n: 'Tamni kamen', b: '#35383a', m: 'mermer', rad: 'crna-drvo' },
    'sivi-kamen': { n: 'Sivi kamen', b: '#aab2b4', m: 'mermer', rad: 'taylor' }
  };
  const OBLOGE = {
    'beton': { n: 'Izgled betona', b: '#b9b4aa', m: 'beton', rad: 'drvo' },
    'mermer': { n: 'Mramorni izgled', b: '#efe9df', m: 'mermer', rad: 'hrast-mermer' },
    'siva': { n: 'Siva glatka', b: '#cbc6bc', m: 'mat', rad: 'bijela-l' },
    'opeka': { n: 'Izgled opeke', b: '#a5583f', m: 'opeka', rad: 'retro-otok' },
    'bijela': { n: 'Bijela glatka', b: '#f0ede7', m: 'mat', rad: 'klasicna' },
    'plocice': { n: 'Reljefne pločice', b: '#d3c7b8', m: 'plocice', rad: 'zelena-retro' },
    'tamni-kamen': { n: 'Tamni kamen', b: '#444a4c', m: 'mermer', rad: 'crna-drvo' },
    'svijetlozelena': { n: 'Svijetla sivozelena', b: '#cdd6d1', m: 'mat', rad: 'zelenkasta' }
  };
  const RUCKE = {
    'bez': { n: 'Bez ručki', b: '#2a2826', v: 'bez', rad: 'bijela-l' },
    'crne': { n: 'Crne', b: '#1f1d1b', v: 'sipka', rad: 'zelenkasta' },
    'zlatne': { n: 'Zlatne', b: '#c39a56', v: 'sipka', rad: 'siva-zlatna' },
    'dugme': { n: 'Crno dugme', b: '#1f1d1b', v: 'dugme', rad: 'retro-otok' },
    'mesing': { n: 'Mesing', b: '#a98650', v: 'skoljka', rad: 'zelena-retro' }
  };
  const TKANINE = {
    'bordo': { n: 'Bordo', b: '#7a2e33', rad: 'siva-hrast' }, 'siva': { n: 'Siva', b: '#6e6e70', rad: 'tamna' }, 'krem': { n: 'Krem', b: '#d8cfc0', rad: 'zelena-trpezarija' },
    'roza': { n: 'Prašnjavo roza', b: '#b8707a', rad: 'siva-zlatna' }, 'zelena': { n: 'Tamnozelena', b: '#23463e', rad: 'klasicna' }, 'bijela': { n: 'Bijela', b: '#e9e5dd', rad: 'dnevni-svijetli' },
    'antracit': { n: 'Antracit', b: '#3f4247', rad: 'spavaca-topla' }, 'narandzasta': { n: 'Hrđa', b: '#a84a24', rad: 'biblioteka' }, 'smedja': { n: 'Smeđa', b: '#7d6656', rad: 'djecija-galerija' },
    'plava': { n: 'Plava', b: '#28406e', rad: 'swissotel' }, 'limun': { n: 'Žutozelena', b: '#99a236', rad: 'nlb' }, 'zuta': { n: 'Žuta', b: '#d0a128', rad: 'optika' }, 'crna': { n: 'Crna', b: '#29292b', rad: 'gema' }
  };
  const BIRAJ = { fd: FRONTE, fg: FRONTE, fv: FRONTE, pl: PLOCE, ob: OBLOGE, ru: RUCKE, tk: TKANINE };
  const DIJELOVI = {
    kuhinja: [['fd', 'Donje fronte'], ['fg', 'Gornje fronte'], ['fv', 'Visoki elementi'], ['pl', 'Radna ploča'], ['ob', 'Obloga zida'], ['ru', 'Ručke'], ['tk', 'Stolice']],
    soba: [['fd', 'Glavne fronte'], ['fg', 'Drugi ton'], ['tk', 'Tkanina'], ['ru', 'Ručke']],
    kupatilo: [['fd', 'Fronte'], ['pl', 'Ploča'], ['ru', 'Ručke']],
    posao: [['fd', 'Glavne fronte'], ['fg', 'Drugi ton'], ['pl', 'Ploče pultova'], ['tk', 'Tkanina'], ['ru', 'Ručke']]
  };
  const OSNOVA = {
    kuhinja: { fd: 'hrast-svijetli', fg: 'siva', fv: 'siva', pl: 'mermer', ob: 'mermer', ru: 'bez', tk: 'bordo' },
    soba: { fd: 'drvo-orah', fg: 'bijela', fv: 'bijela', pl: 'mermer', ob: 'mermer', ru: 'bez', tk: 'krem' }
  };

  /* ---------- elementi ----------
     gdje: zid = uz zid na podu, gore = na zidu iznad, pod = slobodno u prostoru
     w ponuđene širine, w0 početna, d dubina, h visina, z0 visina od poda, dio = koja fronta ga boji
     uredjaj = mjere su uobičajene za tu vrstu uređaja i mogu se prepraviti
     nabavka: 'na' pravi NovaAmbienta, 'posebno' se kupuje drugdje; aparat = šta se uz element kupuje posebno */
  const E = {}, D = (id, n, tip, gdje, grupa, sobe, w, w0, d, h, x) => { E[id] = Object.assign({ id, n, tip, gdje, grupa, sobe: sobe.split(' '), w, w0, d, h, z0: 0 }, x); };
  const K = 'kuhinja', R = [300, 400, 450, 500, 600, 800, 900];
  D('ladice', 'Element s ladicama', 'donji', 'zid', 'Donji', K, R, 600, 600, 900, { uloga: 'ladice', dio: 'fd' });
  D('vrata', 'Element s vratima', 'donji', 'zid', 'Donji', K, R, 600, 600, 900, { uloga: 'vrata', dio: 'fd' });
  D('sudoper', 'Sudoper', 'donji', 'zid', 'Donji', K, [500, 600, 800, 900], 600, 600, 900, { uloga: 'sudoper', dio: 'fd' });
  D('sudoper2', 'Sudoper s dva korita', 'donji', 'zid', 'Donji', K, [800, 900, 1000, 1200], 900, 600, 900, { uloga: 'sudoper', dio: 'fd', korita: 2 });
  D('sudopero', 'Sudoper s ocjeđivačem', 'donji', 'zid', 'Donji', K, [800, 900, 1000, 1200], 900, 600, 900, { uloga: 'sudoper', dio: 'fd', korita: 'o' });
  D('ugaoni', 'Ugaoni element', 'donji', 'zid', 'Donji', K, [900, 1000, 1100, 1200], 1000, 600, 900, { uloga: 'ugaoni', dio: 'fd' });
  D('otvoreni', 'Otvoreni element', 'donji', 'zid', 'Donji', K, [200, 300, 400], 300, 600, 900, { uloga: 'otvoreni', dio: 'fd' });
  D('gvrata', 'Viseći element', 'gornji', 'gore', 'Gornji', K, R, 600, 350, 800, { uloga: 'vrata', dio: 'fg', z0: 1450 });
  D('gvitrina', 'Viseća vitrina', 'gornji', 'gore', 'Gornji', K, [400, 450, 500, 600, 800, 900], 800, 350, 800, { uloga: 'vitrina', dio: 'fg', z0: 1450 });
  D('gpolice', 'Otvorene police', 'gornji', 'gore', 'Gornji', K + ' dnevni djecija druga', [600, 900, 1200, 1500, 1800], 1200, 250, 700, { uloga: 'police', dio: 'fd', z0: 1450 });
  D('gnisa', 'Drvena niša', 'gornji', 'gore', 'Gornji', K, [600, 800, 900, 1200], 900, 350, 400, { uloga: 'nisa', dio: 'fd', z0: 1450 });
  D('ostava', 'Visoka ostava', 'visoki', 'zid', 'Visoki', K, [300, 400, 450, 500, 600], 600, 600, 2250, { uloga: 'ostava', dio: 'fv' });
  D('visvitrina', 'Visoka vitrina', 'visoki', 'zid', 'Visoki', K, [400, 450, 500, 600, 800], 500, 600, 2250, { uloga: 'vitrina', dio: 'fv' });
  /* uređaji */
  D('ploca', 'Ploča i pećnica', 'donji', 'zid', 'Uređaji', K, [600, 800, 900], 600, 600, 900, { uloga: 'ploca', dio: 'fd', uredjaj: 1 });
  D('plocal', 'Ploča nad ladicama', 'donji', 'zid', 'Uređaji', K, [600, 800, 900], 800, 600, 900, { uloga: 'plocal', dio: 'fd', uredjaj: 1 });
  D('stubpec', 'Pećnica i mikrovalna u stubu', 'visoki', 'zid', 'Uređaji', K, [600], 600, 600, 2250, { uloga: 'pecnica', dio: 'fv', uredjaj: 1 });
  D('ugfriz', 'Ugradbeni frižider', 'visoki', 'zid', 'Uređaji', K, [600, 700, 900], 600, 600, 2250, { uloga: 'frizider', dio: 'fv', uredjaj: 1 });
  D('friz', 'Samostojeći frižider', 'hladnjak', 'zid', 'Uređaji', K, [550, 600, 700], 600, 660, 1860, { uredjaj: 1 });
  D('sbs', 'Dvokrilni frižider', 'hladnjak', 'zid', 'Uređaji', K, [835, 910], 910, 720, 1790, { uloga: 'dva', uredjaj: 1 });
  D('perilica', 'Mašina za suđe', 'donji', 'zid', 'Uređaji', K, [450, 600], 600, 600, 900, { uloga: 'perilica', dio: 'fd', uredjaj: 1 });
  D('sporet', 'Samostojeći šporet', 'sporet', 'zid', 'Uređaji', K, [500, 600], 600, 600, 850, { uredjaj: 1 });
  D('vino', 'Vinska vitrina', 'donji', 'zid', 'Uređaji', K, [300, 600], 300, 600, 900, { uloga: 'vino', dio: 'fd', uredjaj: 1 });
  D('napa', 'Kaminska napa', 'gornji', 'gore', 'Uređaji', K, [600, 900], 600, 500, 1000, { uloga: 'kamin', z0: 1600, uredjaj: 1 });
  D('ugnapa', 'Ugradbena napa', 'gornji', 'gore', 'Uređaji', K, [600, 800, 900], 600, 350, 800, { uloga: 'napa', dio: 'fg', z0: 1450, uredjaj: 1 });
  D('masina', 'Veš mašina', 'masina', 'zid', 'Uređaji', K + ' druga', [600], 600, 600, 850, { uredjaj: 1 });
  D('susilica', 'Mašina i sušilica u stubu', 'masina', 'zid', 'Uređaji', 'kuhinja druga', [600], 600, 620, 1720, { uloga: 'stub', uredjaj: 1 });
  /* kuhinja, slobodno */
  D('otok', 'Otok', 'otok', 'pod', 'Otok i sto', K, [1200, 1500, 1800, 2100, 2400], 1800, 900, 900, { uloga: 'ladice', dio: 'fd', rot: 1, max: 4000 });
  D('otokploca', 'Otok s pločom za kuhanje', 'otok', 'pod', 'Otok i sto', K, [1500, 1800, 2100, 2400], 1800, 900, 900, { uloga: 'ploca', dio: 'fd', rot: 1, max: 4000 });
  D('otoksudoper', 'Otok sa sudoperom', 'otok', 'pod', 'Otok i sto', K, [1500, 1800, 2100, 2400], 1800, 900, 900, { uloga: 'sudoper', dio: 'fd', rot: 1, max: 4000 });
  D('sank', 'Šank', 'sank', 'pod', 'Otok i sto', K, [1000, 1200, 1500, 1800], 1500, 500, 1050, { dio: 'fd', rot: 1, max: 4000 });
  D('barska', 'Barska stolica', 'barska', 'pod', 'Otok i sto', K, [420], 420, 420, 950, { rot: 1 });
  D('sto', 'Trpezarijski sto', 'sto', 'pod', 'Otok i sto', K + ' dnevni', [800, 1200, 1400, 1600, 1800, 2000], 1400, 800, 750, { rot: 1, stolice: 1, max: 3500 });
  D('oksto', 'Okrugli sto', 'oksto', 'pod', 'Otok i sto', K + ' dnevni', [800, 900, 1000, 1100, 1200], 1000, 1000, 750, { rot: 1, stolice: 1, kvadrat: 1 });
  D('stolica', 'Stolica', 'stolica', 'pod', 'Otok i sto', K + ' dnevni spavaca djecija druga', [460], 460, 480, 820, { rot: 1 });
  /* dnevni boravak */
  D('tvzid', 'TV zid s oblogom', 'tv', 'zid', 'TV i police', 'dnevni spavaca', [1400, 1800, 2400, 3000], 2400, 450, 450, { dio: 'fd', prati: 1, max: 5000 });
  D('tvkomoda', 'TV komoda', 'tvkomoda', 'zid', 'TV i police', 'dnevni spavaca djecija', [1200, 1500, 1800, 2400], 1800, 420, 500, { dio: 'fg', max: 4000 });
  D('regal', 'Polica za knjige', 'polica', 'zid', 'TV i police', 'dnevni spavaca djecija druga', [600, 800, 1200, 1600, 2000, 2400, 3000], 1600, 350, 2300, { dio: 'fg', max: 6000 });
  D('dvitrina', 'Vitrina', 'vitrina', 'zid', 'TV i police', 'dnevni', [450, 600, 900], 600, 400, 2000, { dio: 'fg' });
  D('komoda', 'Komoda', 'komoda', 'zid', 'TV i police', 'dnevni spavaca djecija druga', [800, 1200, 1600, 2000], 1200, 450, 850, { dio: 'fg' });
  D('sofa', 'Sofa', 'sofa', 'pod', 'Sjedenje', 'dnevni djecija druga', [1600, 2000, 2400], 2200, 950, 800, { rot: 1, uzid: 1 });
  D('ugaona', 'Ugaona garnitura', 'ugaona', 'pod', 'Sjedenje', 'dnevni', [2400, 2700, 3000], 2700, 1900, 800, { rot: 1, uzid: 1 });
  D('fotelja', 'Fotelja', 'fotelja', 'pod', 'Sjedenje', 'dnevni spavaca druga', [750, 850], 800, 850, 950, { rot: 1 });
  D('klub', 'Klub sto', 'klub', 'pod', 'Sjedenje', 'dnevni djecija', [700, 900, 1000, 1200], 1000, 600, 360, { rot: 1 });
  D('tepih', 'Tepih', 'tepih', 'pod', 'Ostalo', 'dnevni spavaca djecija', [1200, 1600, 2000, 2400, 3000], 2000, 1400, 15, { rot: 1, max: 5000 });
  D('lampa', 'Podna lampa', 'lampa', 'pod', 'Ostalo', 'dnevni spavaca djecija druga', [400], 400, 400, 1600, {});
  D('biljka', 'Biljka', 'biljka', 'pod', 'Ostalo', 'kuhinja dnevni spavaca djecija druga', [450], 450, 450, 1400, {});
  /* spavaća i dječija soba */
  D('krevet160', 'Bračni krevet 160', 'krevet', 'zid', 'Kreveti', 'spavaca', [1700], 1700, 2100, 1050, { uloga: '160' });
  D('krevet180', 'Bračni krevet 180', 'krevet', 'zid', 'Kreveti', 'spavaca', [1900], 1900, 2100, 1050, { uloga: '180' });
  D('krevet140', 'Krevet 140', 'krevet', 'zid', 'Kreveti', 'spavaca djecija', [1500], 1500, 2100, 1050, { uloga: '140' });
  D('djkrevet', 'Krevet 90 × 200', 'djkrevet', 'zid', 'Kreveti', 'djecija spavaca', [2060], 2060, 960, 700, { dio: 'fd' });
  D('sprat', 'Krevet na sprat', 'sprat', 'zid', 'Kreveti', 'djecija', [2060], 2060, 1000, 1700, { dio: 'fg' });
  D('galerija', 'Krevet na galeriji', 'galerija', 'zid', 'Kreveti', 'djecija', [2100, 2400], 2100, 1100, 2150, { dio: 'fd' });
  D('nocni', 'Noćni ormarić', 'nocni', 'zid', 'Kreveti', 'spavaca djecija', [400, 450, 500], 450, 400, 480, { dio: 'fd' });
  D('plakar', 'Plakar s krilima', 'plakar', 'zid', 'Plakari', 'spavaca djecija druga dnevni', [800, 1000, 1200, 1600, 2000, 2400, 3000], 1600, 600, 2350, { uloga: 'krila', dio: 'fd', max: 6000 });
  D('klizni', 'Plakar s kliznim vratima', 'plakar', 'zid', 'Plakari', 'spavaca djecija druga', [1600, 2000, 2400, 3000], 2000, 650, 2350, { uloga: 'klizni', dio: 'fg', max: 6000 });
  D('garderober', 'Otvorena garderoba', 'garderober', 'zid', 'Plakari', 'spavaca druga', [800, 1000, 1200, 1600, 2000, 2400], 1600, 580, 2350, { dio: 'fd', max: 6000 });
  D('toaletni', 'Toaletni sto', 'toaletni', 'zid', 'Rad i ljepota', 'spavaca', [800, 900, 1100, 1200], 1100, 450, 760, { dio: 'fg' });
  D('radni', 'Radni sto', 'radni', 'zid', 'Rad i ljepota', 'djecija spavaca druga dnevni', [1000, 1200, 1400, 1600, 2000], 1400, 600, 740, { dio: 'fd', max: 5000 });
  D('igra', 'Kutak za igru', 'tepih', 'pod', 'Ostalo', 'djecija', [1200, 1400, 1600, 1800], 1400, 1400, 15, { uloga: 'igra', rot: 1 });
  /* kupatilo i hodnik */
  D('umivaonik', 'Umivaonik s elementom', 'umivaonik', 'zid', 'Kupatilo', 'druga', [600, 800, 900, 1200], 900, 480, 860, { dio: 'fd' });
  D('kstub', 'Visoki element', 'kstub', 'zid', 'Kupatilo', 'druga', [300, 350, 400, 600], 400, 350, 1800, { dio: 'fd' });
  D('wc', 'WC školjka', 'wc', 'zid', 'Kupatilo', 'druga', [370], 370, 550, 1100, { uredjaj: 1 });
  D('kada', 'Kada', 'kada', 'zid', 'Kupatilo', 'druga', [1500, 1600, 1700, 1800], 1700, 750, 580, { uredjaj: 1 });
  D('tus', 'Tuš kabina', 'tus', 'zid', 'Kupatilo', 'druga', [800, 900, 1000, 1200], 900, 900, 2000, { uredjaj: 1 });
  D('cipelarnik', 'Cipelarnik', 'cipelarnik', 'zid', 'Hodnik', 'druga', [600, 800, 1000, 1200], 800, 300, 1000, { dio: 'fg' });
  D('vjesalica', 'Klupa s vješalicama', 'vjesalica', 'zid', 'Hodnik', 'druga', [800, 1000, 1200, 1500], 1000, 380, 1900, { dio: 'fd' });
  D('ogledalo', 'Ogledalo', 'ogledalo', 'gore', 'Hodnik', 'druga spavaca', [400, 500, 600, 800], 500, 40, 1500, { z0: 350 });

  /* ---------- kupatilo ---------- */
  const DK = 'druga kupatilo';
  D('nadumiv', 'Umivaonik na ploči', 'umivaonik', 'zid', 'Kupatilo', DK + ' hotel', [600, 800, 900, 1200, 1400], 900, 480, 860, { uloga: 'nad', dio: 'fd' });
  D('dupliumiv', 'Dupli umivaonik', 'umivaonik', 'zid', 'Kupatilo', DK, [1200, 1400, 1600, 1800], 1400, 480, 860, { uloga: 'dupli', dio: 'fd' });
  D('maliumiv', 'Mali umivaonik', 'umivaonik', 'zid', 'Kupatilo', DK + ' salon ugostiteljstvo', [400, 450, 500], 450, 320, 860, { uloga: 'mali', dio: 'fd' });
  D('ogorm', 'Ormarić s ogledalom', 'ogorm', 'gore', 'Kupatilo', DK, [500, 600, 800, 900, 1200], 800, 150, 700, { dio: 'fd', z0: 1250 });
  D('knisa', 'Osvijetljena niša', 'knisa', 'gore', 'Kupatilo', DK + ' hodnik', [300, 400, 500], 400, 180, 1000, { dio: 'fd', z0: 1050 });
  D('masormar', 'Ormar za veš mašinu', 'masormar', 'zid', 'Kupatilo', DK + ' hodnik', [650, 700, 1300], 650, 650, 2250, { dio: 'fd', aparat: 'Veš mašina' });
  D('bide', 'Bide', 'bide', 'zid', 'Sanitarije', DK, [370], 370, 550, 400, { uredjaj: 1 });
  D('kadasam', 'Samostojeća kada', 'kadasam', 'pod', 'Sanitarije', DK, [1500, 1600, 1700, 1800], 1700, 780, 600, { uredjaj: 1, rot: 1, uzid: 1 });
  D('tusstaklo', 'Tuš sa staklom', 'tus', 'zid', 'Sanitarije', DK, [900, 1000, 1200, 1400], 1200, 900, 2000, { uloga: 'staklo', uredjaj: 1 });
  D('susac', 'Sušač peškira', 'susac', 'gore', 'Sanitarije', DK, [400, 500, 600], 500, 80, 1200, { z0: 600, uredjaj: 1 });
  D('bojler', 'Bojler', 'bojler', 'gore', 'Uređaji', DK + ' kuhinja', [450, 500], 450, 450, 800, { z0: 1500, uredjaj: 1 });
  /* ---------- hodnik, radna soba i ono što ljudi već imaju ---------- */
  D('vjeszid', 'Zidna vješalica', 'vjeszid', 'gore', 'Hodnik', 'druga hodnik kancelarija salon', [600, 800, 1000, 1200], 800, 260, 330, { dio: 'fd', z0: 1560 });
  D('konzola', 'Konzola', 'konzola', 'zid', 'Hodnik', 'druga hodnik dnevni', [800, 1000, 1200], 1000, 320, 820, { dio: 'fd' });
  D('klupa', 'Klupa s ladicama', 'klupa', 'zid', 'Hodnik', 'druga hodnik garderoba spavaca djecija', [800, 1000, 1200, 1500], 1000, 400, 460, { dio: 'fd' });
  D('radniug', 'Ugaoni radni sto', 'radniug', 'zid', 'Rad i ljepota', 'druga radna djecija kancelarija', [1400, 1600, 1800, 2000], 1600, 1400, 740, { dio: 'fd' });
  D('urstolica', 'Uredska stolica', 'urstolica', 'pod', 'Rad i ljepota', 'druga radna djecija kancelarija banka apoteka', [600], 600, 600, 1080, { rot: 1 });
  D('registri', 'Ormar za registratore', 'registri', 'zid', 'Rad i ljepota', 'druga radna kancelarija banka', [800, 1000, 1200, 1600], 1000, 420, 2050, { dio: 'fg', max: 4000 });
  D('stampac', 'Štampač', 'stampac', 'zid', 'Uređaji', 'radna kancelarija banka', [560, 600], 560, 600, 1050, { uredjaj: 1 });
  D('zamrzivac', 'Zamrzivač, sanduk', 'skrinja', 'zid', 'Uređaji', 'kuhinja druga hodnik ugostiteljstvo', [650, 800, 950, 1130], 800, 650, 850, { uredjaj: 1 });
  D('zamrzus', 'Uspravni zamrzivač', 'hladnjak', 'zid', 'Uređaji', 'kuhinja druga ugostiteljstvo', [550, 600], 600, 650, 1700, { uloga: 'jedan', uredjaj: 1 });
  D('drva', 'Šporet na drva', 'drva', 'zid', 'Uređaji', 'kuhinja dnevni', [800, 900, 1000], 900, 600, 850, { uredjaj: 1 });
  D('pec', 'Peć na drva ili pelet', 'pec', 'zid', 'Uređaji', 'dnevni druga hodnik ugostiteljstvo', [450, 500, 600], 500, 500, 1050, { uredjaj: 1 });
  D('televizor', 'Televizor na zidu', 'ekran', 'gore', 'Uređaji', 'dnevni spavaca djecija kuhinja kancelarija hotel banka ugostiteljstvo apoteka optika salon prodavnica', [900, 1100, 1250, 1450, 1700], 1250, 70, 720, { z0: 1100, uredjaj: 1 });
  D('klima', 'Klima uređaj', 'klima', 'gore', 'Uređaji', 'dnevni spavaca djecija kuhinja radna druga kancelarija hotel banka ugostiteljstvo apoteka optika zlatara salon prodavnica', [800, 900], 850, 220, 300, { z0: 2180, uredjaj: 1 });
  D('radijator', 'Radijator', 'radijator', 'gore', 'Uređaji', 'dnevni spavaca djecija kuhinja kupatilo hodnik garderoba radna druga kancelarija hotel', [600, 800, 1000, 1200, 1600], 1000, 110, 600, { z0: 130, uredjaj: 1 });
  D('klavir', 'Klavir', 'klavir', 'zid', 'Ostalo', 'dnevni djecija radna druga', [1500], 1500, 620, 1220, { nab: 1 });
  D('krevetac', 'Krevetac za bebu', 'krevetac', 'zid', 'Kreveti', 'spavaca djecija', [1260], 1260, 660, 900, { nab: 1 });
  /* ---------- poslovni prostori ---------- */
  const UR = 'kancelarija banka', PR = 'apoteka optika zlatara prodavnica salon', SV = 'kancelarija banka apoteka optika zlatara prodavnica salon ugostiteljstvo hotel';
  D('uredsto', 'Radni sto za ured', 'uredsto', 'pod', 'Ured', UR + ' radna optika apoteka', [1200, 1400, 1600, 1800], 1600, 800, 740, { dio: 'fd', rot: 1, stolice: 1, max: 2400 });
  D('dirsto', 'Direktorski sto', 'uredsto', 'pod', 'Ured', UR + ' radna', [1800, 2000, 2200], 2000, 950, 760, { uloga: 'dir', dio: 'fd', rot: 1, stolice: 1, max: 3000 });
  D('stosast', 'Sto za sastanke', 'stosast', 'pod', 'Ured', UR + ' hotel', [1800, 2400, 3000, 3600, 4200], 2400, 1100, 750, { dio: 'fd', rot: 1, stolice: 1, max: 6000 });
  D('recepcija', 'Recepcijski pult', 'recepcija', 'pod', 'Pultovi', 'kancelarija banka hotel salon', [1400, 1600, 2000, 2400, 3000], 2000, 800, 1100, { dio: 'fd', rot: 1, stolice: 1, max: 5000 });
  D('salter', 'Šalter', 'salter', 'pod', 'Pultovi', 'banka', [1200, 1400, 1600, 1800], 1600, 800, 1080, { dio: 'fg', rot: 1, stolice: 1, max: 3000 });
  D('kasa', 'Pult s blagajnom', 'kasa', 'pod', 'Pultovi', PR + ' ugostiteljstvo', [900, 1200, 1500, 1800, 2400], 1500, 650, 950, { dio: 'fd', rot: 1, stolice: 1, max: 4000 });
  D('apult', 'Pult za izdavanje lijekova', 'kasa', 'pod', 'Pultovi', 'apoteka', [1200, 1500, 1800, 2400, 3000], 2400, 700, 1000, { uloga: 'apoteka', dio: 'fd', rot: 1, stolice: 1, max: 5000 });
  D('vpult', 'Pult-vitrina', 'vpult', 'pod', 'Pultovi', 'zlatara optika prodavnica', [900, 1200, 1500, 1800], 1500, 600, 980, { dio: 'fd', rot: 1, max: 3600 });
  D('obloga', 'Zidna obloga', 'obloga', 'zid', 'Pultovi', SV + ' dnevni spavaca hodnik radna druga', [900, 1200, 1800, 2400, 3000, 4000], 2400, 40, 2580, { dio: 'fd', max: 9000 });
  D('pregrada', 'Drvena pregrada', 'pregrada', 'pod', 'Ostalo', SV + ' dnevni', [900, 1200, 1500, 1800], 1200, 60, 2200, { dio: 'fd', rot: 1, max: 4000 });
  D('stpregrada', 'Staklena pregrada', 'pregrada', 'pod', 'Ostalo', 'kancelarija banka salon', [900, 1200, 1500, 1800], 1500, 60, 2100, { uloga: 'staklo', rot: 1, max: 4000 });
  D('cekklupa', 'Klupa za čekanje', 'cekklupa', 'zid', 'Sjedenje', 'banka kancelarija salon apoteka optika hotel', [1200, 1600, 2000, 2400, 3000], 2000, 550, 450, { dio: 'fd', max: 5000 });
  D('puf', 'Tapacirana klupa', 'puf', 'pod', 'Sjedenje', 'prodavnica salon hotel spavaca garderoba hodnik zlatara', [900, 1200, 1500], 1200, 480, 440, { rot: 1 });
  D('bankomat', 'Bankomat', 'bankomat', 'zid', 'Uređaji', 'banka', [600], 600, 700, 1500, { uredjaj: 1 });
  /* kafić i restoran */
  D('bar', 'Šank za goste', 'bar', 'pod', 'Šank', 'ugostiteljstvo', [1800, 2400, 3000, 3600, 4200], 3000, 650, 1100, { dio: 'fd', rot: 1, stolice: 1, max: 7000 });
  D('kafepult', 'Radni pult iza šanka', 'kafepult', 'zid', 'Šank', 'ugostiteljstvo', [1200, 1600, 2000, 2400, 3000], 2400, 600, 900, { dio: 'fd', max: 6000, aparat: 'Kafe-aparat i mlin' });
  D('boce', 'Polica za boce', 'boce', 'gore', 'Šank', 'ugostiteljstvo hotel', [900, 1200, 1600, 2000, 2400, 3000], 2400, 250, 1050, { dio: 'fd', z0: 1420, max: 6000 });
  D('torte', 'Rashladna vitrina', 'rashladna', 'pod', 'Uređaji', 'ugostiteljstvo prodavnica', [900, 1200, 1500], 1200, 700, 1300, { uredjaj: 1, rot: 1 });
  D('pice', 'Frižider za piće', 'fripice', 'zid', 'Uređaji', 'ugostiteljstvo prodavnica hotel', [600, 700], 600, 650, 1950, { uredjaj: 1 });
  D('kafsto', 'Okrugli kafanski sto', 'oksto', 'pod', 'Stolovi', 'ugostiteljstvo hotel', [600, 700, 800], 700, 700, 740, { uloga: 'kafic', rot: 1, stolice: 1, kvadrat: 1 });
  D('kafsto4', 'Sto za četvero', 'sto', 'pod', 'Stolovi', 'ugostiteljstvo optika', [1100, 1200, 1400], 1200, 750, 750, { uloga: 'kafic', rot: 1, stolice: 1, max: 2400 });
  D('visoksto', 'Visoki sto', 'oksto', 'pod', 'Stolovi', 'ugostiteljstvo', [600, 700], 600, 600, 1080, { uloga: 'visoki', rot: 1, stolice: 1, kvadrat: 1 });
  D('zklupa', 'Klupa uz zid', 'zklupa', 'zid', 'Sjedenje', 'ugostiteljstvo hotel', [1200, 1800, 2400, 3000, 3600], 2400, 620, 1100, { dio: 'fd', max: 9000 });
  D('separe', 'Separe sa stolom', 'separe', 'zid', 'Sjedenje', 'ugostiteljstvo', [1700, 1800, 1900], 1800, 1200, 1150, { dio: 'fd', max: 2200 });
  /* hotelska soba */
  D('hkrevet160', 'Hotelski krevet 160', 'hkrevet', 'zid', 'Kreveti', 'hotel', [1700], 1700, 2130, 1900, { uloga: '160' });
  D('hkrevet180', 'Hotelski krevet 180', 'hkrevet', 'zid', 'Kreveti', 'hotel', [1900], 1900, 2130, 1900, { uloga: '180' });
  D('hkrevet90', 'Hotelski krevet 90', 'hkrevet', 'zid', 'Kreveti', 'hotel', [1000], 1000, 2130, 1900, { uloga: '90' });
  D('hsto', 'Radni sto i TV zid', 'hsto', 'zid', 'Rad i ljepota', 'hotel', [1600, 1800, 2000, 2400], 2000, 550, 750, { dio: 'fd', max: 4000, aparat: 'Televizor' });
  D('kofer', 'Stalak za kofer', 'kofer', 'zid', 'Plakari', 'hotel', [700, 800, 900], 800, 480, 460, { dio: 'fd' });
  D('minibar', 'Ormarić s minibarom', 'minibar', 'zid', 'Plakari', 'hotel', [500, 600], 600, 550, 900, { dio: 'fd', aparat: 'Mali frižider' });
  /* apoteka, optika, zlatara, prodavnica */
  D('aladice', 'Apotekarske ladice', 'ladicar', 'zid', 'Police i vitrine', 'apoteka', [600, 900, 1200, 1800], 1200, 500, 2300, { dio: 'fd', max: 6000 });
  D('apolice', 'Police za lijekove', 'robapol', 'zid', 'Police i vitrine', 'apoteka', [900, 1200, 1800, 2400], 1800, 400, 2300, { uloga: 'apoteka', dio: 'fd', max: 9000 });
  D('rpolice', 'Polica za robu', 'robapol', 'zid', 'Police i vitrine', 'prodavnica salon ugostiteljstvo', [900, 1200, 1800, 2400], 1800, 400, 2300, { uloga: 'roba', dio: 'fd', max: 9000 });
  D('ppolice', 'Police za parfeme', 'robapol', 'zid', 'Police i vitrine', 'prodavnica salon', [900, 1200, 1800, 2400], 1200, 400, 2300, { uloga: 'parfem', dio: 'fd', max: 9000 });
  D('gondola', 'Polica u prostoru', 'gondola', 'pod', 'Police i vitrine', 'apoteka prodavnica', [900, 1200, 1500], 1200, 750, 1500, { dio: 'fd', rot: 1, max: 2400 });
  D('naocale', 'Zid za naočale', 'naocale', 'zid', 'Police i vitrine', 'optika', [900, 1200, 1800, 2400, 3000], 1800, 380, 2350, { dio: 'fd', max: 9000 });
  D('nakitzid', 'Zidna vitrina za nakit', 'nakitzid', 'zid', 'Police i vitrine', 'zlatara optika prodavnica', [600, 900, 1200, 1800], 1200, 420, 2250, { dio: 'fd', max: 6000 });
  D('nakitstub', 'Izložbena vitrina', 'nakitstub', 'pod', 'Police i vitrine', 'zlatara optika prodavnica', [500, 600, 900], 600, 500, 1750, { dio: 'fd', rot: 1 });
  D('izlsto', 'Izložbeni sto', 'izlsto', 'pod', 'Police i vitrine', 'prodavnica optika salon', [1200, 1500, 1800], 1500, 800, 850, { dio: 'fd', rot: 1, max: 3000 });
  D('stalak', 'Stalak za odjeću', 'stalak', 'pod', 'Police i vitrine', 'prodavnica', [1000, 1200, 1500], 1200, 500, 1450, { rot: 1 });
  D('zidodjeca', 'Zid za odjeću', 'zidodjeca', 'zid', 'Police i vitrine', 'prodavnica', [1200, 1800, 2400], 1800, 450, 2350, { dio: 'fd', max: 9000 });
  D('kabina', 'Kabina za probu', 'kabina', 'zid', 'Police i vitrine', 'prodavnica', [1000, 1100, 1200], 1000, 1050, 2150, { dio: 'fd' });
  D('ogproba', 'Ogledalo za probu', 'ogproba', 'pod', 'Police i vitrine', 'optika prodavnica zlatara garderoba', [450, 500, 600], 500, 420, 1650, { dio: 'fd', rot: 1 });
  /* frizerski i beauty salon */
  D('frizmjesto', 'Frizersko mjesto', 'frizmjesto', 'zid', 'Salon', 'salon', [900, 1000, 1200], 1000, 400, 2100, { dio: 'fd' });
  D('frizstolica', 'Frizerska stolica', 'frizstolica', 'pod', 'Salon', 'salon', [620], 620, 680, 950, { rot: 1, nab: 1 });
  D('pranje', 'Umivaonik za pranje kose', 'pranje', 'zid', 'Salon', 'salon', [650, 700], 650, 1250, 1000, { uredjaj: 1 });
  D('manikir', 'Sto za manikir', 'manikir', 'pod', 'Salon', 'salon', [1000, 1200], 1100, 480, 760, { dio: 'fg', rot: 1, stolice: 1 });
  D('tretman', 'Krevet za tretmane', 'tretman', 'pod', 'Salon', 'salon', [700], 700, 1900, 720, { rot: 1, nab: 1 });

  /* postojeći elementi u novim vrstama prostora */
  const JOS = {
    kupatilo: 'umivaonik kstub wc kada tus masina susilica ogledalo biljka', hodnik: 'cipelarnik vjesalica ogledalo plakar klizni komoda biljka lampa garderober regal tepih masina susilica', garderoba: 'garderober plakar klizni ogledalo cipelarnik vjesalica komoda toaletni fotelja lampa tepih',
    radna: 'radni stolica regal komoda sofa fotelja klub lampa biljka tepih gpolice plakar klizni tvkomoda dvitrina', kancelarija: 'regal komoda sofa fotelja klub lampa biljka plakar gpolice radni stolica tepih dvitrina', ugostiteljstvo: 'barska stolica sofa fotelja klub lampa biljka komoda',
    hotel: 'nocni klub sofa fotelja lampa biljka plakar klizni garderober ogledalo toaletni stolica tvkomoda tepih komoda', apoteka: 'biljka stolica fotelja komoda plakar', optika: 'biljka stolica fotelja sofa klub ogledalo komoda dvitrina lampa', zlatara: 'biljka stolica fotelja klub ogledalo dvitrina',
    banka: 'biljka stolica fotelja sofa klub komoda regal plakar lampa', salon: 'biljka fotelja sofa klub ogledalo stolica komoda lampa masina susilica', prodavnica: 'biljka ogledalo regal fotelja sofa klub stolica komoda lampa tepih dvitrina'
  };
  for (const t in JOS) for (const id of JOS[t].split(' ')) if (!E[id].sobe.includes(t)) E[id].sobe.push(t);
  Object.assign(E.wc, { grupa: 'Sanitarije' }); Object.assign(E.kada, { grupa: 'Sanitarije' }); Object.assign(E.tus, { grupa: 'Sanitarije' });
  /* ko šta radi: uređaji, sanitarije i sitnice se kupuju drugdje, sve ostalo je namještaj po mjeri */
  const POSEBNO = 'perilica vino napa friz sbs sporet masina susilica tepih igra lampa biljka urstolica'.split(' '), APARAT = { ploca: 'Ploča i pećnica', plocal: 'Ploča za kuhanje', stubpec: 'Pećnica i mikrovalna', ugfriz: 'Frižider za ugradnju', ugnapa: 'Napa za ugradnju', otokploca: 'Ploča za kuhanje', sudoper: 'Sudoper i slavina', sudoper2: 'Sudoper i slavina', sudopero: 'Sudoper i slavina', otoksudoper: 'Sudoper i slavina', umivaonik: 'Umivaonik i slavina', nadumiv: 'Umivaonik i slavina', dupliumiv: 'Umivaonici i slavine', maliumiv: 'Umivaonik i slavina', tvzid: 'Televizor' };
  for (const id in E) { const e = E[id]; if (APARAT[id]) e.aparat = APARAT[id]; e.nabavka = POSEBNO.includes(id) || e.nab || (e.uredjaj && !e.aparat) || id === 'stpregrada' ? 'posebno' : 'na'; }
  const IZVORI = { na: 'Radi NovaAmbienta', imam: 'Već imam', posebno: 'Kupujem drugdje' };
  const izvor = kom => kom && IZVORI[kom.izvor] ? kom.izvor : (kom && E[kom.kat] || {}).nabavka || 'na';

  const GRUPE = {
    kuhinja: ['Donji', 'Gornji', 'Visoki', 'Uređaji', 'Otok i sto', 'Ostalo'], dnevni: ['TV i police', 'Sjedenje', 'Otok i sto', 'Plakari', 'Rad i ljepota', 'Ostalo'], spavaca: ['Kreveti', 'Plakari', 'Rad i ljepota', 'TV i police', 'Ostalo'], djecija: ['Kreveti', 'Rad i ljepota', 'Plakari', 'TV i police', 'Sjedenje', 'Ostalo'], druga: ['Plakari', 'Kupatilo', 'Hodnik', 'Rad i ljepota', 'TV i police', 'Uređaji', 'Ostalo'],
    kupatilo: ['Kupatilo', 'Sanitarije', 'Uređaji'], hodnik: ['Hodnik', 'Plakari'], garderoba: ['Plakari', 'Hodnik', 'Rad i ljepota'], radna: ['Rad i ljepota', 'Ured', 'TV i police', 'Sjedenje', 'Plakari'],
    kancelarija: ['Ured', 'Pultovi', 'Rad i ljepota', 'Sjedenje', 'TV i police'], ugostiteljstvo: ['Šank', 'Stolovi', 'Sjedenje', 'Pultovi', 'Uređaji'], hotel: ['Kreveti', 'Rad i ljepota', 'Plakari', 'Sjedenje', 'TV i police'], apoteka: ['Police i vitrine', 'Pultovi', 'Sjedenje'], optika: ['Police i vitrine', 'Pultovi', 'Stolovi', 'Sjedenje'], zlatara: ['Police i vitrine', 'Pultovi', 'Sjedenje'],
    banka: ['Pultovi', 'Ured', 'Sjedenje', 'Rad i ljepota'], salon: ['Salon', 'Pultovi', 'Sjedenje', 'Police i vitrine'], prodavnica: ['Police i vitrine', 'Pultovi', 'Sjedenje']
  };
  /* grupe koje neka vrsta prostora još ima dolaze iza glavnih, „Ostalo“ je uvijek zadnje */
  for (const t in GRUPE) { const g = GRUPE[t].filter(x => x !== 'Ostalo'); for (const id in E) if (E[id].sobe.includes(t) && !g.includes(E[id].grupa) && E[id].grupa !== 'Ostalo') g.push(E[id].grupa); GRUPE[t] = g.concat('Ostalo'); }
  const GRUPA_IME = { 'Otok i sto': { dnevni: 'Trpezarija' }, 'Hodnik': { garderoba: 'Klupe i cipele', dnevni: 'Konzole', kancelarija: 'Vješalice', salon: 'Vješalice', spavaca: 'Klupe', djecija: 'Klupe' }, 'Kupatilo': { hodnik: 'Niše i mašina', hotel: 'Umivaonici', salon: 'Umivaonici', ugostiteljstvo: 'Umivaonici' }, 'Pultovi': { dnevni: 'Obloge', spavaca: 'Obloge', hodnik: 'Obloge', radna: 'Obloge', druga: 'Obloge' }, 'TV i police': { hodnik: 'Komode i police', garderoba: 'Komode', hotel: 'Komode', apoteka: 'Komode', zlatara: 'Vitrine', optika: 'Komode', salon: 'Komode', prodavnica: 'Komode', banka: 'Komode', kancelarija: 'Police i komode', ugostiteljstvo: 'Komode' }, 'Rad i ljepota': { djecija: 'Radni kutak', druga: 'Radni prostor', dnevni: 'Radni kutak', radna: 'Radni prostor', kancelarija: 'Stolice i ormari', banka: 'Stolice i ormari', apoteka: 'Stolice', garderoba: 'Toaletni sto', hotel: 'Stolovi' } };

  /* ---------- modeli iz izloga: materijali i raspored svakog rada ----------
     Raspored se uvijek računa prema mjerama korisnika, pa model nije kopija dimenzija s fotografije. */
  const kuh = (fd, fg, fv, pl, ob, ru, tk, plan) => ({ soba: 'kuhinja', iz: { fd, fg, fv, pl, ob, ru, tk }, plan }), sob = (soba, fd, fg, tk, ru, lista, x) => ({ soba, iz: { fd, fg, fv: fg, tk, ru }, plan: Object.assign({ lista }, x) });
  const pos = (soba, naziv, fd, fg, pl, tk, ru, lista) => ({ soba, naziv, iz: { fd, fg, fv: fg, pl, tk, ru }, plan: { lista } });        /* lista: element, širina, koliko ih najviše ide */
  const MODELI = {
    'siva-hrast': kuh('hrast-svijetli', 'siva', 'siva', 'svijetli-kamen', 'beton', 'bez', 'bordo', { ras: 'jedan', visoki: 2, gore: 'vrata', napa: 'ugnapa', sto: [1800, 900] }),
    'drvo': kuh('drvo-prirodno', 'drvo-prirodno', 'drvo-prirodno', 'svijetli-kamen', 'beton', 'bez', 'smedja', { ras: 'jedan', visoki: 1, gore: 'police', napa: null, sto: [1600, 800] }),
    'tamna': kuh('tamnosiva', 'bez-siva', 'tamnosiva', 'mermer', 'mermer', 'crne', 'antracit', { ras: 'L', visoki: 1, gore: 'vitrine', napa: 'ugnapa', sank: 1500 }),
    'kamen': kuh('bez-okvir', 'bez-okvir', 'bez-okvir', 'mermer', 'mermer', 'zlatne', 'krem', { ras: 'jedan', visoki: 2, gore: 'vrata', napa: 'ugnapa', otok: [1800, 900, 'otoksudoper'] }),
    'bijela-l': kuh('bijela', 'bijela', 'bijela', 'crna-tanka', 'siva', 'bez', 'siva', { ras: 'L', visoki: 1, gore: 'vrata', napa: 'ugnapa' }),
    'retro-otok': kuh('bijela-okvir', 'bijela-okvir', 'bijela-okvir', 'tamnosmedja', 'opeka', 'dugme', 'smedja', { ras: 'L', visoki: 2, gore: 'vitrine', napa: 'napa', otok: [1500, 800, 'otok'] }),
    'klasicna': kuh('bijela-okvir', 'bijela-okvir', 'bijela-okvir', 'bijela', 'bijela', 'crne', 'zelena', { ras: 'L', visoki: 2, gore: 'vitrine', napa: 'ugnapa', sto: [1400, 800] }),
    'zelena-retro': kuh('zelena-okvir', 'zelena-okvir', 'zelena-okvir', 'drvena', 'plocice', 'mesing', 'krem', { ras: 'L', visoki: 2, gore: 'vitrine', napa: 'napa' }),
    'crna-drvo': kuh('drvo-toplo', 'crna', 'crna', 'tamni-kamen', 'tamni-kamen', 'bez', 'antracit', { ras: 'L', visoki: 2, gore: 'nisa', napa: null, otok: [1800, 900, 'otokploca'] }),
    'hrast-mermer': kuh('drvo-toplo', 'bijela', 'drvo-toplo', 'mermer', 'mermer', 'bez', 'krem', { ras: 'U', visoki: 2, gore: 'vrata', napa: 'ugnapa' }),
    'bijeli-otok': kuh('bijela', 'bijela', 'bijela', 'bijela', 'bijela', 'bez', 'bijela', { ras: 'jedan', visoki: 2, gore: 'vrata', napa: null, otok: [2400, 1000, 'otokploca'] }),
    'zelena-trpezarija': kuh('tamnozelena-okvir', 'bijela-okvir', 'tamnozelena-okvir', 'drvena', 'bijela', 'crne', 'krem', { ras: 'L', visoki: 2, gore: 'vitrine', napa: 'napa', oksto: 1100 }),
    'zelenkasta': kuh('sivozelena', 'hrast-svijetli', 'sivozelena', 'svijetli-kamen', 'svijetlozelena', 'crne', 'siva', { ras: 'jedan', visoki: 1, gore: 'police', napa: 'napa' }),
    'siva-zlatna': kuh('siva-okvir', 'bijela-okvir', 'siva-okvir', 'mermer', 'mermer', 'zlatne', 'roza', { ras: 'L', visoki: 2, gore: 'vrata', napa: 'ugnapa', visvit: 1, sank: 1500 }),
    'dnevni-drvo': sob('dnevni', 'drvo-orah', 'beton', 'siva', 'bez', [['tvzid', 2400], ['regal', 800], ['sofa', 2200], ['klub', 900], ['fotelja', 800], ['biljka', 450]]),
    'biblioteka': sob('dnevni', 'bijela', 'bijela', 'narandzasta', 'bez', [['regal', 3000], ['sofa', 2000], ['klub', 900], ['fotelja', 800]]),
    'dnevni-svijetli': sob('dnevni', 'bijela-okvir', 'bijela-okvir', 'bijela', 'crne', [['tvkomoda', 1800], ['dvitrina', 600], ['dvitrina', 600], ['ugaona', 2700], ['klub', 900]]),
    'spavaca-topla': sob('spavaca', 'bijela', 'svijetli-uzorak', 'antracit', 'bez', [['krevet160', 1700], ['nocni', 450], ['nocni', 450], ['klizni', 2000]]),
    'spavaca-zid': sob('spavaca', 'tamno-drvo', 'bijela', 'antracit', 'bez', [['krevet180', 1900], ['nocni', 450], ['nocni', 450], ['plakar', 2000]]),
    'djecija-kreveti': sob('djecija', 'bijela', 'bijela', 'roza', 'bez', [['sprat', 2060], ['radni', 2000], ['stolica', 460], ['stolica', 460], ['regal', 800]]),
    'djecija-galerija': sob('djecija', 'drvo-orah', 'drvo-orah', 'smedja', 'bez', [['galerija', 2100], ['tvkomoda', 1800], ['klub', 700], ['plakar', 1200]]),
    'garderoba': Object.assign(sob('garderoba', 'tamno-drvo', 'tamno-drvo', 'siva', 'crne', [['garderober', 2400], ['garderober', 1600], ['ogledalo', 600], ['puf', 900]]), { stara: 'Garderoba ili plakar' }),
    'plakar-staklo': sob('spavaca', 'svijetli-uzorak', 'svijetli-uzorak', 'siva', 'bez', [['klizni', 3000], ['krevet160', 1700], ['nocni', 450], ['nocni', 450]]),
    'kupatilo-letvice': Object.assign(sob('kupatilo', 'letvice', 'tamno-drvo', 'siva', 'bez', [['umivaonik', 1200], ['tus', 900], ['wc', 370], ['kstub', 400], ['masina', 600]]), { stara: 'Kupatilo' }),
    /* dom, uz fotografije koje su samo na stranici proizvoda */
    'kupatilo-bijelo': pos('kupatilo', 'Kupatilo s bijelim ormarićem', 'bijela', 'bijela', 'bijela', 'siva', 'bez', [['nadumiv', 1200], ['tusstaklo', 1200], ['wc', 370], ['ogorm', 800], ['masormar', 650], ['susac', 500]]),
    'hodnik-orah': pos('hodnik', 'Hodnik u orahu', 'orah', 'bijela', 'bijela', 'krem', 'bez', [['klizni', 2000], ['vjesalica', 1200], ['cipelarnik', 1000], ['ogledalo', 600]]),
    'radna-soba': pos('radna', 'Radna soba', 'drvo-orah', 'bijela', 'bijela', 'siva', 'bez', [['radni', 1600], ['urstolica', 600], ['regal', 2000], ['komoda', 1200], ['fotelja', 800], ['lampa', 400], ['biljka', 450]]),
    /* poslovni prostori; id je isti kao kod rada u izlogu kad ga tamo ima */
    'taylor': pos('kancelarija', 'Taylor Transportation', 'orah', 'tamnosiva', 'sivi-kamen', 'antracit', 'bez', [['recepcija', 2400], ['obloga', 3000], ['uredsto', 1600, 2], ['registri', 1600], ['cekklupa', 1600], ['fotelja', 800], ['biljka', 450, 2]]),
    'ipsa': pos('kancelarija', 'IPSA Institut', 'hrast-svijetli', 'bijela', 'bijela', 'narandzasta', 'bez', [['stosast', 3600], ['obloga', 2400], ['televizor', 1700], ['komoda', 2000], ['regal', 1600], ['biljka', 450, 2]]),
    'kancelarija-zelena': pos('kancelarija', 'Kancelarija NovaAmbiente', 'smedja-okvir', 'smedja-okvir', 'drvena', 'plava', 'zlatne', [['dirsto', 2000], ['komoda', 2000], ['regal', 1600], ['klub', 700], ['fotelja', 800, 2], ['biljka', 450]]),
    'octans': pos('ugostiteljstvo', 'Caffe bar Octans', 'crna', 'drvo-toplo', 'drvena', 'plava', 'bez', [['kafepult', 2400], ['bar', 3000], ['boce', 2400], ['zklupa', 3600, 2], ['kafsto', 700, 8], ['visoksto', 600, 3]]),
    'restoran': pos('ugostiteljstvo', 'Dizajn restorana', 'orah', 'crna', 'tamni-kamen', 'antracit', 'bez', [['kafepult', 3000], ['bar', 3000], ['boce', 3000], ['separe', 1800, 3], ['kafsto4', 1200, 6], ['kafsto', 800, 3], ['biljka', 450]]),
    'swissotel': pos('hotel', 'Swissôtel Sarajevo', 'hrast-svijetli', 'hrast-svijetli', 'svijetli-kamen', 'plava', 'bez', [['hkrevet180', 1900], ['nocni', 450, 2], ['hsto', 2000], ['klizni', 1600], ['minibar', 600], ['sofa', 1600], ['klub', 700], ['kofer', 800], ['lampa', 400]]),
    'apoteka-centar': pos('apoteka', 'Centralna apoteka', 'hrast-svijetli', 'bijela', 'bijela', 'plava', 'bez', [['aladice', 1800], ['apult', 2400], ['apolice', 2400, 4], ['gondola', 1200, 2], ['cekklupa', 1200], ['biljka', 450]]),
    'optika': pos('optika', 'Uređenje optike', 'tamno-drvo', 'bijela', 'drvena', 'zuta', 'bez', [['naocale', 3000, 3], ['kasa', 1800], ['vpult', 1500, 2], ['kafsto4', 1200], ['ogproba', 500], ['fotelja', 800], ['biljka', 450]]),
    'celje': pos('zlatara', 'Prodavnica nakita Celje', 'drvo-orah', 'bijela', 'bijela', 'krem', 'bez', [['nakitzid', 1800, 4], ['vpult', 1800], ['nakitstub', 600, 4], ['puf', 900], ['biljka', 450]]),
    'nlb': pos('banka', 'NLB banka', 'drvo-toplo', 'bijela', 'bijela', 'limun', 'bez', [['salter', 1600, 2], ['obloga', 4000], ['uredsto', 1600, 3], ['cekklupa', 2400], ['registri', 1600], ['bankomat', 600], ['biljka', 450, 2]]),
    'salon-ks': pos('salon', 'Frizerski salon KS', 'hrast-svijetli', 'bijela', 'svijetli-kamen', 'crna', 'bez', [['frizmjesto', 1000, 4], ['pranje', 650, 2], ['frizstolica', 620, 4], ['recepcija', 1600], ['cekklupa', 1600], ['ppolice', 1200], ['manikir', 1100], ['biljka', 450]]),
    'gema': pos('prodavnica', 'Salon Gema', 'bijela', 'crna', 'bijela', 'crna', 'bez', [['rpolice', 2400, 2], ['kasa', 1800], ['zidodjeca', 2400, 2], ['kabina', 1000], ['izlsto', 1500, 2], ['puf', 1200], ['stalak', 1200], ['ogproba', 500]]),
    'martimex': pos('prodavnica', 'Parfimerija Martimex', 'bijela-okvir', 'crna', 'bijela', 'krem', 'crne', [['ppolice', 2400, 4], ['kasa', 1500], ['gondola', 1500, 2], ['vpult', 1500], ['biljka', 450]])
  };
  MODELI['kupatilo-letvice'].iz.pl = 'tamni-kamen';
  const POCETNI = { Hodnik: [['vjesalica', 1000], ['cipelarnik', 800], ['ogledalo', 500], ['plakar', 1200]], 'Radna soba': [['radni', 1600], ['stolica', 460], ['regal', 1600], ['komoda', 1200], ['fotelja', 800], ['biljka', 450]] };

  /* ---------- početni prostori: uobičajene mjere, vrata i prozor; sred je položaj na zidu od 0 do 1 ---------- */
  const pr = (wallId, sred, w, h, sill, stil) => ({ type: 'window', wallId, sred, widthMm: w, heightMm: h || 1300, sillMm: sill == null ? 900 : sill, stil: stil || 'dvokrilni' }), vr = (wallId, sred, w, stil, h) => ({ type: 'door', wallId, sred, widthMm: w || 900, heightMm: h || 2050, stil: stil || 'puna' });
  const POCETNE = {
    kuhinja: { w: 3800, d: 3200, h: 2600, model: 'siva-hrast', otvori: [pr('w-right', .45, 1400, 1200, 950), vr('w-bottom', .2)] }, dnevni: { w: 5200, d: 4200, h: 2600, model: 'dnevni-drvo', otvori: [pr('w-right', .5, 2000, 1400, 800, 'trokrilni'), vr('w-bottom', .87)] },
    spavaca: { w: 4200, d: 3800, h: 2600, model: 'spavaca-topla', otvori: [pr('w-left', .5, 1600), vr('w-bottom', .12)] }, djecija: { w: 4000, d: 3400, h: 2600, model: 'djecija-kreveti', otvori: [pr('w-right', .5, 1400), vr('w-bottom', .15)] },
    kupatilo: { w: 2600, d: 2300, h: 2600, model: 'kupatilo-letvice', otvori: [pr('w-left', .5, 600, 600, 1500, 'jednokrilni'), vr('w-bottom', .25, 800)] }, hodnik: { w: 4200, d: 1700, h: 2600, model: 'hodnik-orah', otvori: [vr('w-left', .5, 900, 'ulazna'), vr('w-right', .5, 800)] },
    garderoba: { w: 3000, d: 2400, h: 2600, model: 'garderoba', otvori: [vr('w-bottom', .5, 800)] }, radna: { w: 3600, d: 3200, h: 2600, model: 'radna-soba', otvori: [pr('w-top', .5, 1600), vr('w-bottom', .15)] },
    druga: { w: 3600, d: 3000, h: 2600, model: null, lista: [['plakar', 2000], ['komoda', 1200], ['sofa', 2000], ['regal', 1200], ['lampa', 400], ['biljka', 450]], otvori: [pr('w-right', .5, 1400), vr('w-bottom', .15)] },
    kancelarija: { w: 7000, d: 5000, h: 2800, model: 'taylor', otvori: [pr('w-right', .5, 2400, 1500, 800, 'trokrilni'), vr('w-bottom', .3, 1000, 'staklo')] }, ugostiteljstvo: { w: 9000, d: 7000, h: 3000, model: 'octans', otvori: [pr('w-bottom', .7, 3000, 2200, 300, 'fiksni'), vr('w-bottom', .2, 1000, 'staklo', 2200)] },
    hotel: { w: 6400, d: 3900, h: 2700, model: 'swissotel', otvori: [pr('w-right', .5, 2400, 1900, 500, 'trokrilni'), vr('w-left', .78, 900)] }, apoteka: { w: 7500, d: 6000, h: 3000, model: 'apoteka-centar', otvori: [pr('w-bottom', .24, 2400, 2200, 450, 'fiksni'), pr('w-bottom', .8, 2000, 2200, 450, 'fiksni'), vr('w-bottom', .52, 1200, 'staklo', 2200)] },
    optika: { w: 8000, d: 5500, h: 3000, model: 'optika', otvori: [pr('w-bottom', .25, 2600, 2200, 450, 'fiksni'), pr('w-bottom', .82, 2000, 2200, 450, 'fiksni'), vr('w-bottom', .56, 1100, 'staklo', 2200)] }, zlatara: { w: 5500, d: 4500, h: 2900, model: 'celje', otvori: [pr('w-bottom', .25, 1800, 2000, 500, 'fiksni'), vr('w-bottom', .7, 1000, 'staklo', 2200)] },
    banka: { w: 9500, d: 7000, h: 3000, model: 'nlb', otvori: [pr('w-bottom', .25, 3000, 2200, 450, 'fiksni'), pr('w-bottom', .82, 2400, 2200, 450, 'fiksni'), vr('w-bottom', .55, 1200, 'staklo', 2200)] }, salon: { w: 7500, d: 5000, h: 2800, model: 'salon-ks', otvori: [pr('w-bottom', .7, 2600, 2000, 500, 'fiksni'), vr('w-bottom', .25, 1000, 'staklo', 2200)] },
    prodavnica: { w: 8500, d: 6500, h: 3000, model: 'gema', otvori: [pr('w-bottom', .22, 2600, 2200, 450, 'fiksni'), pr('w-bottom', .8, 2600, 2200, 450, 'fiksni'), vr('w-bottom', .5, 1200, 'staklo', 2200)] }
  };

  const POSAO = ['kancelarija', 'ugostiteljstvo', 'hotel', 'apoteka', 'optika', 'zlatara', 'banka', 'salon', 'prodavnica'];
  /* spojena prostorija je sve ono što su njeni dijelovi */
  const tipovi = m => { const r = m && m.room || {}, l = r.shape === 'spoj' && Array.isArray(r.dijelovi) ? r.dijelovi.map(d => d.tip).filter(t => GRUPE[t]) : []; return [...new Set(l.length ? l : [m && m.projectType].filter(Boolean))]; };
  const osnova = t => Object.assign({}, OSNOVA[t === 'kuhinja' ? 'kuhinja' : 'soba']);
  const dijelovi = m => { const t = tipovi(m); return t.includes('kuhinja') ? DIJELOVI.kuhinja : t.every(x => x === 'kupatilo') && t.length || (m.projectType === 'druga' && m.purpose === 'Kupatilo') ? DIJELOVI.kupatilo : t.some(x => POSAO.includes(x)) ? DIJELOVI.posao : DIJELOVI.soba; };
  const imeRada = id => { const r = NA.podaci && NA.podaci.radovi ? NA.podaci.radovi.find(x => x.id === id) : null; return r ? r.naziv : (MODELI[id] || {}).naziv || ''; };
  const modeli = t => Object.keys(MODELI).filter(id => MODELI[id].soba === t).map(id => ({ id, naziv: imeRada(id), izIzloga: !!(NA.podaci && NA.podaci.radovi.some(r => r.id === id)) }));
  /* rad po kojem komad izgleda; uređaji i kupljene stvari ga nemaju */
  const porijeklo = (m, kom) => { const id = kom && (kom.iz || m.modelId); return id && MODELI[id] && izvor(kom) === 'na' ? { id, naziv: imeRada(id) } : null; };
  /* isti element na svim radovima iste vrste prostora: izabrani rad je prvi */
  function varijante(m, kat) {
    const e = E[kat]; if (!e || e.nabavka !== 'na') return []; const t = tipovi(m), l = Object.keys(MODELI).filter(id => MODELI[id].iz[e.dio || 'fd']), isti = l.filter(id => t.includes(MODELI[id].soba)), srodni = isti.length > 2 ? [] : l.filter(id => !isti.includes(id) && e.sobe.includes(MODELI[id].soba) && MODELI[id].soba !== 'kuhinja').slice(0, 6), r = isti.concat(srodni), i = m.modelId; if (i && MODELI[i]) { const n = r.indexOf(i); if (n > -1) r.splice(n, 1); r.unshift(i); }
    return r.map(id => ({ rad: id, naziv: imeRada(id), izabrani: id === i }));
  }
  /* izgled jednog komada: izmjena na njemu, pa rad iz kojeg je uzet, pa opšti izbor */
  function izgled(m, kom) {
    const tudji = kom && kom.iz && kom.iz !== m.modelId && MODELI[kom.iz], o = tudji ? Object.assign(osnova(tudji.soba), tudji.iz) : Object.assign(osnova(m.projectType), m.finish || {}), k = kom && E[kom.kat], dio = (k && k.dio) || 'fd', g = (t, v, d) => t[v] || t[d];
    return { f: g(FRONTE, kom && kom.front || o[dio], 'bijela'), fd: g(FRONTE, o.fd, 'bijela'), fg: g(FRONTE, o.fg, 'bijela'), fv: g(FRONTE, o.fv, 'bijela'), pl: g(PLOCE, o.pl, 'mermer'), ob: g(OBLOGE, o.ob, 'mermer'), ru: g(RUCKE, o.ru, 'bez'), tk: g(TKANINE, kom && kom.tkan || o.tk, 'krem') };
  }
  const zaSobu = m => { const t = tipovi(m); return Object.values(E).filter(e => e.sobe.some(s => t.includes(s))); };
  /* grupe za prostoriju, i kad je spojena od više njih */
  const grupe = m => { const l = []; for (const t of tipovi(m)) for (const g of GRUPE[t] || []) if (g !== 'Ostalo' && !l.includes(g)) l.push(g); return l.concat('Ostalo'); };
  const imeGrupe = (g, t) => (GRUPA_IME[g] || {})[t] || g;
  NA.katalog = { FRONTE, PLOCE, OBLOGE, RUCKE, TKANINE, BIRAJ, DIJELOVI, OSNOVA, E, GRUPE, MODELI, POCETNI, POCETNE, IZVORI, POSAO, osnova, dijelovi, izgled, zaSobu, imeGrupe, grupe, tipovi, izvor, porijeklo, varijante, modeli, imeRada };
})(typeof window !== 'undefined' ? window : globalThis);
