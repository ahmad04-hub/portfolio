// Interactive 2D starfield on a single fixed canvas behind all content.
// - slow drift + slight scroll parallax
// - fine pointer only: constellation lines near the cursor, gentle spring repulsion,
//   a faint soft-blue glow that trails the cursor, click ripples
// - one requestAnimationFrame loop, DPR capped at 2, pauses when the tab is hidden
// - prefers-reduced-motion: static stars, no interaction
export function startStarfield(canvas: HTMLCanvasElement, reduceMotion: MediaQueryList) {
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const BLUE = '167, 199, 231';
  const R = 150;              // cursor influence radius (px)
  const LINK = 110;           // max distance between two stars to connect
  const MAX_NEAR = 28;        // cap on stars considered for lines (keeps O(n²) tiny)
  const RIPPLE_R = 220;
  const RIPPLE_MS = 1000;

  const interactive = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  type Star = {
    x: number; y: number;      // base position
    ox: number; oy: number;    // spring offset
    vx: number; vy: number;    // spring velocity
    r: number; a: number; depth: number; tw: number; ph: number;
    sx: number; sy: number;    // last drawn screen position
  };
  type Ripple = { x: number; y: number; t0: number };

  let stars: Star[] = [];
  let ripples: Ripple[] = [];
  let w = 0, h = 0;
  let raf = 0, running = false, userPaused = false;
  let drift = 0, last = 0;

  // Pointer state (glow position lags behind with a lerp)
  const mouse = { x: -9999, y: -9999, active: false };
  const glow = { x: 0, y: 0, a: 0 };

  function build() {
    // Tiny dots don't need full retina resolution on phones: fewer pixels to clear and fill.
    const dpr = Math.min(window.devicePixelRatio || 1, interactive ? 2 : 1.5);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = w < 768 ? 60 : Math.min(180, Math.round((w * h) / 7500));
    stars = Array.from({ length: count }, () => {
      const depth = Math.random() * 0.8 + 0.2;
      return {
        x: Math.random() * w, y: Math.random() * h,
        ox: 0, oy: 0, vx: 0, vy: 0,
        r: Math.random() * 1.1 * depth + 0.3,
        a: Math.random() * 0.55 + 0.25,
        depth,
        tw: Math.random() < 0.15 ? Math.random() * 1.5 + 0.6 : 0,
        ph: Math.random() * Math.PI * 2,
        sx: 0, sy: 0,
      };
    });
  }

  function draw(time: number, still = false) {
    ctx!.clearRect(0, 0, w, h);
    const sy = still ? 0 : window.scrollY;

    // 1. Cursor glow (under the stars)
    if (!still && glow.a > 0.01) {
      const g = ctx!.createRadialGradient(glow.x, glow.y, 0, glow.x, glow.y, 250);
      g.addColorStop(0, `rgba(${BLUE}, ${(0.09 * glow.a).toFixed(3)})`);
      g.addColorStop(1, `rgba(${BLUE}, 0)`);
      ctx!.fillStyle = g;
      ctx!.fillRect(glow.x - 250, glow.y - 250, 500, 500);
    }

    // 2. Stars (physics + draw); collect the ones near the cursor
    const near: Star[] = [];
    const R2 = R * R;
    for (const s of stars) {
      let y = (s.y - sy * s.depth * 0.08 - drift * s.depth) % h;
      if (y < 0) y += h;

      if (!still) {
        // Repulsion from the cursor, spring back to the base position
        let fx = 0, fy = 0;
        if (mouse.active) {
          const dx = s.x + s.ox - mouse.x, dy = y + s.oy - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < R2 && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const f = (1 - d / R) * 0.9;
            fx = (dx / d) * f; fy = (dy / d) * f;
          }
        }
        s.vx = (s.vx + fx - s.ox * 0.04) * 0.86;
        s.vy = (s.vy + fy - s.oy * 0.04) * 0.86;
        s.ox += s.vx; s.oy += s.vy;
      }

      s.sx = s.x + s.ox;
      s.sy = y + s.oy;

      let alpha = s.a;
      if (s.tw && !still) alpha *= 0.55 + 0.45 * Math.sin(time * 0.001 * s.tw + s.ph);
      ctx!.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
      if (s.r < 0.8) ctx!.fillRect(s.sx, s.sy, s.r * 1.6, s.r * 1.6);
      else { ctx!.beginPath(); ctx!.arc(s.sx, s.sy, s.r, 0, 6.2832); ctx!.fill(); }

      if (mouse.active && near.length < MAX_NEAR) {
        const dx = s.sx - mouse.x, dy = s.sy - mouse.y;
        if (dx * dx + dy * dy < R2) near.push(s);
      }
    }

    // 3. Constellation lines: star ↔ cursor and star ↔ star (only among nearby stars)
    if (!still && near.length) {
      ctx!.lineWidth = 0.9;
      for (let i = 0; i < near.length; i++) {
        const a = near[i];
        const dm = Math.hypot(a.sx - mouse.x, a.sy - mouse.y);
        const pa = 1 - dm / R; // proximity to cursor 0..1
        ctx!.strokeStyle = `rgba(${BLUE}, ${(pa * 0.45).toFixed(3)})`;
        ctx!.beginPath(); ctx!.moveTo(a.sx, a.sy); ctx!.lineTo(mouse.x, mouse.y); ctx!.stroke();
        for (let j = i + 1; j < near.length; j++) {
          const b = near[j];
          const d = Math.hypot(a.sx - b.sx, a.sy - b.sy);
          if (d > LINK) continue;
          const pb = 1 - Math.hypot(b.sx - mouse.x, b.sy - mouse.y) / R;
          const alpha = (1 - d / LINK) * Math.min(pa, pb) * 0.55;
          if (alpha < 0.01) continue;
          ctx!.strokeStyle = `rgba(${BLUE}, ${alpha.toFixed(3)})`;
          ctx!.beginPath(); ctx!.moveTo(a.sx, a.sy); ctx!.lineTo(b.sx, b.sy); ctx!.stroke();
        }
      }
    }

    // 4. Click ripples
    if (!still && ripples.length) {
      ripples = ripples.filter((rp) => time - rp.t0 < RIPPLE_MS);
      for (const rp of ripples) {
        const p = (time - rp.t0) / RIPPLE_MS;
        const e = 1 - Math.pow(1 - p, 3);
        ctx!.strokeStyle = `rgba(${BLUE}, ${(0.35 * (1 - p)).toFixed(3)})`;
        ctx!.lineWidth = 1.2;
        ctx!.beginPath(); ctx!.arc(rp.x, rp.y, 8 + e * RIPPLE_R, 0, 6.2832); ctx!.stroke();
      }
    }
  }

  function frame(time: number) {
    // Touch devices have no cursor effects, so the slow drift runs at ~30 fps to save battery.
    if (!interactive && last && time - last < 30) { raf = requestAnimationFrame(frame); return; }
    const dt = last ? Math.min(64, time - last) : 16;
    last = time;
    drift += dt * 0.006;
    // glow trails the cursor and fades in/out
    glow.x += (mouse.x - glow.x) * 0.08;
    glow.y += (mouse.y - glow.y) * 0.08;
    glow.a += ((mouse.active ? 1 : 0) - glow.a) * 0.06;
    draw(time);
    raf = requestAnimationFrame(frame);
  }

  function play() {
    if (running || document.hidden || userPaused || reduceMotion.matches) return;
    running = true;
    last = 0;
    raf = requestAnimationFrame(frame);
  }
  function pause() { running = false; cancelAnimationFrame(raf); }

  build();
  draw(0, true); // static frame right away
  // The animation loop starts once the page has finished loading.
  const start = () => { if (!reduceMotion.matches) play(); };
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });

  if (interactive) {
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (!mouse.active) { glow.x = e.clientX; glow.y = e.clientY; }
      mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true;
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => { mouse.active = false; });
    addEventListener('blur', () => { mouse.active = false; });
    addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || reduceMotion.matches || !running) return;
      ripples.push({ x: e.clientX, y: e.clientY, t0: performance.now() });
      if (ripples.length > 4) ripples.shift();
      for (const s of stars) {
        const dx = s.sx - e.clientX, dy = s.sy - e.clientY;
        const d = Math.hypot(dx, dy);
        if (d < RIPPLE_R && d > 0.01) {
          const f = (1 - d / RIPPLE_R) * 7;
          s.vx += (dx / d) * f; s.vy += (dy / d) * f;
        }
      }
    }, { passive: true });
  }

  document.addEventListener('visibilitychange', () => (document.hidden ? pause() : play()));
  addEventListener('motionchange', (e) => {
    userPaused = (e as CustomEvent<boolean>).detail;
    if (userPaused) pause(); else play();
  });
  let rt = 0;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = window.setTimeout(() => { build(); if (!running) draw(0, true); }, 150);
  });
  reduceMotion.addEventListener('change', () => {
    if (reduceMotion.matches) { pause(); mouse.active = false; draw(0, true); } else play();
  });
}
