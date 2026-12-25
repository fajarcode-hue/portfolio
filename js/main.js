(function () {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const S = window.Scene;

  /* ---------- Waktu: matahari di hero, jam di navigasi ---------- */
  const range = $('#matahari'), jam = $('#jam'), nav = $('.nav'), sky = $('#langit'), hero = $('#atas'), body = $('#hero-body'), kontak = $('#kontak');
  const karya = $('#karya'), root = document.documentElement, LANGIT = [[248, 214, 192], [231, 236, 238], [207, 229, 241], [226, 232, 230], [246, 208, 164], [231, 156, 124]];
  let heroT = .02, touched = false;
  const fmt = m => String(Math.floor(m / 60)).padStart(2, '0') + '.' + String(Math.floor(m % 60)).padStart(2, '0');
  const mins = t => 300 + t * 780;
  function setSun(t, fromRange) {
    heroT = clamp(t, 0, 1);
    if (!fromRange) range.value = Math.round(heroT * 1000);
    range.setAttribute('aria-valuetext', fmt(mins(heroT)));
    if (S) S.set('t', heroT);
    clock();
  }
  function clock() {
    const end = document.documentElement.scrollHeight - innerHeight, p = clamp((scrollY - innerHeight * .5) / Math.max(1, end - innerHeight * .5), 0, 1);
    if (karya) {
      /* langit halaman ikut waktu: subuh, pagi, siang, sore, senja */
      const r = karya.getBoundingClientRect(), k = clamp((innerHeight * .5 - r.top) / r.height, 0, 1) * (LANGIT.length - 1), i = Math.min(LANGIT.length - 2, Math.floor(k));
      root.style.setProperty('--langit', `rgb(${LANGIT[i].map((v, n) => Math.round(v + (LANGIT[i + 1][n] - v) * (k - i))).join(' ')})`);
    }
    const m = mins(heroT) + (1170 - mins(heroT)) * p;
    jam.textContent = fmt(m);
    nav.style.setProperty('--alt', m > 1080 ? 0 : Math.max(.12, Math.sin(Math.PI * clamp((m - 300) / 780, 0, 1))).toFixed(2));
  }
  range.addEventListener('input', () => { touched = true; setSun(range.value / 1000, true); });

  if (reduced) setSun(.105);
  else {
    const t0 = performance.now();
    (function rise(now) {
      if (touched) { if (S) S.set('naik', 1); return; }
      const k = clamp((now - t0 - 250) / 2800, 0, 1);
      const e = 1 - Math.pow(1 - k, 3); setSun(.105 * e); if (S) S.set('naik', e);
      if (k < 1) requestAnimationFrame(rise);
    })(t0);
  }

  function layout() {
    if (!S) return;
    const h = $('#scene').clientHeight, top = body.offsetTop;
    S.setBank(clamp((h - top) / h, .28, .66));
  }
  new ResizeObserver(layout).observe(body); addEventListener('resize', layout);
  document.fonts.ready.then(layout); layout();

  function onScroll() {
    const y = 32; let tone = 'gelap';
    for (const s of $$('main > section')) { const r = s.getBoundingClientRect(); if (r.top <= y && r.bottom > y) tone = s.id === 'tentang' ? 'tentang' : s.dataset.tone; if (s === hero && body.getBoundingClientRect().top < 64 || s === kontak && r.top < -24) tone = 'malam'; }
    nav.dataset.tone = tone;
    if (S) {
      const heroSeen = hero.getBoundingClientRect().bottom > 0, endSeen = kontak.getBoundingClientRect().top < innerHeight;
      S.set('visible', heroSeen || endSeen); S.set('night', !heroSeen && endSeen ? 1 : 0);
    }
    clock();
  }
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();

  if (S) {
    const pos = e => { const c = $('#scene').getBoundingClientRect(); return [e.clientX / c.width, 1 - e.clientY / c.height, c.width / c.height]; };
    const near = e => { const [x, y, a] = pos(e), s = S.sun(); return Math.hypot((x - s[0]) * a, y - s[1]) < .18; };
    let drag = false, off = 0;
    sky.addEventListener('pointerdown', e => {
      const [x, y] = pos(e);
      if (near(e)) { drag = touched = true; off = S.sun()[0] - x; sky.setPointerCapture(e.pointerId); sky.classList.add('drag'); }
      else if (y < S.waterline()) S.ripple(x, y);
    });
    let lastR = 0;
    sky.addEventListener('pointermove', e => {
      const [x, y] = pos(e);
      if (drag) return setSun((x + off - .5) / .5 + .5);
      sky.classList.toggle('on-sun', near(e));
      if (e.pointerType === 'mouse' && y < S.waterline() && e.timeStamp - lastR > 420) { lastR = e.timeStamp; S.ripple(x, y); }
    });
    const up = () => { drag = false; sky.classList.remove('drag'); };
    sky.addEventListener('pointerup', up); sky.addEventListener('pointercancel', up);
    if (!reduced) addEventListener('pointermove', e => { if (e.pointerType === 'mouse') S.pointer(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); }, { passive: true });
  }

  /* ---------- Daftar karya: gambar mengikuti kursor ---------- */
  const thumb = $('#ix-thumb');
  $$('#index a').forEach(a => {
    a.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse') return; thumb.src = `assets/img/${a.dataset.thumb}.webp`; thumb.classList.add('on'); });
    a.addEventListener('pointermove', e => { thumb.style.transform = `translate(${clamp(e.clientX + 28, 0, innerWidth - 340)}px,${clamp(e.clientY - 100, 72, innerHeight - 216)}px)`; });
    a.addEventListener('pointerleave', () => thumb.classList.remove('on'));
  });

  /* ---------- Layar yang bisa digulir ---------- */
  const icon = n => `<svg class="ic" aria-hidden="true"><use href="assets/icons/sprite.svg#${n}"/></svg>`;
  $$('[data-viewer]').forEach(v => {
    const d = v.dataset, only = d.only; let mode = only || (innerWidth < 700 ? 'mobile' : 'desktop'), pan = 0;
    v.innerHTML = `<div class="device"><div class="screen"><img alt="" loading="lazy" draggable="false"></div><div class="scrub" role="slider" tabindex="0" aria-orientation="vertical" aria-valuemin="0" aria-valuemax="100" aria-label="Gulir tangkapan layar ${d.name}"><i></i></div></div>
      <div class="viewer-foot">${only ? '' : `<div class="seg" role="group" aria-label="Ukuran layar"><button type="button" data-m="desktop">${icon('laptop')}Laptop</button><button type="button" data-m="mobile">${icon('ponsel')}Ponsel</button></div>`}<p class="hint">Tarik layarnya untuk menggulir</p></div>`;
    const dev = $('.device', v), scr = $('.screen', v), img = $('img', v), sc = $('.scrub', v), grip = $('i', sc);
    const span = () => Math.max(0, img.offsetHeight - scr.clientHeight);
    function put(p) { pan = clamp(p, 0, 1); img.style.transform = `translateY(${-pan * span()}px)`; grip.style.top = pan * 100 + '%'; sc.setAttribute('aria-valuenow', Math.round(pan * 100)); }
    function show(m) {
      mode = m; dev.classList.toggle('is-mobile', m === 'mobile');
      const [w, h] = d[m === 'mobile' ? 'msize' : 'dsize'].split('x'); img.width = w; img.height = h;
      img.src = d[m]; img.alt = `Tangkapan layar ${d.name} di ${m === 'mobile' ? 'ponsel' : 'laptop'}`;
      $$('.seg button', v).forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); put(0);
    }
    $$('.seg button', v).forEach(b => b.addEventListener('click', () => show(b.dataset.m)));
    let y0 = null, p0 = 0, vel = 0, lastY = 0;
    scr.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; y0 = lastY = e.clientY; p0 = pan; vel = 0; scr.setPointerCapture(e.pointerId); scr.classList.add('drag'); });
    scr.addEventListener('pointermove', e => { if (y0 === null) return; vel = e.clientY - lastY; lastY = e.clientY; put(p0 - (e.clientY - y0) / Math.max(1, span())); });
    const end = () => { if (y0 === null) return; y0 = null; scr.classList.remove('drag'); if (!reduced) (function glide() { if (Math.abs(vel) < .4 || y0 !== null) return; put(pan - vel / Math.max(1, span())); vel *= .94; requestAnimationFrame(glide); })(); };
    scr.addEventListener('pointerup', end); scr.addEventListener('pointercancel', end);
    const jump = e => { const r = sc.getBoundingClientRect(); put((e.clientY - r.top) / r.height); };
    sc.addEventListener('pointerdown', e => { sc.setPointerCapture(e.pointerId); jump(e); });
    sc.addEventListener('pointermove', e => { if (sc.hasPointerCapture(e.pointerId)) jump(e); });
    sc.addEventListener('keydown', e => { const k = { ArrowDown: .04, ArrowUp: -.04, PageDown: .15, PageUp: -.15, Home: -1, End: 1 }[e.key]; if (k) { e.preventDefault(); put(pan + k); } });
    new ResizeObserver(() => put(pan)).observe(scr);
    show(mode);
  });

  /* ---------- Lampu panggung Antara ---------- */
  const ant = $('#antara');
  if (!reduced) ant.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = ant.getBoundingClientRect(), x = e.clientX - r.left, y = Math.max(160, e.clientY - r.top);
    $$('.beam', ant).forEach((b, i) => { const ox = i ? r.width * .83 : r.width * .17; b.style.transform = `rotate(${clamp(-Math.atan2(x - ox, y) * 57.3, -55, 55)}deg)`; });
  });

  /* ---------- Buah Sekartaji ---------- */
  (function () {
    const box = $('#fruits'), stage = $('#sekartaji'), hp = $('#hp-sekar'), kinds = ['jeruk', 'semangka', 'naga', 'apel', 'manggis', 'alpukat', 'semangka-kuning', 'mangga'], list = [];
    let W = 0, H = 0, wall = null, run = false, seen = false, n = 0;
    function measure() {
      W = stage.clientWidth; H = stage.clientHeight; const a = stage.getBoundingClientRect(), b = $('.device', hp).getBoundingClientRect();
      wall = { l: b.left - a.left - 4, r: b.right - a.left + 4, t: b.top - a.top - 4, b: b.bottom - a.top + 4 };
      if (W >= 700 && innerWidth > 900) { wall.r = W + 400; wall.b = H + 400; } /* di laptop, sisi HP tertutup untuk buah */
    }
    function add(x, y) {
      if (list.length > 27) { list.shift().el.remove(); }
      const k = kinds[n++ % kinds.length], small = W < 700, r = (k.startsWith('semangka') ? 50 : k === 'naga' ? 43 : 35) * (small ? .74 : 1.42) * (.92 + Math.random() * .16);
      const el = new Image(); el.src = `assets/fruits/${k}.svg`; el.alt = ''; el.width = el.height = r * 2; el.draggable = false; box.append(el);
      const f = { el, r, x, y, vx: (Math.random() - .5) * 200, vy: 0, a: Math.random() * 6, hold: false }; list.push(f);
      let lx, ly, lt;
      el.addEventListener('pointerdown', e => { f.hold = true; el.setPointerCapture(e.pointerId); lx = e.clientX; ly = e.clientY; lt = e.timeStamp; f.vx = f.vy = 0; el.style.zIndex = 2; go(); });
      el.addEventListener('pointermove', e => { if (!f.hold) return; const dt = Math.max(8, e.timeStamp - lt) / 1000, dx = e.clientX - lx, dy = e.clientY - ly; f.x += dx; f.y += dy; f.vx = clamp(dx / dt, -1600, 1600); f.vy = clamp(dy / dt, -1600, 1600); lx = e.clientX; ly = e.clientY; lt = e.timeStamp; });
      const up = () => { f.hold = false; el.style.zIndex = ''; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      return f;
    }
    function bounds(f) {
      if (f.x < f.r) { f.x = f.r; f.vx = Math.abs(f.vx) * .5; } if (f.x > W - f.r) { f.x = W - f.r; f.vx = -Math.abs(f.vx) * .5; }
      if (f.y > H - f.r) { f.y = H - f.r; if (f.vy > 0) f.vy = f.vy > 60 ? -f.vy * .34 : 0; f.vx *= .985; }
      const cx = clamp(f.x, wall.l, wall.r), cy = clamp(f.y, wall.t, wall.b); let dx = f.x - cx, dy = f.y - cy, d = Math.hypot(dx, dy);
      if (d < f.r) {
        if (!d) { const l = f.x - wall.l, r = wall.r - f.x; dx = l < r ? -1 : 1; dy = 0; f.x = l < r ? wall.l - f.r : wall.r + f.r; }
        else { dx /= d; dy /= d; f.x += dx * (f.r - d); f.y += dy * (f.r - d); }
        const vn = f.vx * dx + f.vy * dy; if (vn < 0) { f.vx -= 1.35 * vn * dx; f.vy -= 1.35 * vn * dy; }
      }
    }
    function step(dt) {
      for (const f of list) if (!f.hold) { f.vy += 1900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += f.vx / f.r * dt; }
      for (let k = 0; k < 4; k++) {
        for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
          const a = list[i], b = list[j]; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, o = a.r + b.r - d; if (o <= 0) continue;
          dx /= d; dy /= d; const ma = a.hold ? 0 : b.hold ? 1 : b.r * b.r / (a.r * a.r + b.r * b.r), mb = 1 - ma;
          a.x -= dx * o * ma; a.y -= dy * o * ma; b.x += dx * o * mb; b.y += dy * o * mb;
          const vn = (b.vx - a.vx) * dx + (b.vy - a.vy) * dy; if (vn < 0) { const q = vn * 1.2; a.vx += dx * q * ma; a.vy += dy * q * ma; b.vx -= dx * q * mb; b.vy -= dy * q * mb; }
        }
        list.forEach(bounds);
      }
    }
    const draw = () => list.forEach(f => f.el.style.transform = `translate(${f.x - f.r}px,${f.y - f.r}px) rotate(${f.a}rad)`);
    let last = 0, calm = 0;
    function loop(t) {
      if (!run) return; const dt = Math.min(.033, (t - last) / 1000 || .016); last = t; step(dt / 2); step(dt / 2); draw();
      calm = list.every(f => !f.hold && Math.abs(f.vx) + Math.abs(f.vy) < 34) ? calm + 1 : 0;
      if (calm > 90) { run = false; return; } requestAnimationFrame(loop);
    }
    function go() { calm = 0; if (!run) { run = true; last = performance.now(); requestAnimationFrame(loop); } }
    const slot = () => (W < 700 ? W * (.12 + Math.random() * .76) : wall.l * (.06 + Math.random() * .84));
    function fill() { measure(); const N = W < 700 ? 10 : 17; for (let i = 0; i < N; i++) add(slot(), W < 700 ? wall.b + 40 + i * 4 : H * .55 - i * 60); if (reduced) { for (let i = 0; i < 500; i++) step(.016); draw(); } else go(); }
    new IntersectionObserver(([e]) => { if (e.isIntersecting && !seen) { seen = true; fill(); } else if (!e.isIntersecting) run = false; else if (seen) go(); }, { threshold: .15 }).observe(stage);
    new ResizeObserver(() => { if (seen) { measure(); go(); } }).observe(stage);
    $('#tambah-buah').addEventListener('click', () => { if (!wall) measure(); for (let i = 0; i < 3; i++) add(slot(), W < 700 ? wall.b + 40 : H * .5 - i * 50).vy = 200; if (reduced) { for (let i = 0; i < 300; i++) step(.016); draw(); } else go(); });
  })();

  /* ---------- Demo SuratinAI ---------- */
  (function () {
    const f = $('#surat-form'), sat = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
    const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']; const now = new Date(); let no = 1;
    function bil(n) {
      if (n < 12) return sat[n]; if (n < 20) return bil(n - 10) + ' belas'; if (n < 100) return bil(Math.floor(n / 10)) + ' puluh ' + bil(n % 10);
      if (n < 200) return 'seratus ' + bil(n - 100); if (n < 1000) return bil(Math.floor(n / 100)) + ' ratus ' + bil(n % 100);
      if (n < 2000) return 'seribu ' + bil(n - 1000);
      for (const [v, w] of [[1e12, 'triliun'], [1e9, 'miliar'], [1e6, 'juta'], [1e3, 'ribu']]) if (n >= v) return bil(Math.floor(n / v)) + ' ' + w + ' ' + bil(n % v);
    }
    const digits = s => s.replace(/\D/g, '').replace(/^0+/, '').slice(0, 15);
    function set(id, v) { const el = $(id); if (el.textContent === v) return; el.textContent = v; if (el.tagName === 'MARK') { el.classList.add('ubah'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('ubah'), 260); } }
    function render() {
      const d = digits(f.jumlah.value), n = Number(d || 0);
      set('#s-nama', f.nama.value.trim() || 'nama penerima'); set('#s-perlu', f.perlu.value.trim() || 'keperluan');
      set('#s-jumlah', 'Rp' + n.toLocaleString('id-ID')); set('#s-bilang', `(${n ? bil(n).replace(/\s+/g, ' ').trim() : 'nol'} rupiah)`);
      set('#s-tgl', now.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }));
      set('#s-no', `${String(no).padStart(3, '0')}/BAP/${roman[now.getMonth()]}/${now.getFullYear()}`);
    }
    f.addEventListener('input', e => { if (e.target.name === 'jumlah') { const d = digits(e.target.value); e.target.value = d ? Number(d).toLocaleString('id-ID') : ''; } render(); });
    f.addEventListener('submit', e => { e.preventDefault(); const old = $('#s-no').textContent; no++; render(); $('#surat-info').textContent = `Surat ${old} terbit. Nomor berikutnya sudah siap`; const p = $('#paper'); p.classList.remove('terbit'); void p.offsetWidth; p.classList.add('terbit'); });
    render();
  })();

  /* ---------- Tiket yang bisa disobek ---------- */
  (function () {
    const stub = $('#stub'), btn = $('#sobek'), info = $('#tiket-info'); let x0 = null, dx = 0, torn = false;
    const pose = d => stub.style.transform = d ? `translate(${d * .6}px,${d * .1}px) rotate(${d * .16}deg)` : '';
    function tear() { torn = true; stub.classList.add('lepas'); $('span', btn).textContent = 'Pasang lagi'; info.textContent = 'Tiket disobek, silakan masuk'; }
    function reset() { torn = false; stub.classList.remove('lepas'); pose(0); $('span', btn).textContent = 'Sobek tiket'; info.textContent = 'Tarik ujung tiketnya'; }
    btn.addEventListener('click', () => torn ? reset() : tear());
    stub.addEventListener('pointerdown', e => { if (torn) return; x0 = e.clientX; dx = 0; stub.setPointerCapture(e.pointerId); stub.classList.remove('back'); });
    stub.addEventListener('pointermove', e => { if (x0 === null) return; dx = clamp(e.clientX - x0, 0, 120); pose(dx); if (dx > 84) { x0 = null; tear(); } });
    const up = () => { if (x0 === null) return; x0 = null; stub.classList.add('back'); pose(0); }; stub.addEventListener('pointerup', up); stub.addEventListener('pointercancel', up);
  })();

  /* ---------- Saringan lowongan Jafa ---------- */
  (function () {
    const seg = $('#negara'), rows = $$('#lowongan li'), info = $('#jafa-info');
    seg.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('button', seg).forEach(x => x.setAttribute('aria-pressed', x === b));
      const awal = new Map(rows.filter(r => !r.hidden).map(r => [r, r.offsetTop])); let n = 0;
      rows.forEach(r => { r.hidden = b.dataset.n !== 'semua' && r.dataset.n !== b.dataset.n; if (!r.hidden) n++; });
      info.textContent = n + ' lowongan';
      if (!reduced) rows.filter(r => !r.hidden).forEach(r => awal.has(r)
        ? r.animate([{ transform: `translateY(${awal.get(r) - r.offsetTop}px)` }, { transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.2,.8,.2,1)' })
        : r.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' }));
    });
  })();

  /* ---------- Tiap panggung punya pembukanya sendiri, sekali saja ---------- */
  if (!reduced) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; io.unobserve(e.target);
      const el = e.target.classList.contains('paper-wrap') ? $('#paper') : e.target; /* kertas awalnya terpotong penuh, jadi yang diamati pembungkusnya */
      el.classList.remove('tunggu'); el.classList.add('masuk');
      if (el.id === 'paper') el.classList.add('terbit');
    }), { threshold: .3 });
    [$('#antara .viewer'), $('#paper'), $('#ticket'), $('#jafa .jafa-grid')].forEach(el => { el.classList.add('tunggu'); io.observe(el.id === 'paper' ? el.parentElement : el); });
  }

  /* ---------- Kontak ---------- */
  $('#salin').addEventListener('click', async () => {
    const o = $('#salin-info'); try { await navigator.clipboard.writeText('fajarnaga2005@gmail.com'); o.textContent = 'Tersalin'; } catch { o.textContent = 'Gagal menyalin, tekan lama alamatnya'; }
    setTimeout(() => o.textContent = '', 2400);
  });
  $('#letter').addEventListener('submit', e => {
    e.preventDefault(); const f = e.target, a = f.elements.nama, b = f.elements.pesan, bad = [a, b].filter(x => !x.value.trim());
    [a, b].forEach(x => x.setAttribute('aria-invalid', bad.includes(x)));
    $('#k-err').textContent = bad.length ? (bad.length > 1 ? 'Isi nama dan pesan dulu' : bad[0] === a ? 'Isi nama dulu' : 'Isi pesan dulu') : '';
    if (bad.length) return bad[0].focus();
    window.open('https://wa.me/62895410283815?text=' + encodeURIComponent(`Halo Fajar, saya ${a.value.trim()}.\n\n${b.value.trim()}`), '_blank', 'noopener');
  });

  /* Data uji /break-ui, hanya di komputer sendiri: ?data=worst */
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { const s = document.createElement('script'); s.src = 'dev/worst.js'; document.body.append(s); }
})();
