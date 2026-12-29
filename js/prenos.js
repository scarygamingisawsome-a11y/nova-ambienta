/* Prenos plana na drugi uređaj. Isti zapis stoji u linku (#plan=...) i u svakom PDF-u.
   Ime, telefon, grad i napomena kupca nikad nisu u zapisu. Sve što dođe izvana prvo se očisti, pa tek onda čita. */
(function (root) {
  'use strict';
  const NA = root.NA = root.NA || {}, KLJUC = 'NovaAmbientaPlan', NAJ_KOD = 600000, NAJ_TEKST = 4e6, NAJ_FAJL = 120e6;
  const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const iz64 = t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  /* sažimanje ili raspakivanje; ono što naraste preko granice se prekida */
  async function kroz(tok, ulaz, naj) {
    const w = tok.writable.getWriter(); w.write(ulaz).then(() => w.close()).catch(() => 0);
    const r = tok.readable.getReader(), dij = []; let n = 0;
    for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > naj) { r.cancel().catch(() => 0); throw Error('velik'); } dij.push(value); }
    const u = new Uint8Array(n); let p = 0; for (const d of dij) { u.set(d, p); p += d.length; } return u;
  }

  /* ---------- zapis ---------- */
  function bezLicnog(dom) {
    const d = NA.model.kopija(dom), cisti = m => { m.updatedAt = null; m.step = 1; if (m.brief) { m.brief.city = ''; m.brief.note = ''; m.brief.timing = ''; } (m.spojeno || []).forEach(q => cisti(q.m)); };
    d.brief = {}; d.sobe.forEach(s => cisti(s.m)); return d;
  }
  /* prazna polja se ne pišu, čitač ih sam dopuni; tako je link kraći */
  const tekst = dom => JSON.stringify(bezLicnog(dom), (k, v) => v === null || v === '' || v === false || (Array.isArray(v) ? !v.length : v && typeof v === 'object' && !Object.keys(v).length) ? undefined : v);
  async function upakuj(dom) {
    const u = new TextEncoder().encode(tekst(dom)); if (!root.CompressionStream) return '0' + b64(u);
    try { return '1' + b64(await kroz(new CompressionStream('deflate-raw'), u, NAJ_TEKST)); } catch (e) { return '0' + b64(u); }
  }
  const OZNAKE = new Set(['id', 'openingId', 'veza', 'soba', 'aktivna']);
  const cisti = (k, v) => typeof v !== 'string' ? v : v in {} ? '' : OZNAKE.has(k) ? v.replace(/[^\w-]/g, '').slice(0, 40) : v.replace(/[<>\u0000-\u0008\u000b-\u001f]/g, '').replace(/"/g, '”');
  async function raspakuj(kod) {
    kod = String(kod || ''); if (kod.length > NAJ_KOD || !/^[01][\w-]+$/.test(kod)) throw Error('zapis'); let u = iz64(kod.slice(1));
    if (kod[0] === '1') { if (!root.DecompressionStream) throw Error('preglednik'); u = await kroz(new DecompressionStream('deflate-raw'), u, NAJ_TEKST); }
    const d = NA.dom.ucitaj(JSON.parse(new TextDecoder().decode(u), cisti)); if (!d.sobe.some(s => s.m.projectType)) throw Error('zapis'); return d;
  }

  /* ---------- link ---------- */
  const naMrezi = () => /^https?:$/.test(location.protocol);
  const link = async dom => location.href.split('#')[0] + '#plan=' + await upakuj(dom);
  const kodIzLinka = h => { const n = /^#plan=([\w-]+)/.exec(h || ''); return n ? n[1] : ''; };

  /* ---------- PDF ---------- */
  const uPdf = kod => `/${KLJUC}[${(kod.match(/.{1,8000}/g) || []).map(t => `(${t})`).join('')}]`;
  async function izPdfa(f) {
    if (!f || f.size > NAJ_FAJL) throw Error('fajl'); const cit = b => b.arrayBuffer().then(x => new TextDecoder('latin1').decode(x)), RX = new RegExp('/' + KLJUC + '\\s*\\[([^\\]]+)\\]');
    const p = await cit(f.slice(0, 1e6)); if (!/%PDF-/.test(p.slice(0, 1024))) throw Error('nijepdf');
    const n = RX.exec(p) || (f.size > 1e6 && RX.exec(await cit(f))); if (!n) throw Error('bezplana'); return raspakuj((n[1].match(/[\w-]+/g) || []).join(''));
  }

  NA.prenos = { upakuj, raspakuj, link, naMrezi, kodIzLinka, izPdfa, uPdf, tekst };
})(window);
