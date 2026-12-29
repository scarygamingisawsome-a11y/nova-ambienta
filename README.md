# NovaAmbienta

Prijedlog nove stranice za NovaAmbientu: planer namještaja po mjeri za sobu, cijeli dom i poslovni prostor, 3D prikaz, tlocrt s mjerama i PDF za kupca i za salon. Uz planer su proizvodi, reference, utisci, ključ u ruke i blog.

Obična HTML, CSS i JavaScript stranica, bez biblioteka i bez builda. Za objavu je dovoljno kopirati sve fajlove na server.

## Pokretanje kod sebe
Otvoriti mapu kroz bilo koji lokalni server, na primjer `python -m http.server`, pa u pregledniku otvoriti `http://localhost:8000`.

## Fajlovi
- `index.html`, `style.css`, `stranice.css`, `slaganje.css`: tekst i izgled
- `app.js`, `js/naslovna.js`, `js/stranice.js`: naslovnica, meni i podstranice
- `js/planer.js`, `js/slagac.js`, `js/dom-prikaz.js`: planer
- `js/tlocrt.js`, `js/maketa.js`, `js/pdf.js`: tlocrt, 3D i PDF
- `js/prenos.js`: otvaranje plana na drugom uređaju
- `js/podaci*.js`, `js/utisci.js`: radovi, blog, reference i utisci
- `assets/`: fotografije i fontovi

## Upit
Upit i molba za mjerenje otvaraju gotov e-mail koji kupac sam pošalje. Nema servera, baze ni plaćanja.

## Prije objave
- U `index.html` ukloniti red `<meta name="robots" ...noindex...>`, inače stranicu neće prikazivati Google.
- Ukloniti napomenu „Prijedlog stranice“ u podnožju.

Fotografije radova pripadaju njihovim vlasnicima i nisu slobodne za drugu upotrebu.
