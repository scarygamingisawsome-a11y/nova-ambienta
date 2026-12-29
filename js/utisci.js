/* Utisci klijenata: podaci i prikaz (stranica #utisci, odlomak na referencama i na naslovnoj).
   Imena i smisao su prema objavljenim recenzijama NovaAmbiente.
   sazetak = prepričano ukratko; tekst = doslovna poruka klijenta. Kad se tekst upiše, prikazuje se on, pod navodnicima i bez izmjena. */
(function (root) {
  const NA = root.NA = root.NA || {}, esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const lista = [
    { id: 'cehajic', ime: 'Sadeta i Zlatan Čehajić', sta: 'Kuhinja', citat: 'Sve u svemu, kuhinja izgleda fenomenalno.', sazetak: 'Posebno izdvajaju Eminine savjete, koji su pratili njihovu želju za promjenom. Zadovoljni su materijalom, isporukom i montažom.', tekst: '', teme: ['montaza', 'savjet'], foto: ['utisci/cehajic.jpg', 1200, 913, 'Plava kuhinja s drvenim gornjim elementima i osvijetljenom vitrinom'] },
    { id: 'selava', ime: 'Amila Selava', sta: 'Namještaj po mjeri', naslov: 'Snašli su se i tamo gdje zidovi nisu bili ravni', sazetak: 'Hvali kvalitet i montažu, preciznost majstora i profesionalan odnos. Neravnine u stanu, ostale iza građevinskih radova, uspješno su savladane. Firmu preporučuje prijateljima.', tekst: '', teme: ['montaza'], foto: ['utisci/selava.jpg', 900, 1350, 'Bijela i drvena kuhinja s ugradbenom pećnicom i osvijetljenim stropom'] },
    { id: 'delic', ime: 'Nejra i Armin Delić', sta: 'Stan', naslov: 'Poslije nekoliko salona, ovdje su našli ideje', sazetak: 'U drugim salonima su dobijali 3D prikaze bez karaktera. NovaAmbientu su izabrali zbog širokog izbora materijala i stilova, a uređenje stana prepustili su timu uz tek nekoliko smjernica.', tekst: '', teme: ['savjet'] },
    { id: 'dzomba', ime: 'Jasmina Džomba', sta: 'Kuhinja', naslov: 'Lak dogovor od početka do kraja', sazetak: 'Ističe uspješnu saradnju s arhitekticom i dobar rad ekipe za montažu. Moderna kuhinja je napravljena prema željama, a firma dobija preporuku.', tekst: '', teme: ['montaza', 'savjet'] },
    { id: 'milisic', ime: 'Emina Milišić', sta: '', naslov: 'Isporučeno je ono što je dogovoreno', sazetak: 'Posebno hvali montažere: pristojni su i za svaku prepreku nađu dobro rješenje. Cijelo iskustvo ocjenjuje kao veoma pozitivno.', tekst: '', teme: ['montaza'] },
    { id: 'kalinic', ime: 'Jelena Kalinić', sta: '', naslov: 'Brz crtež i montaža za jedan dan', sazetak: 'Rješenje i crtež su stigli brzo. Izrada je trajala duže zbog nabavke materijala, ali u normalnom roku. Majstori su bili čisti i tihi, a pohvalu dobija i vodoinstalater.', tekst: '', teme: ['montaza', 'savjet'] },
    { id: 'markovic', ime: 'Mirna Marković', sta: 'Kuhinja', naslov: 'Kuhinja je u dom donijela vedrinu', sazetak: 'Rad na kuhinji u vrijeme pandemije opisuje kao kreativan poduhvat. Zahvaljuje na stručnosti, idejama i susretljivosti.', tekst: '', teme: ['savjet'] }
  ];
  const po = id => lista.find(u => u.id === id), koliko = t => lista.filter(u => u.teme.includes(t)).length, potpis = u => `<footer><strong>${esc(u.ime)}</strong>${u.sta ? `<span>${esc(u.sta)}</span>` : ''}</footer>`;
  const rijeci = u => u.tekst ? `<blockquote class="ut-t">„${esc(u.tekst)}“</blockquote>` : `<p class="ut-t">${esc(u.sazetak)}</p>`;
  const slika = (u, sl) => u.foto ? `<div class="ut-s">${sl(u.foto[0], u.foto[3], ` width="${u.foto[1]}" height="${u.foto[2]}"`)}</div>` : '';
  const kartica = (u, sl, h) => `<li class="ut-k${u.foto ? ' ut-foto' : ''}" data-ut="${u.id}">${slika(u, sl)}<article><${h}>${esc(u.naslov)}</${h}>${rijeci(u)}${potpis(u)}</article></li>`;
  const glavni = (sl, dno) => { const u = po('cehajic'); return `<div class="ut-gl">${slika(u, sl)}<article><blockquote class="ut-c">„${esc(u.citat)}“</blockquote>${rijeci(u)}${potpis(u)}${dno || ''}</article></div>`; };
  const brojke = () => `<ul class="ut-br"><li><b>${koliko('montaza')} od ${lista.length}</b> hvali montažu</li><li><b>${koliko('savjet')} od ${lista.length}</b> hvali dizajnere i ideje</li></ul>`;
  const nota = () => lista.some(u => !u.tekst) ? '<p class="ut-nota">Utisci su prepričani ukratko. Pod navodnicima su riječi klijenata.</p>' : '';

  NA.utisci = {
    lista,
    stranica: (sl, glava) => ({ t: 'Utisci klijenata', h: glava('Utisci klijenata', 'Kako su klijenti opisali saradnju, od prvog crteža do zadnjeg dana montaže.') +
      `<section class="red ut-o" aria-label="Izdvojen utisak">${glavni(sl, brojke())}</section>
      <section class="ut-svi" aria-labelledby="ut-n"><div class="red"><h2 id="ut-n">Šta još kažu</h2><ul class="ut-m">${lista.filter(u => u.id !== 'cehajic').map(u => kartica(u, sl, 'h3')).join('')}</ul>${nota()}</div></section>
      <section class="red ut-dno"><h2>Vaš prostor može biti sljedeći</h2><div class="radnje"><a class="dugme veliko" href="#planer">Složi svoj prostor</a><a class="dugme veliko okvir" href="mailto:info@novaambienta.com?subject=${encodeURIComponent('Utisak o saradnji')}">Pošalji svoj utisak</a></div></section>` }),
    odlomak: sl => `<section class="ut-ref" aria-labelledby="ut-rn"><div class="red"><div class="ut-zag"><h2 id="ut-rn">Utisci klijenata</h2><a class="dugme okvir" href="#utisci">Svi utisci</a></div>${glavni(sl)}<ul class="ut-m ut-tri">${['delic', 'milisic', 'kalinic'].map(i => kartica(po(i), sl, 'h3')).join('')}</ul>${nota()}</div></section>`,
    naslovna: sl => glavni(sl, '<p><a class="veza" href="#utisci">Svi utisci klijenata</a></p>')
  };
})(window);
