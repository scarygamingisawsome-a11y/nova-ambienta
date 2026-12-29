/* Naslovnica: mjerna linija polako prelazi preko prostora. S jedne strane je nacrt, s druge izvedena kuhinja.
   Slika i dubina su iz iste fotografije, pa se nacrt i kuhinja tačno poklapaju. */
(function (root) {
  'use strict';
  const NA = root.NA, k = document.getElementById('hero-kadar'), pl = document.getElementById('hero-platno'), foto = document.getElementById('hero-foto'); if (!k || !pl) return;
  /* bez prave graficke kartice (crta procesor) stranica prelazi na mirnu verziju */
  NA.slab = (() => { try { const c = document.createElement('canvas'), a = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true }); if (!a) return true; const d = a.getExtension('WEBGL_debug_renderer_info'), ime = String(a.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : a.RENDERER)), e = a.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(ime); } catch (e) { return true; } })();
  const mirno = matchMedia('(prefers-reduced-motion: reduce)').matches; if (mirno || NA.slab || /[?&]bez3d/.test(location.search)) return;
  const gl = pl.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!gl) return;
  const VS = `#version 300 es
  void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0.,1.); }`;
  const FS = `#version 300 es
  precision highp float; uniform sampler2D uF,uD,uN; uniform vec2 uR,uP; uniform vec4 uK; uniform float uL,uM,uDp,uT; out vec4 o;
  /* uK: pomak i mjera slike u kadru; uL: položaj linije; uM: 1 = telefon */
  float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  void main(){ vec2 s=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y)/uR; vec2 u=(s-uK.xy)/uK.zw; vec2 uv=u;
   for(int i=0;i<4;i++){ float d=texture(uD,clamp(uv,0.,1.)).r-.45; uv=u-uP*d; }
   vec3 pap=vec3(.961,.941,.910); float un=smoothstep(0.,.012,uv.x)*smoothstep(1.,.988,uv.x);
   vec3 f=texture(uF,clamp(uv,.001,.999)).rgb; vec2 n=texture(uN,clamp(uv,.001,.999)).rg; if(uM<.5) n.g*=1.-step(uv.x,.545)*step(.36,uv.y)*step(uv.y,.49); float e=uM>.5?s.y:s.x;
   float x=e-uL; float mek=uM>.5?.05:.035; float t=smoothstep(-mek,mek,x); if(uM>.5) t=1.-t;
   /* ivica prema tekstu ostaje papir */
   float rub=uM>.5?1.-smoothstep(uK.y+uK.w*.80,uK.y+uK.w*.985,s.y):smoothstep(uT,uT+.17,s.x);
   vec3 c=mix(pap,vec3(.17,.15,.13),n.r*.85); c=mix(c,vec3(.42,.17,.21),n.g); float cr=max(n.r,n.g)*un*rub;
   vec3 nac=mix(pap,c,un*rub); vec3 fo=mix(pap,f,rub*un); vec3 b=mix(nac,fo,t);
   /* svjetlo koje prati liniju preko materijala */
   float g=exp(-x*x/(mek*mek*5.)); b+=vec3(1.,.78,.5)*g*.10*rub*un*(.2+.8*t)*(uM>.5?step(x,.02):1.);
   float w=1.4*uDp/(uM>.5?uR.y:uR.x); float li=1.-smoothstep(w*.5,w*1.3,abs(x)); float du=uM>.5?smoothstep(.0,.06,s.x)*smoothstep(1.,.94,s.x):smoothstep(0.,.07,s.y)*smoothstep(1.,.93,s.y); b=mix(b,vec3(.322,.169,.196),li*du*.95);
   /* podioci na liniji, kao na metru */
   float q=(uM>.5?s.x*uR.x:s.y*uR.y)/uDp; float m=mod(q,12.); float dg=mod(q,60.)<12.?11.:6.; float pd=(1.-smoothstep(.6,1.1,min(m,12.-m)))*step(0.,x*(uM>.5?-1.:1.)*(uM>.5?uR.y:uR.x)/uDp)*step(abs(x)*(uM>.5?uR.y:uR.x)/uDp,dg); b=mix(b,vec3(.322,.169,.196),pd*du*.8);
   o=vec4(b+(h1(gl_FragCoord.xy)-.5)/255.,1.); }`;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); const fs = sh(gl.FRAGMENT_SHADER, FS); gl.attachShader(p, fs); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('naslovna: ' + gl.getShaderInfoLog(fs)); return; }
  gl.useProgram(p); const U = {}; for (const n of ['uF', 'uD', 'uN', 'uR', 'uP', 'uK', 'uL', 'uM', 'uDp', 'uT']) U[n] = gl.getUniformLocation(p, n); gl.bindVertexArray(gl.createVertexArray());
  const slika = s => new Promise((ok, ne) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ne; i.src = s; }), tex = (i, n) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); };
  let w = 0, h = 0, dp = 1, kv = 1, K = [0, 0, 1, 1], tel = false, t = 0, lin = null, cilj = null, vuce = false, pusti = 0, mx = 0, my = 0, cx = 0, cy = 0, spor = 0, tesko = 0;
  function mjeri() {
    w = pl.clientWidth; h = pl.clientHeight; tel = innerWidth < 768; dp = Math.min(root.devicePixelRatio || 1, tel ? 2 : 1.75) * kv; pl.width = Math.round(w * dp); pl.height = Math.round(h * dp);
    /* desktop: kadar slijeva počinje iza naslova i izlazi desno; telefon: gornji dio */
    if (tel) { const vis = Math.max(210, Math.min(440, innerHeight * .44)), a = 16 / 9, sw = Math.max(w * 1.06, vis * a), sv = sw / a; K = [(w * .5 - sw * .57) / w, (vis - sv) * .55 / h, sw / w, sv / h]; K.vis = vis / h; } else { const sw = Math.max(w * .80, h * 1.075 * 16 / 9), sv = sw * 9 / 16, om = Math.min(1, Math.max(0, (w / h - .95) / .7)), x = Math.max(w - sw * .97, w * .74 - sw * (.52 + .2 * om)); K = [x / w, 0, sw / w, sv / h]; }
  }
  const raspon = () => tel ? [K.vis * .30, K.vis * .87] : w < 1100 ? [.52, .84] : [.43, .80];
  function crtaj(dt) {
    if (!w) return; t += dt; const [a, b] = raspon(), f = (Math.sin(t * .21 + .35) * .5 + .5), au = tel ? a + (b - a) * (.12 + .88 * f) : a + (b - a) * (1 - f); if (!vuce && pusti > 0) pusti -= dt; const c = vuce || pusti > 0 ? cilj : au; if (lin == null) lin = au; lin += (c - lin) * (1 - Math.exp(-dt * (vuce ? 12 : 1.1)));
    cx += (mx - cx) * (1 - Math.exp(-dt * 2)); cy += (my - cy) * (1 - Math.exp(-dt * 2)); const px = (Math.sin(t * .27) * .010 + cx * .008), py = Math.cos(t * .21) * .005 + cy * .004;
    gl.viewport(0, 0, pl.width, pl.height); gl.uniform1i(U.uF, 0); gl.uniform1i(U.uD, 1); gl.uniform1i(U.uN, 2); gl.uniform2f(U.uR, pl.width, pl.height); gl.uniform2f(U.uP, px, py); gl.uniform4f(U.uK, K[0], K[1], K[2], K[3]); if (tel) gl.uniform4f(U.uK, K[0], K[1], K[2], K[3]); gl.uniform1f(U.uL, lin); gl.uniform1f(U.uM, tel ? 1 : 0); gl.uniform1f(U.uDp, dp); gl.uniform1f(U.uT, w < 1100 ? .47 : .37); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  let vid = true, radi = false, zad = 0;
  function petlja(n) { radi = false; if (!vid || document.hidden) { zad = 0; return; } const ms = zad ? n - zad : 16; zad = n; if (ms > 34 && ms < 900) { spor += ms > 80 ? 4 : 1; if (spor > 20 && kv > .55) { kv *= .8; spor = 0; mjeri(); } if (ms > 90 && kv <= .55 && ++tesko > 14) { vid = false; k.classList.remove('zivo'); pl.style.display = 'none'; return; } } else if (spor) spor--; crtaj(Math.min(.05, Math.max(.001, ms / 1000))); radi = true; requestAnimationFrame(petlja); }
  const kreni = () => { if (!radi) { radi = true; requestAnimationFrame(petlja); } };
  Promise.all([slika('assets/naslovna.webp'), slika('assets/naslovna-dubina.webp'), slika('assets/naslovna-nacrt.webp')]).then(s => {
    try { s.forEach(tex); } catch (e) { return; } mjeri(); crtaj(.016); k.classList.add('zivo'); new ResizeObserver(mjeri).observe(pl); new IntersectionObserver(e => { vid = e[e.length - 1].isIntersecting; if (vid) kreni(); }).observe(k); document.addEventListener('visibilitychange', kreni); kreni();
    const na = e => { const r = pl.getBoundingClientRect(), [a, b] = raspon(), v2 = tel ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width; cilj = Math.min(b + (tel ? 0 : .06), Math.max(a, v2)); };
    pl.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; vuce = true; na(e); pl.setPointerCapture(e.pointerId); }); pl.addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; if (vuce) na(e); }); const kr = () => { if (vuce) { vuce = false; pusti = 2.5; } }; pl.addEventListener('pointerup', kr); pl.addEventListener('pointercancel', kr);
  }).catch(() => { /* ostaje fotografija */ });
  pl.addEventListener('webglcontextlost', () => { vid = false; k.classList.remove('zivo'); });
})(window);
