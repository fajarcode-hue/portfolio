/* Matahari terbit: langit, matahari, nama, dan pantulannya di air, dalam satu shader.
   Dipakai hero (dikendalikan pengunjung) dan bagian kontak (malam). */
(function () {
  const canvas = document.getElementById('scene');
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!gl) return fail();

  const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FS = `
precision highp float;
uniform vec2 res; uniform float t, night, bank, time, nameOn, naik; uniform vec2 ptr;
uniform sampler2D tex; uniform vec3 rip[4];
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*ns(p);p=p*2.03+17.1;a*=.5;}return v;}
float asp, WL, S, D, R; vec2 sun; vec3 hz, zn, sunC;

float fbm5(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*ns(p);p=m*p+11.3;a*=.5;}return v;}
vec3 sky(vec2 q){
  float v=clamp((q.y-WL)/(1.-WL),0.,1.), px=1./res.y;
  vec3 mid=mix(mix(vec3(.87,.46,.40),vec3(.42,.69,.87),D),vec3(.05,.13,.20),night);
  vec3 c=mix(hz,mid,smoothstep(0.,.40,v)); c=mix(c,zn,smoothstep(.26,1.,v));
  float d=length(q-sun);
  /* sisi langit yang jauh dari matahari lebih teduh */
  c*=1.-.20*smoothstep(.2,1.2,abs(q.x-sun.x))*(1.-D)*(1.-night);
  /* cahaya dicampur seperti layar, supaya melembut dan tidak gosong */
  float gl=exp(-max(d-R,0.)*7.)*mix(.55,.72,smoothstep(.5,1.4,asp))+exp(-d*2.1)*.34;
  gl+=exp(-abs(q.y-max(sun.y,WL))*16.)*exp(-abs(q.x-sun.x)*1.6)*.22*(1.-D);
  c=1.-(1.-c)*(1.-clamp(sunC*gl*(1.-night)*(1.-.45*D),0.,.96));
  if(night>.01){ vec2 g=q*110.;vec2 id=floor(g);float r=h21(id);
    vec2 o=vec2(h21(id+3.),h21(id+7.))*.6+.2; float tw=.65+.35*sin(time*1.3+r*60.);
    c+=step(.95,r)*smoothstep(.06+.12*h21(id+9.),0.,length(fract(g)-o))*tw*night*smoothstep(.05,.4,v);}
  /* cakram: inti terang, tepi lebih jingga, bagian bawah lebih merah saat rendah */
  float rr=mix(R,.045,night), k=clamp(d/rr,0.,1.);
  vec3 core=mix(vec3(1.,.71,.28),vec3(1.,.98,.88),D), rim=mix(vec3(1.,.47,.13),vec3(1.,.90,.62),D);
  vec3 dc=mix(core,rim,smoothstep(.10,1.,k*k));
  dc=mix(dc,dc*vec3(1.,.76,.62),smoothstep(.2,-1.,(q.y-sun.y)/rr)*(1.-D)*.85);
  dc=mix(dc,vec3(.93,.95,.90)*(.90+.12*ns(q*70.)),night);
  float disc=smoothstep(px,-px,d-rr);
  float moon=1.-night*smoothstep(-px*2.,px*2.,.040-length(q-sun-vec2(.018,.011)));
  c=mix(c,dc,disc*moon);
  /* awan di bidang mendatar: menyempit ke cakrawala, disinari dari arah matahari */
  float pz=1./(v+.20); vec2 p=vec2(q.x*pz*.85+time*.010,pz*2.3);
  vec2 wp=vec2(fbm(p*1.3+4.),fbm(p*1.3+9.))-.5;
  vec2 cp=p*vec2(1.,1.7)+wp*.9; float n=fbm5(cp);
  vec2 ld=normalize(vec2(sun.x-q.x,(q.y-sun.y)*1.4)+.001);
  float n2=fbm(cp+ld*.22), li=clamp(.52+(n-n2)*2.6,0.,1.);
  float m=smoothstep(.47,.76,n)*smoothstep(.015,.16,v)*smoothstep(1.12,.55,v);
  float near=exp(-d*1.7);
  vec3 sh=mix(vec3(.50,.27,.36),vec3(.70,.81,.90),D), hi=mix(mix(vec3(.96,.55,.42),vec3(1.,.83,.52),near),vec3(1.),D);
  vec3 cc=mix(sh,hi,clamp(li*.9+near*.35,0.,1.));
  cc+=sunC*near*smoothstep(.62,.48,n)*.30*(1.-D);
  cc=mix(cc,vec3(.10,.19,.26)+li*vec3(.06,.08,.09),night);
  c=mix(c,cc,m*mix(.78,.70,D)*(1.-.55*night)*(1.-disc*.45));
  return c;
}
vec3 land(vec2 q){
  vec2 uv=vec2((q.x-ptr.x*.004)/asp+.5,q.y+(1.-naik)*.5);
  float nm=texture2D(tex,uv).r*nameOn;
  vec3 c=nm<.999?sky(q):vec3(0.); /* di balik huruf langit tidak terlihat */
  vec3 nc=mix(vec3(1.,.95,.84),vec3(1.),D);
  /* huruf ikut disinari: hangat di dekat matahari, teduh di sisi jauh */
  float ds=length(q-sun); nc=mix(nc,nc*vec3(.90,.80,.84),smoothstep(.15,1.05,ds)*(1.-D));
  nc=mix(nc,vec3(1.,.90,.66),exp(-max(ds-R,0.)*9.)*.55*(1.-D));
  c=mix(c,nc,nm);
  /* kawanan burung */
  for(int i=0;i<6;i++){ float k=float(i); float lead=abs(k-2.);
    vec2 b=vec2(mod(time*.022+.9,asp+.5)-asp*.5-.25-lead*.034-k*.006,.845+.018*sin(time*.25)-(k-2.)*.017);
    vec2 w=(q-b)/(.0125-.0008*lead); float ax=abs(w.x);
    float y=ax*(.55+.42*sin(time*5.2+k*1.7))-ax*ax*.45;
    c=mix(c,zn*.38,smoothstep(.20,.05,abs(w.y-y)/(1.15-ax*.75))*step(ax,1.)*(1.-night)); }
  /* kabut tipis di garis air */
  float fog=exp(-(q.y-WL)*30.)*(.35+.5*fbm(vec2(q.x*3.-time*.02,q.y*14.)));
  c=mix(c,hz*mix(1.03,.9,night),clamp(fog,0.,1.)*.6);
  return c;
}
void main(){
  vec2 u=gl_FragCoord.xy/res; asp=res.x/res.y; vec2 q=vec2((u.x-.5)*asp,u.y);
  WL=bank+.115; S=sin(3.14159*clamp(t,0.,1.)); D=smoothstep(.12,.80,S);
  R=mix(.062,.100,smoothstep(.5,1.4,asp))*mix(1.75,1.,smoothstep(.10,.75,S)); /* tampak lebih besar saat rendah */
  sun=vec2((t-.5)*asp*.50,WL-.05+S*(.90-WL)); 
  sun=mix(sun,asp>1.?vec2(-.02*asp,.80):vec2(.26*asp,.80),step(.5,night));
  float pre=smoothstep(0.,.22,S);
  hz=mix(mix(vec3(.86,.38,.26),vec3(.99,.62,.36),pre),vec3(.72,.87,.93),D); hz=mix(hz,vec3(.10,.23,.30),night);
  zn=mix(mix(vec3(.10,.17,.30),vec3(.20,.36,.54),pre),vec3(.13,.43,.69),D); zn=mix(zn,vec3(.018,.055,.10),night);
  sunC=mix(vec3(1.,.55,.25),vec3(1.,.92,.75),D);
  vec3 c;
  if(u.y>WL){ c=land(q); }
  else {
    float yb=WL-u.y, dep=clamp(yb/.115,0.,1.6);
    /* ombak perspektif: rapat di cakrawala, lebar di dekat kita; oktaf yang lebih halus dari satu piksel dipudarkan */
    float zz=.030/(yb+.012), dz=zz/(yb+.012)/res.y, sl=0., sx=0.;
    float ff=13., aa=.40;
    for(int i=0;i<5;i++){
      float ok=1.-smoothstep(.10,.42,dz*ff);
      vec2 wv=vec2(q.x*zz*ff*(.95+.12*float(i))+float(i)*5.,zz*ff-time*(.6+.40*float(i)));
      sl+=(ns(wv+ns(wv*.6+time*.15)*.7)-.5)*aa*ok*2.; sx+=(ns(wv*.8+31.)-.5)*aa*ok*2.; ff*=2.15; aa*=.74; }
    float amp=.0030+.125*yb;
    vec2 o=vec2(sx*amp*.55,sl*amp);
    float cr=0.;
    for(int i=0;i<4;i++){ vec2 r=vec2(q.x-(rip[i].x-.5)*asp,(u.y-rip[i].y)*3.2); float d=length(r),a=rip[i].z;
      float e=smoothstep(a*.34+.02,a*.34-.05,d)*exp(-a*1.3)*exp(-d*2.5);
      float s=sin(d*85.-a*16.)*e; o+=vec2(s*.018,s*.034); cr+=max(s,0.); }
    vec2 m=vec2(q.x+o.x,WL+(WL-u.y)*1.9+max(o.y,-(WL-u.y))+.002);
    /* air tempat teks berdiri sudah gelap penuh, jadi pantulannya tidak perlu dihitung */
    if(dep<1.46) c=land(m); else c=vec3(0.);
    /* warna hangat tetap jingga di air biru, tidak menjadi hijau */
    float ys=clamp((c.r-c.b)*1.5,0.,1.)*(1.-D)*(1.-night); c*=mix(vec3(1.),vec3(1.05,.85,.66),ys);
    vec3 deep=mix(mix(vec3(.050,.125,.185),vec3(.030,.190,.290),D),vec3(.015,.055,.095),night);
    /* makin dekat makin gelap: tempat teks berdiri */
    c=mix(c,deep,mix(.16,1.,smoothstep(.0,1.45,(WL-u.y)/.115)));
    c+=hz*cr*.22;
    /* punggung ombak menangkap langit, lembahnya gelap */
    float tepi=smoothstep(1.6,.3,dep);
    c*=1.+sl*.30*tepi; c+=mix(hz,vec3(1.),.25)*smoothstep(.25,.60,sl)*.15*tepi*(1.-.5*night);
    /* jalur kilau di bawah matahari */
    float jx=(q.x+sx*.02-sun.x)/(R*.42+.080*dep), low=1.-smoothstep(.35,1.,S), jl=exp(-jx*jx);
    float kl=smoothstep(.10,.36,sl)*jl;
    c=1.-(1.-c)*(1.-clamp(sunC*kl*tepi*mix(.40,.92,low)*(1.-night),0.,1.));
    float jm=(q.x+sx*.02-sun.x)/(.018+.05*dep);
    c+=vec3(.55,.62,.62)*smoothstep(.05,.4,sl)*exp(-jm*jm)*tepi*.55*night;
  }
  c+=(h21(gl_FragCoord.xy)-.5)/255.;
  gl_FragColor=vec4(c,1.);
}`;

  function sh(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  const v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS);
  if (!v || !f) return fail();
  const pr = gl.createProgram();
  gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  const U = {}; ['res', 't', 'night', 'bank', 'time', 'nameOn', 'naik', 'ptr', 'tex', 'rip'].forEach(n => U[n] = gl.getUniformLocation(pr, n));
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

  const st = { naik: 1, t: 0.02, night: 0, bank: 0.36, px: 0, py: 0, tx: 0, ty: 0, visible: true };
  const rip = Array.from({ length: 4 }, () => [0, 0, 99]);
  let ripN = 0, mutu = 1, W = 0, H = 0, dirty = true, last = 0, clock = 0;

  /* Nama digambar sekali di canvas 2D, lalu dipakai shader untuk huruf dan pantulannya. */
  const mask = document.createElement('canvas'), g = mask.getContext('2d');
  function drawMask() {
    mask.width = W; mask.height = H;
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const wl = H * (1 - st.bank - .115);
    g.fillStyle = '#ff0000'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.font = '700 100px Gabarito, sans-serif';
    const size = Math.min(84 * W / g.measureText('Fajar').width, (wl - H * .10) * 1.08);
    g.font = `700 ${size}px Gabarito, sans-serif`;
    if ('letterSpacing' in g) g.letterSpacing = (-size * .025) + 'px';
    if (size > H * .16) g.fillText('Fajar', W / 2, wl - size * .165); /* ekor huruf j menyentuh air */
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
  }
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 2.5 : 2) * mutu;
    W = Math.round(canvas.clientWidth * dpr); H = Math.round(canvas.clientHeight * dpr);
    if (!W || !H) return;
    canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H); drawMask(); dirty = true;
  }
  /* Kalau perangkat tidak kuat, resolusi diturunkan bertahap. Kalau penurunan tidak menolong (misalnya mode hemat daya 30 fps), kembali tajam. */
  let jml = 0, tot = 0, lama = 0, kunci = false, naikLagi = 1; const siap = performance.now() + 4500; /* abaikan masa memuat */
  function awasi(ms) {
    if (kunci || ms > 90 || performance.now() < siap) return; /* sentakan sesaat diabaikan */
    tot += ms; if (++jml < 45) return;
    const rata = tot / jml; jml = tot = 0;
    if (lama && rata > lama * .9) { mutu = Math.min(1, mutu / .8); kunci = true; resize(); return; }
    if (rata > 24 && mutu > .52) { lama = rata; mutu *= .8; resize(); }
    else { lama = 0; if (mutu < 1 && rata < 17.5 && naikLagi-- > 0) { mutu = Math.min(1, mutu / .8); resize(); } }
  }
  let tampak = false;
  function frame(now) {
    requestAnimationFrame(frame);
    const ms = now - last, dt = Math.min(ms / 1000, .1); last = now;
    if (tampak && st.visible && !document.hidden && !reduced.matches) awasi(ms); tampak = st.visible && !document.hidden;
    if (!st.visible || document.hidden) return;
    if (reduced.matches && !dirty) return;
    if (!reduced.matches) { clock += dt; st.px += (st.tx - st.px) * .06; st.py += (st.ty - st.py) * .06; rip.forEach(r => r[2] += dt); }
    dirty = false;
    gl.uniform2f(U.res, W, H); gl.uniform1f(U.t, st.t); gl.uniform1f(U.night, st.night); gl.uniform1f(U.bank, st.bank);
    gl.uniform1f(U.time, clock + 20); gl.uniform1f(U.naik, st.naik); gl.uniform1f(U.nameOn, st.night > .5 ? 0 : 1); gl.uniform2f(U.ptr, st.px, st.py); gl.uniform1i(U.tex, 0);
    gl.uniform3fv(U.rip, rip.flat());
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function fail() { document.documentElement.classList.add('no-gl'); window.Scene = null; }

  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); document.documentElement.classList.add('no-gl'); });
  window.Scene = {
    set(k, val) { if (st[k] !== val) { st[k] = val; dirty = true; } },
    get: k => st[k],
    setBank(b) { if (Math.abs(b - st.bank) > .002) { st.bank = b; if (W) { drawMask(); dirty = true; } } },
    pointer(x, y) { st.tx = x; st.ty = y; },
    ripple(x, y) { if (reduced.matches) return; rip[ripN++ % 4] = [x, y, 0]; },
    waterline: () => st.bank + .115,
    sun: () => { const wl = st.bank + .115; return [.5 + (st.t - .5) * .50, wl - .05 + Math.sin(Math.PI * st.t) * (.90 - wl)]; },
    resize, info: () => [W, H, mutu]
  };
  new ResizeObserver(resize).observe(canvas);
  document.fonts.load('700 100px Gabarito', 'Fajar').then(resize);
  resize(); requestAnimationFrame(frame);
})();
