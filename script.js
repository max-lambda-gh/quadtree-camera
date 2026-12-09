/* Interactive Quadtree Camera — case study page behavior
   1. Videos play only while on screen (and not at all under reduced motion)
   2. Section highlighting in the header nav
   3. Smooth scrolling (Lenis) and scroll reveals: text rises in, photos and videos resolve through a quadtree veil
   4. Hero background: a point quadtree that densifies around the pointer
   5. "Try it": a region quadtree over a live camera silhouette (kiosk output clip until the camera starts) */
(() => {
  'use strict';

  const TERMINAL = '#0b0b0b';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ------------------------------------------------------------------ */
  /* 1. Videos                                                           */
  /* ------------------------------------------------------------------ */
  const videos = [...document.querySelectorAll('video[data-autoplay]')];
  if (reduceMotion.matches) {
    videos.forEach(v => { v.controls = true; v.removeAttribute('loop'); });
  } else if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(({ target: v, isIntersecting }) => {
        if (isIntersecting) {
          if (v.preload === 'none') v.preload = 'auto';
          const p = v.play();
          if (p && p.catch) p.catch(() => { v.controls = true; });
        } else {
          v.pause();
        }
      });
    }, { rootMargin: '120px 0px', threshold: 0.15 });
    videos.forEach(v => io.observe(v));
  } else {
    videos.forEach(v => { v.autoplay = true; });
  }

  /* ------------------------------------------------------------------ */
  /* YouTube embed: poster until clicked, then the privacy-enhanced player */
  /* ------------------------------------------------------------------ */
  document.querySelectorAll('.video-embed[data-youtube]').forEach(box => {
    const facade = box.querySelector('.video-embed__facade');
    if (!facade) return;
    // Pages opened from disk (file://) send no referrer, and YouTube refuses the embed (Error 153).
    // There, the poster just opens the video on YouTube in a new tab.
    if (location.protocol === 'file:') { facade.target = '_blank'; return; }
    facade.addEventListener('click', e => {
      e.preventDefault();
      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube-nocookie.com/embed/${box.dataset.youtube}?autoplay=1&rel=0&playsinline=1`;
      iframe.title = box.dataset.title || 'YouTube video';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.allowFullscreen = true;
      facade.replaceWith(iframe);
      iframe.focus();
    });
  });

  /* ------------------------------------------------------------------ */
  /* 2. Current section in nav                                           */
  /* ------------------------------------------------------------------ */
  const navLinks = [...document.querySelectorAll('.site-header__nav a')];
  if ('IntersectionObserver' in window && navLinks.length) {
    const byId = new Map(navLinks.map(a => [a.getAttribute('href').slice(1), a]));
    const navIO = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        navLinks.forEach(a => a.classList.remove('is-current'));
        const link = byId.get(e.target.id);
        if (link) link.classList.add('is-current');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    byId.forEach((_, id) => { const el = document.getElementById(id); if (el) navIO.observe(el); });
  }

  /* ------------------------------------------------------------------ */
  /* 3. Smooth scrolling and scroll reveals (both off under reduced motion) */
  /* ------------------------------------------------------------------ */
  // Keep in sync with the :where() list under "Scroll reveals" in styles.css
  const REVEAL_TEXT = [
    '.section-head > *', '.overview > .container > .section-head__index', '.overview__statement', '.indent > p',
    '.facts__item > *', '.challenge > *', '.step__text > *', 'figure > figcaption',
    '.depth-strip__cells > path', '.depth-strip__labels > li', '.pipeline__flow > .op',
    '.feature', '.stat > *', '.try__panel > *', '.credits__grid > *',
  ].join(', ');
  const VEILED = '.media-frame, .results-film__frame, .video-embed, .kiosk-frame';

  if (!reduceMotion.matches) {
    // Inertial wheel scrolling. Touch keeps native scrolling.
    if (typeof window.Lenis === 'function') {
      const easeInOutQuart = t => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
      const lenis = new window.Lenis({ autoRaf: true, lerp: 0.1 });
      // In-page links glide to their section. The html scroll-padding-top keeps the target clear of the fixed header,
      // and focus moves to the section the way a native jump would.
      document.addEventListener('click', e => {
        const a = e.target.closest && e.target.closest('a[href^="#"]');
        if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const id = decodeURIComponent(a.hash.slice(1));
        const target = id && document.getElementById(id);
        if (!target) return;
        e.preventDefault();
        // Measure from the live scroll position, so a scroll Lenis hasn't caught up with can't throw off the landing
        const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
        const y = id === 'top' ? 0 : target.getBoundingClientRect().top + window.scrollY - pad;
        lenis.scrollTo(Math.round(y), { duration: 1.3, easing: easeInOutQuart });
        if (location.hash !== a.hash) history.pushState(null, '', a.hash);
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      });
    }

    if ('IntersectionObserver' in window) {
      const root = document.documentElement;
      root.classList.add('reveal-ready', 'reveal-live');
      const STEP = 80;       // ms between items that come into view together
      const MAX_STEPS = 7;
      const readingOrder = (a, b) =>
        (Math.round(a.boundingClientRect.top / 12) - Math.round(b.boundingClientRect.top / 12)) ||
        (a.boundingClientRect.left - b.boundingClientRect.left);

      // Text: a short rise and fade. Whatever enters together cascades in reading order.
      const textIO = new IntersectionObserver(entries => {
        let k = 0;
        entries
          .filter(e => e.isIntersecting || e.boundingClientRect.bottom < 0)
          .sort(readingOrder)
          .forEach(e => {
            const el = e.target;
            textIO.unobserve(el);
            const delay = e.isIntersecting ? Math.min(k++, MAX_STEPS) * STEP : 0;
            el.style.setProperty('--reveal-delay', `${delay}ms`);
            el.classList.add('is-revealed');
            setTimeout(() => { el.classList.add('reveal-done'); el.style.removeProperty('--reveal-delay'); }, delay + 1200);
          });
      }, { rootMargin: '0px 0px -8% 0px' });
      document.querySelectorAll(REVEAL_TEXT).forEach(el => textIO.observe(el));

      // Photos and videos: a quadtree of Terminal cells over the frame clears in a diagonal sweep, the way the
      // camera resolves a person, while the image settles from a slight zoom.
      const buildVeil = frame => {
        const w = frame.clientWidth, h = frame.clientHeight;
        if (!w || !h) return false;
        // Near-square root cells: two across the short side
        const cols = w >= h ? Math.max(2, Math.round((2 * w) / h)) : 2;
        const rows = w >= h ? 2 : Math.max(2, Math.round((2 * h) / w));
        const cells = [];
        const split = (x, y, cw, ch, depth) => {
          if (depth < 2 && Math.random() < (depth ? 0.42 : 0.68)) {
            const hw = cw / 2, hh = ch / 2;
            split(x, y, hw, hh, depth + 1); split(x + hw, y, hw, hh, depth + 1);
            split(x, y + hh, hw, hh, depth + 1); split(x + hw, y + hh, hw, hh, depth + 1);
          } else {
            cells.push([x, y, cw, ch]);
          }
        };
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) split(c / cols, r / rows, 1 / cols, 1 / rows, 0);

        const veil = document.createElement('div');
        veil.className = 'qt-veil';
        veil.setAttribute('aria-hidden', 'true');
        cells.forEach(([x, y, cw, ch]) => {
          const cell = document.createElement('i');
          const d = Math.round(((x + cw / 2) * 0.62 + (y + ch / 2) * 0.38) * 520 + Math.random() * 200);
          // 1px overlap so no seams show the image underneath
          cell.style.cssText = `left:${x * 100}%;top:${y * 100}%;width:calc(${cw * 100}% + 1px);height:calc(${ch * 100}% + 1px);--d:${d}ms`;
          veil.appendChild(cell);
        });
        frame.appendChild(veil);
        frame.classList.add('qt-veiled');
        return true;
      };
      // After a long jump a lazy image may not be in yet: wait for it (up to 2 s) so the veil never clears onto black
      const imageReady = frame => {
        const img = frame.querySelector(':scope > img, :scope > .video-embed__facade > img');
        if (!img || (img.complete && img.naturalWidth)) return Promise.resolve();
        img.loading = 'eager';
        return new Promise(done => {
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
          setTimeout(done, 2000);
        });
      };
      const openVeil = frame => {
        const veil = frame.querySelector(':scope > .qt-veil');
        if (!veil) return;
        imageReady(frame).then(() => {
          requestAnimationFrame(() => { veil.classList.add('is-open'); frame.classList.add('qt-resolved'); });
          setTimeout(() => { veil.remove(); frame.classList.remove('qt-veiled', 'qt-resolved'); }, 1700);
        });
      };
      const veilIO = new IntersectionObserver(entries => {
        entries.forEach(e => {
          if (!e.isIntersecting && e.boundingClientRect.bottom >= 0) return;
          veilIO.unobserve(e.target);
          openVeil(e.target);
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
      document.querySelectorAll(VEILED).forEach(frame => { if (buildVeil(frame)) veilIO.observe(frame); });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Shared canvas helpers                                               */
  /* ------------------------------------------------------------------ */
  const dpr = () => Math.min(window.devicePixelRatio || 1, 2);

  function whenVisible(el, onChange) {
    if (!('IntersectionObserver' in window)) { onChange(true); return; }
    new IntersectionObserver(([e]) => onChange(e.isIntersecting), { threshold: 0 }).observe(el);
  }

  /* ------------------------------------------------------------------ */
  /* 4. Hero field                                                       */
  /* ------------------------------------------------------------------ */
  (function heroField() {
    const canvas = document.querySelector('.hero__field');
    if (!canvas) return;
    const stage = canvas.parentElement;
    const hero = stage.closest('.hero') || stage;
    const video = stage.querySelector('.hero__video');
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, ratio = 1, visible = true, raf = 0;
    const t0 = performance.now();
    let last = t0;

    const ROOT = 256;
    const MAX_DEPTH = 5;                                  // finest cell: 8px
    // Trail: points laid along the cursor path. Each one keeps the grid subdivided around it
    // while its strength decays, so the tail coarsens level by level as it fades.
    const TRAIL_LIFE = reduceMotion.matches ? 0 : 1400;   // ms until a trail point is gone
    // Reach of the subdivision around a point, in multiples of the cell size. The tip is wide and
    // the trail tapers from the tip's width down to a thin tail as it ages.
    const TIP_REACH = 3.2, TAIL_REACH = 0.9;
    const SPACING = 7;                                    // px between trail points
    const MAX_POINTS = 480;
    const BUCKETS = 14;                                   // stroke alphas are batched into buckets
    const ALPHA_BASE = 0.05, ALPHA_PEAK = 0.24;
    // The camera kiosk on the right of the render, as a fraction of the video frame
    const KIOSK = { x: 0.718, y: 0.55 };

    const head = { x: 0, y: 0, tx: 0, ty: 0, active: false };
    const rest = { x: 0, y: 0 };
    let presence = 0;   // 0 = idle cluster over the kiosk, 1 = cluster under the cursor
    let trail = [];     // { x, y, t }

    function measureRest() {
      const sr = stage.getBoundingClientRect();
      const vr = video && video.getBoundingClientRect();
      if (vr && vr.width) {
        // Video may be cover-cropped (stacked layout), so map through object-fit math
        const vw = video.videoWidth || 1600, vh = video.videoHeight || 1298;
        const scale = Math.max(vr.width / vw, vr.height / vh);
        const dw = vw * scale, dh = vh * scale;
        const ox = (vr.width - dw) / 2, oy = (vr.height - dh) * (getComputedStyle(video).objectFit === 'cover' ? 0.4 : 0.5);
        rest.x = vr.left - sr.left + ox + KIOSK.x * dw;
        rest.y = vr.top - sr.top + oy + KIOSK.y * dh;
      } else {
        rest.x = W * 0.72; rest.y = H * 0.55;
      }
    }

    function resize() {
      ratio = dpr();
      W = stage.clientWidth; H = stage.clientHeight;
      canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
      measureRest();
      trail = [];
      if (!head.active) { head.x = head.tx = rest.x; head.y = head.ty = rest.y; }
      draw(performance.now());
    }

    // Lay points along the eased cursor path at a fixed spacing, so fast moves still leave
    // a continuous trail instead of dotted gaps.
    function sample(now, dt) {
      const prev = trail[trail.length - 1];
      if (!prev) { trail.push({ x: head.x, y: head.y, t: now }); return; }
      const dx = head.x - prev.x, dy = head.y - prev.y, d = Math.hypot(dx, dy);
      if (d < SPACING) return;
      const n = Math.min(Math.floor(d / SPACING), 80);
      for (let i = 1; i <= n; i++) {
        const f = i / n;
        trail.push({ x: prev.x + dx * f, y: prev.y + dy * f, t: now - dt * (1 - f) });
      }
      if (trail.length > MAX_POINTS) trail.splice(0, trail.length - MAX_POINTS);
    }

    const sizeFactor = s => Math.min(1, Math.pow(24 / s, 0.75));   // big cells stay faint

    function draw(now) {
      const intro = reduceMotion.matches ? 1 : Math.min(1, (now - t0) / 1400);
      const cap = 1 + (MAX_DEPTH - 1) * (1 - Math.pow(1 - intro, 3));

      // Attractors: the cursor, the idle kiosk spot (they crossfade), and the fading trail
      const pts = [];
      if (presence > 0.002) pts.push({ x: head.x, y: head.y, s: presence, k: TIP_REACH });
      if (presence < 0.998) pts.push({ x: rest.x, y: rest.y, s: 1 - presence, k: 1.6 });
      for (let i = 0; i < trail.length; i++) {
        const p = trail[i], a = (now - p.t) / TRAIL_LIFE;
        if (a >= 1) continue;
        const u = 1 - a;
        pts.push({ x: p.x, y: p.y, s: u * u * (3 - 2 * u), k: TAIL_REACH + (TIP_REACH - TAIL_REACH) * u });   // smoothstep fade; reach tapers toward the tail
      }

      const buckets = Array.from({ length: BUCKETS }, () => []);
      const maxA = ALPHA_BASE + ALPHA_PEAK;
      // Brightness follows the trail's strength (its age), not the depth, so the core of the
      // ribbon stays the brightest part as it fades. A level that is about to merge back blends
      // toward its parent's brightness, so the coarsening never pops.
      const leaf = (x, y, s, heat, mix) => {
        const f = sizeFactor(2 * s) + (sizeFactor(s) - sizeFactor(2 * s)) * mix;
        const a = ALPHA_BASE + ALPHA_PEAK * heat * f;
        buckets[Math.min(BUCKETS - 1, Math.round((a / maxA) * (BUCKETS - 1)))].push(x, y, s);
      };

      // A cell splits when an attractor is within reach and strong enough for this depth.
      // heat: strongest nearby attractor, eased off toward the band's edge.
      // mix: how far that level is from merging back (0 = about to merge, 1 = settled).
      const rec = (x, y, s, d, list, heat, mix) => {
        const x1 = x + s, y1 = y + s;
        let next = null, h = 0, m = 0;
        for (let i = 0; i < list.length; i++) {
          const p = list[i];
          const room = cap * p.s - d;
          if (room <= 0) continue;
          // Distance from the point to the cell's edge (0 inside it), so the band keeps an even
          // width along the path instead of beading where it crosses the grid
          const reach = s * (p.k - 0.55) + 0.5;
          const dx = p.x < x ? x - p.x : p.x > x1 ? p.x - x1 : 0;
          const dy = p.y < y ? y - p.y : p.y > y1 ? p.y - y1 : 0;
          const q = dx * dx + dy * dy;
          if (q >= reach * reach) continue;
          (next || (next = [])).push(p);
          const ph = p.s * (1 - 0.45 * Math.sqrt(q) / reach);
          if (ph > h) h = ph;
          if (room > m) m = room;
        }
        if (next) {
          const hs = s / 2, mm = Math.min(1, m);
          rec(x, y, hs, d + 1, next, h, mm); rec(x + hs, y, hs, d + 1, next, h, mm);
          rec(x, y + hs, hs, d + 1, next, h, mm); rec(x + hs, y + hs, hs, d + 1, next, h, mm);
        } else {
          leaf(x, y, s, heat, mix);
        }
      };
      const ox = (W % ROOT) / 2 - ROOT / 2, oy = (H % ROOT) / 2 - ROOT / 2;
      for (let y = oy; y < H; y += ROOT) for (let x = ox; x < W; x += ROOT) rec(x, y, ROOT, 0, pts, 0, 1);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineWidth = 1;
      for (let b = 0; b < BUCKETS; b++) {
        const list = buckets[b];
        if (!list.length) continue;
        ctx.beginPath();
        for (let i = 0; i < list.length; i += 3) {
          const x = Math.round(list[i] * ratio) + 0.5, y = Math.round(list[i + 1] * ratio) + 0.5;
          const s = Math.round(list[i + 2] * ratio);
          ctx.rect(x, y, s, s);
        }
        ctx.strokeStyle = `rgba(231, 230, 217, ${((b / (BUCKETS - 1)) * maxA).toFixed(3)})`;
        ctx.stroke();
      }
      return intro < 1;
    }

    function loop(now) {
      raf = 0;
      const dt = Math.min(64, now - last); last = now;
      const step = rate => 1 - Math.pow(1 - rate, dt / 16.667);   // frame-rate independent easing
      head.x += (head.tx - head.x) * step(0.2);
      head.y += (head.ty - head.y) * step(0.2);
      presence += ((head.active ? 1 : 0) - presence) * step(head.active ? 0.14 : 0.035);
      if (head.active && TRAIL_LIFE) sample(now, dt);
      let drop = 0;
      while (drop < trail.length && now - trail[drop].t >= TRAIL_LIFE) drop++;
      if (drop) trail.splice(0, drop);

      const animating = draw(now);
      const moving = Math.abs(head.tx - head.x) + Math.abs(head.ty - head.y) > 0.3;
      const fading = Math.abs(presence - (head.active ? 1 : 0)) > 0.002;
      if (visible && (animating || moving || fading || trail.length)) raf = requestAnimationFrame(loop);
    }
    const kick = () => {
      if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(loop); }
    };

    hero.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = stage.getBoundingClientRect();
      head.tx = e.clientX - r.left; head.ty = e.clientY - r.top;
      if (!head.active) {
        // Start the cluster where the pointer enters, not wherever it last was
        head.x = head.tx; head.y = head.ty; trail = [];
        head.active = true;
      }
      kick();
    });
    hero.addEventListener('pointerleave', () => {
      // The cursor cluster fades where it is and the kiosk cluster fades back in
      head.active = false;
      kick();
    });
    if (video) video.addEventListener('loadedmetadata', resize);
    window.addEventListener('resize', resize);
    whenVisible(hero, v => { visible = v; if (v) kick(); });
    resize();
    kick();
  })();

  /* ------------------------------------------------------------------ */
  /* 5. Try it                                                           */
  /* ------------------------------------------------------------------ */
  (function tryIt() {
    const canvas = document.querySelector('.try__canvas');
    if (!canvas) return;
    const placeholder = document.querySelector('.try__placeholder');
    const video = document.querySelector('.try__video');
    const ctx = canvas.getContext('2d');
    const statusEl = document.getElementById('try-status');
    const depthEl = document.getElementById('ctl-depth');
    const thresholdEl = document.getElementById('ctl-threshold');
    const invertEl = document.getElementById('ctl-invert');
    const cameraBtn = document.getElementById('btn-camera');
    const cameraOnly = [...document.querySelectorAll('[data-camera-only]')];

    // Grid resolution: the root square spans the canvas width at 2^7 samples
    const LEVELS = 7;
    const COLS = 1 << LEVELS;
    let rows = 0, unit = 1, Wd = 0, Hd = 0, visible = false, raf = 0;
    let mask, lum, Im, Il, Il2;
    let stream = null;

    // Offscreen sampler for camera frames
    const sampler = document.createElement('canvas');
    const sctx = sampler.getContext('2d', { willReadFrequently: true });

    // Lambda stacked logo (Shell) drawn behind the figure, as on the kiosk
    const logo = new Image();
    logo.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 128"><g fill="#E7E6D9">' +
      '<path fill-rule="evenodd" d="M85.0118 107.085H80.4895V114.45H80.4297C79.7766 113.439 78.3779 112.815 76.5928 112.815C73.1124 112.815 70.0483 115.638 70.0783 120.543C70.0783 125.059 72.8443 128 76.2963 128C78.1698 128 79.9249 127.168 80.8459 125.535H80.9058L81.114 127.671H85.0118V107.085ZM80.4297 118.488C80.4644 118.754 80.4843 119.022 80.4895 119.29V121.193C80.4972 121.543 80.4574 121.893 80.3712 122.232C80.1031 123.511 79.0623 124.402 77.7534 124.402C75.8784 124.402 74.6594 122.857 74.6594 120.389C74.6594 118.102 75.7302 116.259 77.7833 116.259C79.1806 116.259 80.163 117.271 80.4297 118.488Z"/>' +
      '<path d="M4.55116 123.867H12.5228V127.672H0V107.643H4.55116V123.867Z"/>' +
      '<path d="M46.3519 112.808C45.3816 112.785 44.424 113.032 43.5858 113.52C42.8505 113.975 42.213 114.57 41.7109 115.274H41.6524C41.0279 113.758 39.5394 112.807 37.6601 112.807C35.1607 112.807 33.8818 114.174 33.2573 115.096H33.1689L32.9607 113.135H29.2793V127.663H33.6807V119.207C33.6671 118.822 33.7276 118.439 33.859 118.076C34.127 117.333 34.8114 116.442 35.972 116.442C37.3978 116.442 38.0537 117.691 38.0537 119.532V127.676H42.4565V119.172C42.4556 118.779 42.5158 118.388 42.6348 118.013C42.9328 117.151 43.677 116.437 44.7179 116.437C46.175 116.437 46.8566 117.656 46.8566 119.766V127.671H51.2595V119.112C51.2609 114.773 49.1478 112.812 46.3519 112.812V112.808Z"/>' +
      '<path fill-rule="evenodd" d="M99.999 119.081V127.67H96.1007L95.8332 126.214H95.7432C94.7874 127.374 93.2949 127.998 91.5624 127.998C88.6082 127.998 86.8457 125.861 86.8457 123.539C86.8457 119.765 90.6957 118.656 95.4149 118.656V117.774C95.4149 117.001 94.9974 115.9 92.7574 115.9C91.5757 115.915 90.4099 116.178 89.3357 116.671L87.8915 114.088C88.9065 113.519 90.9065 112.807 93.5632 112.807C98.4307 112.809 99.999 115.663 99.999 119.081ZM95.5632 121.327C93.0557 121.327 91.0382 121.496 91.0282 123.339C91.0282 124.501 92.0999 124.817 93.1149 124.817C93.6332 124.82 94.139 124.662 94.5624 124.363C94.9857 124.066 95.3049 123.642 95.4749 123.153C95.5349 122.899 95.5649 122.64 95.5632 122.38V121.327Z"/>' +
      '<path fill-rule="evenodd" d="M61.7552 127.973C65.0431 127.973 68.331 125.365 68.331 120.139H68.3367C68.3666 115.687 65.8415 112.806 62.4068 112.806C60.4107 112.806 58.9179 113.609 58.0624 114.854H58.0039V107.085H53.5469V127.647H57.2055L57.3809 125.628H57.4407C58.4673 127.349 60.0827 127.973 61.7552 127.973ZM60.7015 116.281C62.786 116.281 63.7841 118.061 63.7841 120.317C63.7841 122.931 62.6121 124.415 60.7015 124.412C59.4098 124.412 58.3746 123.493 58.0895 122.276C58.0272 122.013 57.9975 121.744 58.001 121.474V119.337C57.9992 119.058 58.0289 118.779 58.0895 118.507C58.3817 117.2 59.4981 116.281 60.7015 116.281Z"/>' +
      '<path fill-rule="evenodd" d="M27.3128 119.081V127.67H23.4146L23.1495 126.214H23.0596C22.1043 127.374 20.6116 127.998 18.8806 127.998C15.9249 127.998 14.1641 125.861 14.1641 123.539C14.1641 119.765 18.0137 118.656 22.7317 118.656V117.774C22.7317 117.001 22.3139 115.9 20.0754 115.9C18.8935 115.916 17.7279 116.178 16.6535 116.671L15.2049 114.088C16.2201 113.519 18.2205 112.807 20.8781 112.807C25.7444 112.809 27.3128 115.663 27.3128 119.081ZM22.8786 121.327C20.3706 121.327 18.3531 121.496 18.3416 123.339C18.3502 124.501 19.4153 124.817 20.4291 124.817C20.9471 124.82 21.4531 124.662 21.8764 124.363C22.2996 124.066 22.6186 123.642 22.7887 123.153C22.8498 122.9 22.88 122.64 22.8786 122.38V121.327Z"/>' +
      '<path d="M25.96 17.4202L43.36 47.9102L24 83.2202L36.46 83.2102L49.36 59.1202L63.1 83.2202H75.8L38.66 17.4102L25.96 17.4202Z"/>' +
      '<path d="M0 0V100H100V0H0ZM91.17 91.1964H8.83V8.80357H91.17V91.1964Z"/></g></svg>');
    logo.onload = () => requestDraw();

    function resize() {
      const r = dpr();
      const cssW = canvas.clientWidth, cssH = canvas.clientHeight;
      if (!cssW || !cssH) return;
      // Snap the sample unit to whole device pixels so every cell edge lands on a pixel
      unit = Math.max(2, Math.floor((cssW * r) / COLS));
      Wd = unit * COLS;
      rows = Math.ceil((Wd * cssH) / cssW / unit);
      Hd = rows * unit;
      canvas.width = Wd; canvas.height = Hd;
      sampler.width = COLS; sampler.height = rows;
      mask = new Float32Array(COLS * rows);
      lum = new Float32Array(COLS * rows);
      const n = (COLS + 1) * (rows + 1);
      Im = new Float64Array(n); Il = new Float64Array(n); Il2 = new Float64Array(n);
      requestDraw();
    }

    /* --- Camera frame to silhouette mask + luminance --- */
    function rasterizeCamera() {
      const vw = video.videoWidth, vh = video.videoHeight;
      if (!vw || !vh || !rows) return false;
      // Cover-crop the camera frame to the portrait grid, mirrored like a mirror
      const targetAR = COLS / rows, srcAR = vw / vh;
      let sw = vw, sh = vh, sx = 0, sy = 0;
      if (srcAR > targetAR) { sw = vh * targetAR; sx = (vw - sw) / 2; } else { sh = vw / targetAR; sy = (vh - sh) / 2; }
      sctx.save();
      sctx.setTransform(-1, 0, 0, 1, COLS, 0);
      sctx.filter = 'blur(0.6px)';
      sctx.drawImage(video, sx, sy, sw, sh, 0, 0, COLS, rows);
      sctx.restore();
      const px = sctx.getImageData(0, 0, COLS, rows).data;
      const t = thresholdEl.value / 100, inv = invertEl.checked;
      for (let k = 0, p = 0; k < COLS * rows; k++, p += 4) {
        const l = (0.299 * px[p] + 0.587 * px[p + 1] + 0.114 * px[p + 2]) / 255;
        lum[k] = l;
        mask[k] = (inv ? l < t : l > t) ? 1 : 0;
      }
      return true;
    }

    function integrate() {
      const w = COLS + 1;
      for (let j = 0; j < rows; j++) {
        let sm = 0, sl = 0, sl2 = 0;
        for (let i = 0; i < COLS; i++) {
          const k = j * COLS + i, l = lum[k];
          sm += mask[k]; sl += l; sl2 += l * l;
          const o = (j + 1) * w + (i + 1), u = j * w + (i + 1);
          Im[o] = Im[u] + sm; Il[o] = Il[u] + sl; Il2[o] = Il2[u] + sl2;
        }
      }
    }
    const sum = (I, x0, y0, x1, y1) => { const w = COLS + 1; return I[y1 * w + x1] - I[y0 * w + x1] - I[y1 * w + x0] + I[y0 * w + x0]; };

    /* --- Quadtree --- */
    function build(maxDepth, detail) {
      const leaves = [];
      const minSize = COLS >> maxDepth;
      const rec = (x, y, s, d) => {
        if (x >= COLS || y >= rows) return;
        const x1 = Math.min(x + s, COLS), y1 = Math.min(y + s, rows);
        const area = (x1 - x) * (y1 - y);
        const m = sum(Im, x, y, x1, y1) / area;
        let split = false;
        if (d < maxDepth && s > minSize) {
          if (m > 0.02 && m < 0.98) split = true;                     // straddles an edge
          else if (m >= 0.98) {                                       // inside: split on tonal detail
            const ml = sum(Il, x, y, x1, y1) / area;
            const v = sum(Il2, x, y, x1, y1) / area - ml * ml;
            if (v > detail * detail) split = true;
          }
        }
        if (split) {
          const h = s >> 1;
          rec(x, y, h, d + 1); rec(x + h, y, h, d + 1); rec(x, y + h, h, d + 1); rec(x + h, y + h, h, d + 1);
        } else if (m > 0.5) {
          leaves.push(x, y, Math.min(s, COLS - x), Math.min(s, rows - y));
        }
      };
      for (let y = 0; y < rows; y += COLS) rec(0, y, COLS, 0);
      return leaves;
    }

    /* --- Render --- */
    function render() {
      if (!rasterizeCamera()) return;
      integrate();
      const leaves = build(+depthEl.value, 0.07);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = TERMINAL;
      ctx.fillRect(0, 0, Wd, Hd);
      if (logo.complete && logo.naturalWidth) {
        const lw = Wd * 0.5, lh = lw * 1.28;
        ctx.drawImage(logo, (Wd - lw) / 2, Hd * 0.33 - lh / 2, lw, lh);
      }
      const lw = Math.max(1, Math.round(dpr() * 0.75));
      const off = lw % 2 ? 0.5 : 0;
      ctx.beginPath();
      for (let i = 0; i < leaves.length; i += 4) {
        ctx.rect(leaves[i] * unit + off, leaves[i + 1] * unit + off, leaves[i + 2] * unit, leaves[i + 3] * unit);
      }
      ctx.fillStyle = TERMINAL;
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.strokeStyle = 'rgba(231, 230, 217, 0.92)';
      ctx.stroke();
    }

    function loop() {
      raf = 0;
      render();
      if (visible && stream) raf = requestAnimationFrame(loop);
    }
    function requestDraw() { if (!raf && rows && stream) raf = requestAnimationFrame(loop); }

    /* --- Controls --- */
    depthEl.addEventListener('input', () => { document.getElementById('out-depth').value = depthEl.value; });
    thresholdEl.addEventListener('input', () => { document.getElementById('out-threshold').value = thresholdEl.value; });

    function setStatus(label, text) {
      statusEl.innerHTML = '';
      const s = document.createElement('span'); s.textContent = label;
      statusEl.append(s, document.createTextNode(text));
    }

    function showCamera(on) {
      canvas.hidden = !on;
      if (placeholder) {
        placeholder.hidden = on;
        if (on) placeholder.pause();
      }
      cameraOnly.forEach(el => { el.hidden = !on; });
      cameraBtn.textContent = on ? 'Turn off webcam' : 'Turn on webcam';
      cameraBtn.setAttribute('aria-pressed', String(on));
    }

    async function startCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setStatus('Webcam', 'Not available here. The page needs to be served over HTTPS.');
        return;
      }
      cameraBtn.disabled = true;
      setStatus('Webcam', 'Waiting for permission…');
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }, audio: false });
        video.srcObject = stream;
        await video.play();
        showCamera(true);
        resize();
        setStatus('Webcam', 'Live. If the background fills in, drag Threshold until your silhouette stands out.');
        requestDraw();
      } catch (err) {
        if (stream) stream.getTracks().forEach(t => t.stop());
        stream = null;
        const msg = err && err.name === 'NotAllowedError' ? 'Access was blocked. Allow the webcam in your browser’s site settings, then try again.'
          : err && err.name === 'NotFoundError' ? 'No webcam found on this device.'
          : 'Couldn’t start the webcam. Close other apps using it and try again.';
        setStatus('Webcam', msg);
      } finally {
        cameraBtn.disabled = false;
      }
    }
    function stopCamera() {
      if (stream) stream.getTracks().forEach(t => t.stop());
      stream = null; video.srcObject = null;
      showCamera(false);
      setStatus('Kiosk output', '1080 × 1920, 30 fps, live');
      if (placeholder && !reduceMotion.matches) { const p = placeholder.play(); if (p && p.catch) p.catch(() => {}); }
    }
    cameraBtn.setAttribute('aria-pressed', 'false');
    cameraBtn.addEventListener('click', () => (stream ? stopCamera() : startCamera()));

    whenVisible(canvas.parentElement, v => {
      visible = v;
      if (v) requestDraw();
    });
    window.addEventListener('resize', resize);
  })();
})();
