/* Reference i stranice proizvoda i poslovnih prostora.
   Firme, uloge i mjesta su prema novaambienta.com/reference/. Logotip stoji samo gdje je nađen na zvaničnoj stranici firme (ili Wikimedia Commons), popis je u izvori/nova-ambienta/IZVORI.md. */
(function (root) {
  'use strict';
  const NA = root.NA = root.NA || {}, W = 'https://novaambienta.com/', DO = 'Dizajn i opremanje enterijera', KP = 'Dizajn i opremanje kancelarijskog prostora', OP = 'Opremanje enterijera';
  /* logo: ime fajla, širina i visina slike, k = mala optička popravka */
  const f = (n, sta, mjesto, vrsta, uloga, logo) => ({ n, sta, mjesto, vrsta, uloga, logo });
  const firme = [
    f('Swissôtel Sarajevo', 'Hotel', 'Sarajevo City Center', 'hotel', 'Dizajn enterijera i opremanje', ['swissotel.svg', 116, 30]),
    f('Mövenpick Sarajevo', 'Hotel', 'Sarajevo', 'hotel', DO, ['movenpick.svg', 140, 34]),
    f('Novotel Sarajevo', 'Hotel', 'Sarajevo', 'hotel', DO, ['novotel.svg', 166, 65]),
    f('NLB Banka', 'Sjedište u Sarajevu i filijale u Mostaru, Goraždu, Lukavcu, Čeliću i Doboju', 'BiH', 'ured', OP, ['nlb.svg', 48, 48]),
    f('IPSA Institut', 'Konsultantska firma', 'Sarajevo', 'ured', DO, ['ipsa.webp', 213, 240, 1.15]),
    f('Strabag', 'Građevinska kompanija', 'Sarajevo', 'ured', DO, ['strabag.webp', 420, 128]),
    f('Comtrade Group', 'Sjedište u Sarajevu i filijala u Banjoj Luci', 'BiH', 'ured', DO, ['comtrade.svg', 191, 31]),
    f('UNDP', 'Ured Razvojnog programa UN', 'Sarajevo', 'inst', KP, ['undp.svg', 238, 482, 1.15]),
    f('OHR', 'Ured visokog predstavnika', 'Sarajevo', 'inst', KP, ['ohr.webp', 420, 77]),
    f('Općina Novo Sarajevo', 'Općinski ured', 'Sarajevo', 'inst', KP, ['novosarajevo.svg', 106, 150, 1.1]),
    f('Anadoly', 'Novinska agencija', 'Sarajevo', 'inst', DO, ['aa.webp', 240, 240]),
    f('Muzej Oružanih snaga BiH', 'Muzej', 'Sarajevo', 'inst', DO),
    f('Apoteke Sarajevo', 'Apoteka Sarajevo, javni objekat', 'Sarajevo', 'zdravlje', DO, ['apoteke.webp', 420, 91]),
    f('Centralna apoteka', 'Javni objekat', 'Sarajevo', 'zdravlje', DO, ['centralna.webp', 240, 240]),
    f('Dr. Sefić', 'Oftalmološka klinika', 'Sarajevo', 'zdravlje', DO, ['sefic.webp', 360, 85]),
    f('Apomedical', 'Ured', '', 'zdravlje', DO, ['apomedical.svg', 1494, 318]),
    f('Dr. Al Tawil', 'Poliklinika', 'Sarajevo', 'zdravlje', KP),
    f('L’Occitane', 'Prirodna kozmetika', 'Sarajevo City Center', 'trg', DO, ['loccitane.svg', 626, 143]),
    f('Gema', 'Prodavnica odjeće u SCC-u i Bingo City Centru', 'Sarajevo i Tuzla', 'trg', DO, ['gema.svg', 97, 52]),
    f('Zlatarna Celje', 'Prodavnica nakita', 'Mercator Family Shopping Mall, Sarajevo', 'trg', DO, ['celje.svg', 284, 94]),
    f('Zlatarna Dar', 'Prodavnice nakita: Alta, Stara čaršija i SCC', 'Sarajevo', 'trg', DO, ['dar.webp', 420, 129]),
    f('Heta', 'Satovi i nakit', 'Sarajevo', 'trg', DO, ['heta.webp', 371, 188]),
    f('Martimex', 'Prodavnica parfema', 'Sarajevo', 'trg', DO, ['martimex.svg', 400, 53]),
    f('KM Trade', 'Salon specijalne opreme', 'Sarajevo', 'trg', DO, ['kmtrade.webp', 157, 172, 1.1]),
    f('Dodir', 'Beauty salon', 'Sarajevo', 'trg', DO, ['dodir.webp', 197, 50]),
    f('KS', 'Lanac frizerskih salona', 'Sarajevo', 'trg', 'Dizajn i opremanje svih salona'),
    f('Eona', 'Ženska odjeća', 'Sarajevo', 'trg', DO),
    f('KreArtivci', 'Prodajni štand', 'Sarajevo City Center', 'trg', 'Dizajn i opremanje štanda'),
    f('Park Prinčeva', 'Restoran', 'Sarajevo', 'hotel', DO, ['parkprinceva.webp', 150, 214, 1.15]),
    f('Logos', 'Lanac restorana', 'Široki Brijeg', 'hotel', DO),
    f('Octans', 'Coffee bar', 'Luksemburg', 'hotel', 'Dizajn i opremanje coffee bara'),
    f('Bellamy', 'Caffe bar i kuhinja', 'Luksemburg', 'hotel', 'Dizajn i opremanje caffe bara'),
    f('Gatsby & White', 'Osiguravajuća kuća', 'Luksemburg', 'ured', KP),
    f('Taylor Transportation', 'Sjedište firme', 'Sarajevo', 'ured', DO),
    f('Panamera', 'Stambena zgrada', 'Sarajevo', 'stan', 'Dizajn i opremanje enterijera apartmana'),
    f('M-Investment Group', 'Stambeni kompleks', 'Sarajevo', 'stan', 'Dizajn i opremanje enterijera apartmana'),
    f('Country Side Resort', 'Stambeni kompleks, Rawasi Real Estate', '', 'stan', 'Dizajn i opremanje stambenog kompleksa'),
    f('Frutis Apartments', 'Apartmani za najam', 'Bjelašnica', 'stan', DO),
    f('BP Apartments', 'Apartmani za najam', 'Bjelašnica', 'stan', DO),
    f('Swiss Eco Wohnraum', '', 'Švicarska', 'stan', 'Dizajn i opremanje kuhinja')
  ];
  const VRSTE = [['sve', 'Sve'], ['hotel', 'Hoteli i ugostiteljstvo'], ['zdravlje', 'Zdravstvo'], ['ured', 'Banke i uredi'], ['inst', 'Institucije'], ['trg', 'Trgovina'], ['stan', 'Stambeno']];
  const privatni = [
    ['Austrija', [['Beč', 'porodična kuća'], ['Bregenz', 'dvije porodične kuće i dva apartmana']]],
    ['Njemačka', [['Trier', 'apartman'], ['Stuttgart', 'apartman'], ['Minhen', 'apartman i oprema za teretanu']]],
    ['Luksemburg', [['Luksemburg', 'vikendica']]],
    ['Holandija', [['Utrecht', 'apartman'], ['Rotterdam', 'apartman']]],
    ['Francuska', [['Korzika', 'vikendica, kuhinja']]],
    ['Hrvatska', [['Hvar', 'dva apartmana i vikendica'], ['Vis', 'vikendica'], ['Poreč', 'vikendica'], ['Makarska', 'apartman za odmor']]]
  ];
  NA.ref = { firme, VRSTE, privatni, naslov: 'Dizajn enterijera i opremanje korporativnih i komercijalnih prostora',
    foto: [['radovi/swissotel-2', 'Swissôtel Sarajevo', 'Dio za sjedenje u hotelskoj sobi'], ['radovi/ipsa-2', 'IPSA Institut', 'Prostor za odmor s policama i foteljama'], ['radovi/taylor-1', 'Taylor Transportation', 'Recepcija s kamenim pultom'], ['radovi/celje-2', 'Zlatarna Celje', 'Osvijetljene vitrine za nakit'], ['poslovni/banka-klupa', 'NLB Banka', 'Klupa od savijenih lamela'], ['poslovni/bar-octans-sank', 'Octans', 'Šank u baru'], ['poslovni/gema', 'Gema', 'Prodavnica odjeće i obuće'], ['poslovni/apoteka-otok', 'Centralna apoteka', 'Stalci za proizvode']] };

  /* ---------- proizvodi i poslovni prostori ----------
     slike: 'mapa/ime|opis'; ^ ispred imena znači uspravnu fotografiju */
  const p = (kljuc, naziv, kratko, opis, d3, kreni, izvor, slike, stavke) => ({ kljuc, naziv, kratko, opis, d3, kreni, izvor: W + izvor, slike, stavke });
  const proizvodi = [
    p('kuhinje-po-mjeri', 'Kuhinje po mjeri', 'Uz jedan zid, u uglu, s otokom ili šankom.', 'Kuhinja se crta oko vašeg zida, prozora i navika. Birate raspored, fronte, radnu ploču i ono što je u ladicama, a mjere se prate do milimetra.', { tip: 'kuhinja', model: 'drvo', naziv: 'Kuhinja prirodnog izgleda drveta' }, [['kuhinja', 'Složi svoju kuhinju']], 'kuhinje/kuhinje-po-mjeri/',
      ['radovi/drvo-1|Kuhinja sa svijetlim drvetom uz staklenu stijenu', 'radovi/tamna-1|Tamna kuhinja sa šankom prema boravku', 'radovi/hrast-mermer-1|Bijela i drvena kuhinja u uglu', 'blog/river-2|Plavosiva kuhinja s drvenim policama', 'radovi/siva-zlatna-1|Siva kuhinja sa zlatnim ručkama', 'blog/mala|Mala tamna kuhinja u uglu', 'radovi/bijela-l-1|Bijela kuhinja bez ručki', 'radovi/crna-drvo-1|Crna kuhinja s drvenom nišom', 'blog/ideje-2|Podizna fronta i crni zid', 'blog/drvo|Kuhinja u drvenom dekoru s crnim zidom', 'blog/river|Bijela kuhinja u stanu', 'radovi/zelenkasta-1|Sivozelena kuhinja uz jedan zid'],
      ['Raspored prema prostoru, i kada zid nije ravan', 'Gornji elementi do stropa ili otvorene police', 'Ladice, ugaoni elementi i svjetlo ispod gornjih elemenata']),
    p('napredni-materijali', 'Kuhinje od naprednih materijala', 'Mirne ravne plohe, tanke ploče, sakriveno svjetlo.', 'Kompakt ploče, keramika, mat fronte i precizni okovi daju kuhinju s vrlo malo linija. Lijepa je u otvorenom prostoru, jer se uklopi u boravak.', { tip: 'kuhinja', model: 'siva-hrast', naziv: 'Siva kuhinja s drvetom' }, [['kuhinja', 'Složi svoju kuhinju']], 'kuhinje/kuhinje-od-tehnolosko-naprednih-materijala/',
      ['radovi/siva-hrast-1|Siva kuhinja u niši s trpezarijskim stolom', 'proizvodi/kuhinja-l-crna|Crna i bijela kuhinja visokog sjaja', 'radovi/crna-drvo-2|Visoki crni elementi s pećnicom', 'proizvodi/kuhinja-kamen|Ploča izgleda mramora i otvorene ladice', 'radovi/bijeli-otok-1|Bijela kuhinja s velikim otokom', '^radovi/bijeli-otok-2|Osvijetljena niša u otoku', 'blog/japandi|Otok s rebrastom stranicom i police', 'proizvodi/kuhinja-bijela|Bijela kuhinja sa svijetlom oblogom', 'proizvodi/kuhinja-ladice|Unutrašnjost izvučenih ladica', 'blog/stup-2|Visoki sto uz crnu nišu', 'proizvodi/kuhinja-tamna|Tamna kuhinja u uglu', 'radovi/crna-drvo-4|Duboke ladice u otoku'],
      ['Fronte bez ručki ili s urezanim hvatom', 'Tanke radne ploče od kompakta, keramike ili kvarca', 'Svjetlo u spojevima, ne na površini']),
    p('retro-kuhinje', 'Retro kuhinje', 'Fronte s okvirom, vitrine i boja koja se pamti.', 'Profilisane fronte, staklene vitrine i metalne ručke, a iza njih raspored i mehanizmi današnje kuhinje. Boje idu od krem bijele do duboke zelene.', { tip: 'kuhinja', model: 'retro-otok', naziv: 'Bijela retro kuhinja s otokom' }, [['kuhinja', 'Složi retro kuhinju', 'zelena-retro']], 'kuhinje/retro-kuhinje/',
      ['radovi/retro-otok-1|Bijela retro kuhinja s otokom', 'radovi/zelena-retro-1|Zelena kuhinja s vitrinom i napom', 'blog/retro|Svijetlozelena kuhinja s drvenom pločom', '^radovi/zelena-retro-3|Zelena vitrina sa staklom', 'radovi/klasicna-1|Bijela kuhinja uz trpezarijski sto', 'blog/materijali|Krem bijela kuhinja s vitrinama', 'radovi/zelena-trpezarija-2|Zelena kuhinja i okrugli sto', 'blog/kvarc|Otok u kvarcu i visoki elementi', '^radovi/kamen-3|Zlatna slavina na svijetloj ploči', 'radovi/siva-zlatna-2|Vitrina i zlatne ručke', 'blog/neizostavan|Osvijetljena vitrina', 'radovi/retro-otok-2|Obloga izgleda opeke i napa'],
      ['Fronte od medijapana, u boji po izboru', 'Vitrine sa staklom i svjetlom', 'Drvena, kvarcna ili keramička radna ploča']),
    p('dnevni-boravak', 'Dnevni boravak', 'TV zid, police, komode i klupe po mjeri.', 'Boravak treba primiti goste, televizor, knjige i igračke. Namještaj po mjeri to rasporedi uz zidove, pa sredina ostane slobodna.', { tip: 'dnevni', model: 'dnevni-drvo', naziv: 'Dnevni boravak s TV zidom' }, [['dnevni', 'Složi svoj boravak']], 'proizvodi/dnevni-boravak/',
      ['radovi/dnevni-drvo-1|TV zid s osvijetljenim policama', 'proizvodi/dnevni-kamin|Boravak s opekom i drvenim lamelama', '^proizvodi/dnevni-visok|Visoki boravak s policama', 'radovi/biblioteka-1|Zid s policama za knjige', 'proizvodi/dnevni-drveni-strop|Drvene lamele sa svjetlom na stropu', 'proizvodi/dnevni-svijetli|Boravak u svijetlim tonovima', 'proizvodi/dnevni-klupa|Trpezarijski sto uz klupu', 'radovi/dnevni-svijetli-1|Bijele vitrine u boravku', 'proizvodi/dnevni-planina|Topli boravak s kaminom', 'proizvodi/dnevni-stan|TV zid u manjem stanu', 'blog/penthouse-2|Pogled s galerije', 'blog/panamera|Boravak u zgradi Panamera'],
      ['TV zid sa sakrivenim kablovima', 'Biblioteke od poda do stropa', 'Komode, klupe i stolovi u istom dekoru']),
    p('spavace-sobe', 'Spavaće sobe', 'Krevet, uzglavlje, noćni ormarići i ormar.', 'U spavaćoj sobi je važno da ništa ne smeta. Uzglavlje sa svjetlom, tihi ormar i dovoljno prolaza oko kreveta čine veću razliku od ukrasa.', { tip: 'spavaca', model: 'spavaca-zid', naziv: 'Spavaća soba s osvijetljenim uzglavljem' }, [['spavaca', 'Složi spavaću sobu']], 'proizvodi/spavace-sobe/',
      ['radovi/spavaca-topla-1|Krevet i ormar s ogledalom', 'radovi/spavaca-zid-1|Svjetlo iza uzglavlja', '^proizvodi/spavaca-suma|Soba sa šumskim motivom i drvetom', 'proizvodi/spavaca-siva|Siva spavaća soba', 'proizvodi/spavaca-klupa|Krevet s drvenom oblogom', '^proizvodi/spavaca-drvo|Zid obložen drvetom', 'proizvodi/plakar-klizni|Klizni ormar uz krevet', 'proizvodi/plakar-bijeli|Bijeli ormar do stropa'],
      ['Tapecirana ili drvena uzglavlja', 'Ormari do stropa, klizni ili s krilima', 'Svjetlo koje ne blješti s kreveta']),
    p('djecije-sobe', 'Dječije sobe', 'Kreveti na sprat, radni stolovi i mnogo odlaganja.', 'Dječija soba se mijenja svake godine. Zato se rade materijali koji traju i raspored koji ostavlja slobodan pod: krevet gore, sto uz prozor, igračke u ladicama.', { tip: 'djecija', model: 'djecija-kreveti', naziv: 'Dječija soba s krevetom na sprat' }, [['djecija', 'Složi dječiju sobu']], 'proizvodi/djecije-sobe/',
      ['radovi/djecija-kreveti-1|Krevet na sprat i radni sto', 'proizvodi/djecija-dva|Soba za dvoje djece', '^proizvodi/djecija-kucica|Krevet u obliku kućice', 'proizvodi/djecija-radna|Radni sto preko cijelog prozora', 'proizvodi/djecija-police|Krevet ispod visećih elemenata', '^radovi/djecija-kreveti-2|Radni sto za dvoje', 'proizvodi/djecija-siva|Siva soba s krevetom u niši', 'radovi/djecija-galerija-1|Sofa ispod kreveta na galeriji', '^proizvodi/djecija-visoka|Krevet na galeriji', 'proizvodi/djecija-tamna|Soba s drvetom i tamnim zidom'],
      ['Kreveti na sprat i na galeriji', 'Radni stolovi uz prozor, i za dvoje', 'Odlaganje na visini djeteta']),
    p('plakari', 'Plakari i garderobe', 'Klizni, s krilima, otvoreni ili ispod kosine.', 'Plakar po mjeri koristi cijeli zid, i onaj dio do stropa i ispod kosine. Unutrašnjost se slaže prema odjeći koju stvarno imate.', { tip: 'garderoba', model: 'garderoba', naziv: 'Ugaona garderoba' }, [['garderoba', 'Složi garderobu'], ['hodnik', 'Složi hodnik']], 'proizvodi/plakari/',
      ['radovi/garderoba-1|Ugaona garderoba sa svjetlom', 'radovi/plakar-staklo-1|Klizna vrata s ogledalom', '^proizvodi/plakar-kosina|Ormar ispod kosine', 'proizvodi/plakar-krila|Ormar u punoj visini zida', 'proizvodi/plakar-garderoba|Otvorena garderoba', '^radovi/garderoba-2|Police, šipke i ladice', 'proizvodi/plakar-klizni|Klizni ormar u spavaćoj sobi', 'proizvodi/plakar-krevet|Elementi oko kreveta', '^proizvodi/plakar-toaletni|Ormar s toaletnim stolićem', 'proizvodi/plakar-bijeli|Bijeli ormar u niši'],
      ['Klizna ili zglobna vrata', 'Šipke, ladice i police po vašem rasporedu', 'Rješenja za kosine i niše']),
    p('kupatila', 'Kupatila', 'Ormarići, ogledala i niše koje podnose vlagu.', 'Kupatilski namještaj radi u pari i mora ostati lijep. Viseći elementi oslobađaju pod, a mašina za veš može nestati iza fronte od letvica.', { tip: 'kupatilo', model: 'kupatilo-letvice', naziv: 'Kupatilo s drvenim letvicama' }, [['kupatilo', 'Složi kupatilo']], 'proizvodi/kupatila/',
      ['radovi/kupatilo-letvice-1|Umivaonik i osvijetljena niša', '^radovi/kupatilo-letvice-2|Kupatilo s tamnim pločicama i drvetom', 'proizvodi/kupatilo-bijelo|Bijeli element s velikim ogledalom', '^proizvodi/kupatilo-led|Ogledalo sa svjetlom', 'proizvodi/kupatilo-ogledalo|Umivaonik ispod drvene police', '^proizvodi/kupatilo-dva|Element sa dva niza ladica', 'radovi/kupatilo-letvice-4|Vrata od letvica skrivaju mašinu', 'proizvodi/kupatilo-wc|Ormarić iznad WC šolje', '^proizvodi/kupatilo-ormarici|Visoki i viseći ormarići'],
      ['Viseći elementi ispod umivaonika', 'Ogledala sa svjetlom i ormarići u niši', 'Skriveno mjesto za mašinu za veš'])
  ];
  const poslovni = [
    p('kancelarije', 'Kancelarije', 'Recepcije, radna mjesta i sale za sastanke.', 'Kancelarija je prvo što klijent vidi i mjesto gdje tim provodi dan. Recepcija, sala i radni stolovi se rade u istom materijalu, s mjestom za kablove i dokumente.', { tip: 'kancelarija', naziv: 'Kancelarija' }, [['kancelarija', 'Složi kancelariju'], ['dom:ured', 'Cijeli ured s recepcijom']], 'poslovni-prostori/kancelarije/',
      ['radovi/ipsa-1|Sala za sastanke u IPSA Institutu', 'radovi/taylor-1|Recepcija firme Taylor Transportation', 'poslovni/ured-direktor|Kancelarija direktora', '^poslovni/ured-prijem|Prijem firme Gatsby & White', 'radovi/ipsa-2|Prostor za predah s policama', 'poslovni/ured-sto|Okrugli sto za sastanke', 'poslovni/strabag|Prijemni pult firme Strabag', 'poslovni/ured-sala|Dugi konferencijski sto', 'radovi/taylor-3|Tamna sala za sastanke', 'blog/lux|Sto za sastanke u Luksemburgu', 'radovi/ipsa-3|Fotelje i okrugli stolovi', 'radovi/taylor-2|Plakari uz radni pult'],
      ['Recepcije i prijemni pultovi', 'Konferencijski stolovi po mjeri sale', 'Zidne obloge i ormari za dokumente']),
    p('hoteli', 'Hoteli i ugostiteljstvo', 'Hotelske sobe, kafići, barovi i restorani.', 'U hotelu i lokalu namještaj radi od jutra do noći. Mora biti udoban, lak za čišćenje i prepoznatljiv na fotografiji.', { tip: 'ugostiteljstvo', naziv: 'Kafić' }, [['ugostiteljstvo', 'Složi kafić ili restoran'], ['hotel', 'Složi hotelsku sobu']], 'poslovni-prostori/hoteli-i-ugostiteljski-objekti/',
      ['blog/swissotel|Soba u Swissôtelu Sarajevo', 'poslovni/bar-octans-sank|Šank u baru Octans', 'radovi/swissotel-1|Pregrada od drvene rešetke', 'poslovni/bar-octans|Stolovi u baru Octans', 'poslovni/bar-bellamy|Šank u baru Bellamy', 'radovi/swissotel-2|Dio za sjedenje u hotelu', 'blog/octans|Zid s drvenim osmougaonicima', 'poslovni/hotel-radni|Radni sto u hotelskoj sobi', 'blog/octans-2|Šank obložen bakrom', 'radovi/swissotel-4|Hodnik s drvenom oblogom', 'radovi/swissotel-3|TV zid i radni sto', 'poslovni/hotel-ogledalo|Radni kutak s ogledalom'],
      ['Šankovi i zidne obloge', 'Oprema hotelskih soba i apartmana', 'Stolovi i klupe u mjeri prostora']),
    p('banke', 'Banke', 'Šalteri, savjetnički stolovi i čekanje.', 'Filijala mora biti pregledna i povjerljiva u isto vrijeme. U NLB Banci su to riješili drvene obloge, zaobljeni pult i klupe od savijenih lamela.', { tip: 'banka', naziv: 'Banka' }, [['banka', 'Složi filijalu']], 'poslovni-prostori/banke/',
      ['poslovni/banka-klupa|Klupa od lamela uz biljke', 'poslovni/banka-prijem|Zaobljeni prijemni pult', 'poslovni/banka-pult|Radna mjesta savjetnika', 'poslovni/banka-stolovi|Stolovi s pregradom', 'poslovni/banka-lamele|Savijene lamele izbliza', 'poslovni/banka-biljka|Čekaonica s biljkom', 'poslovni/banka-salter|Šalter ispred drvenog zida', 'poslovni/banka-strop|Drveni strop s linijama svjetla'],
      ['Prijemni pultovi i šalteri', 'Savjetnički stolovi s pregradama', 'Mjesta za čekanje']),
    p('apoteke', 'Apoteke', 'Police, stalci, pultovi i izlozi.', 'Kupac treba brzo naći proizvod, a farmaceut imati sve iza sebe. Osvijetljene police i niski stalci daju pregled od ulaza do pulta.', { tip: 'apoteka', naziv: 'Apoteka' }, [['apoteka', 'Složi apoteku'], ['dom:apoteka', 'Apoteka sa skladištem']], 'poslovni-prostori/apoteke/',
      ['poslovni/apoteka-otok|Stalci za proizvode', 'poslovni/apoteka-izlog|Prostor iza staklenog izloga', 'poslovni/apoteka-pult|Pult za izdavanje', '^poslovni/apoteka-police|Zaobljene bijele police', 'poslovni/apoteka-prostor|Pogled kroz prodajni prostor', '^poslovni/apoteka-staklo|Staklene police', 'poslovni/apoteka-ulaz|Ulaz u apoteku'],
      ['Zidne police sa svjetlom', 'Samostojeći stalci', 'Pultovi za izdavanje i savjet']),
    p('optike', 'Optike', 'Zidovi s naočalama i stolovi za savjet.', 'Naočale traže ravnomjerno svjetlo i ogledalo na pravoj visini. Police idu uz zidove, a sredina ostaje za stolove na kojima se bira i mjeri.', { tip: 'optika', model: 'optika', naziv: 'Optika' }, [['optika', 'Složi optiku']], 'poslovni-prostori/optike/',
      ['radovi/optika-1|Prodajni prostor s drvenim pultovima', 'poslovni/optika-zuta|Žuta klupa i osvijetljene police', 'poslovni/optika-krug|Kružna rasvjeta iznad stolova', 'poslovni/optika-sto|Stolovi za savjetovanje', 'poslovni/optika-zid|Zid s naočalama'],
      ['Osvijetljene police za okvire', 'Stolovi za savjet i probu', 'Pult i mjesto za čekanje']),
    p('zlatare', 'Zlatare', 'Vitrine koje pokažu nakit i čuvaju ga.', 'Mali predmeti traže mnogo svjetla i mirnu pozadinu. Staklene vitrine stoje u visini očiju, a rasvjeta je sakrivena u njima.', { tip: 'zlatara', model: 'celje', naziv: 'Zlatara' }, [['zlatara', 'Složi zlataru']], 'poslovni-prostori/zlatare/',
      ['poslovni/zlatara-ulaz|Prodavnica Celje s hodnika', 'radovi/celje-2|Osvijetljene vitrine s nakitom', '^poslovni/zlatara-pult|Pult s drvenom oblogom', 'poslovni/zlatara-dar|Vitrine u prodavnici Dar', 'poslovni/zlatara-vitrine|Niz staklenih vitrina', '^radovi/celje-1|Vitrine u nizu'],
      ['Zidne i samostojeće vitrine', 'Sakrivena rasvjeta', 'Pult za pokazivanje nakita']),
    p('ostalo', 'Saloni, prodavnice i ostalo', 'Frizerski i beauty saloni, moda, parfimerije.', 'Svaka trgovina ima svoj ritam: u jednoj se dugo bira, u drugoj samo uzme i plati. Od toga zavisi gdje ide pult, a gdje police.', { tip: 'prodavnica', model: 'gema', naziv: 'Prodavnica' }, [['prodavnica', 'Složi prodavnicu'], ['salon', 'Složi salon']], 'poslovni-prostori/ostalo/',
      ['poslovni/gema|Prodavnica Gema', 'poslovni/parfimerija|Police s kozmetikom', '^poslovni/salon-ks|Ulaz u frizerski salon KS', 'poslovni/gema-pult|Pult u prodavnici Gema', 'poslovni/parfimerija-luk|Osvijetljene niše s lukom', 'poslovni/gema-obuca|Klupe i police za obuću', 'poslovni/parfimerija-police|Zid s parfemima', 'poslovni/gema-odjeca|Stalci s odjećom'],
      ['Police, stalci i pultovi', 'Oprema frizerskih i beauty salona', 'Štandovi u trgovačkim centrima'])
  ];
  NA.prostori = { proizvodi, poslovni };
})(typeof window !== 'undefined' ? window : globalThis);
