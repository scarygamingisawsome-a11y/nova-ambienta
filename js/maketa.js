/* Maketa: 3D prikaz prostorije iz istog modela kao tlocrt. Čist WebGL2, bez biblioteka.
   Jedan skriveni kontekst crta sve prikaze, a svaki prikaz je obično 2D platno. */
(function (root) {
  'use strict';
  const NA = root.NA = root.NA || {};
  const PI = Math.PI, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, st = (v, a, b) => min(b, max(a, v)), lin = (a, b, t) => a + (b - a) * t, meko = t => { t = st(t, 0, 1); return t * t * (3 - 2 * t); }, izlaz = t => 1 - Math.pow(1 - st(t, 0, 1), 3);

  /* ---------- matrice ---------- */
  const mul = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; r[i * 4 + j] = s; } return r; };
  const nor = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, krs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ska = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  function pogled(o, c, g) { const z = nor([o[0] - c[0], o[1] - c[1], o[2] - c[2]]), x = nor(krs(g || [0, 1, 0], z)), y = krs(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -ska(x, o), -ska(y, o), -ska(z, o), 1]); }
  const orto = (r, d) => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -1 / d, 0, 0, 0, 0, 1]);
  const persp = (fy, as, n, f, ox, oy) => { const t = 1 / Math.tan(fy / 2); return new Float32Array([t / as, 0, 0, 0, 0, t, 0, 0, -(ox || 0), -(oy || 0), (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
  const boja = h => [1, 3, 5].map(i => Math.pow(parseInt(h.substr(i, 2), 16) / 255, 2.2));

  /* materijali */
  const M = { mat: 0, zid: 1, drvo: 2, drvoV: 3, pod: 4, mermer: 5, staklo: 6, metal: 7, tkanina: 8, svjetlo: 9, sjena: 10, okno: 11, papir: 12, beton: 13, opeka: 14, plocice: 15, lak: 16, kamen: 17, drvoS: 18, zrcalo: 19, podP: 20, papirK: 0 };
  const STIL = {
    drvo: { f: '#9a9f94', d: '#c39f78', dm: M.drvo, z: '#efe9de', p: '#cdb08a', t: '#5b2c34' },
    svijetlo: { f: '#efece4', d: '#e6e1d6', dm: M.mat, z: '#ece4d8', p: '#d9b88d', t: '#6f7f6b' },
    tamno: { f: '#33322f', d: '#8a5c3a', dm: M.drvo, z: '#e6dfd3', p: '#b98a5c', t: '#b98a4a' }
  };

  /* ---------- skriveni WebGL ---------- */
  let G = null, probano = false;
  const VS = `#version 300 es
  precision highp float; layout(location=0) in vec3 n; layout(location=1) in vec3 z; layout(location=2) in vec4 a; layout(location=3) in vec4 b; layout(location=4) in vec4 c; layout(location=5) in vec4 d;
  uniform mat4 V,P; out vec3 vW,vN,vL,vH; out vec3 vLN; flat out vec4 vC,vD; flat out float vM; out float vZ;
  void main(){ float r=min(a.w,min(b.x,min(b.y,b.z))); vec3 q=z*(b.xyz-r)+n*r; vL=q; vLN=n; vH=b.xyz; mat3 R=mat3(d.x,0.,-d.y, 0.,1.,0., d.y,0.,d.x); vW=a.xyz+R*q; vN=R*n; vC=c; vD=d; vM=b.w; vec4 e=V*vec4(vW,1.); vZ=-e.z; gl_Position=P*e; }`;
  const FG = `#version 300 es
  precision highp float; in vec3 vN; in float vZ; uniform mat4 V; uniform float uF; flat in vec4 vC; flat in float vM; in vec3 vW,vL,vH,vLN; flat in vec4 vD; out vec4 o;
  void main(){ if(vC.a<.6||vM>8.5&&vM<9.5||vM>10.5&&vM<11.5) discard; vec3 n=normalize(mat3(V)*vN); float d=clamp(vZ/uF,0.,.9999)*255.; o=vec4(n.xy*.5+.5,floor(d)/255.,fract(d)); }`;
  const FD = `#version 300 es
  precision mediump float; flat in vec4 vC; flat in float vM; void main(){ if(vC.a<.6||vM>8.5&&vM<11.5) discard; }`;
  const VK = `#version 300 es
  void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0.,1.); }`;
  const FA = `#version 300 es
  precision highp float; uniform sampler2D uG; uniform vec2 uR,uS; uniform vec4 uP; uniform float uF; out vec4 o;
  float dz(vec2 u){ vec2 q=texture(uG,u*uS).ba; return (q.x*255.+q.y)/255.*uF; }
  vec3 pz(vec2 u,float z){ return vec3((u*2.-1.+uP.zw)/uP.xy*z,-z); }
  void main(){ vec2 u=gl_FragCoord.xy/uR; float z=dz(u); if(z>uF*.99){ o=vec4(1.,1.,0.,1.); return; } vec2 d1=vec2(2.,0.)/uR,d2=d1.yx*uR.x/uR.y; float zl=dz(u-d1),zr=dz(u+d1),zu=dz(u-d2),zo=dz(u+d2); if(min(z-zl,z-zr)>.002){ u+=d1; z=zr; } else if(min(z-zu,z-zo)>.002){ u+=d2; z=zo; } vec2 e=texture(uG,u*uS).rg*2.-1.,ea=texture(uG,(u-d1*1.5)*uS).rg*2.-1.,eb=texture(uG,(u+d1*1.5)*uS).rg*2.-1.,ec=texture(uG,(u-d2*1.5)*uS).rg*2.-1.,ed=texture(uG,(u+d2*1.5)*uS).rg*2.-1.; if(distance(ea,eb)<.06&&distance(e,ea)>.08) e=ea; else if(distance(ec,ed)<.06&&distance(e,ec)>.08) e=ec; vec3 n=vec3(e,sqrt(max(0.,1.-dot(e,e)))); vec3 p=pz(u,z);
   ivec2 k=ivec2(gl_FragCoord.xy)&3; float f=float((k.x*5+k.y*3+((k.x^k.y)*7))&15)/16.*6.2831; float s=0.; vec2 rr=vec2(.42)*uP.xy*.5/z; const int N=12;
   for(int i=0;i<N;i++){ float t=(float(i)+.5)/float(N),a=f+t*6.2831*3.; vec2 w=u+vec2(cos(a),sin(a))*rr*t; if(w.x<0.||w.y<0.||w.x>1.||w.y>1.) continue; vec3 v=pz(w,dz(w))-p; float q=dot(v,v); s+=max(0.,dot(v,n)-.016-z*.0008)/(q+.014)*step(q,.2); }
   o=vec4(exp(-s*.108),z/uF,0.,1.); }`;
  const FB = `#version 300 es
  precision highp float; uniform sampler2D uA; uniform vec2 uR,uS; out vec4 o;
  void main(){ vec2 t=1./uR; vec2 u=gl_FragCoord.xy*t; float z=texture(uA,u*uS).g,s=0.,w=0.; for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){ vec2 q=texture(uA,(u+(vec2(x,y)+.5)*t)*uS).rg; float k=exp(-abs(q.g-z)*260.)+1e-4; s+=q.r*k; w+=k; } o=vec4(s/w,z,0.,1.); }`;
  const FM = `#version 300 es
  precision highp float; precision highp sampler2DShadow;
  in vec3 vW,vN,vL,vH,vLN; flat in vec4 vC,vD; flat in float vM; in float vZ; uniform vec3 uO,uL,uT; uniform mat4 uLM,uTM; uniform sampler2DShadow uLS,uTS; uniform sampler2D uA; uniform vec2 uR,uS; uniform vec4 uJ; uniform vec4 uQ[8]; out vec4 o;
  float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
  float fb(vec2 p){ return ns(p)*.55+ns(p*2.1+7.3)*.28+ns(p*4.3+3.1)*.17; }
  vec3 drv(vec3 c,vec2 u,float s){ float w=fwidth(u.y); float n=fb(vec2(u.x*1.3+s*17.,u.y*9.+s*31.)); float g=sin(u.y*70.+n*13.+s*40.); float f=ns(vec2(u.x*7.,u.y*260.)+s*9.); c*=.86+.22*n; c*=1.-.085*smoothstep(.2,1.,g)*(1.-smoothstep(.004,.02,w)); c*=1.-.09*f*(1.-smoothstep(.0015,.005,w)); return c*mix(vec3(1.),vec3(1.05,1.,.93),n); }
  vec2 PO(int i){ float a=float(i)*2.39996,r=sqrt((float(i)+.5)/12.); return vec2(cos(a),sin(a))*r; }
  float sj(sampler2DShadow m,mat4 M4,vec3 w,vec3 n,float r,float b){ vec4 p=M4*vec4(w+n*b,1.); vec3 q=p.xyz*.5+.5; if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.)))) return 1.; float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831,s=0.; mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a)); for(int i=0;i<12;i++) s+=texture(m,vec3(q.xy+R*PO(i)*r,q.z-.0012)); return s/12.; }
  void main(){ vec3 n=normalize(vN),v=normalize(uO-vW); float mt=floor(vM+.5),gw=max(0.,vM-mt)*2.5; float ao=texture(uA,gl_FragCoord.xy/uR*uS).r; float ts=sj(uTS,uTM,vW,n,.022*uJ.z,.02);
   if(mt==10.){ float t=min(ts,1.)*mix(.35,1.,ao); vec2 e=abs(vL.xz)/vH.xz; float k=1.-smoothstep(.55,1.,max(e.x,e.y)); o=vec4(vec3(.16,.12,.09)*0.,(1.-t)*.42*k*vC.a); o.rgb=vec3(.10,.07,.05)*o.a; return; }
   if(mt==9.){ vec3 c=vC.rgb*mix(.35,2.2,uJ.x); c=1.-exp(-c*1.25); o=vec4(pow(c,vec3(1./2.2)),1.)*vC.a; return; }
   vec3 c=vC.rgb; float ru=.8,sp=.04,mtl=0.; vec3 l=vL; vec3 an=abs(vLN); vec2 u=an.z>.6?l.xy:an.x>.6?l.zy:l.xz; float s=vD.w;
   if(mt==1.){ c*=.965+.05*fb(vW.xz*3.+vW.y*2.); }
   else if(mt==2.){ c=drv(c,u,s); ru=.55; } else if(mt==3.){ c=drv(c,u.yx,s); ru=.55; }
   else if(mt==4.){ if(an.y>.5){ float r=floor(vW.z/.16); float x=vW.x+h1(vec2(r,3.))*2.; float k=floor(x/1.35); vec2 f=vec2(fract(x/1.35)*1.35,fract(vW.z/.16)*.16); float w=fwidth(vW.z)*1.2; float e=min(min(f.x,1.35-f.x),min(f.y,.16-f.y)); c=drv(c*(.9+.2*h1(vec2(k,r))),vec2(x,vW.z),h1(vec2(r,k))); c*=mix(.62,1.,smoothstep(0.,.0025+w,e)*.999+.001*w); } ru=.42; }
   else if(mt==5.){ vec2 q=u*1.5+s*7.; float w=fb(q*1.3)*1.6; float a=abs(fb(q+w)-.5),b=abs(fb(q*2.3-w+4.)-.5); c*=1.-.3*(1.-smoothstep(0.,.035,a))-.13*(1.-smoothstep(0.,.03,b)); c*=.97+.05*fb(q*.8); if(dot(vC.rgb,vec3(.3,.6,.1))<.2) c+=vec3(.26,.27,.27)*(1.-smoothstep(0.,.02,a)); ru=.2; }
   else if(mt==6.){ ru=.08; sp=.06; } else if(mt==7.){ ru=.28; mtl=1.; } else if(mt==8.){ c*=.93+.12*ns(u*420.); ru=.95; } else if(mt==11.){ ru=.05; } else if(mt==12.){ ru=.95; }
   else if(mt>12.5){ vec2 xz=vW.xz; float lx=dot(xz,vec2(vD.x,-vD.y)),lz=dot(xz,vD.yx); vec2 g=an.y>.6?vec2(lx,lz):an.z>.6?vec2(lx,vW.y):vec2(lz,vW.y); vec3 tx=an.x>.6?vec3(vD.y,0.,vD.x):vec3(vD.x,0.,-vD.y),ty=an.y>.6?vec3(vD.y,0.,vD.x):vec3(0.,1.,0.); float aa=length(fwidth(g));
    if(mt==13.){ float f=fb(g*1.5+3.),k=fb(g*7.+f*3.); c*=.74+.30*f+.22*k; c*=1.-.16*smoothstep(.72,.95,ns(g*85.))*(1.-smoothstep(.004,.014,aa)); ru=.68; }
    else if(mt==14.){ float r=floor(g.y/.069); float x=g.x/.232+.5*mod(r,2.)+(h1(vec2(r+40.,1.))-.5)*.25; vec2 id=vec2(floor(x)+90.,r+40.),f=vec2(fract(x)*.232,fract(g.y/.069)*.069); vec2 q=min(f,vec2(.232,.069)-f); float e=min(q.x,q.y)+(ns(g*70.)-.5)*.003; float m=smoothstep(.0035,.0062+aa,e); float t=h1(id),t2=h1(id+7.3); gw*=.55; vec3 bk=c*(.60+.62*t)*mix(vec3(1.),vec3(1.05,.9,.82),t2); if(t2>.86) bk=mix(bk,vec3(.42,.33,.26),.55); bk*=.78+.42*fb(g*38.+t*20.); c=mix(vec3(.36,.30,.245)*(.85+.3*ns(g*120.)),bk,m); vec2 s=sign(f-vec2(.116,.0345)); float ed=(1.-smoothstep(.004,.011,e))*(1.-smoothstep(.002,.012,aa)); n=normalize(n+(q.x<q.y?tx*s.x:ty*s.y)*ed*.55); ru=.85; }
    else if(mt==15.){ const float T=.1; vec2 id=floor(g/T),f=fract(g/T)-.5; float t=h1(id+vec2(31.,17.)),k=floor(t*5.); vec2 q=.5-abs(f); float e=min(q.x,q.y); float fd=1.-smoothstep(.003,.016,aa); vec2 w; if(k<1.) w=vec2(0.,sin(f.y*31.4)); else if(k<2.) w=vec2(sin(f.x*31.4),0.); else if(k<3.) w=sin(length(f)*44.)*normalize(f+1e-4); else if(k<4.) w=sin((abs(f.x)+abs(f.y))*31.4)*sign(f)*.7; else w=vec2(0.); w*=smoothstep(.05,.10,e); n=normalize(n+(tx*w.x+ty*w.y)*.34*fd); c*=.90+.16*h1(id+vec2(3.,55.)); c*=1.-.10*(w.x+w.y)*fd; float gr=1.-smoothstep(.016,.034+aa*4.,e); c*=1.-.24*gr; vec2 s=-sign(f); n=normalize(n-(q.x<q.y?tx*s.x:ty*s.y)*(1.-smoothstep(.02,.07,e))*.3*fd); ru=.34; }
    else if(mt==16.){ ru=.5; sp=.045; }
    else if(mt==17.){ float tam=1.-smoothstep(.10,.30,dot(c,vec3(.3,.6,.1))); vec2 q=mat2(.82,.57,-.57,.82)*(g*1.3+vec2(2.7,5.1)); float w=fb(q*vec2(1.1,1.7)); vec2 p=q*vec2(.75,1.5)+vec2(w*1.5,w*.9); float a=abs(fb(p)-.47),b=abs(fb(p*2.7+9.)-.5),d=fb(q*1.3+4.); float v1=1.-smoothstep(.0,.010+.04*d*d,a),v2=(1.-smoothstep(.0,.02,b))*smoothstep(.4,.62,d); float ha=1.-smoothstep(0.,.13,a); vec3 lt=c*(1.-.055*ha)*mix(vec3(1.),vec3(.52,.50,.48),clamp(v1*.62+v2*.26,0.,1.)); vec3 dk=c*(.75+.6*fb(q*5.))+vec3(.30,.31,.31)*(v1*.26*smoothstep(.35,.6,d)+v2*.16)+vec3(.05)*smoothstep(.75,.95,ns(g*150.))*(1.-smoothstep(.002,.008,aa)); c=mix(lt,dk,tam); ru=mix(.2,.3,tam); }
    else if(mt==18.){ c=drv(c,g,s); ru=.5; }
    else if(mt==19.){ ru=.02; mtl=1.; }
    else if(mt==20.){ const float T=.6; vec2 id=floor(g/T),f=fract(g/T)*T; vec2 q=min(f,T-f); float e=min(q.x,q.y),t=h1(id+vec2(13.,57.)); c*=(.955+.07*t)*(.95+.09*fb(g*2.3+t*20.)); c*=mix(.72,1.,smoothstep(.001,.0035+aa*.9,e)); ru=.3; } }
   vec3 gl=vec3(.80,.755,.69)*(.97+.03*fb(vW.xz*4.)); float kl=vD.z; c=mix(c,gl,kl); mtl*=1.-kl; ru=mix(ru,.9,kl); float nv=max(dot(n,v),.001);
   float sl=max(dot(n,uL),0.); float ss=sl>0.&&uJ.y>0.?sj(uLS,uLM,vW,n,.0032*uJ.z,.012):0.; vec3 sun=vec3(1.,.86,.66)*uJ.y*sl*ss; float tl=max(dot(n,uT),0.);
   vec3 am=mix(vec3(.52,.44,.36),vec3(.86,.88,.92),n.y*.5+.5)*mix(.62,.40,uJ.x); vec3 E=am*mix(.28,1.,ao)+vec3(1.,.97,.92)*tl*ts*.82*mix(1.,.5,uJ.x)*mix(.6,1.,ao)+sun; E+=vec3(1.,.74,.46)*uJ.x*.16*ao; if(uJ.x>.02) for(int i=0;i<8;i++){ if(uQ[i].w<=0.) continue; vec3 q=uQ[i].xyz-vW; float q2=dot(q,q); E+=vec3(1.,.70,.40)*uJ.x*uQ[i].w*max(dot(n,q)/sqrt(q2)*.8+.2,0.)*mix(.5,1.,ao)/(.16+q2*1.5); }
   if(gw>.01){ float y=vL.y/vH.y*.5+.5; vec2 e=1.-abs(vL.xz)/vH.xz; E+=vec3(1.,.74,.45)*gw*(.34+1.15*y*y*y)*smoothstep(0.,.16,(vH.x-abs(vL.x)+.13))*mix(1.,1.25,uJ.x)*mix(.7,1.,ao); }
   vec3 df=c*(1.-mtl)*E; vec3 r=reflect(-v,n); float F=sp+(1.-sp)*pow(1.-nv,5.)*(1.-ru*.75); float en=smoothstep(-.3,.9,r.y); vec3 ev=mix(vec3(.24,.2,.17),vec3(1.05,1.,.94),en); ev+=vec3(1.1)*smoothstep(.02,.0,abs(fract(r.x*1.4+.1)-.5)-.16)*smoothstep(.05,.3,r.y)*(1.-smoothstep(.5,.75,r.y))*(1.-ru); ev*=mix(.35,1.,ao); if(mt==19.) ev=mix(vec3(.50,.47,.43),vec3(1.,.985,.96),smoothstep(-1.,.55,r.y))*(.92+.14*smoothstep(.42,.5,fract(dot(vW,vec3(.55,.62,.55))*.8))*smoothstep(.72,.64,fract(dot(vW,vec3(.55,.62,.55))*.8)));
   vec3 hh=normalize(uL+v); float pw=exp2(10.*(1.-ru)+1.); float sg=pow(max(dot(n,hh),0.),pw)*(pw+2.)*.06*ss*uJ.y*sl; vec3 h2=normalize(uT+v); sg+=pow(max(dot(n,h2),0.),pw)*(pw+2.)*.022*ts;
   vec3 sc=mix(vec3(F),c,mtl); vec3 col=df+ev*sc*(1.-ru*.55)+vec3(1.,.93,.82)*sg*mix(vec3(sp*3.),c,mtl); if(mt==8.) col+=c*pow(1.-nv,2.5)*.55*ao;
   col*=.98; col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14); col=mix(vec3(dot(col,vec3(.3,.6,.1))),col,1.08); col=pow(clamp(col,0.,1.),vec3(1./2.2)); col+=(h1(gl_FragCoord.xy)-.5)/255.;
   float al=vC.a; if(mt==11.) al*=.18+.5*F; o=vec4(col*al,al); }`;

  function napravi() {
    if (probano) return G; probano = true;
    if (/[?&]bez3d/.test(location.search)) return null;
    const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!gl) return null;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('maketa: ' + (gl.getProgramInfoLog(p) || '') + gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('')); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
    let g; try { g = { cv, gl, G: pr(VS, FG), D: pr(VS, FD), A: pr(VK, FA), B: pr(VK, FB), M: pr(VS, FM) }; } catch (e) { console.warn(e.message); return null; }
    /* zaobljena kocka: svaka tačka zna svoj ugao i pravac zaobljenja */
    const K = 2, nn = [], zz = [], ix = [], T = []; for (let i = 0; i <= K; i++) T.push([-1, Math.tan((1 - i / K) * PI / 4)]); for (let i = K; i >= 0; i--) T.push([1, Math.tan((1 - i / K) * PI / 4)]);
    for (let os = 0; os < 3; os++) for (const sg of [-1, 1]) { const o0 = nn.length / 3, m = T.length; for (const [sa, ta] of T) for (const [sb, tb] of T) { const a = [0, 0, 0], c = [0, 0, 0], q = (os + 1) % 3, w = (os + 2) % 3; a[os] = sg; a[q] = sa * ta; a[w] = sb * tb; c[os] = sg; c[q] = sa; c[w] = sb; nn.push(...nor(a)); zz.push(...c); } for (let i = 0; i < m - 1; i++) for (let j = 0; j < m - 1; j++) { const a = o0 + i * m + j, b = a + 1, c = a + m, d = c + 1; sg > 0 ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); } }
    /* ostali oblici u istim koordinatama [-1, 1]: valjak, krug prema naprijed, napa, abažur, saksija, lopta, list */
    g.ob = [[0, ix.length]]; { const kr = PI * 2; const dodaj = (V, F, poN) => { const o0 = nn.length / 3, od = ix.length; for (const [n, z] of V) { nn.push(...nor(n)); zz.push(...z); } for (const f of F) { const [a, b, c] = f.map(i => V[i]), u = [0, 1, 2].map(i => b[1][i] - a[1][i] + (b[0][i] - a[0][i]) * .01), v = [0, 1, 2].map(i => c[1][i] - a[1][i] + (c[0][i] - a[0][i]) * .01), q = krs(u, v), s = [0, 1, 2].map(i => a[0][i] + b[0][i] + c[0][i]), w = poN ? krs([0, 1, 2].map(i => b[1][i] - a[1][i]), [0, 1, 2].map(i => c[1][i] - a[1][i])) : q; ska(w, s) < 0 ? ix.push(o0 + f[0], o0 + f[2], o0 + f[1]) : ix.push(o0 + f[0], o0 + f[1], o0 + f[2]); } g.ob.push([od, ix.length - od]); };
      const tok = (a, c, ny, os) => { const N = 28, V = [], F = [], pr = [[0, -1, 0, -1], [a, -1, 0, -1], [a, -1, .7, -.7], [a, -1, 1, ny], [c, 1, 1, ny], [c, 1, .7, .7], [c, 1, 0, 1], [0, 1, 0, 1]]; for (const [r, y, nr, n] of pr) for (let i = 0; i <= N; i++) { const f = i / N * kr, C = cos(f), S = sin(f), p = [r * C, y, r * S], q = [nr * C, n, nr * S]; V.push(os ? [[q[0], q[2], q[1]], [p[0], p[2], p[1]]] : [q, p]); } for (let j = 0; j < 7; j++) for (let i = 0; i < N; i++) { const k = j * (N + 1) + i, l = k + N + 1; F.push([k, l, k + 1], [k + 1, l, l + 1]); } dodaj(V, F); };
      tok(1, 1, 0); tok(1, 1, 0, 1); { const V = [], F = [], n0 = nn.length / 3; for (let i = 0; i < n0 && i < 216; i++) { const n = nn.slice(i * 3, i * 3 + 3), z = zz.slice(i * 3, i * 3 + 3); if (Math.abs(n[1]) < .5) n[1] += n[2] < -.7 ? 0 : .75; V.push([n, z[1] > 0 ? [z[0] * .42, 1, -1 + (z[2] + 1) * .5] : z]); } for (let i = 0; i < g.ob[0][1]; i += 3) F.push([ix[i], ix[i + 1], ix[i + 2]]); dodaj(V, F); }
      tok(1, .62, .3); tok(.68, 1, -.25); { const V = [], F = [], N = 14, L = 9; for (let j = 0; j <= L; j++) for (let i = 0; i <= N; i++) { const a = j / L * PI, f = i / N * kr, p = [sin(a) * cos(f), -cos(a), sin(a) * sin(f)]; V.push([p, p]); } for (let j = 0; j < L; j++) for (let i = 0; i < N; i++) { const k = j * (N + 1) + i, l = k + N + 1; F.push([k, l, k + 1], [k + 1, l, l + 1]); } dodaj(V, F); }
      { const V = [], F = [], N = 7; for (const s of [1, -1]) for (let i = 0; i <= N; i++) { const t = i / N, y = -1 + 2 * sin(t * 2.25) / 1 * (t < .7 ? 1 : 1), sr = Math.pow(sin(PI * min(1, .06 + t * .94)), .75), ny = 1, nx = -cos(t * 2.25) * 1.4; for (const k of [-1, 0, 1]) V.push([[nx * s, ny * s, -k * .35 * s], [t * 2 - 1, y - (k ? 0 : .10), k * sr]]); } const m = (N + 1) * 3; for (const q of [0, 1]) for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) { const a = q * m + i * 3 + k; F.push([a, a + 3, a + 1], [a + 1, a + 3, a + 4]); } dodaj(V, F); }
      { const V = [], F = [], N = 24; for (const z of [1, -1]) { const o = V.length; V.push([[0, 0, z], [-1, 1, z]]); for (let i = 0; i <= N; i++) { const t = i / N * PI / 2; V.push([[0, 0, z], [1 - 2 * cos(t), -1 + 2 * sin(t), z]]); if (i) F.push([o, o + i, o + i + 1]); } } const o = V.length; for (let i = 0; i <= N; i++) { const t = i / N * PI / 2; for (const z of [1, -1]) V.push([[cos(t), -sin(t), 0], [1 - 2 * cos(t), -1 + 2 * sin(t), z]]); if (i) { const k = o + i * 2; F.push([k - 2, k - 1, k], [k - 1, k + 1, k]); } } dodaj(V, F, 1); }
      { const V = [], F = []; for (let os = 0; os < 3; os++) for (const sg of [-1, 1]) { const o = V.length, n = [0, 0, 0]; n[os] = sg; for (const a of [-1, 1]) for (const b of [-1, 1]) { const p = [0, 0, 0]; p[os] = sg; p[(os + 1) % 3] = a; p[(os + 2) % 3] = b; V.push([n, p]); } F.push([o, o + 1, o + 2], [o + 1, o + 3, o + 2]); } dodaj(V, F, 1); } }
    const buf = (t, d) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
    g.nb = buf(gl.ARRAY_BUFFER, new Float32Array(nn)); g.zb = buf(gl.ARRAY_BUFFER, new Float32Array(zz)); g.va = gl.createVertexArray(); gl.bindVertexArray(g.va); buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix));
    gl.bindBuffer(gl.ARRAY_BUFFER, g.nb); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, g.zb); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
    g.ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, g.ib); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(2 + i, 1); } gl.bindVertexArray(null); g.va0 = gl.createVertexArray();
    const sjena = v => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, v, v); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); return { t, f, v }; };
    g.s1 = sjena(1536); g.s2 = sjena(768); g.w = g.h = 0;
    g.najvise = min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
    g.velicina = (w, h, slika) => {
      if (slika) { if (!g.staro && (w > g.w || h > g.h)) g.staro = [g.w, g.h]; } else if (g.staro) { [g.w, g.h] = g.staro; g.staro = null; w = max(w, g.w, 2); h = max(h, g.h, 2); g.w = g.h = 0; }
      if (w <= g.w && h <= g.h) return; g.w = max(g.w, w); g.h = max(g.h, h); cv.width = g.w; cv.height = g.h; g.pw = Math.ceil(g.w / 2); g.ph = Math.ceil(g.h / 2);
      for (const k of ['f0', 'f1', 'f2']) { if (g[k]) { gl.deleteTexture(g[k].t); gl.deleteFramebuffer(g[k].f); if (g[k].d) gl.deleteRenderbuffer(g[k].d); } const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, g.pw, g.ph); const fl = k === 'f2' ? gl.LINEAR : gl.NEAREST; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, fl); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fl); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); let d = null; if (k === 'f0') { d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, g.pw, g.ph); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); } g[k] = { t, f, d }; }
    };
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G = null; document.dispatchEvent(new Event('na-bez3d')); });
    G = g; return g;
  }

  /* ---------- geometrija prostorije u kutije ---------- */
  const DEB = .12;
  /* lokalno: x duž zida, y uvis, z od zida u prostor; ishodište je sredina stražnje ivice */
  function Graditelj(S) {
    const K = [];
    function el(e, f) {
      const l = [], c = e.ny, s = e.nx, ox = e.cx / 1000 - e.nx * e.dub / 2000, oz = e.cy / 1000 - e.ny * e.dub / 2000, y0 = (e.z0 || 0) / 1000; let sj = e.iz ? .37 : ((e.cx * 7 + e.cy * 13) % 97) / 97, y1 = 0;
      const b = (x, y, z, w, h, d, r, m, col, a) => { sj = (sj + .381) % 1; y1 = max(y1, y + h); const q = { x: ox + c * x + s * (z + d / 2), y: y0 + y + h / 2, z: oz - s * x + c * (z + d / 2), w: w / 2, h: h / 2, d: d / 2, r, m, c: col, c0: c, s0: s, sj, a: a == null ? 1 : a }; l.push(q); return q; };
      f(b, e.sir / 1000, e.vis / 1000, e.dub / 1000); K.push({ e, l, vrh: y0 + y1 }); return K[K.length - 1];
    }
    return { K, el };
  }
  const CRNO = boja('#1f1d1b'), CR2 = boja('#2d2a27'), MER = boja('#efe9df'), MET = boja('#c9c3b8'), ZL = boja('#c39a56'), SVJ = boja('#ffd9a0'), BIJ = boja('#f4f0e8'), PLA = boja('#7f8a78');
  function namjestaj(elementi, S, H, prozori) {
    const gr = Graditelj(S), F = boja(S.f), D = boja(S.d), dm = S.dm, dmV = dm === M.drvo ? M.drvoV : dm, TK = boja(S.t), HR = boja('#c5a37d'), PJ = boja('#cdbfa9');
    const g = 0.0022, rz = .0035;
    /* spajanje donjih u nizove zbog ploče, sokle i zidne obloge */
    const KM = NA.komadi, nov = e => !!(e.iz && KM && KM[e.tip]); if (KM && elementi.some(nov)) NA.komadiAlat.slozi(gr, elementi, H, prozori);
    const niz = {}; elementi.filter(e => e.tip === 'donji' && !nov(e)).forEach(e => (niz[e.zid] = niz[e.zid] || []).push(e)); const run = new Map();
    for (const l of Object.values(niz)) { l.sort((a, b) => a.s - b.s); let t = null; for (const e of l) { if (t && Math.abs(t.b - e.s) < 2) { t.b = e.s + e.sir; } else { t = { a: e.s, b: e.s + e.sir, prvi: e }; run.set(e, t); } } }
    for (const e of elementi) {
      const t = e.tip; if (nov(e)) continue;
      if (t === 'donji') gr.el(e, (b, w, h, d) => {
        const r = run.get(e); b(0, .1, 0, w, .76, d - .022, .001, M.mat, dm === M.mat ? D : CR2);
        if (e.uloga === 'ploca') { b(0, .1 + g, d - .02, w - 2 * g, .125, .02, rz, dm, D); b(0, .235, d - .02, w - 2 * g, .59, .021, .004, M.staklo, CRNO); b(0, .755, d, w * .72, .014, .028, .007, M.metal, MET); }
        else if (e.uloga === 'sudoper' || w < .5) { const n = w > .62 ? 2 : 1; for (let i = 0; i < n; i++) b((i - (n - 1) / 2) * w / n, .1 + g, d - .02, w / n - 2 * g, .725, .02, rz, dmV, D); }
        else { const v = [.27, .27, .18]; let y = .1; for (const q of v) { b(0, y + g, d - .02, w - 2 * g, q - 2 * g, .02, rz, dm, D); y += q; } }
        if (r) { const W2 = (r.b - r.a) / 1000, o = -(((r.a + r.b) / 2 - (e.s + e.sir / 2)) / 1000), oo = -o; b(oo, 0, 0, W2, .1, d - .06, .001, M.mat, CRNO); b(oo, .862, 0, W2, .038, d + .008, .003, M.mermer, MER);
          /* obloga: puna do gornjih, ispod prozora samo do klupice */
          const pr = (prozori[e.zid] || []).map(p => [max(p.a, r.a), min(p.b, r.b), p.dno / 1000]).filter(p => p[1] - p[0] > 1).sort((a, b) => a[0] - b[0]); let x = r.a; const ob = (a, z, vr) => { if (z - a > 5 && vr > .92) b(oo + ((a + z) / 2 - (r.a + r.b) / 2) / 1000, .9, 0, (z - a) / 1000, vr - .9, .012, .001, M.mermer, MER); }; for (const p of pr) { ob(x, p[0], 1.45); ob(p[0], p[1], min(1.45, p[2])); x = p[1]; } ob(x, r.b, 1.45); }
        if (e.uloga === 'sudoper') { b(0, .8995, .13, .44, .004, .36, .002, M.metal, MET); b(0, .9005, .15, .4, .0045, .32, .002, M.mat, CR2); b(0, .9, .065, .026, .27, .026, .013, M.metal, CRNO); b(0, 1.147, .065, .022, .022, .2, .011, M.metal, CRNO); b(0, 1.09, .245, .02, .075, .02, .01, M.metal, CRNO); }
        if (e.uloga === 'ploca') { b(0, .899, .07, min(.56, w - .04), .007, .48, .003, M.staklo, CRNO); for (const [x, z] of [[-.13, .17], [.13, .17], [-.13, .4], [.13, .4]]) b(x, .9035, z, .15, .0035, .15, .075, M.mat, boja('#3b3835')); }
      });
      else if (t === 'visoki') gr.el(e, (b, w, h, d) => {
        b(0, 0, 0, w, .1, d - .06, .001, M.mat, CRNO); b(0, .1, 0, w, h - .1, d - .022, .001, M.mat, F);
        const f = (y, v, m, c, x, ww) => b(x || 0, y + g, d - .02, (ww || w) - 2 * g, v - 2 * g, .02, rz, m || M.mat, c || F);
        if (e.uloga === 'pecnica') { f(.1, .62); b(0, .72 + g, d - .02, w - 2 * g, .59, .021, .004, M.staklo, CRNO); b(0, 1.245, d, w * .74, .014, .03, .007, M.metal, MET); b(0, 1.32, d - .02, w - 2 * g, .38, .021, .004, M.staklo, CRNO); b(w * .2, 1.4, d + .001, w * .3, .02, .002, .001, M.svjetlo, boja('#cfe3ea')); f(1.705, h - 1.705); }
        else { f(.1, .75); f(.85, h - .85 > 1.5 ? 1.2 : h - .85); if (h - .85 > 1.5) f(2.05, h - 2.05); b(-w / 2 + .03, .9, d, .012, .9, .02, .006, M.metal, CRNO); }
      });
      else if (t === 'gornji') gr.el(e, (b, w, h, d) => {
        const n = w > .66 ? 2 : 1; b(0, .012, 0, w, h - .012, d - .02, .001, M.mat, F); if (e.uloga === 'napa') { b(0, 0, .01, w - .02, .03, d - .01, .003, M.metal, MET); }
        for (let i = 0; i < n; i++) b((i - (n - 1) / 2) * w / n, .02 + g, d - .02, w / n - 2 * g, h - .02 - 2 * g, .02, rz, M.mat, F); b(0, .003, .05, w - .01, .01, .03, .002, M.svjetlo, SVJ);
      });
      else if (t === 'otok') gr.el(e, (b, w, h, d) => {
        const n = max(2, Math.round((w - .08) / .6)), ww = (w - .08) / n; b(0, 0, .06, w - .1, .1, d - .12, .001, M.mat, CRNO); b(0, .1, .022, w - .08, .762, d - .044, .001, M.mat, CR2); b(0, .1, 0, w - .08, .76, .02, .002, dm, D);
        for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * ww; if (i % 2) b(x, .1 + g, d - .022, ww - 2 * g, .725, .02, rz, dmV, D); else { let y = .1; for (const q of [.29, .29, .145]) { b(x, y + g, d - .022, ww - 2 * g, q - 2 * g, .02, rz, dm, D); y += q; } } }
        b(0, .862, -.01, w, .038, d + .02, .003, M.mermer, MER); for (const s of [-1, 1]) b(s * (w / 2 - .019), 0, -.01, .038, .861, d + .02, .003, M.mermer, MER);
        b(-w * .28, .9, d * .38, .2, .05, .2, .025, M.mat, BIJ); for (const [x, z] of [[-.03, 0], [.035, .02], [0, .05]]) b(-w * .28 + x, .935, d * .38 + .06 + z, .066, .066, .066, .033, M.mat, boja('#b5482f'));
      });
      else if (t === 'barska') gr.el(e, (b, w, h, d) => { b(0, .64, .05, .37, .075, .33, .034, M.tkanina, TK); b(0, .7, .015, .37, .22, .06, .028, M.tkanina, TK); for (const x of [-1, 1]) for (const z of [0, 1]) b(x * .145, 0, .075 + z * .25, .02, .66, .02, .01, M.metal, CRNO); b(0, .22, .33, .29, .016, .016, .008, M.metal, CRNO); b(0, .22, .077, .29, .016, .016, .008, M.metal, CRNO); });
      else if (t === 'sto') gr.el(e, (b, w, h, d) => { b(0, .712, 0, w, .038, d, .014, M.drvo, HR); b(0, .655, .06, w - .16, .057, d - .12, .004, M.drvo, HR); for (const x of [-1, 1]) for (const z of [0, 1]) b(x * (w / 2 - .065), 0, .035 + z * (d - .13), .06, .7115, .06, .016, M.drvoV, HR); b(.02, .75, d / 2 - .07, .15, .13, .15, .06, M.mat, BIJ); for (let i = 0; i < 5; i++) b(.02 + cos(i * 2.4) * .035, .86, d / 2 - .01 + sin(i * 2.4) * .035, .012, .2 + .05 * (i % 3), .012, .006, M.mat, boja('#66734f')); for (let i = 0; i < 5; i++) b(.02 + cos(i * 2.4) * .045, 1.02 + .045 * (i % 3), d / 2 - .035 + sin(i * 2.4) * .045, .075, .065, .05, .024, M.mat, boja(i % 2 ? '#7c8a62' : '#8f9b74')); });
      else if (t === 'stolica') gr.el(e, (b, w, h, d) => { const c = TK; b(0, .425, .04, .44, .075, .42, .035, M.tkanina, c); b(0, .485, 0, .44, .33, .065, .032, M.tkanina, c); for (const x of [-1, 1]) { b(x * .195, .485, .045, .05, .15, .25, .024, M.tkanina, c); for (const z of [0, 1]) b(x * .165, 0, .075 + z * .3, .02, .44, .02, .01, M.metal, CRNO); } });
      else if (t === 'sofa') gr.el(e, (b, w, h, d) => { const c = PJ, n = w > 2.1 ? 3 : 2, uw = w - .34; b(0, .06, .03, w - .06, .2, d - .08, .03, M.tkanina, c); b(0, .1, 0, w, .68, .2, .07, M.tkanina, c); for (const s of [-1, 1]) b(s * (w / 2 - .085), .06, .02, .17, .53, d - .04, .06, M.tkanina, c); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * uw / n; b(x, .265, .22, uw / n - .008, .17, d - .24, .05, M.tkanina, c); b(x, .44, .2, uw / n - .015, .36, .17, .06, M.tkanina, c); } b(-uw / 2 + .22, .44, .38, .4, .36, .12, .055, M.tkanina, TK); for (const x of [-1, 1]) for (const z of [0, 1]) b(x * (w / 2 - .12), 0, .1 + z * (d - .24), .035, .065, .035, .012, M.mat, CRNO); });
      else if (t === 'tv') gr.el(e, (b, w, h, d) => { b(0, .12, 0, w, .33, d, .004, M.drvo, HR); const n = 3; for (let i = 0; i < n; i++) b((i - 1) * w / n, .12 + g, d, w / n - 2 * g, .33 - 2 * g, .018, rz, i === 1 ? M.drvo : M.mat, i === 1 ? HR : F); const l = Math.floor(w * .98 / .06); for (let i = 0; i < l; i++) b((i - (l - 1) / 2) * .06, .5, 0, .036, min(H - .52, 2), .03, .004, M.drvoV, HR); b(0, .474, .008, w * .98, .018, .02, .003, M.svjetlo, SVJ); const tw = min(1.45, w * .72); b(0, .78, .05, tw, tw * .565, .035, .008, M.staklo, CRNO); });
      else if (t === 'polica') gr.el(e, (b, w, h, d) => { const n = max(2, Math.round(w / .45)), r = max(4, Math.round((h - .5) / .36)), dr = M.drvo; b(0, 0, 0, w, .5, d, .003, M.mat, F); b(0, .5, 0, w, h - .5, .015, .001, dr, HR); for (let i = 0; i <= n; i++) b(-w / 2 + .011 + i * (w - .022) / n, .5, .015, .022, h - .5, d - .015, .002, M.drvoV, HR); let q = Math.round(e.cx + e.cy) % 89; const R = () => (q = (q * 37 + 11) % 97) / 97, kn = ['#7a3b34', '#c9b48e', '#46503f', '#d9d0bf', '#31404a', '#a3683a', '#ece4d4'];
        for (let j = 0; j <= r; j++) { const y = .5 + j * (h - .5 - .022) / r; for (let i = 0; i < n; i++) { const u = (w - .022) / n, x0 = -w / 2 + .011 + (i + .5) * u; b(x0, y, .015, u - .022, .022, d - .02, .002, dr, HR); if (j < r) { const vis = (h - .5) / r - .05; if (R() < .7) { let x = -u / 2 + .03; const kr = u * (.35 + .5 * R()) - u / 2; while (x < kr) { const s = .018 + R() * .022, v = vis * (.62 + .3 * R()); b(x0 + x + s / 2, y + .022, .05, s - .002, v, .15 + .05 * R(), .002, M.mat, boja(kn[Math.floor(R() * 7)])); x += s; } } else b(x0, y + .022, .09, .13, .14, .13, .06, M.mat, R() < .5 ? BIJ : TK); } } } });
      else if (t === 'komoda') gr.el(e, (b, w, h, d) => { const n = max(2, Math.round(w / .5)); b(0, .08, 0, w, h - .08, d - .02, .002, M.drvo, HR); for (let i = 0; i < n; i++) for (const [y, v] of [[.09, .44], [.54, h - .56]]) b((i - (n - 1) / 2) * w / n, y, d - .02, w / n - .006, v, .02, rz, M.mat, F); b(0, 0, .03, w - .08, .08, d - .08, .002, M.mat, CRNO); b(-w * .3, h, .13, .14, .22, .14, .06, M.mat, TK); b(w * .22, h, .1, .3, .035, .22, .004, M.mat, boja('#d9d0bf')); b(w * .22, h + .035, .11, .26, .03, .2, .004, M.mat, boja('#46503f')); });
      else if (t === 'krevet' || t === 'djkrevet') gr.el(e, (b, w, h, d) => {
        if (t === 'krevet') { b(0, 0, 0, w + .08, 1.05, .09, .035, M.tkanina, TK); const n = 5; for (let i = 0; i < n; i++) b((i - 2) * (w / n), .42, .085, w / n - .01, .6, .035, .016, M.tkanina, TK); b(0, .07, .09, w - .04, .23, d - .1, .03, M.tkanina, PJ); b(0, .3, .13, w - .1, .22, d - .16, .07, M.tkanina, BIJ); b(0, .44, .72, w - .02, .12, d - .74, .055, M.tkanina, boja('#dcd3c4')); b(0, .5, d - .72, w - .01, .075, .5, .035, M.tkanina, TK); for (const x of [-1, 1]) { b(x * w * .235, .49, .2, w * .43, .15, .4, .07, M.tkanina, BIJ); } for (const x of [-1, 1]) for (const z of [0, 1]) b(x * (w / 2 - .12), 0, .18 + z * (d - .36), .05, .075, .05, .01, M.mat, CRNO); }
        else { b(0, .06, 0, w, .26, d, .02, M.drvo, HR); b(-w / 2 + .02, .06, 0, .04, .64, d, .015, M.drvoV, HR); b(.015, .32, .03, w - .1, .17, d - .07, .06, M.tkanina, BIJ); b(w * .14, .42, .025, w * .66, .1, d - .05, .045, M.tkanina, TK); b(-w / 2 + .26, .47, .14, .36, .13, d - .3, .06, M.tkanina, BIJ); for (let i = 0; i < 3; i++) b(-.1 + i * .42, .5, .03, .38, .32, .12, .055, M.tkanina, i === 1 ? PJ : boja('#8f9b84')); }
      });
      else if (t === 'nocni') gr.el(e, (b, w, h, d) => { b(0, .12, 0, w, h - .12, d - .018, .004, M.drvo, HR); for (const y of [.13, .13 + (h - .14) / 2]) b(0, y, d - .018, w - .008, (h - .14) / 2 - .005, .018, rz, M.drvo, HR); b(0, h, .16, .025, .26, .025, .012, M.metal, ZL); b(0, h, .11, .12, .014, .12, .007, M.metal, ZL); b(0, h + .23, .085, .17, .17, .17, .075, M.svjetlo, SVJ); for (const x of [-1, 1]) for (const z of [0, 1]) b(x * (w / 2 - .04), 0, .03 + z * (d - .09), .022, .12, .022, .008, M.metal, CRNO); });
      else if (t === 'plakar') gr.el(e, (b, w, h, d) => { const n = max(2, Math.round(w / .5)); b(0, 0, 0, w, .08, d - .05, .001, M.mat, CRNO); b(0, .08, 0, w, h - .08, d - .022, .001, M.mat, CR2); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * w / n, ogl = n > 3 && i === Math.floor(n / 2); b(x, .08 + g, d - .02, w / n - 2 * g, h - .08 - 2 * g, .02, rz, ogl ? M.staklo : i % 2 ? M.mat : dmV, ogl ? boja('#9aa3a3') : i % 2 ? F : D); b(x + (i % 2 ? -1 : 1) * (w / n / 2 - .035), .95, d, .012, .5, .02, .006, M.metal, S.f === '#33322f' ? ZL : CRNO); } });
      else if (t === 'radni') gr.el(e, (b, w, h, d) => { b(0, .705, 0, w, .035, d, .006, M.drvo, HR); b(w / 2 - .21, .08, .03, .38, .624, d - .1, .004, M.mat, F); for (const y of [.085, .295, .505]) b(w / 2 - .21, y, d - .07, .375, .195, .018, rz, M.mat, F); for (const z of [.04, d - .08]) b(-w / 2 + .05, 0, z, .035, .7045, .035, .006, M.metal, CRNO); b(-.08, .741, .2, .34, .014, .23, .006, M.metal, MET); b(-.08, .755, .195, .34, .22, .012, .006, M.staklo, CRNO); b(-w / 2 + .17, .74, .08, .13, .016, .13, .008, M.metal, ZL); b(-w / 2 + .17, .745, .135, .018, .34, .018, .009, M.metal, ZL); b(-w / 2 + .2, 1.06, .08, .19, .1, .15, .045, M.svjetlo, SVJ); for (let i = 0; i < 4; i++) b(w / 2 - .32 + i * .036, .74, .06, .032, .2 + .03 * (i % 3), .16, .003, M.mat, boja(['#7a3b34', '#d9d0bf', '#46503f', '#c9b48e'][i])); });
      else if (t === 'toaletni') gr.el(e, (b, w, h, d) => { b(0, .62, 0, w, .14, d, .006, M.mat, F); b(0, .632, d, w * .9, .11, .014, rz, M.drvo, HR); for (const x of [-1, 1]) for (const z of [.03, d - .06]) b(x * (w / 2 - .05), 0, z, .028, .62, .028, .01, M.metal, ZL); b(0, .92, .004, .62, .82, .02, .009, M.metal, ZL); b(0, .935, .016, .59, .79, .013, .006, M.staklo, boja('#a9b2b1')); b(w * .3, .76, .15, .08, .14, .08, .035, M.mat, TK); b(-w * .3, .76, .14, .2, .05, .15, .01, M.drvo, HR); });
      else if (t === 'umivaonik') gr.el(e, (b, w, h, d) => { b(0, .3, 0, w, .5, d - .02, .003, M.mat, CR2); const n = Math.floor(w / .042); for (let i = 0; i < n; i++) b((i - (n - 1) / 2) * w / n, .3, d - .02, w / n - .012, .5, .024, .004, M.drvoV, HR); b(0, .8, 0, w + .01, .05, d + .01, .004, M.mat, CR2); b(0, .85, .08, min(.52, w * .7), .11, .34, .05, M.mat, BIJ); b(0, .953, .115, min(.45, w * .6), .01, .27, .005, M.mat, boja('#d8d2c6')); b(0, .85, .025, .024, .3, .024, .012, M.metal, CRNO); b(0, 1.13, .03, .02, .02, .17, .01, M.metal, CRNO); b(0, 1.25, .012, w * .82, .8, .02, .009, M.staklo, boja('#a9b2b1')); b(0, 1.24, .002, w * .84, .82, .009, .004, M.svjetlo, SVJ); });
      else if (t === 'klub') gr.el(e, (b, w, h, d) => { b(0, .32, 0, w, .035, d, .017, M.drvo, HR); for (const x of [-1, 1]) for (const z of [0, 1]) b(x * (w / 2 - .1), 0, .08 + z * (d - .19), .028, .321, .028, .012, M.metal, CRNO); b(-.15, .355, d / 2 - .09, .22, .028, .17, .003, M.mat, boja('#d9d0bf')); b(.2, .355, d / 2 - .05, .1, .09, .1, .045, M.mat, BIJ); });
      else if (t === 'tepih') gr.el(e, (b, w, h, d) => { b(0, 0, 0, w, .014, d, .006, M.tkanina, e.igra ? boja('#b7c0a6') : boja('#cfc0a8')); b(0, .003, .09, w - .18, .0135, d - .18, .005, M.tkanina, e.igra ? boja('#dfe4d6') : boja('#e3d8c5')); if (e.igra) { b(-.2, .017, d / 2 - .1, .16, .16, .16, .012, M.mat, boja('#8c2f2f')); b(-.02, .017, d / 2 + .02, .13, .13, .13, .012, M.mat, boja('#c39a56')); b(-.12, .178, d / 2 - .06, .12, .12, .12, .012, M.mat, boja('#5f7362')); b(.3, .017, d / 2 - .2, .17, .17, .17, .085, M.mat, boja('#b5482f')); } });
    }
    /* viseća rasvjeta iznad otoka i stola */
    for (const e of elementi) if (!nov(e) && (e.tip === 'otok' || e.tip === 'sto')) { const n = e.sir > 1500 ? 3 : 2; gr.el({ tip: 'lampe', cx: e.cx, cy: e.cy, nx: e.nx, ny: e.ny, sir: e.sir, dub: 60, vis: 700, z0: H * 1000 - 700, r: e.r, zid: null }, b => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * e.sir / 1000 / (n + .3), k = i % 2 ? .06 : 0; b(x, .33 + k, .0275, .005, .37 - k, .005, .002, M.mat, CRNO); b(x, -.02 + k, .012, .036, .36, .036, .016, M.metal, CRNO); b(x, -.032 + k, .017, .026, .02, .026, .01, M.svjetlo, SVJ); } b(0, .69, .015, e.sir / 1000 * .72, .012, .03, .004, M.mat, CRNO); }); }
    return gr.K;
  }

  /* zidovi razloženi oko otvora; ho = dio zida koji ide do vrha */
  const otvoriZida = (P, z, H) => P.lista.filter(q => q.z === z && q.o.offsetMm != null && q.o.widthMm != null && q.o.offsetMm + q.o.widthMm <= z.duzina).map(q => { const o = q.o, y0 = o.type === 'window' ? (o.sillMm == null ? .9 : o.sillMm / 1000) : 0, v = o.heightMm ? o.heightMm / 1000 : o.type === 'window' ? min(1.3, H - .15 - y0) : 2.05; return { o, a: o.offsetMm / 1000, e: (o.offsetMm + o.widthMm) / 1000, y0, y1: min(H - .02, y0 + max(.2, v)) }; }).sort((a, b) => a.a - b.a);
  /* kutija na zidu: a i e duž zida, d od unutrašnjeg lica u prostor; dz pomjera lice zajedničkog zida */
  function naZid(l, z, X) {
    const c = z.ny, s = z.nx, ox = (z.x1 + (X.ox || 0)) / 1000, oz = (z.y1 + (X.oy || 0)) / 1000, dz = X.dz || 0;
    const b = (a, e, y0, y1, d0, d1, r, m, col, x) => { const u = (a + e) / 2, d = (d0 + d1) / 2 + dz; if (e - a < 1e-4 || y1 - y0 < 1e-4) return; const k = Object.assign({ x: ox + z.ux * u + z.nx * d, y: (y0 + y1) / 2, z: oz + z.uy * u + z.ny * d, w: (e - a) / 2, h: (y1 - y0) / 2, d: (d1 - d0) / 2, r, m, c: col, c0: c, s0: s, sj: .3, a: 1, zid: X.id, dij: X.dij }, x); if (k.zrc) { k.c0 = -k.c0; k.s0 = -k.s0; } l.push(k); };
    /* sistem krila koje se okreće oko šarke: u od šarke, y uvis, d prema prostoru kad je zatvoreno */
    b.krilo = (hs, hd, kut, sm, un) => {
      const cu = cos(kut) * sm, cd = sin(kut) * (un ? 1 : -1), lx = z.ux * cu + z.nx * cd, lz = z.uy * cu + z.ny * cd, px = ox + z.ux * hs + z.nx * (hd + dz), pz = oz + z.uy * hs + z.ny * (hd + dz), nx = -lz * sm, nz = lx * sm;
      return (a, e, y0, y1, d0, d1, r, m, col, x) => { const u = (a + e) / 2, d = (d0 + d1) / 2; if (e - a < 1e-4 || y1 - y0 < 1e-4) return; l.push(Object.assign({ x: px + lx * u + nx * d, y: (y0 + y1) / 2, z: pz + lz * u + nz * d, w: (e - a) / 2, h: (y1 - y0) / 2, d: (d1 - d0) / 2, r, m, c: col, c0: lx * sm, s0: -lz * sm, sj: .6, a: 1, zid: X.id, dij: X.dij, krilo: true }, x)); };
    };
    return b;
  }
  /* tijelo zida s otvorima; iznad luka ostaju dva zaobljena ugla */
  function tijelo(b, ot, H, a0, e0, d0, d1, Z) {
    let x = a0; const zid = (a, e, y0, y1) => { if (e - a > .001 && y1 - y0 > .001) b(a, e, y0, y1, d0, d1, 0, M.zid, Z); };
    for (const q of ot) { const a = max(q.a, x), e = min(q.e, e0); if (e <= a0 || q.a >= e0) continue; zid(x, min(q.a, e0), 0, H); if (e > a) { zid(a, e, 0, q.y0); zid(a, e, q.y1, H); const v = NA.otvori3d ? NA.otvori3d.luk(q) : 0; if (v > .05 && a === q.a && e === q.e) { const m = (q.a + q.e) / 2; b(q.a, m, q.y1 - v, q.y1, d0, d1, 0, M.zid, Z, { ob: LUK }); b(m, q.e, q.y1 - v, q.y1, d0, d1, 0, M.zid, Z, { ob: LUK, zrc: 1 }); } } x = max(x, e); }
    zid(x, e0, 0, H);
  }
  /* prozor, vrata ili prolaz u zidu debljine T */
  function stolarija(b, z, q, H, T) {
    if (NA.otvori3d && q.o.stil && NA.otvori3d(q, z, { b, krilo: b.krilo, M, boja, T, H, L: z.crtez / 1000 })) return; const OK = boja('#3a3733'), VR = boja('#e9e2d5'), dr = boja('#b98a5c');
    if (q.o.type === 'window') { const f = .05, D0 = -.085, D1 = -.035; b(q.a, q.e, q.y0, q.y0 + f, D0, D1, .006, M.mat, OK); b(q.a, q.e, q.y1 - f, q.y1, D0, D1, .006, M.mat, OK); const n = q.e - q.a > 1.1 ? 2 : 1; for (let i = 0; i <= n; i++) { const u = lin(q.a + f / 2, q.e - f / 2, i / n); b(u - f / 2, u + f / 2, q.y0 + f, q.y1 - f, D0, D1, .006, M.mat, OK); } b(q.a + f, q.e - f, q.y0 + f, q.y1 - f, -.063, -.057, 0, M.okno, boja('#e8f1f2'), { a: .99, okno: true }); b(q.a - .03, q.e + .03, q.y0 - .025, q.y0 + .002, -.03, .05, .005, M.mermer, MER); }
    else if (q.o.type === 'door') {
      const f = .05; b(q.a, q.a + f, 0, q.y1, -T - .005, .008, .003, M.mat, VR); b(q.e - f, q.e, 0, q.y1, -T - .005, .008, .003, M.mat, VR); b(q.a + f, q.e - f, q.y1 - f, q.y1, -T - .005, .008, .003, M.mat, VR); const w = q.e - q.a - 2 * f - .006, o = q.o, vh = q.y1 - .06;
      if (o.sliding) { b(q.a + .05 + w * .42, q.e - .05 + w * .42, .01, vh, .012, .047, .004, M.drvoV, dr); b(q.a + .1 + w * .42, q.a + .115 + w * .42, .9, 1.15, .047, .062, .006, M.metal, CRNO); return; }
      const un = o.swing !== 'out', poc = o.hinge !== 'end', K = b.krilo(poc ? q.a + .053 : q.e - .053, un ? 0 : -T, o.hinge && o.swing ? 1.15 : 0, poc ? 1 : -1, un); K(0, w, .005, vh + .005, -.019, .019, .004, M.drvoV, dr); for (const q2 of [-1, 1]) { const d = (m, s) => [q2 * m - s / 2, q2 * m + s / 2], p = d(.036, .034), n = d(.05, .018); K(w - .07, w - .05, 1.01, 1.03, p[0], p[1], .009, M.metal, CRNO); K(w - .175, w - .055, 1.011, 1.029, n[0], n[1], .009, M.metal, CRNO); }
    }
  }
  function zidoviKutije(P, H, S) {
    const l = [], k = P.kontura, Z = boja(S.z), sok = boja('#f3eee4');
    for (const z of k.zidovi) {
      const L = z.crtez / 1000, b = naZid(l, z, { id: z.id }), ot = otvoriZida(P, z, H); tijelo(b, ot, H, 0, L + (z.krajIspupcen ? DEB : -DEB), -DEB, 0, Z); for (const q of ot) stolarija(b, z, q, H, DEB);
      /* sokla */
      let x = 0; const so = (a, e) => { if (e - a > .03) b(a, e, 0, .07, 0, .012, .003, M.mat, sok); }; for (const q of ot) if (q.o.type !== 'window') { so(x, q.a); x = max(x, q.e); } so(x, L);
    }
    return l;
  }

  /* ---------- pod: nepreklopljeni pravougaonici i materijal prema namjeni ---------- */
  function podovi(k, room) {
    if (k.podovi && k.podovi.length) return k.podovi; const { W, D, nw, nd } = k, c = (room && room.notchCorner) || 'tr'; if (!nw || !nd) return [{ x0: 0, y0: 0, x1: W, y1: D }];
    const l = c[1] === 'l', t = c[0] === 't'; return [l ? { x0: nw, y0: 0, x1: W, y1: D } : { x0: 0, y0: 0, x1: W - nw, y1: D }, { x0: l ? 0 : W - nw, x1: l ? nw : W, y0: t ? nd : 0, y1: t ? D : D - nd }];
  }
  const PLOCICE = { kupatilo: '#d3cec4', apoteka: '#d9d5cb', salon: '#d6cfc3', prodavnica: '#d2cdc2', hodnik: '#c9c2b5' }, PODLOGA = boja('#c7b393');
  const podZa = (tip, namjena, S) => { const p = PLOCICE[tip] || (tip === 'druga' && namjena === 'Kupatilo' ? PLOCICE.kupatilo : null); return p ? { m: M.podP, c: boja(p) } : { m: M.pod, c: boja(S.p) }; };

  /* ---------- cijeli dom: zajednički zid dvije prostorije crta se jednom ----------
     sve je u milimetrima zajedničkog tlocrta; sobe su [{ id, x, y, m, P, k, S, H, pod }] */
  const ZAJ = 80, VISZ = 1.12;                                   /* najtanji zajednički zid (mm) i visina na koju se unutrašnji zidovi režu (m) */
  const minusR = (r, l) => { let v = [r]; for (const q of l) { const n = []; for (const a of v) { if (q.x0 >= a.x1 - .5 || q.x1 <= a.x0 + .5 || q.y0 >= a.y1 - .5 || q.y1 <= a.y0 + .5) { n.push(a); continue; } const x0 = max(a.x0, q.x0), x1 = min(a.x1, q.x1); if (q.x0 > a.x0) n.push({ x0: a.x0, y0: a.y0, x1: q.x0, y1: a.y1 }); if (q.x1 < a.x1) n.push({ x0: q.x1, y0: a.y0, x1: a.x1, y1: a.y1 }); if (q.y0 > a.y0) n.push({ x0, y0: a.y0, x1, y1: q.y0 }); if (q.y1 < a.y1) n.push({ x0, y0: q.y1, x1, y1: a.y1 }); } v = n; } return v.filter(a => a.x1 - a.x0 > 1 && a.y1 - a.y0 > 1); };
  function zidoviDoma(sobe) {
    const l = [], Z = boja('#ece5d9'), D = DEB * 1000, sviPodovi = [], zz = [];
    sobe.forEach((s, i) => { for (const p of podovi(s.k, s.m.room)) sviPodovi.push({ x0: p.x0 + s.x, x1: p.x1 + s.x, y0: p.y0 + s.y, y1: p.y1 + s.y, i }); s.guraj = {}; s.k.zidovi.forEach(z => { const v = z.ux !== 0, g = v ? s.x : s.y, a = g + (v ? z.x1 : z.y1), e = g + (v ? z.x2 : z.y2); zz.push({ s, i, z, v, c: v ? s.y + z.y1 : s.x + z.x1, n: v ? z.ny : z.nx, u: v ? z.ux : z.uy, p: a, a: min(a, e), e: max(a, e), H: s.H, ot: otvoriZida(s.P, z, s.H), dij: [] }); }); });
    /* parovi nasuprotnih lica istog zida */
    const zaj = []; for (let i = 0; i < zz.length; i++) for (let j = i + 1; j < zz.length; j++) { const p = zz[i], q = zz[j]; if (p.i === q.i || p.v !== q.v || p.n === q.n) continue; const raz = (q.c - p.c) * -p.n; if (raz < -60 || raz > 300) continue; const a = max(p.a, q.a), e = min(p.e, q.e); if (e - a < 60) continue; const T = max(ZAJ, raz), gu = (T - raz) / 2, x = { p, q, a, e, T, gu }; zaj.push(x); for (const w of [p, q]) { w.dij.push([a, e]); (w.s.guraj[w.z.id] = w.s.guraj[w.z.id] || []).push({ a, e, gu: gu / 1000, v: w.v }); } }
    const uZid = (w, a, e) => { const r = w.u > 0 ? [a - w.p, e - w.p] : [w.p - e, w.p - a]; return [r[0] / 1000, r[1] / 1000]; }, uGlob = (w, o) => w.u > 0 ? [w.p + o.a * 1000, w.p + o.e * 1000] : [w.p - o.e * 1000, w.p - o.a * 1000], uRect = (w, a, e, d0, d1) => { const s0 = w.c + w.n * d0, s1 = w.c + w.n * d1, lo = min(s0, s1), hi = max(s0, s1); return w.v ? { x0: a, x1: e, y0: lo, y1: hi } : { y0: a, y1: e, x0: lo, x1: hi }; };
    const zauzeto = zaj.map(x => uRect(x.p, x.a, x.e, x.gu - x.T, x.gu));
    /* zajednički zidovi: isti otvor upisan s obje strane broji se jednom */
    for (const x of zaj) {
      const { p, q, T, gu } = x, sve = []; for (const w of [p, q]) for (const o of w.ot) { const g = uGlob(w, o), sr = (g[0] + g[1]) / 2; if (sr < x.a || sr > x.e) continue; sve.push({ w, o, g, red: (o.o.type === 'door' ? 0 : o.o.type === 'passage' ? 2 : 4) + (o.o.stil ? 0 : 1) + (o.o.odraz ? .5 : 0) }); } sve.sort((a, b) => a.red - b.red); const drzi = []; for (const n of sve) if (!drzi.some(d => (n.o.o.veza && d.o.o.veza === n.o.o.veza) || min(d.g[1], n.g[1]) - max(d.g[0], n.g[0]) > 40)) drzi.push(n);
      const id = '=' + p.s.id + '/' + p.z.id + '/' + q.s.id, ot = drzi.map(n => { const r = uZid(p, n.g[0], n.g[1]); return { o: n.o.o, a: r[0], e: r[1], y0: n.o.y0, y1: n.o.y1 }; }).sort((a, b) => a.a - b.a), r = uZid(p, x.a, x.e), Tm = T / 1000; const H = max(p.H, q.H); tijelo(naZid(l, p.z, { id, dij: 1, ox: p.s.x, oy: p.s.y, dz: gu / 1000 }), ot, H, r[0], r[1], -Tm, 0, Z);
      for (const n of drzi) stolarija(naZid(l, n.w.z, { id, dij: 1, ox: n.w.s.x, oy: n.w.s.y, dz: gu / 1000 }), n.w.z, n.o, H, Tm);
    }
    /* vanjski zidovi, bez dijelova koji bi ušli u drugu prostoriju */
    for (const w of zz) { w.id = w.s.id + '|' + w.z.id; w.sl = [[w.a, w.e]]; for (const [a, e] of w.dij) w.sl = [].concat(...w.sl.map(q => [[q[0], min(q[1], a)], [max(q[0], e), q[1]]])).filter(q => q[1] - q[0] > 1); }
    const van = []; for (let i = 0; i < zz.length; i++) {
      const w = zz[i], id = w.id, sl = w.sl, sus = w.s.k.zidovi, w2 = zz[i - sus.indexOf(w.z) + (sus.indexOf(w.z) + 1) % sus.length], b = naZid(l, w.z, { id: sl.length ? id : w2.id, dij: sl.length || w2.sl.length ? 0 : 1, ox: w.s.x, oy: w.s.y }), kr = w.z.krajIspupcen ? [[w.u > 0 ? w.e : w.a - D, w.u > 0 ? w.e + D : w.a]] : [];
      const kom = [].concat(...sl.concat(kr).map(q => minusR(uRect(w, q[0], q[1], -D, 0), sviPodovi.concat(zauzeto)))); for (const r of kom) { const g = w.v ? [r.x0, r.x1, r.y0, r.y1] : [r.y0, r.y1, r.x0, r.x1], t = uZid(w, g[0], g[1]), d = [(g[2] - w.c) * w.n, (g[3] - w.c) * w.n].sort((a, b) => a - b); tijelo(b, w.ot, w.H, t[0], t[1], d[0] / 1000, d[1] / 1000, Z); zauzeto.push(r); }
      for (const o of w.ot) { const g = uGlob(w, o), sr = (g[0] + g[1]) / 2; if (o.o.odraz && o.o.veza && zz.some(x => x !== w && x.ot.some(y => y.o.veza === o.o.veza && !y.o.odraz))) continue; if (!w.dij.some(d => sr >= d[0] && sr <= d[1])) stolarija(b, w.z, o, w.H, DEB); }
      if (sl.length) van.push(Object.assign({}, w.z, { id, H: w.H, x1: w.z.x1 + w.s.x, y1: w.z.y1 + w.s.y, x2: w.z.x2 + w.s.x, y2: w.z.y2 + w.s.y }));
    }
    return { l, van };
  }

  /* ---------- jedna slika: sjene, okluzija, osvjetljenje ----------
     A i C su spiskovi po obliku (puno, pa prozirno), zad se vidi samo u sjeni sunca */
  const spoji = L => { let n = 0; for (const l of L) n += l.length; return n; };
  function snimi(g, q) {
    const gl = g.gl, { rw, rh, V, Pm, far, jS, sred, Rs } = q, uk = spoji(q.A) + spoji(q.C) + q.zad.length, sve = new Float32Array(uk), rA = [], rC = []; let p = 0;
    const slozi = (L, r) => L.forEach((l, i) => { if (!l.length) return; sve.set(l, p); r.push([i, p / 16, l.length / 16]); p += l.length; }); slozi(q.A, rA); slozi(q.C, rC); if (q.stat) rA.push(...q.stat); sve.set(q.zad, p); const rZ = [[0, p / 16, q.zad.length / 16]];
    gl.bindVertexArray(g.va); gl.bindBuffer(gl.ARRAY_BUFFER, g.ib); gl.bufferData(gl.ARRAY_BUFFER, sve, gl.DYNAMIC_DRAW);
    const crt = r => { for (const [ob, od, n, buf] of r) { gl.bindBuffer(gl.ARRAY_BUFFER, buf || g.ib); for (let i = 0; i < 4; i++) gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, 64, od * 64 + i * 16); gl.drawElementsInstanced(gl.TRIANGLES, g.ob[ob][1], gl.UNSIGNED_SHORT, g.ob[ob][0] * 2, n); } };
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.colorMask(true, true, true, true);
    /* sjene */
    const sj = (s, dir) => { const v = pogled([sred[0] + dir[0] * Rs, sred[1] + dir[1] * Rs, sred[2] + dir[2] * Rs], sred, Math.abs(dir[1]) > .98 ? [0, 0, 1] : null), o = orto(Rs, Rs); o[14] = -1; gl.bindFramebuffer(gl.FRAMEBUFFER, s.f); gl.viewport(0, 0, s.v, s.v); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(g.D.p); gl.uniformMatrix4fv(g.D.u.V, false, v); gl.uniformMatrix4fv(g.D.u.P, false, o); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2); return mul(o, v); };
    const gore = nor([.32, 1, .24]); let L1 = null; if (jS > .01) { L1 = sj(g.s1, q.sunce); crt(rA); crt(rZ); } const L2 = sj(g.s2, gore); crt(rA); gl.disable(gl.POLYGON_OFFSET_FILL);
    /* dubina i normale u pola veličine, pa okluzija */
    const qw = Math.ceil(rw / 2), qh = Math.ceil(rh / 2), uS = [qw / g.pw, qh / g.ph]; gl.bindFramebuffer(gl.FRAMEBUFFER, g.f0.f); gl.viewport(0, 0, qw, qh); gl.clearColor(.5, .5, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(g.G.p); gl.uniformMatrix4fv(g.G.u.V, false, V); gl.uniformMatrix4fv(g.G.u.P, false, Pm); gl.uniform1f(g.G.u.uF, far); crt(rA);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(g.va0); gl.activeTexture(gl.TEXTURE0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, g.f1.f); gl.useProgram(g.A.p); gl.bindTexture(gl.TEXTURE_2D, g.f0.t); gl.uniform1i(g.A.u.uG, 0); gl.uniform2f(g.A.u.uR, qw, qh); gl.uniform2fv(g.A.u.uS, uS); gl.uniform4f(g.A.u.uP, Pm[0], Pm[5], q.ox * -1 || 0, q.oy * -1 || 0); gl.uniform1f(g.A.u.uF, far); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, g.f2.f); gl.useProgram(g.B.p); gl.bindTexture(gl.TEXTURE_2D, g.f1.t); gl.uniform1i(g.B.u.uA, 0); gl.uniform2f(g.B.u.uR, qw, qh); gl.uniform2fv(g.B.u.uS, uS); gl.drawArrays(gl.TRIANGLES, 0, 3);
    /* glavna slika */
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, rw, rh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.bindVertexArray(g.va); const u = g.M.u; gl.useProgram(g.M.p); gl.uniformMatrix4fv(u.V, false, V); gl.uniformMatrix4fv(u.P, false, Pm); gl.uniform3fv(u.uO, q.oko); gl.uniform3fv(u.uL, q.sunce); gl.uniform3fv(u.uT, gore); if (L1) gl.uniformMatrix4fv(u.uLM, false, L1); gl.uniformMatrix4fv(u.uTM, false, L2);
    gl.bindTexture(gl.TEXTURE_2D, g.f2.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, g.s1.t); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, g.s2.t); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uA, 0); gl.uniform1i(u.uLS, 1); gl.uniform1i(u.uTS, 2); gl.uniform2f(u.uR, rw, rh); gl.uniform2fv(u.uS, uS); gl.uniform4fv(u['uQ[0]'], q.lampe); gl.uniform4f(u.uJ, q.svj, jS, q.mjS || 1, 0);
    crt(rA); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); crt(rC); gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
  const naZidu = e => e.tip === 'gornji' || !!(e.id && e.zid && e.z0 > 0);
  const LUK = 8, KOCKA = 9, oblici = () => [[], [], [], [], [], [], [], [], [], []], jeStaklo = m => m > 10.5 && m < 11.5;
  const kut2inst = (q, y) => [q.x, q.y + (y || 0), q.z, q.r, q.w, q.h, q.d, q.m, q.c[0], q.c[1], q.c[2], q.a, q.c0, q.s0, 0, q.sj];
  const poDaljini = (l, oko) => { for (const q of l) q.dalj = Math.hypot(q.x - oko[0], q.y - oko[1], q.z - oko[2]); return l.sort((a, b) => b.dalj - a.dalj); };

  /* ---------- sličica: samo elementi, bez prostorije ---------- */
  function slicica(elementi, x) {
    const g = napravi(); if (!g || !elementi || !elementi.length) return null; x = Object.assign({ w: 320, h: 240, dpr: min(2, root.devicePixelRatio || 1), az: .52, el: .3 }, x);
    const H = (x.visina || max(2600, ...elementi.map(e => (e.z0 || 0) + (e.vis || 0) + 60))) / 1000, L = namjestaj(elementi, STIL[x.stil] || STIL.drvo, H, {}).filter(q => x.lampe || q.e.tip !== 'lampe'), sve = []; for (const q of L) for (const b of q.l) sve.push(b); if (!sve.length) return null;
    let nx = 0, nz = 0; for (const e of elementi) { const w = e.sir * ((e.vis || 0) + 200) * (e.zid || elementi.length === 1 ? 1 : .05); nx += e.nx * w; nz += e.ny * w; } if (Math.hypot(nx, nz) < 1) { nx = elementi[0].nx; nz = elementi[0].ny; } const az = Math.atan2(nx, nz) + x.az, el = x.el, dir = [sin(az) * cos(el), sin(el), cos(az) * cos(el)];
    /* kadar po stvarnim uglovima svih dijelova */
    const T = [], g0 = [1e9, 1e9, 1e9], g1 = [-1e9, -1e9, -1e9]; for (const b of sve) { const a = Math.abs(b.c0) * b.w + Math.abs(b.s0) * b.d, c = Math.abs(b.s0) * b.w + Math.abs(b.c0) * b.d; g0[0] = min(g0[0], b.x - a); g1[0] = max(g1[0], b.x + a); g0[1] = min(g0[1], b.y - b.h); g1[1] = max(g1[1], b.y + b.h); g0[2] = min(g0[2], b.z - c); g1[2] = max(g1[2], b.z + c); if (sve.length < 60 || max(a, b.h, c) > .12) for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) T.push([b.x + i * a, b.y + j * b.h, b.z + k * c]); }
    const fy = .42, as = x.w / x.h, ty = Math.tan(fy / 2) * .93, tx = Math.tan(fy / 2) * as * .93, X = nor(krs([0, 1, 0], dir)), Y = krs(dir, X); let cil = [0, 1, 2].map(i => (g0[i] + g1[i]) / 2), d = 1;
    for (let it = 0; it < 4; it++) { d = .3; for (const p of T) { const v = [p[0] - cil[0], p[1] - cil[1], p[2] - cil[2]], z = ska(v, dir); d = max(d, z + max(Math.abs(ska(v, X)) / tx, Math.abs(ska(v, Y)) / ty)); } let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of T) { const v = [p[0] - cil[0], p[1] - cil[1], p[2] - cil[2]], z = d - ska(v, dir), a = ska(v, X) / z, b = ska(v, Y) / z; a0 = min(a0, a); a1 = max(a1, a); b0 = min(b0, b); b1 = max(b1, b); } const a = (a0 + a1) / 2 * d, b = (b0 + b1) / 2 * d; cil = cil.map((c, i) => c + X[i] * a + Y[i] * b); }
    const oko = cil.map((c, i) => c + dir[i] * d), dg = Math.hypot(g1[0] - g0[0], g1[1] - g0[1], g1[2] - g0[2]) / 2, far = d + dg * 2 + 3, pw = max(2, Math.round(x.w * x.dpr)), ph = max(2, Math.round(x.h * x.dpr)), nad = x.dpr < 1.5 ? 2 : 1.4, rw = Math.round(pw * nad), rh = Math.round(ph * nad); g.velicina(rw, rh);
    const A = oblici(), C = oblici(), st2 = []; for (const b of sve) if (jeStaklo(b.m)) st2.push(b); else A[b.ob || 0].push(...kut2inst(b)); const s = .32 + (g1[1] - g0[1]) * .3; C[0].push((g0[0] + g1[0]) / 2 - (g1[1] - g0[1]) * .08, g0[1] - .002, (g0[2] + g1[2]) / 2, 0, (g1[0] - g0[0]) / 2 + s, .001, (g1[2] - g0[2]) / 2 + s, M.sjena, 0, 0, 0, x.sjena == null ? 1 : x.sjena, 1, 0, 0, 0); for (const b of poDaljini(st2, oko)) C[b.ob || 0].push(...kut2inst(b));
    const sa = az - .75; snimi(g, { A, C, zad: [], rw, rh, V: pogled(oko, cil), Pm: persp(fy, as, max(.05, d - dg * 1.6), far, 0, 0), oko, far, ox: 0, oy: 0, sred: [0, 1, 2].map(i => (g0[i] + g1[i]) / 2), Rs: dg + .35, sunce: nor([sin(sa), .95, cos(sa)]), jS: .36, lampe: PRAZNO, svj: .12 });
    const pl = document.createElement('canvas'); pl.width = pw; pl.height = ph; const c2 = pl.getContext('2d'); c2.imageSmoothingQuality = 'high'; c2.drawImage(g.cv, 0, g.h - rh, rw, rh, 0, 0, pw, ph); return pl;
  }
  const PRAZNO = new Float32Array(32);

  /* ---------- prikaz ---------- */
  const PISMO = '"Instrument Sans",sans-serif', BORDO = '#522b32', KREM = '#fffaf2';
  const lampeOd = (el, H) => { const L = [], go = el.filter(q => q.tip === 'gornji'); for (const q of el) if ((q.tip === 'otok' || q.tip === 'sto' || q.tip === 'oksto') && L.length < 8) for (const s of [-.28, .28]) L.push(q.cx / 1000 + (Math.abs(q.ny) > .5 ? s * q.sir / 1000 : 0), H - .98, q.cy / 1000 + (Math.abs(q.ny) > .5 ? 0 : s * q.sir / 1000), .26); const kor = max(1, Math.ceil(go.length / (8 - L.length / 4))); go.forEach((q, i) => { if (i % kor === 0 && L.length < 32) L.push(q.cx / 1000 + q.nx * .1, (q.z0 || 1400) / 1000 - .06, q.cy / 1000 + q.ny * .1, .085 * Math.min(kor, 2)); }); while (L.length < 32) L.push(0, 0, 0, 0); return new Float32Array(L.slice(0, 32)); };
  const prozoriNaZidu = P => { const pz = {}; for (const q of P.lista) if (q.o.type === 'window' && q.z && q.status === 'precizno' && q.o.offsetMm != null) (pz[q.z.id] = pz[q.z.id] || []).push({ a: q.o.offsetMm, b: q.o.offsetMm + q.o.widthMm, dno: q.o.sillMm == null ? 900 : q.o.sillMm }); return pz; };
  /* sitnice koje se na maketi cijelog doma ne vide */
  const sitno = b => { const v = [b.w, b.h, b.d].sort((a, c) => a - c); return v[2] < .022 || (v[1] < .013 && v[2] < .2 && !(b.y - b.h < .06 && b.h === v[2])) || (v[0] < .0016 && v[1] < .05); };
  let mjerac = 0;                                                /* poslije velike slike brzina se mjeri ispočetka */

  function Prikaz(platno, o) {
    o = Object.assign({ fov: .5, el: .72, njihanje: .2, brzina: .16, rub: 1.06, dpr: 2, okreni: true }, o); if (!napravi()) return null;
    const cx = platno.getContext('2d'), R = { platno, o, az: 0, az0: 0, daz: 0, el: o.el, del: 0, t: 0, udalj: 1, ox: 0, oy: 0, svj: .25, kval: 1, vidljiv: false, hz: {}, elementi: [], mj: 1 };
    let oznacen = null, oznOtvor = null, oznZid = null, kut = [], zid = [], P = null, H = 2.6, S = STIL.drvo, sunce = [0, 1, 0], ima = false, sastav = '', vuce = null, zadnji = 0, spor = 0, brz = 0, tesko = 0, mjerio = 0, D3 = null, ver = 0, zadT = 0, stat = null, statK = '', statS = [], podl = [];
    /* bez stalnog kretanja prikaz se crta samo na promjenu; privremeno platno za sliku ne budi ostale */
    const promjena = () => { if (platno.isConnected) { dira++; pokreni(); } };
    R.postavi = (m, x) => {
      x = x || {}; P = x.provjera || NA.model.provjeri(m); const k = P.kontura; if (!k.uMjerilu) { ima = false; return false; } const prije = ima && !D3; if (D3) { D3 = null; sastav = ''; kut = []; R.hz = {}; R.dom = null; } ima = true; ver++; H = (m.room.heightMm || 2600) / 1000; S = STIL[m.layoutPreferences.style] || STIL.drvo; R.k = k; R.m = m;
      const ras = x.raspored || NA.raspored.izracunaj(m, P), pz = prozoriNaZidu(P);
      zid = zidoviKutije(P, H, S); podl = podoviSobe(m, k); const novi = namjestaj(ras.elementi, S, H, pz), kljuc = q => q.e.kljuc || (q.e.id ? 'id:' + q.e.id : 0) || q.e.tip + Math.round(q.e.cx / 40) + '/' + Math.round(q.e.cy / 40) + '/' + Math.round(q.e.sir / 60), st0 = new Map(kut.map(q => [kljuc(q), q.t0])); let n = 0;
      const red = q => q.e.tip === 'tepih' ? 0 : q.e.tip === 'lampe' ? 9 : q.e.tip === 'gornji' ? 5 : q.e.tip === 'visoki' ? 1 : q.e.tip === 'stolica' || q.e.tip === 'barska' ? 7 : 3; novi.sort((a, b) => red(a) - red(b)); const poznat = kut.some(q => q.e.id && novi.some(p => p.e.id === q.e.id)); zadT = -99; for (const q of novi) { const s = st0.get(kljuc(q)); q.t0 = x.odmah ? -99 : s != null ? s : R.t + (q.e.iz ? poznat ? 0 : .05 + (n++) * .022 : .12 + (n++) * .07); zadT = max(zadT, q.t0); } kut = novi; R.elementi = novi; R.novi = novi.some(q => q.e.iz); R.lampe = lampeOd(ras.elementi, H);
      const s = k.W / 1000 + '/' + k.D / 1000 + '/' + JSON.stringify(k.tacke); const istaSoba = s === sastav; if (!istaSoba) { sastav = s; R.rast = x.odmah ? -99 : R.t; }
      /* pogled: kamera stoji nasuprot namještaju; sunce ulazi kroz najveći prozor */
      let nx = 0, nz = 0; for (const q of ras.elementi) if (q.zid) { const w = q.sir * (q.vis + (q.z0 ? 400 : 0)) / 1e6; nx += q.nx * w; nz += q.ny * w; } const pr = P.lista.filter(q => q.o.type === 'window' && q.z && q.status === 'precizno').sort((a, b) => b.o.widthMm - a.o.widthMm)[0]; if (Math.hypot(nx, nz) < .2) { if (pr) { nx = pr.z.nx; nz = pr.z.ny; } else { nx = .3; nz = 1; } }
      const c = Math.atan2(nx, nz); if (!(prije && istaSoba && poznat)) { let naj = 1e9; for (const d of [0, .35, -.35, .62, -.62, .9, -.9]) { const a = c + d, sx = sin(a), cz = cos(a); let cj = Math.abs(d) * .35 + (Math.abs(sin(2 * a)) < .6 ? 1.2 : 0); for (const q of ras.elementi) if (q.vis > 650 && q.tip !== 'lampe') { const u = q.nx * sx + q.ny * cz; if (u < -.1) cj += q.sir * (q.vis - 500) / 1e6 * 3; } if (cj < naj - 1e-6) { naj = cj; R.az0 = a; } } } if ((m.room.shape !== 'rect' || o.naDolje) && !(prije && istaSoba && poznat)) R.az0 = najboljiUgao(o.el); if (o.az != null) R.az0 = o.az; if (!prije) R.az = R.az0;
      if (pr) { const a = Math.atan2(pr.z.nx, pr.z.ny) + .42; sunce = nor([-sin(a), .78, -cos(a)]); R.imaSunca = 1; } else { sunce = nor([-.4, .8, -.5]); R.imaSunca = 0; } promjena(); return true;
    };
    /* spojena prostorija može imati i dio s pločicama, zato svaki dio ima svoju podlogu */
    function podoviSobe(m, k, B) { B = B || S;
      const l = podovi(k, m.room), d = m.room.shape === 'spoj' && m.room.dijelovi || [], van = []; if (d.length && d.some(q => podZa(q.tip, '', B).m !== podZa(d[0].tip, '', B).m)) { for (const q of d) { const p = podZa(q.tip, '', B); van.push({ x0: q.x, y0: q.y, x1: q.x + q.w, y1: q.y + q.d, p }); } const o = podZa(m.projectType, m.purpose, B); for (const r of l) for (const q of minusR(r, van.filter(v => v.x1))) van.push(Object.assign(q, { p: o })); van.dijelovi = l; return van; }
      const p = podZa(m.projectType, m.purpose, B); return l.map(r => Object.assign({ p, sve: 1 }, r));
    }
    R.ima = () => ima;
    /* tacka prostora u tačku platna */
    R.uPlatno = p => { const m = R.VP; const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * .5 + .5) * R.w, (.5 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * .5) * R.h, w]; };

    /* ---------- cijeli dom ----------
       sobe stoje na svojim mjestima, namještaj je pojednostavljen i jednom poslat grafičkoj kartici */
    const pamti = new Map();
    R.postaviDom = (dom, x) => {
      x = x || {}; const l = dom && dom.sobe || []; const bila = D3 && D3.idovi; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const sobe = [];
      for (const s of l) {
        const kl = JSON.stringify([s.m.projectType, s.m.purpose, s.m.room, s.m.openings, s.m.elements, s.m.finish, s.m.modelId, s.m.layoutPreferences]); let q = pamti.get(s.id); if (!q || q.kl !== kl) { const Pr = NA.model.provjeri(s.m), k = Pr.kontura, Hs = (s.m.room.heightMm || 2600) / 1000, St = STIL[s.m.layoutPreferences.style] || STIL.drvo; let el = []; try { el = NA.raspored.izracunaj(s.m, Pr).elementi; } catch (e) { console.warn('maketa: ' + e.message); } q = { kl, P: Pr, k, H: Hs, S: St, el, l: namjestaj(el, St, Hs, prozoriNaZidu(Pr)) }; pamti.set(s.id, q); }
        sobe.push(Object.assign({ id: s.id, x: s.x || 0, y: s.y || 0, m: s.m, izvor: s }, q)); x0 = min(x0, s.x || 0); y0 = min(y0, s.y || 0); x1 = max(x1, (s.x || 0) + q.k.W); y1 = max(y1, (s.y || 0) + q.k.D);
      }
      for (const id of [...pamti.keys()]) if (!l.some(s => s.id === id)) pamti.delete(id);
      if (!sobe.length) { ima = false; return false; } const prije = ima && !!D3; ima = true; ver++; R.dom = dom; R.m = null; oznacen = oznOtvor = oznZid = null; if (!prije) { R.hz = {}; kut = []; }
      const X0 = x0, Y0 = y0; for (const s of sobe) { s.gx = s.x; s.gy = s.y; s.x -= X0; s.y -= Y0; s.podovi = podovi(s.k, s.m.room).map(p => ({ x0: p.x0 + s.x, x1: p.x1 + s.x, y0: p.y0 + s.y, y1: p.y1 + s.y })); s.ime = (NA.dom && NA.dom.naziv ? NA.dom.naziv(s.izvor, dom) : '') || s.m.naziv || (NA.model.TIPOVI[s.m.projectType] || 'Prostorija'); }
      H = max(...sobe.map(s => s.H)); const z = zidoviDoma(sobe); zid = z.l; S = sobe[0].S; R.k = { W: x1 - x0, D: y1 - y0, zidovi: z.van, tacke: [] }; podl = [].concat(...sobe.map(s => podoviSobe(s.m, s.k, s.S).map(r => ({ p: r.p, x0: r.x0 + s.x, x1: r.x1 + s.x, y0: r.y0 + s.y, y1: r.y1 + s.y }))));
      /* komadi: pomak sobe i odmak od zajedničkog zida koji je dobio debljinu */
      kut = []; for (const s of sobe) for (const q of s.l) { const e = q.e, g = e.zid && s.guraj[e.zid], v = g && Math.abs(e.ny) > .5, c = g ? (v ? e.cx + s.x : e.cy + s.y) : 0, n = g && g.find(r => c > r.a - e.sir / 2 && c < r.e + e.sir / 2), gu = n ? n.gu : 0; kut.push({ e, l: q.l, vrh: q.vrh, soba: s.id, gx: s.x / 1000 + e.nx * gu, gz: s.y / 1000 + e.ny * gu, gy: gu ? .0006 : 0, zid: e.zid ? s.id + '|' + e.zid : null, dij: !!n, t0: -99 }); }
      R.elementi = kut; R.novi = true; zadT = -99; R.rast = -99; R.lampe = lampeOd([].concat(...sobe.map(s => s.el.map(e => Object.assign({}, e, { cx: e.cx + s.x, cy: e.cy + s.y })))), H); D3 = { sobe, X0, Y0, idovi: sobe.map(s => s.id).sort().join() };
      if (o.az != null) R.az0 = o.az; else if (bila !== D3.idovi) R.az0 = najboljiUgao(st(R.o.elDom || .98, .3, 1.3)); if (!prije) R.az = R.az0; const a = R.az0 - .85; sunce = nor([sin(a), 1.15, cos(a)]); R.imaSunca = 1; if ('aktivna' in x) R.aktivna = x.aktivna; promjena(); return true;
    };
    R.oznaciSobu = id => { R.aktivna = id || null; dira++; pokreni(); };
    R.pogodiSobu = (px, py) => {
      if (!D3 || !ima) return null; for (const n of R.natpisi || []) if (Math.abs(px - n.x) < n.w / 2 + 6 && Math.abs(py - n.y) < n.h / 2 + 8) return n.id; const z = zrak(px, py); if (!z) return null;
      /* prvo komadi i pod; zid ili gornja ivica pripada najbližoj prostoriji */
      let naj = Infinity, id = null; for (const q of kut) { const e = q.e; if (skriven(q) || e.tip === 'lampe' || e.tip === 'tepih') continue; const y0 = (e.z0 || 0) / 1000, y1 = y0 + max(.05, e.vis / 1000), t = sudar(z, e.cx / 1000 + q.gx, (y0 + y1) / 2, e.cy / 1000 + q.gz, e.ny, e.nx, e.sir / 2000, (y1 - y0) / 2, e.dub / 2000); if (t < naj) { naj = t; id = q.soba; } }
      if (z.d[1] < -1e-5) { const t = -z.o[1] / z.d[1]; if (t < naj) { const X = (z.o[0] + z.d[0] * t) * 1000, Y = (z.o[2] + z.d[2] * t) * 1000; let r = 180, na = null; for (const s of D3.sobe) for (const p of s.podovi) { const d = Math.hypot(max(p.x0 - X, 0, X - p.x1), max(p.y0 - Y, 0, Y - p.y1)); if (d < r) { r = d; na = s.id; } } id = na; } } return id;
    };
    /* ugao s kojeg se vidi najviše namještaja: iz svake tačke komada ide zrak prema kameri */
    function najboljiUgao(el) {
      const K = []; for (const q of kut) { const e = q.e; if (e.tip === 'niz' || e.tip === 'lampe' || !e.sir) continue; const X = e.cx / 1000 + (q.gx || 0), Zz = e.cy / 1000 + (q.gz || 0), a = Math.abs(e.ny) * e.sir / 2000 + Math.abs(e.nx) * e.dub / 2000, b = Math.abs(e.nx) * e.sir / 2000 + Math.abs(e.ny) * e.dub / 2000, y0 = (e.z0 || 0) / 1000, y1 = y0 + max(.02, e.vis / 1000); K.push({ q, e, X, Z: Zz, a: a - .01, b: b - .01, y0: y0 + .01, y1: y1 - .01, t: Math.sqrt(e.sir * max(200, e.vis)) / 1000 * (e.tip === 'tepih' ? .15 : 1) }); }
      let naj = -1e9, izb = R.az0; const sve = K.reduce((s, q) => s + q.t, 0) || 1, zi = R.k.zidovi; for (let i = 0; i < 24; i++) {
        const az = (i + .5) * PI / 12, sx = sin(az), sz = cos(az), d = [sx * cos(el), sin(el), sz * cos(el)], sk = {}; for (const z of zi) sk[z.id] = -(z.nx * sx + z.ny * sz) > .16; let b = 0;
        const vidi = (p, ja) => { for (const k of K) { if (k === ja || k.e.tip === 'tepih') continue; if (naZidu(k.e) && (k.q.dij || sk[k.q.zid || k.e.zid])) continue; let a = .002, c = 1e9; for (let j = 0; j < 3; j++) { const v = j === 0 ? [p[0] - k.X, d[0], k.a] : j === 1 ? [p[1] - (k.y0 + k.y1) / 2, d[1], (k.y1 - k.y0) / 2] : [p[2] - k.Z, d[2], k.b]; if (Math.abs(v[1]) < 1e-6) { if (Math.abs(v[0]) > v[2]) { a = 1; c = 0; } continue; } const m = (-v[2] - v[0]) / v[1], n = (v[2] - v[0]) / v[1]; a = max(a, min(m, n)); c = min(c, max(m, n)); } if (a <= c) return false; } return true; };
        for (const k of K) { if (naZidu(k.e) && (k.q.dij || sk[k.q.zid || k.e.zid])) continue; const e = k.e, hh = k.y1 - k.y0, lice = e.nx * sx + e.ny * sz, F = y => [k.X + e.nx * e.dub / 1990, k.y0 + hh * y, k.Z + e.ny * e.dub / 1990]; if (vidi([k.X, k.y1 + .015, k.Z], k)) b += k.t * .3; if (lice > .12) { if (vidi(F(.75), k)) b += k.t * (.25 + .2 * lice); if (vidi(F(.25), k)) b += k.t * .2; } }
        for (const z of zi) if (!sk[z.id]) b += z.crtez / 1000 * .012 * sve / 4; const kosi = Math.abs(sin(2 * az)); b -= sve * (max(0, .8 - kosi) * .55); if (R.dom) b -= sve * .02 * Math.abs(sin((az - .8) / 2)); if (b > naj + 1e-6) { naj = b; izb = az; } }
      return izb > PI ? izb - 2 * PI : izb;
    }
    /* kamera za cijeli dom i za slike: sve tačke stanu u kadar, bez praznog ruba */
    function uklopi(az, el, fy, as, sk, sc) {
      const T = [], dir = [sin(az) * cos(el), sin(el), cos(az) * cos(el)], X = nor(krs([0, 1, 0], dir)), Y = krs(dir, X), k = R.k; for (const z of k.zidovi) { const s = sk[z.id] || 0, d = DEB, y = lin(z.H || H, .1, s); for (const [a, e] of [[z.x1 - z.ux * 120, z.y1 - z.uy * 120], [z.x2 + z.ux * 120, z.y2 + z.uy * 120]]) { const p = [a / 1000 - z.nx * d, e / 1000 - z.ny * d]; T.push([p[0], -.1, p[1]], [p[0], y, p[1]]); if (sc.kote || o.kote) T.push([p[0] - z.nx * .42 * s, -.1, p[1] - z.ny * .42 * s]); } }
      if (D3 && (sc.kote || o.kote)) { const W = k.W / 1000, D = k.D / 1000, i = DEB + .4, x = sin(az) > 0 ? W + i : -i, z = cos(az) > 0 ? D + i : -i; T.push([0, -.1, z], [W, -.1, z], [x, -.1, 0], [x, -.1, D]); }
      for (const q of kut) if (q.vrh > .9 && !skriven(q, sk)) T.push([q.e.cx / 1000 + (q.gx || 0), q.vrh, q.e.cy / 1000 + (q.gz || 0)]);
      const rb = 1 - (sc.rub == null ? .05 : sc.rub), ty = Math.tan(fy / 2) * rb * (1 - Math.abs(R.oy || 0)), tx = Math.tan(fy / 2) * as * rb * (1 - Math.abs(R.ox || 0)); let cil = [k.W / 2000, .5, k.D / 2000], d = 1; for (let it = 0; it < 6; it++) { d = .5; const Q = T.map(p => { const v = [p[0] - cil[0], p[1] - cil[1], p[2] - cil[2]]; return [ska(v, X), ska(v, Y), ska(v, dir)]; }); for (const q of Q) d = max(d, q[2] + max(Math.abs(q[0]) / tx, Math.abs(q[1]) / ty)); let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const q of Q) { const z = d - q[2], a = q[0] / z, b = q[1] / z; a0 = min(a0, a); a1 = max(a1, a); b0 = min(b0, b); b1 = max(b1, b); } const a = (a0 + a1) / 2 * d, b = (b0 + b1) / 2 * d; cil = cil.map((c, i) => c + X[i] * a + Y[i] * b); }
      d *= R.udalj * (sc.udalj || 1) * 1.004; return { cil, d, oko: cil.map((c, i) => c + dir[i] * d) };
    }

    R.crtaj = (dt, sc) => {
      const g = G; if (!g || !ima) return false; sc = sc || {}; const sl1 = sc.slika, w = sl1 ? sl1.w : platno.clientWidth, h = sl1 ? sl1.h : platno.clientHeight; if (!w || !h) return false; dt = sl1 ? 99 : mirno() ? 3 : st(dt, .001, .05); R.t += dt; R.w = w; R.h = h;
      const dp = sl1 ? sl1.dpr : min(o.dpr, root.devicePixelRatio || 1), pw = Math.round(w * dp), ph = Math.round(h * dp); if (platno.width !== pw || platno.height !== ph) { platno.width = pw; platno.height = ph; } let nad = sl1 ? sl1.nad : (R.novi && dp < 1.5 ? 1.5 : 1) * R.kval; nad = min(nad, g.najvise / max(pw, ph)); const rw = max(2, Math.round(pw * nad)), rh = max(2, Math.round(ph * nad)); /* novi komadi imaju tanke ivice, pa se na običnom ekranu crtaju gušće */ g.velicina(rw, rh, !!sl1);
      const k = R.k, W = k.W / 1000, D = k.D / 1000, Rk = Math.hypot(W, D) / 2 + DEB, sred = [W / 2, sc.cy != null ? sc.cy : H * .34, D / 2], kadar = !!(D3 || sl1);
      const tih = mirno() || !!sl1; if (!(vuce && vuce.kren) && !tih) { R.daz *= Math.exp(-dt * .25); R.del *= Math.exp(-dt * .25); } const cilj = R.az0 + (sc.az || 0) + R.daz + (tih ? 0 : sin(R.t * o.brzina) * o.njihanje); R.az += (cilj - R.az) * (1 - Math.exp(-dt * (vuce && vuce.kren ? 14 : 5))); const el = st((sc.el != null ? sc.el : D3 ? o.elDom || .98 : o.el) + R.del, .28, 1.45);
      const as = w / h, sl = 1 - Math.abs(R.ox || 0), fy = as > 1 || kadar ? o.fov : 2 * Math.atan(Math.tan(o.fov / 2) / Math.pow(as, .3));
      /* spuštanje zidova prema kameri */
      let d, oko, cil = sred; const sk = {}, sx = sin(R.az), sz = cos(R.az), spusti = u => z => { const n = u(z), p = R.hz[z.id] == null ? n : R.hz[z.id]; R.hz[z.id] = p + (n - p) * (1 - Math.exp(-dt * 3.2)); sk[z.id] = meko(R.hz[z.id]); };
      if (kadar) { k.zidovi.forEach(spusti(z => -(z.nx * sx + z.ny * sz) > .16 ? 1 : 0)); const q = uklopi(R.az, el, fy, as, sk, sc); d = q.d; oko = q.oko; cil = q.cil; }
      else { const ty = Math.tan(fy / 2) * (1 - Math.abs(R.oy || 0)), tx = Math.tan(fy / 2) * as * sl, vh = (sc.visina != null ? sc.visina : H) * .62; d = max(Rk / Math.sin(Math.atan(tx)) * .93, (Rk * sin(el) + vh * cos(el)) / ty + Rk * cos(el) * .62) * o.rub * R.udalj * (sc.udalj || 1); oko = [sred[0] + sx * cos(el) * d, sred[1] + sin(el) * d, sred[2] + sz * cos(el) * d];
        k.zidovi.forEach(spusti(z => ((oko[0] - z.x1 / 1000) * -z.nx + (oko[2] - z.y1 / 1000) * -z.ny) > 0 && (-z.nx * (oko[0] - sred[0]) - z.ny * (oko[2] - sred[2])) / Math.hypot(oko[0] - sred[0], oko[2] - sred[2]) > .16 ? 1 : 0)); }
      R.skriven = sk; const far = d + Rk * 2.6 + 2, V = pogled(oko, cil), Pm = persp(fy, as, max(.1, d - Rk * 2.4), far, R.ox, R.oy); R.VP = mul(Pm, V); R.V = V; R.Pm = Pm; R.oko = oko;
      const rast = sc.rast != null ? sc.rast : izlaz((R.t - (R.rast || 0)) / 1.3), A2 = oblici(), A = A2[0], C = oblici(), staklo = [], gl0 = sc.glina || 0, dod = (l, q, y, c, a, dy) => l.push(q.x, y == null ? q.y + (dy || 0) : y, q.z, q.r, q.w, dy === 'h' ? q.h2 : q.h, q.d, q.m, q.c[0], q.c[1], q.c[2], a == null ? q.a : a, q.c0, q.s0, c, q.sj);
      const podC = boja(S.p); /* pod i sjena na papiru */
      const ivica = DEB; const plo = (x0, x1, z0, z1, m, c, gli, y0, y1) => A.push((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, m, c[0], c[1], c[2], 1, 1, 0, gli, .2);
      const pg = sc.podGlina != null ? sc.podGlina : gl0; for (const q of podl) { const i = q.sve ? ivica : 0; plo(q.x0 / 1000 - i, q.x1 / 1000 + i, q.y0 / 1000 - i, q.y1 / 1000 + i, q.p.m, q.p.c, pg, q.sve ? -.1 : -.05, 0); }
      if (D3) for (const q of podl) plo(q.x0 / 1000 - ivica, q.x1 / 1000 + ivica, q.y0 / 1000 - ivica, q.y1 / 1000 + ivica, M.drvoS, PODLOGA, pg, -.1, -.002); else if (podl.dijelovi) for (const q of podl.dijelovi) plo(q.x0 / 1000 - ivica, q.x1 / 1000 + ivica, q.y0 / 1000 - ivica, q.y1 / 1000 + ivica, M.pod, podC, pg, -.1, -.0015);
      const puni = [];
      for (const q of zid) { const y0 = q.y - q.h, y1 = q.y + q.h, vr = max(.05, H * rast), rez = q.dij ? VISZ : lin(vr, min(vr, .1), sk[q.zid] || 0), a = min(y0, rez), e = min(y1, rez); if (!D3 && !q.ob && (rast >= .999 || q.m === M.zid)) dod(puni, q, null, 0, q.okno ? .1 : 1); if (e - a < .004 || (q.dij && q.krilo && q.m === M.metal && q.y > .8)) continue; if (rast < .9 && q.m !== M.zid) continue; const x = Object.assign({}, q, { h: (e - a) / 2, r: min(q.r, (e - a) / 2) }); if (q.ob === LUK && y1 > rez + .01) continue; let ob = q.ob || 0; if (D3 && !ob) { ob = KOCKA; x.r = 0; } dod(q.okno ? C[ob] : A2[ob], x, (a + e) / 2, q.m === M.zid ? (sc.zidGlina != null ? sc.zidGlina : gl0) : gl0, q.okno ? .99 : 1); }
      /* kad sve stoji na mjestu, komadi se šalju samo jednom */
      const stoji = !sc.element && !gl0 && R.t - zadT > 1.2; if (stoji) {
        const klj = ver + '|' + Object.keys(sk).filter(z => sk[z] > .5).join(); if (klj !== statK || !stat) {
          const L = oblici(); statS = []; for (const q of kut) { const e = q.e, gx = q.gx || 0, gz = q.gz || 0, gy = q.gy || 0, vz = q.dij || sk[q.zid || e.zid] > .5; if (naZidu(e) && vz) continue; if (D3 && e.tip === 'lampe') continue; for (const b of q.l) { if (b.zidno && vz) continue; if (D3 && !sl1 && sitno(b)) continue; if (e.iz && jeStaklo(b.m)) { statS.push(gx || gz ? Object.assign({}, b, { x: b.x + gx, z: b.z + gz }) : b); continue; } const ob = b.ob || 0, ko = D3 && !ob && !(sl1 && b.r > .012), i = ko ? KOCKA : ob; L[i].push(b.x + gx, b.y + gy, b.z + gz, ko ? 0 : b.r, b.w, b.h, b.d, b.m, b.c[0], b.c[1], b.c[2], 1, b.c0, b.s0, 0, b.sj); } }
          const sve = new Float32Array(spoji(L)); let p = 0; const gl = g.gl; if (!R.vbo) R.vbo = gl.createBuffer(); stat = []; L.forEach((l, i) => { if (!l.length) return; sve.set(l, p); stat.push([i, p / 16, l.length / 16, R.vbo]); p += l.length; }); gl.bindBuffer(gl.ARRAY_BUFFER, R.vbo); gl.bufferData(gl.ARRAY_BUFFER, sve, gl.STATIC_DRAW); statK = klj; R.kutija = p / 16;
        } staklo.push(...statS);
      } else for (const q of kut) {
        let y = 0, kl = 0, gli = gl0, vid = 1; const e = q.e; if (sc.element) { const r = sc.element(e, q); if (!r) continue; y = r.y || 0; kl = r.klizi || 0; gli = r.glina || 0; if (r.duh > .004) duh(e, r.duh); if (r.samoDuh) continue; } else { const t = st((R.t - q.t0) / 1.15, 0, 1); if (t <= 0) continue; y = (1 - izlaz(t)) * (e.tip === 'lampe' ? 1.6 : 2.4); if (e.iz) { const t2 = (R.t - q.t0) / .5; if (t2 <= 0) continue; y = (1 - izlaz(t2)) * .42; } if (t < 1) vid = min(1, t * 5); if (naZidu(e) && sk[e.zid] > .5) vid = 0; } if (vid < .5) continue;
        for (const b of q.l) { const x = kl ? Object.assign({}, b, { x: b.x - e.nx * kl, z: b.z - e.ny * kl }) : b; if (b.zidno && sk[e.zid] > .5) continue; if (e.iz && jeStaklo(b.m)) { staklo.push(y || kl ? Object.assign({}, x, { y: x.y + y }) : x); continue; } dod(A2[b.ob || 0], x, null, gli, 1, y); }
      } poDaljini(staklo, oko);
      function duh(e, v) { const y0 = (e.z0 || 0) / 1000, r = e.r, gc = boja('#c9b9a4'); A.push((r.x0 + r.x1) / 2000, y0 + v / 2, (r.y0 + r.y1) / 2000, .006, (r.x1 - r.x0) / 2000 - .004, v / 2, (r.y1 - r.y0) / 2000 - .004, M.papir, gc[0], gc[1], gc[2], 1, 1, 0, .55, .1); }
      if (sc.dodatno) sc.dodatno(A);
      { const uska = R.novi || o.naDolje, sp = uska ? .42 : 1.5; /* u planeru samo uska sjena uz rub, da iza zidova ne ostane mrlja */ C[0].push(W / 2, -.1, D / 2, 0, W / 2 + sp, .001, D / 2 + sp, M.sjena, 0, 0, 0, (o.sjena == null ? 1 : o.sjena) * (uska ? .8 : 1), 1, 0, 0, 0); } for (const q of staklo) C[q.ob || 0].push(...kut2inst(q)); /* strop samo za sjenu sunca */
      const strop = [W / 2, H + .03, D / 2, 0, W / 2 + .3, .03, D / 2 + .3, 0, 0, 0, 0, 1, 1, 0, 0, 0], Rs = Math.hypot(Rk, H) + .5;
      const jS = D3 ? .95 : (sc.sunce != null ? sc.sunce : 1) * R.imaSunca * 3.1 * (rast >= .999 ? 1 : 0);
      snimi(g, { A: A2, C, stat: stoji ? stat : null, zad: D3 ? [] : puni.concat(strop), rw, rh, V, Pm, oko, far, ox: R.ox, oy: R.oy, sred: [sred[0], H / 2, sred[2]], Rs, mjS: D3 ? st(4.2 / Rs, .3, 1) : 1, sunce, jS, lampe: R.lampe, svj: sc.svjetla != null ? sc.svjetla : D3 ? .1 : R.svj });
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, pw, ph); if (sl1 && sl1.pozadina) { cx.fillStyle = sl1.pozadina; cx.fillRect(0, 0, pw, ph); } cx.imageSmoothingQuality = 'high'; cx.drawImage(g.cv, 0, g.h - rh, rw, rh, 0, 0, pw, ph); cx.setTransform(dp, 0, 0, dp, 0, 0);
      if (o.kote || sc.kote) { const a = sc.kote == null ? 1 : +sc.kote; if (D3) koteDoma(a); else kote(a); } if (D3) imena(); if (oznacen) oznaka(); else if ((oznOtvor || oznZid) && !D3) oznakaZida(); if (sc.brojevi) brojevi(sc.brojevi); if (o.kompas) ruza(); if (sc.preko) sc.preko(cx, R);
      /* prilagođavanje razlučivosti uređaju */
      if (sl1) return true; const sad = performance.now(); if (mjerio !== mjerac) { mjerio = mjerac; zadnji = 0; } if (zadnji) { const ms = sad - zadnji; if (ms < 900) { if (ms > 90 && R.kval <= .5 && !NA.slab && ++tesko > 14) smiri(); spor = ms > 80 ? spor + 4 : ms > 30 ? spor + 1 : max(0, spor - 1); brz = ms < 19 ? brz + 1 : 0; if (spor > 12 && R.kval > .5) { R.kval = max(.5, R.kval - .12); spor = 0; } else if (brz > 240 && R.kval < 1 && !R.bilo) { R.kval = min(1, R.kval + .06); brz = 0; R.bilo = 1; } } } zadnji = sad; return true;
    };
    R.ukloni = () => { if (R.vbo && G) G.gl.deleteBuffer(R.vbo); R.vbo = stat = null; };
    /* broj stoji na sredini linije, a kad bi pao ispod čipa u uglu, klizne po njoj */
    function mjestoBroja(A, B, tw, dl) {
      const na = s => [lin(A[0], B[0], s), lin(A[1], B[1], s)], b = R.bez; if (!b) return na(.5);
      const px = Math.abs(B[0] - A[0]) / dl * tw / 2 + 9, py = Math.abs(B[1] - A[1]) / dl * tw / 2 + 9, kraj = (tw / 2 + 8) / dl;
      for (const s of [.5, .58, .42, .66, .34, .74, .26, .82, .18]) { if (s < kraj || s > 1 - kraj) continue; const c = na(s); if (c[0] - px > b.x || c[1] + py < b.y) return c; }
      return na(.5);
    }
    /* jedna kota: linija s crticama na krajevima i mjera u sredini */
    function kota(t, L, d, v) {
      const mj = R.mj, A = t(0, d), B = t(L, d); let kut2 = Math.atan2(B[1] - A[1], B[0] - A[0]); if (kut2 > PI / 2) kut2 -= PI; if (kut2 < -PI / 2) kut2 += PI; const dl = Math.hypot(B[0] - A[0], B[1] - A[1]), tw = cx.measureText(v).width + 14 * mj, C = mjestoBroja(A, B, tw, dl), ux = (B[0] - A[0]) / dl, uy = (B[1] - A[1]) / dl; if (dl < tw + 16 * mj) return;
      cx.beginPath(); cx.moveTo(A[0], A[1]); cx.lineTo(C[0] - ux * tw / 2, C[1] - uy * tw / 2); cx.moveTo(C[0] + ux * tw / 2, C[1] + uy * tw / 2); cx.lineTo(B[0], B[1]); for (const p of [[0, d - .07, d + .07], [L, d - .07, d + .07]]) { const a1 = t(p[0], p[1]), b1 = t(p[0], p[2]); cx.moveTo(a1[0], a1[1]); cx.lineTo(b1[0], b1[1]); } cx.stroke(); cx.save(); cx.translate(C[0], C[1]); cx.rotate(kut2); cx.fillText(v, 0, 1); cx.restore();
    }
    const pero = a => { cx.globalAlpha = a; cx.strokeStyle = BORDO; cx.fillStyle = BORDO; cx.lineWidth = 1.4 * R.mj; cx.font = `600 ${14 * R.mj}px ${PISMO}`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; };
    /* kote uz donju ivicu spuštenih zidova, prema gledaocu */
    function kote(a) {
      if (a <= .01) return; const k = R.k; pero(a);
      for (const z of k.zidovi) { if (!(R.skriven[z.id] > .5) || z.crtez < 700 || /notch/.test(z.id)) continue; kota((s, q) => R.uPlatno([z.x1 / 1000 + z.ux * s + z.nx * q, -.1, z.y1 / 1000 + z.uy * s + z.ny * q]), z.crtez / 1000, -(DEB + .2), NA.geo.cm(z.duzina) + ' cm'); }
      cx.globalAlpha = 1;
    }
    /* cijeli dom: samo ukupna širina i dubina, na stranama prema gledaocu */
    function koteDoma(a) {
      if (a <= .01) return; pero(a); const W = R.k.W / 1000, D = R.k.D / 1000, sx = sin(R.az), sz = cos(R.az), i = DEB + .3; if (Math.abs(sz) > .16) { const y = sz > 0 ? D : 0, n = sz > 0 ? 1 : -1; kota((s, q) => R.uPlatno([s, -.1, y + n * q]), W, i, NA.geo.cm(R.k.W) + ' cm'); } if (Math.abs(sx) > .16) { const x = sx > 0 ? W : 0, n = sx > 0 ? 1 : -1; kota((s, q) => R.uPlatno([x + n * q, -.1, s]), D, i, NA.geo.cm(R.k.D) + ' cm'); } cx.globalAlpha = 1;
    }
    const pilula = (x, y, w, h, r) => { cx.beginPath(); if (cx.roundRect) cx.roundRect(x - w / 2, y - h / 2, w, h, r == null ? h / 2 : r); else cx.rect(x - w / 2, y - h / 2, w, h); };
    /* imena prostorija: na slobodnom mjestu poda, razmaknuta kad se dodiruju */
    function imena(opet) {
      const vel = st(R.w / 62, 11.5, 14.5) * (R.mj > 1 ? R.mj : 1), l = []; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      for (const s of D3.sobe) {
        const p = s.podovi.slice().sort((a, b) => (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0))[0], C = R.uPlatno([(p.x0 + p.x1) / 2000, .02, (p.y0 + p.y1) / 2000]), u = [[p.x0, p.y0], [p.x1, p.y0], [p.x1, p.y1], [p.x0, p.y1]].map(q => R.uPlatno([q[0] / 1000, 0, q[1] / 1000])), sir = (max(...u.map(q => q[0])) - min(...u.map(q => q[0]))) * .8, akt = s.id === R.aktivna; cx.font = `600 ${vel}px ${PISMO}`;
        let red = [s.ime]; if (cx.measureText(s.ime).width > sir && / /.test(s.ime)) { const r = s.ime.split(' '); let naj = 1e9; for (let i = 1; i < r.length; i++) { const a = r.slice(0, i).join(' '), b = r.slice(i).join(' '), m = max(cx.measureText(a).width, cx.measureText(b).width); if (m < naj) { naj = m; red = [a, b]; } } }
        l.push({ id: s.id, red, akt, x: C[0], y: C[1], x0: C[0], y0: C[1], w: max(...red.map(t => cx.measureText(t).width)) + vel * 1.25, h: vel * (red.length * 1.18 + .62) });
      }
      for (let it = 0; it < 24; it++) { let mir = true; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], dx = (a.w + b.w) / 2 + 3 - Math.abs(a.x - b.x), dy = (a.h + b.h) / 2 + 3 - Math.abs(a.y - b.y); if (dx <= 0 || dy <= 0) continue; mir = false; if (dy < dx) { const s = a.y < b.y ? -1 : 1; a.y += s * dy / 2; b.y -= s * dy / 2; } else { const s = a.x < b.x ? -1 : 1; a.x += s * dx / 2; b.x -= s * dx / 2; } } if (mir) break; }
      if (R.aktivna && !opet) { const s = D3.sobe.find(q => q.id === R.aktivna); if (s) obrub(s); }
      for (const n of l) { n.x = st(n.x, n.w / 2 + 3, R.w - n.w / 2 - 3); n.y = st(n.y, n.h / 2 + 3, R.h - n.h / 2 - 3); pilula(n.x, n.y, n.w, n.h, min(n.h / 2, vel * .95)); cx.fillStyle = n.akt ? BORDO : 'rgba(255,250,242,.93)'; cx.fill(); if (!n.akt) { cx.strokeStyle = 'rgba(82,43,50,.28)'; cx.lineWidth = 1 * R.mj; cx.stroke(); } cx.fillStyle = n.akt ? KREM : '#3a2025'; n.red.forEach((t, i) => cx.fillText(t, n.x, n.y + (i - (n.red.length - 1) / 2) * vel * 1.18 + .5)); }
      R.natpisi = l;
    }
    function obrub(s) {
      const t = s.k.tacke.map(p => R.uPlatno([(p[0] + s.x) / 1000, .012, (p[1] + s.y) / 1000])); cx.beginPath(); t.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])); cx.closePath(); cx.lineJoin = 'round'; cx.fillStyle = 'rgba(82,43,50,.10)'; cx.fill(); cx.strokeStyle = 'rgba(255,250,242,.9)'; cx.lineWidth = 5.5 * R.mj; cx.stroke(); cx.strokeStyle = BORDO; cx.lineWidth = 2.4 * R.mj; cx.stroke();
    }
    /* ---------- sjever ---------- */
    R.kompas = () => { let n = null; if (D3) { const s = D3.sobe.find(q => q.m.room.northDeg != null); n = s ? s.m.room.northDeg : null; } else if (R.m) n = R.m.room.northDeg; const d = ((n || 0) + R.az * 180 / PI) % 360; return { stepeni: (d + 360) % 360, poznat: n != null }; };
    function ruza() {
      const q = R.kompas(), mj = R.mj, r = 26 * mj, x = R.w - 12 * mj - r, y = 12 * mj + r, f = q.stepeni * PI / 180, zna = q.poznat; cx.save(); cx.translate(x, y); cx.globalAlpha = zna ? 1 : .5;
      cx.shadowColor = 'rgba(60,40,30,.22)'; cx.shadowBlur = 7 * mj; cx.shadowOffsetY = 1.5 * mj; cx.beginPath(); cx.arc(0, 0, r, 0, 2 * PI); cx.fillStyle = 'rgba(255,250,242,.95)'; cx.fill(); cx.shadowColor = 'transparent'; cx.strokeStyle = 'rgba(82,43,50,.32)'; cx.lineWidth = 1 * mj; cx.stroke();
      cx.rotate(f); cx.lineCap = 'round'; cx.strokeStyle = BORDO; for (let i = 1; i < 8; i++) { const a = i * PI / 4, gl = i % 2 === 0; cx.globalAlpha = (zna ? 1 : .5) * (gl ? .85 : .35); cx.lineWidth = (gl ? 1.7 : 1) * mj; cx.beginPath(); cx.moveTo(sin(a) * r * .88, -cos(a) * r * .88); cx.lineTo(sin(a) * r * (gl ? .70 : .78), -cos(a) * r * (gl ? .70 : .78)); cx.stroke(); }
      /* igla: tamna polovina gleda na sjever */
      cx.globalAlpha = zna ? 1 : .5; const v = r * .30, s = r * .165; cx.fillStyle = BORDO; cx.beginPath(); cx.moveTo(0, -v); cx.lineTo(s, 0); cx.lineTo(-s, 0); cx.fill(); cx.fillStyle = '#d8c6b4'; cx.beginPath(); cx.moveTo(0, r * .52); cx.lineTo(s, 0); cx.lineTo(-s, 0); cx.fill();
      cx.translate(0, -r * .62); cx.rotate(-f); cx.fillStyle = BORDO; cx.font = `700 ${15 * mj}px ${PISMO}`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('S', 0, .6 * mj); cx.restore(); cx.globalAlpha = 1;
    }
    /* ---------- brojevi komada za sliku ---------- */
    function brojevi(br) {
      const r = 12.5 * R.mj * (Object.keys(br).length > 34 ? .86 : 1), l = [], O = R.oko, X = max(R.w * .012, r * 1.15);
      for (const q of kut) {
        const e = q.e, b = e.id != null ? br[e.id] : null; if (b == null) continue; const x0 = e.cx / 1000 + (q.gx || 0), z0 = e.cy / 1000 + (q.gz || 0), w = e.sir / 2000, d = e.dub / 2000, y0 = (e.z0 || 0) / 1000, hh = max(.02, max(e.vis / 1000, q.vrh - y0)), T = (i, v, k) => [x0 + e.ny * i * w + e.nx * k * d, y0 + v * hh, z0 - e.nx * i * w + e.ny * k * d], lice = (O[0] - x0) * e.nx + (O[2] - z0) * e.ny > d, sakr = skriven(q);
        const kand = (lice ? [[0, .62, 1.02], [0, .82, 1.02], [0, .35, 1.02], [.3, .7, 1.02], [-.3, .7, 1.02], [0, 1.01, .55], [0, 1.01, 0]] : [[0, 1.01, 0], [0, 1.01, .5], [0, 1.01, -.5], [.35, 1.01, 0], [-.35, 1.01, 0], [1.02, .6, 0], [-1.02, .6, 0], [0, .7, -1.02]]).map(c => T(...c)); let p = null; if (!sakr && !D3) for (const c of kand) { const s = R.uPlatno(c), n = R.pogodi(s[0], s[1]); if (n === e.id) { p = s; break; } } const vid = !!p; if (!p) p = R.uPlatno(sakr ? T(0, .5, 0) : T(0, 1.01, 0));
        let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const i of [-1, 1]) for (const v of [0, 1]) for (const k of [-1, 1]) { const s = R.uPlatno(T(i, v, k)); a0 = min(a0, s[0]); a1 = max(a1, s[0]); b0 = min(b0, s[1]); b1 = max(b1, s[1]); } const mali = min(a1 - a0, b1 - b0) < r * 2.7 || !vid; l.push({ b, p, sakr, x: p[0], y: mali ? min(p[1], vid ? b0 : 1e9) - r * 1.25 : p[1], mali });
      }
      for (const n of l) { n.kx = n.x; n.ky = n.y; } const D = r * 2.18; for (let it = 0; it < 260; it++) { const m = it < 200 ? .06 : 0; for (const n of l) { n.x += (n.kx - n.x) * m; n.y += (n.ky - n.y) * m; } for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], c = l[j]; let dx = c.x - a.x, dy = c.y - a.y, q = Math.hypot(dx, dy); if (q >= D) continue; if (q < .01) { dx = cos(i * 2.4 + j); dy = sin(i * 2.4 + j); q = 1; } const s = (D - q) / 2 / q; a.x -= dx * s; a.y -= dy * s; c.x += dx * s; c.y += dy * s; } if (D3) for (const n of l) for (const i of R.natpisi || []) { const dx = n.x - i.x, dy = n.y - i.y, a = i.w / 2 + r * 1.08 - Math.abs(dx), c = i.h / 2 + r * 1.08 - Math.abs(dy); if (a > 0 && c > 0) { if (c < a) n.y += (dy < 0 ? -1 : 1) * c; else n.x += (dx < 0 ? -1 : 1) * a; } } for (const n of l) { n.x = st(n.x, X, R.w - X); n.y = st(n.y, X, R.h - X); } }
      cx.save(); cx.lineCap = 'round'; for (const n of l) { const q = Math.hypot(n.p[0] - n.x, n.p[1] - n.y); if (q < r * 1.02) continue; cx.beginPath(); cx.moveTo(n.x, n.y); cx.lineTo(n.p[0], n.p[1]); cx.strokeStyle = 'rgba(255,250,242,.9)'; cx.lineWidth = 3.4 * R.mj; cx.stroke(); cx.strokeStyle = BORDO; cx.lineWidth = 1.3 * R.mj; cx.setLineDash(n.sakr ? [3 * R.mj, 3 * R.mj] : []); cx.stroke(); cx.setLineDash([]); cx.beginPath(); cx.arc(n.p[0], n.p[1], 2.6 * R.mj, 0, 2 * PI); cx.fillStyle = BORDO; cx.fill(); cx.strokeStyle = KREM; cx.lineWidth = 1 * R.mj; cx.stroke(); }
      if (D3) imena(1); cx.textAlign = 'center'; cx.textBaseline = 'middle'; for (const n of l.sort((a, c) => a.y - c.y)) { cx.beginPath(); cx.arc(n.x, n.y, r, 0, 2 * PI); cx.fillStyle = BORDO; cx.fill(); cx.strokeStyle = KREM; cx.lineWidth = 1.8 * R.mj; cx.stroke(); const t = String(n.b); cx.font = `700 ${r * (t.length > 2 ? .92 : 1.12)}px ${PISMO}`; cx.fillStyle = KREM; cx.fillText(t, n.x, n.y + r * .06); } cx.restore(); R.mjesta = l;
    }
    /* ---------- dodir: koji je element pod tačkom platna ---------- */
    function zrak(px, py) { if (!R.VP || !R.w) return null; const V = R.V, P2 = R.Pm, a = (px / R.w * 2 - 1 + P2[8]) / P2[0], b = (1 - py / R.h * 2 + P2[9]) / P2[5]; return { o: R.oko, d: nor([V[0] * a + V[1] * b - V[2], V[4] * a + V[5] * b - V[6], V[8] * a + V[9] * b - V[10]]) }; }
    /* kutija sa svojim smjerom; vraća udaljenost ili beskonačno */
    const sudar = (z, x, y, zz, c, s, w, h, d) => { const ox = z.o[0] - x, oy = z.o[1] - y, oz = z.o[2] - zz, O = [c * ox - s * oz, oy, s * ox + c * oz], D = [c * z.d[0] - s * z.d[2], z.d[1], s * z.d[0] + c * z.d[2]], v = [w, h, d]; let a = 0, b = 1e9; for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-9) { if (Math.abs(O[i]) > v[i]) return Infinity; continue; } const p = (-v[i] - O[i]) / D[i], q = (v[i] - O[i]) / D[i]; a = max(a, min(p, q)); b = min(b, max(p, q)); if (a > b) return Infinity; } return a; };
    const skriven = (q, sk) => { sk = sk || R.skriven; return naZidu(q.e) && (q.dij || !!(sk && sk[q.zid || q.e.zid] > .5)); };
    R.pogodi = (px, py) => {
      const z = zrak(px, py); if (!z || !ima || D3) return null; let naj = Infinity, id = null, naj2 = Infinity, id2 = null;
      for (const q of kut) { const e = q.e; if (skriven(q) || (!e.id && !e.clanovi)) continue;
        for (const b of q.l) { if (b.zidno && (e.clanovi || R.skriven && R.skriven[e.zid] > .5)) continue; const t = sudar(z, b.x, b.y, b.z, b.c0, b.s0, b.w, b.h, b.d); if (t < naj) { let i = e.id; if (e.clanovi) { const X = (z.o[0] + z.d[0] * (t + .01)) * 1000, Z = (z.o[2] + z.d[2] * (t + .01)) * 1000, m = e.clanovi.slice().sort((p, r) => Math.hypot(p.cx - X, p.cy - Z) - Math.hypot(r.cx - X, r.cy - Z)); i = (m.find(p => p.r && X > p.r.x0 - 12 && X < p.r.x1 + 12 && Z > p.r.y0 - 12 && Z < p.r.y1 + 12) || m[0] || {}).id; } if (i) { naj = t; id = i; } } }
        if (e.id) { const y0 = (e.z0 || 0) / 1000, y1 = max(q.vrh, y0 + .05), t = sudar(z, e.cx / 1000, (y0 + y1) / 2, e.cy / 1000, e.ny, e.nx, e.sir / 2000, (y1 - y0) / 2, e.dub / 2000); if (t < naj2) { naj2 = t; id2 = e.id; } } }
      return id || id2;
    };
    /* tačka poda u mm; za cijeli dom to su mm zajedničkog tlocrta */
    R.naPod = (px, py, vis) => { const z = zrak(px, py), h = (vis || 0) / 1000; if (!z || Math.abs(z.d[1]) < 1e-5) return null; const t = (h - z.o[1]) / z.d[1]; return t > 0 ? [(z.o[0] + z.d[0] * t) * 1000 + (D3 ? D3.X0 : 0), (z.o[2] + z.d[2] * t) * 1000 + (D3 ? D3.Y0 : 0)] : null; };
    R.oznaci = id => { oznacen = id || null; dira++; pokreni(); };
    R.oznaciOtvor = id => { oznOtvor = id || null; dira++; pokreni(); };
    R.oznaciZid = id => { oznZid = id || null; dira++; pokreni(); };
    /* izabrana vrata, prozor ili zid; uz izabran otvor njegov zid se ne crta posebno. Na spuštenom zidu puna crta ide oko onoga što je ostalo, a isprekidana pokazuje pravu visinu. */
    function oznakaZida() {
      let z = null, q = null; if (oznOtvor) { const n = P.lista.find(x => x.o.id === oznOtvor); z = n && n.z; q = z && otvoriZida(P, z, H).find(x => x.o.id === oznOtvor); }
      if (!z) z = R.k.zidovi.find(x => x.id === oznZid); if (!z) return; const L = z.crtez / 1000, s = (R.skriven || {})[z.id] || 0, sp = s > .5, a = q ? q.a : 0, e = q ? q.e : L, m = (a + e) / 2, c = q ? .012 - DEB / 2 : -DEB / 2, y1 = q ? q.y1 : H, niz = lin(H, .1, s) + .004;
      const B = { cx: z.x1 / 1000 + z.ux * m + z.nx * c, cy: z.y1 / 1000 + z.uy * m + z.ny * c, nx: z.nx, ny: z.ny, w: (e - a) / 2 + .006, d: DEB / 2 + (q ? .022 : .006), y0: q ? q.y0 : 0, y1: y1 + .004 };
      const ime = q ? NA.geo.cm(q.o.widthMm) + ' cm' : z.ime; if (sp) { okvir(Object.assign({}, B, { y0: 0, y1: niz }), false, q ? '' : ime, 'iznad'); if (q) okvir(B, true, ime, 'iznad'); } else okvir(B, false, ime, q ? '' : 'na');
    }
    /* okvir oko odabranog elementa i njegova širina */
    function oznaka() {
      const q = kut.find(p => p.e.id === oznacen); if (!q || D3) return; const e = q.e, y0 = (e.z0 || 0) / 1000;
      okvir({ cx: e.cx / 1000, cy: e.cy / 1000, nx: e.nx, ny: e.ny, w: e.sir / 2000 + .006, d: e.dub / 2000 + .006, y0, y1: max(y0 + (e.vis || 0) / 1000, e.tip === 'tv' ? q.vrh : 0) + .004 }, skriven(q), NA.geo.cm(e.sir) + ' cm');
    }
    /* kvadar s punom crtom naprijed i isprekidanom pozadi, i natpis uz njega */
    function okvir(e, sk, v, gdje) {
      const { w, d, y0, y1 } = e, t = (i, j, k) => [e.cx + e.ny * i * w + e.nx * k * d, j ? y1 : y0, e.cy - e.nx * i * w + e.ny * k * d], O = R.oko, vid = [[e.ny, -e.nx], [-e.ny, e.nx], [e.nx, e.ny], [-e.nx, -e.ny]].map((n, i) => { const v = i < 2 ? w : d; return (O[0] - e.cx) * n[0] + (O[2] - e.cy) * n[1] > v; }), gore = O[1] > y1, dole = O[1] < y0;
      /* strane: x+, x-, z+, z- ; ivica je naprijed ako joj je bar jedna strana okrenuta oku */
      const F = { 1: vid[0], '-1': vid[1] }, Z = { 1: vid[2], '-1': vid[3] }, iv = []; for (const j of [0, 1]) for (const k of [-1, 1]) { iv.push([t(-1, j, k), t(1, j, k), Z[k] || (j ? gore : dole)]); iv.push([t(k, j, -1), t(k, j, 1), F[k] || (j ? gore : dole)]); } for (const i of [-1, 1]) for (const k of [-1, 1]) iv.push([t(i, 0, k), t(i, 1, k), F[i] || Z[k]]);
      const crta = (l, b, a, n, cr) => { cx.beginPath(); for (const [p, r] of l) { const A = R.uPlatno(p), B = R.uPlatno(r); cx.moveTo(A[0], A[1]); cx.lineTo(B[0], B[1]); } cx.strokeStyle = b; cx.lineWidth = n; cx.globalAlpha = a; cx.setLineDash(cr || []); cx.stroke(); cx.setLineDash([]); };
      cx.save(); cx.lineCap = cx.lineJoin = 'round'; const na = iv.filter(l => l[2] && !sk), iza = iv.filter(l => !l[2] || sk); crta(iza, '#522b32', .35, 1.2, [3, 4]); crta(na, '#fffaf2', .8, 5); crta(na, '#522b32', 1, 2.2); cx.globalAlpha = 1; if (!v) { cx.restore(); return; }
      /* širina: na donjoj ivici prema gledaocu, za viseće na gornjoj */
      const k = Z[1] || !Z[-1] ? 1 : -1, j = gdje ? 1 : 0, A = R.uPlatno(t(-1, j, k)), B = R.uPlatno(t(1, j, k)), dy = gdje === 'iznad' ? -21 : 19; cx.font = '600 13px "Instrument Sans",sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; const tw = cx.measureText(v).width + 18, th = 24, x = st((A[0] + B[0]) / 2, tw / 2 + 4, R.w - tw / 2 - 4), y = st((A[1] + B[1]) / 2 + dy, th / 2 + 4, R.h - th / 2 - 4); pilula(x, y, tw, th); cx.fillStyle = '#522b32'; cx.fill(); cx.strokeStyle = '#fffaf2'; cx.lineWidth = 1.5; cx.stroke(); cx.fillStyle = '#fffaf2'; cx.fillText(v, x, y + .5); cx.restore();
    }
    /* okretanje prstom ili mišem, vodoravno; uspravno pomjeranje ostaje stranici */
    const dokle = () => D3 ? 3.3 : 1.25;
    if (o.okreni) {
      platno.addEventListener('pointerdown', e => { if (o.naDolje) { const r = platno.getBoundingClientRect(); if (o.naDolje(e.clientX - r.left, e.clientY - r.top, e) === true) return; } vuce = { x: e.clientX, y: e.clientY, a: R.daz, l: R.del, m: e.pointerType !== 'touch', kren: false }; platno.setPointerCapture(e.pointerId); });
      platno.addEventListener('pointermove', e => { if (!vuce) return; if (!vuce.kren) { if (Math.hypot(e.clientX - vuce.x, e.clientY - vuce.y) < 4) return; vuce.kren = true; vuce.x = e.clientX; vuce.y = e.clientY; platno.style.cursor = 'grabbing'; } R.daz = st(vuce.a - (e.clientX - vuce.x) * .0075, -dokle(), dokle()); if (vuce.m) R.del = st(vuce.l + (e.clientY - vuce.y) * .004, -.35, .55); dira++; });      const kraj = () => { if (vuce && !vuce.kren) { vuce = null; return; } vuce = null; platno.style.cursor = ''; }; platno.addEventListener('pointerup', kraj); platno.addEventListener('pointercancel', kraj);
    }
    R.okreni = d => { R.daz = st(R.daz + d, -dokle(), dokle()); promjena(); };
    R.najboljiUgao = najboljiUgao;
    return R;
  }

  /* ---------- gotova slika prostorije ili doma, odmah ----------
     x = { w, h, dpr, az, el, kompas, kote, brojevi, pozadina }; uglovi su u radijanima, bez az se bira ugao s kojeg se vidi najviše namještaja */
  function slika(x, postavi) {
    x = Object.assign({ w: 1800, h: 1150, dpr: 1 }, x); const pl = document.createElement('canvas'), R = Prikaz(pl, { okreni: false, njihanje: 0, kompas: !!x.kompas, az: x.az, rub: 1, fov: .46 }); if (!R) return null;
    try {
      if (!postavi(R)) return null; const el = x.el != null ? x.el : R.dom ? .98 : .72; if (x.az == null && !R.dom) R.az0 = R.najboljiUgao(el); R.az = R.az0; R.mj = x.mjera || max(.8, min(x.w / 760, x.h / 520)); const pix = x.w * x.h * x.dpr * x.dpr, telefon = matchMedia('(pointer: coarse)').matches, nad = NA.slab ? 1 : st(Math.sqrt((telefon ? 3.2e6 : 6.2e6) / pix), 1, 2), ok = R.crtaj(0, { slika: { w: x.w, h: x.h, dpr: x.dpr, nad, pozadina: x.pozadina }, el, kote: x.kote ? 1 : 0, brojevi: x.brojevi, svjetla: x.svjetla, rub: x.rub == null ? .035 : x.rub }); if (!ok) return null; pl.az = R.az; pl.mjesta = R.mjesta; return pl;
    } finally { R.ukloni(); mjerac++; }
  }
  const slikaSobe = (m, x) => slika(x, R => R.postavi(m, { odmah: true })), slikaDoma = (dom, x) => slika(x, R => R.postaviDom(dom, { aktivna: x && x.aktivna }));

  /* zajednička petlja: crta samo ono što je na ekranu */
  const prikazi = []; let radi = false, zad = 0, dira = 0;
  const smiri = () => { NA.slab = true; prikazi.forEach(p => { p.mirno = true; p.gotovo = 0; }); }; addEventListener('resize', () => { dira++; });
  const mirno = () => !!NA.slab || matchMedia('(prefers-reduced-motion: reduce)').matches;
  function petlja(t) { radi = false; const dt = zad ? (t - zad) / 1000 : .016; zad = t; let ima = false; if (!document.hidden) for (const p of prikazi) { if (!p.vidljiv || p.kvar > 4 || (p.uslov && !p.uslov())) continue; ima = true; if (p.dira !== dira || (p.skrol && p.y !== scrollY)) { p.dira = dira; p.y = scrollY; p.gotovo = 0; } if (p.mirno && p.gotovo > (p.skrol ? 20 : 8) && !p.trazi) continue; p.gotovo = (p.gotovo || 0) + 1; p.trazi = false; try { p.crta(dt); p.kvar = 0; } catch (e) { p.kvar = (p.kvar || 0) + 1; if (p.kvar === 1) console.error(e); } } if (ima && !radi) { radi = true; requestAnimationFrame(petlja); } else zad = 0; }
  const pokreni = () => { if (!radi) { radi = true; zad = 0; requestAnimationFrame(petlja); } };
  function dodaj(el, crta, uslov) { const p = { el, crta, uslov, vidljiv: false, mirno: mirno() }; prikazi.push(p); new IntersectionObserver(e => { p.vidljiv = e[e.length - 1].isIntersecting; if (p.vidljiv) pokreni(); }, { rootMargin: '80px' }).observe(el); p.osvjezi = () => { p.gotovo = p.kvar = 0; p.trazi = true; pokreni(); }; return p; }
  document.addEventListener('visibilitychange', pokreni);
  NA.maketa = { Prikaz, slicica, slikaSobe, slikaDoma, proba: l => { const r = []; for (const q of namjestaj(l, STIL.drvo, 2.6, {})) if (q.e.tip !== 'lampe') r.push(...q.l); return r; }, dodaj, pokreni, napravi, meko, izlaz, st, lin, ima: () => !!napravi(), STIL, M, boja };
})(window);
