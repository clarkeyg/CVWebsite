// George Clarke's CV and portfolio.
// The menu, the count-ups, and the petrol station map. Every other scroll effect is
// plain CSS (see the end of style.css), so it runs off the main thread.

(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* ---- Top bar: menu, current section, and dark text over light sections ---- */
  const bar = $('#bar'), menu = $('#nav-menu'), burger = $('.burger');
  const setMenu = (open) => {
    menu.classList.toggle('open', open); bar.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open)); document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); burger.focus(); } });
  matchMedia('(min-width: 861px)').addEventListener('change', () => setMenu(false));

  let last = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY; if (Math.abs(y - last) < 6) return;
    bar.classList.toggle('away', y > last && y > innerHeight * .25); bar.classList.toggle('scrolled', y > innerHeight * .25); last = y;
  }, { passive: true });

  const light = $$('[data-tone="light"]');
  new IntersectionObserver((es) => es.forEach((e) => bar.classList.toggle('on-light', e.isIntersecting)), { rootMargin: '-34px 0px -95% 0px' }).observe(light[0]);
  // A section can span several blocks (Experience covers three), so track every block
  // and light up the last link whose section starts at or above it.
  const links = $$('a[href^="#"]', menu), blocks = $$('main > section, footer');
  let current = '';
  const owner = new Map(); blocks.forEach((b) => { if (b.id) current = b.id; owner.set(b, current); });
  const spy = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) links.forEach((a) => a.classList.toggle('active', a.hash === '#' + owner.get(e.target)));
  }), { rootMargin: '-45% 0px -54% 0px' });
  blocks.forEach((b) => spy.observe(b));

  /* ---- Count-ups. The real numbers are in the page; this only animates them ---- */
  if (!calm) {
    const run = (el) => {
      // Start on a number with as many digits, so the text beside it does not move.
      const to = +el.dataset.to, from = to < 10 ? 0 : 10 ** (String(to).length - 1), start = performance.now(), ms = 1500;
      const step = (now) => {
        const p = clamp((now - start) / ms);
        el.textContent = Math.round(from + (1 - (1 - p) ** 4) * (to - from)).toLocaleString('en-GB');
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); run(e.target); } }), { threshold: .5 });
    $$('.count').forEach((el) => io.observe(el));
  }

  /* ---- Petrol station map ------------------------------------------------------
     stations.bin holds 5 bytes a station, sorted north to south: x and y as 16-bit
     fractions of a Mercator box around the UK, then its E10 price rank (0 cheapest,
     254 dearest, 255 no E10 price). */
  const fuel = $('.fuel'), canvas = $('.fuel-map');
  const loadMap = async () => {
    const res = await fetch(fuel.dataset.stations); if (!res.ok) return;
    const buf = new DataView(await res.arrayBuffer()), n = Math.floor(buf.byteLength / 5);
    const X = new Float32Array(n), Y = new Float32Array(n), SX = new Float32Array(n), SY = new Float32Array(n), D = new Float32Array(n);
    const HUES = 14, groups = Array.from({ length: HUES + 1 }, () => []);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      X[i] = buf.getUint16(i * 5, true) / 65535; Y[i] = buf.getUint16(i * 5 + 2, true) / 65535;
      const k = buf.getUint8(i * 5 + 4); groups[k === 255 ? HUES : Math.min(HUES - 1, Math.floor(k / 255 * HUES))].push(i);
      SX[i] = rnd() * 1.1 - .05; SY[i] = rnd() * 1.1 - .05; D[i] = rnd();
    }
    const stops = [[53, 219, 149], [201, 217, 106], [255, 194, 97], [255, 107, 88]];
    const hue = (t) => { const f = t * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(f)); return stops[i].map((c, j) => Math.round(c + (stops[i + 1][j] - c) * (f - i))); };
    const colours = groups.map((_, g) => (g === HUES ? [190, 200, 214] : hue(g / (HUES - 1))));

    // Oxford to Bristol: the A420 to Swindon, then the M4.
    const road = [[.69042, .84477], [.68627, .84477], [.675, .85037], [.65833, .85264], [.65098, .85709], [.64441, .863], [.63186, .8613], [.60588, .86421], [.58333, .86478], [.56912, .86478], [.56001, .86885]];
    const ASPECT = 1.94997, FOCUS = [.6215, .8585], SPAN = .152; // map height over width; centre and width of the trip
    const ctx = canvas.getContext('2d'), pins = $$('.pin').map((el) => ({ el, x: +el.dataset.x, y: +el.dataset.y, left: el.classList.contains('pin-left'), up: el.classList.contains('pin-up'), town: el.classList.contains('pin-town') }));
    let W, H, dpr, small;
    const size = () => {
      const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; small = W <= 860; dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    };

    const draw = (p) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      const gather = clamp((p + .1) / .34), zoomT = smooth(.36, .58, p), fade = 1 - .72 * smooth(.76, .86, p);
      const mh = small ? Math.min(H * .74, W * 1.75) : H * .9, mw = mh / ASPECT;
      const Z = ((small ? .74 : .43) * W) / (SPAN * mw), z = Math.exp(Math.log(Z) * zoomT), k = Z > 1 ? (1 - 1 / z) / (1 - 1 / Z) : 0;
      const fx = .5 + (FOCUS[0] - .5) * k, fy = .5 + (FOCUS[1] - .5) * k;
      const cx = small ? W * .5 : W * (.71 - .005 * zoomT), cy = small ? H * (.40 - .06 * zoomT) : H * .5;
      const px = (x) => cx + (x - fx) * mw * z, py = (y) => cy + (y - fy) * mh * z;
      const r = (small ? .85 : 1.05) + zoomT * (small ? 1.9 : 2.7);

      for (let g = 0; g <= HUES; g++) {
        const c = colours[g], set = groups[g]; ctx.beginPath();
        for (let q = 0; q < set.length; q++) {
          const i = set[q], t = clamp(gather * 1.75 - Y[i] * .5 - D[i] * .25), e = 1 - (1 - t) ** 3;
          const x = SX[i] * W + (px(X[i]) - SX[i] * W) * e, y = SY[i] * H + (py(Y[i]) - SY[i] * H) * e;
          if (x < -8 || y < -8 || x > W + 8 || y > H + 8) continue;
          if (zoomT > .02) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 6.2832); } else ctx.rect(x - r, y - r, r * 2, r * 2);
        }
        const land = smooth(.25, .95, gather), w = [206, 216, 230].map((v, j) => Math.round(v + (c[j] - v) * land));
        ctx.fillStyle = `rgba(${w},${(.5 + .42 * land) * fade * (g === HUES ? .6 : 1) * (1 - .3 * zoomT)})`; ctx.fill();
      }

      // The route draws itself once the map has zoomed in.
      const go = smooth(.52, .68, p);
      if (go > 0 && fade > .3) {
        const pts = road.map(([x, y]) => [px(x), py(y)]); let len = 0; const seg = pts.slice(1).map((b, i) => { const l = Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1]); len += l; return l; });
        ctx.beginPath(); ctx.moveTo(...pts[0]); let left = len * go, end = pts[0];
        for (let i = 0; i < seg.length && left > 0; i++) { const f = Math.min(1, left / seg[i]); end = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; ctx.lineTo(...end); left -= seg[i]; }
        ctx.lineJoin = ctx.lineCap = 'round'; ctx.globalAlpha = clamp((fade - .3) / .6);
        ctx.strokeStyle = 'rgba(255,190,133,.24)'; ctx.lineWidth = 15; ctx.stroke(); ctx.strokeStyle = '#FFF3E4'; ctx.lineWidth = 3.5; ctx.stroke();
        for (const [x, y] of [pts[0], end]) { ctx.beginPath(); ctx.arc(x, y, 7, 0, 6.2832); ctx.fillStyle = '#FFF3E4'; ctx.fill(); }
        for (const [x, y, c] of [[.64015, .8597, '#4FE0A0'], [.54971, .86513, '#FF6B58']]) { ctx.beginPath(); ctx.arc(px(x), py(y), 9, 0, 6.2832); ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#0A111C'; ctx.stroke(); }
        ctx.globalAlpha = 1;
      }
      for (const q of pins) {
        const w = q.el.offsetWidth, h = q.el.offsetHeight; let x = px(q.x) - (q.left ? w : 0), y = py(q.y) - h / 2;
        if (q.town) { y += q.left ? h * 1.15 : -h * .75; if (q.left) x += w * .5 + 8; else if (small) x -= w * .7; }
        else if (q.up) { x += w * .62; y -= h * .95; } else { x -= w * .5; y += small ? h * 1.2 : h * 1.05; }
        q.el.style.transform = `translate(${clamp(x, 12, W - w - 12)}px, ${y}px)`;
      }
    };

    if (calm) { size(); const still = () => { size(); canvas.style.opacity = small ? .35 : 1; draw(.3); }; still(); addEventListener('resize', still); return; }

    fuel.classList.add('live'); size();
    const steps = $$('.fuel-step', fuel); let step = -1, top = 0, range = 1, queued = false, near = false;
    const measure = () => { size(); top = fuel.getBoundingClientRect().top + scrollY; range = fuel.offsetHeight - innerHeight; };
    const frame = () => {
      queued = false; const p = clamp((scrollY - top) / range, -.12, 1), s = p < .38 ? 0 : p < .76 ? 1 : 2; draw(p);
      if (s !== step) { step = s; fuel.dataset.step = s; steps.forEach((el, i) => { el.classList.toggle('on', i === s); el.classList.toggle('past', i < s); }); }
    };
    const ask = () => { if (near && !queued) { queued = true; requestAnimationFrame(frame); } };
    new IntersectionObserver(([e]) => { near = e.isIntersecting; if (near) { measure(); ask(); } }, { rootMargin: '30% 0px' }).observe(fuel);
    addEventListener('scroll', ask, { passive: true });
    let wide = innerWidth, wait; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { measure(); ask(); }, innerWidth === wide ? 200 : 0); wide = innerWidth; });
    addEventListener('load', () => { measure(); ask(); });
    document.fonts?.ready.then(() => { measure(); ask(); });
    measure(); frame();
    // The pinned map makes the page taller, so put a visitor who followed a link back on target.
    if (location.hash) $(location.hash)?.scrollIntoView({ behavior: 'instant' });
  };
  loadMap().catch(() => {}); // Without the data, the section stays in its still layout.
})();
