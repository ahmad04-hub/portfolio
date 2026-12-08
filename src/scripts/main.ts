// Progressive enhancements. The page is complete and readable without this file.
import { initContactForm } from './contact';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const hasIO = 'IntersectionObserver' in window;

/* ---------------- Mobile menu ---------------- */
function initMenu() {
  const nav = document.querySelector<HTMLElement>('[data-nav]');
  const toggle = nav?.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  const menu = nav?.querySelector<HTMLElement>('[data-menu]');
  if (!nav || !toggle || !menu) return;
  const lOpen = toggle.querySelector<HTMLElement>('[data-label-open]');
  const lClose = toggle.querySelector<HTMLElement>('[data-label-close]');
  const set = (open: boolean, focus = false) => {
    toggle.setAttribute('aria-expanded', String(open));
    nav.toggleAttribute('data-open', open);
    if (lOpen) lOpen.hidden = open;
    if (lClose) lClose.hidden = !open;
    if (focus) toggle.focus();
  };
  toggle.hidden = false;
  toggle.addEventListener('click', () => set(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('a')) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.hasAttribute('data-open')) set(false, true); });
  document.addEventListener('click', (e) => { if (nav.hasAttribute('data-open') && !nav.contains(e.target as Node)) set(false); });
}

/* ---------------- Pause / play all motion ---------------- */
export const motion = { paused: false };
function initMotionToggle() {
  const btn = document.querySelector<HTMLButtonElement>('[data-motion-toggle]');
  if (!btn || reduceMotion.matches) return;
  const label = btn.querySelector('.visually-hidden')!;
  const t = { pause: label.textContent!, play: btn.dataset.play || '' };
  btn.hidden = false;
  btn.addEventListener('click', () => {
    motion.paused = !motion.paused;
    btn.setAttribute('aria-pressed', String(motion.paused));
    label.textContent = motion.paused ? t.play : t.pause;
    document.documentElement.classList.toggle('motion-paused', motion.paused);
    window.dispatchEvent(new CustomEvent('motionchange', { detail: motion.paused }));
  });
}

/* ---------------- Typing focus areas (space is reserved by CSS, so no layout shift) ---------------- */
function initTyper() {
  const el = document.querySelector<HTMLElement>('[data-typer]');
  if (!el || reduceMotion.matches) return;
  const words: string[] = JSON.parse(el.dataset.words || '[]');
  if (words.length < 2) return;
  const host = el.closest('.role');
  host?.classList.add('typing');
  let w = 0;
  let i = words[0].length;
  let deleting = true;
  let wait = 2200; // show the first word before deleting
  const step = () => {
    if (reduceMotion.matches) { el.textContent = words[0]; host?.classList.remove('typing'); return; }
    if (document.hidden || motion.paused) { setTimeout(step, 400); return; }
    const word = words[w];
    if (deleting) {
      i--;
      if (i <= 0) { deleting = false; w = (w + 1) % words.length; wait = 250; }
      else wait = 38;
    } else {
      i++;
      if (i >= words[w].length) { deleting = true; wait = 2000; }
      else wait = 75;
    }
    el.textContent = (deleting ? word : words[w]).slice(0, Math.max(0, i));
    setTimeout(step, wait);
  };
  // The first word stays put while the page loads; the cycle starts a moment after load.
  const kick = () => setTimeout(step, wait);
  if (document.readyState === 'complete') kick(); else addEventListener('load', kick, { once: true });
}

/* ---------------- Sliding pill helper ---------------- */
function placePill(pill: HTMLElement, target: HTMLElement | null) {
  if (!target) { pill.style.opacity = '0'; return; }
  pill.style.opacity = '1';
  pill.style.width = `${target.offsetWidth}px`;
  pill.style.height = `${target.offsetHeight}px`;
  pill.style.transform = `translate(${target.offsetLeft}px, ${target.offsetTop}px)`;
}

/* ---------------- Filter tabs ---------------- */
function initFilters() {
  document.querySelectorAll<HTMLElement>('[data-filter-group]').forEach((group) => {
    const target = document.querySelector<HTMLElement>(`[data-filter-target="${group.dataset.filterGroup}"]`);
    if (!target) return;
    const items = Array.from(target.querySelectorAll<HTMLElement>(':scope > [data-cats]'));
    const empty = target.parentElement?.querySelector<HTMLElement>('[data-filter-empty]');
    const buttons = Array.from(group.querySelectorAll<HTMLButtonElement>('[data-filter]'));
    group.hidden = false;
    const pill = document.createElement('span');
    pill.className = 'tab-indicator';
    pill.setAttribute('aria-hidden', 'true');
    group.prepend(pill);
    group.classList.add('has-indicator');
    const active = () => buttons.find((b) => b.getAttribute('aria-pressed') === 'true') ?? null;
    // No synchronous measuring here: the observer's first callback runs right after layout.
    new ResizeObserver(() => placePill(pill, active())).observe(group);
    buttons.forEach((btn) =>
      btn.addEventListener('click', () => {
        const f = btn.dataset.filter!;
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        placePill(pill, btn);
        let shown = 0;
        items.forEach((item) => {
          const match = f === 'all' || item.dataset.cats!.split(' ').includes(f);
          item.hidden = !match;
          if (match) {
            shown++;
            if (!reduceMotion.matches) item.animate?.([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'ease-out' });
          }
        });
        if (empty) empty.hidden = shown > 0;
        window.dispatchEvent(new Event('layoutchange'));
      }),
    );
  });
}

/* ---------------- Scroll: progress bar, scroll-spy, language links ---------------- */
function initScroll() {
  const bar = document.querySelector<HTMLElement>('[data-progress]');
  const pill = document.querySelector<HTMLElement>('[data-nav-indicator]');
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-spy]'));
  const langLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-lang-link]'));
  const sections = Array.from(document.querySelectorAll<HTMLElement>('main section[id]'));
  // Sections without their own nav item highlight the closest one.
  const alias: Record<string, string> = { architecture: 'experience', languages: 'certifications' };
  let current = '';
  let ticking = false;

  const update = () => {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;

    let id = sections[0]?.id ?? '';
    for (const s of sections) if (s.getBoundingClientRect().top <= innerHeight * 0.4) id = s.id;
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) id = sections[sections.length - 1]?.id ?? id;
    if (id === current) return;
    current = id;
    const navId = alias[id] ?? id;
    let activeLink: HTMLElement | null = null;
    links.forEach((a) => {
      const on = a.dataset.spy === navId;
      if (on) { a.setAttribute('aria-current', 'true'); activeLink = a; } else a.removeAttribute('aria-current');
    });
    if (pill) placePill(pill, activeLink);
    langLinks.forEach((a) => a.setAttribute('href', a.getAttribute('href')!.split('#')[0] + (id && id !== 'home' ? `#${id}` : '')));
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { current = ''; onScroll(); });
  addEventListener('layoutchange', () => { current = ''; onScroll(); });
  document.fonts?.ready.then(() => { current = ''; onScroll(); });
  onScroll(); // first update in the next frame, not as a forced layout during load
}

/* ---------------- Nav: hidden while the hero is on screen, slides in after ---------------- */
function initNavReveal() {
  const wrap = document.querySelector<HTMLElement>('.nav-wrap');
  const hero = document.getElementById('home');
  if (!wrap || !hero || !hasIO || reduceMotion.matches) return;
  wrap.classList.add('nav-auto');
  new IntersectionObserver(([e]) => {
    const inHero = e.isIntersecting;
    wrap.classList.toggle('is-hidden', inHero);
    if (inHero) wrap.querySelector('[data-nav]')?.removeAttribute('data-open');
  }, { rootMargin: '-90px 0px 0px 0px', threshold: 0 }).observe(hero);
}

/* ---------------- Count-up stats ---------------- */
function initCountUp() {
  if (reduceMotion.matches || !hasIO) return;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      const el = e.target as HTMLElement;
      const end = Number(el.dataset.count);
      const dur = 1100 + end * 80;
      const t0 = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - t0) / dur);
        el.textContent = String(Math.round(end * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      };
      el.textContent = '0';
      requestAnimationFrame(tick);
    }
  }, { threshold: 0.7 });
  document.querySelectorAll('[data-count]').forEach((n) => io.observe(n));
}

/* ---------------- Architecture traffic dot: only while visible ---------------- */
function initArch() {
  const arch = document.querySelector<HTMLElement>('[data-arch]');
  if (!arch || !hasIO) return;
  new IntersectionObserver(([e]) => arch.classList.toggle('is-flowing', e.isIntersecting), { threshold: 0.25 }).observe(arch);
}

/* ---------------- Cursor spotlight on glass cards (desktop) ---------------- */
function initSpotlight() {
  if (!finePointer.matches) return;
  document.addEventListener('pointermove', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('.spot');
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, { passive: true });
}

/* ---------------- Heavier pieces load after first paint ---------------- */
function initDeferred() {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-starfield]');
  const idle = (fn: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 300));
  if (canvas) idle(() => import('./starfield').then((m) => m.startStarfield(canvas, reduceMotion)));
  if (!reduceMotion.matches) idle(() => { import('./animations').then((m) => m.initAnimations()); });
  if (finePointer.matches && !reduceMotion.matches) {
    import('./cursor').then((m) => m.startCursor());
  }
}

/* ---------------- Smooth scrolling for clicked in-page links ---------------- */
function initAnchors() {
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href*="#"]');
    if (!a || a.origin !== location.origin || a.pathname !== location.pathname || !a.hash) return;
    const target = document.getElementById(decodeURIComponent(a.hash.slice(1)));
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
    if (location.hash !== a.hash) history.pushState(null, '', a.hash);
    // Same focus behaviour as a normal anchor jump (keyboard and screen reader users).
    if (!target.matches('a, button, input, select, textarea, [tabindex]')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });
}

initAnchors();
initMenu();
initMotionToggle();
initTyper();
initFilters();
initScroll();
initNavReveal();
initCountUp();
initArch();
initSpotlight();
initContactForm();
initDeferred();
