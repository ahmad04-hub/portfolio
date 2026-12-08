// Scroll reveals with GSAP + ScrollTrigger (bundled, no CDN). They replay every time:
// - when an element is fully out of the viewport (above or below) it is reset to its hidden start state
// - when it scrolls back in (in either direction) the reveal plays again.
// Loaded only when motion is allowed. Start states are set here (never in CSS). On load only
// elements below the fold start hidden, so nothing visible on load ever disappears.
// Only transform, opacity and filter are animated; will-change is set during the tween only.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const EASE = 'power3.out';

/** Card start state: faded, blurred, lowered, slightly smaller and tipped back in 3D. */
const TILT: gsap.TweenVars = {
  opacity: 0,
  filter: 'blur(8px)',
  y: 60,
  scale: 0.95,
  rotationX: 15,
  transformPerspective: 1000,
  transformOrigin: '50% 100%',
};
const CHILD: gsap.TweenVars = { opacity: 0, y: 20 };
const CASCADE = { h: 0.3, p: 0.5, b: 0.65 } as const;

const begin = (el: Element) => {
  const s = (el as HTMLElement).style;
  s.willChange = 'transform, opacity, filter';
  s.transition = 'none'; // CSS hover transitions must not fight the tween
};
const clear = 'transform,opacity,filter,willChange,transition';

/** Put a card (and its cascading content) into its hidden start state. */
function hideCard(card: HTMLElement, from: gsap.TweenVars = TILT) {
  const kids = card.querySelectorAll('[data-c]');
  gsap.set([card, ...kids], { clearProps: clear });
  gsap.set(card, from);
  if (kids.length) gsap.set(kids, CHILD);
}

/** Reveal a card, then cascade its heading / paragraphs / buttons. */
function reveal(card: HTMLElement, delay = 0, onLand?: (tl: gsap.core.Timeline) => void) {
  const tl = gsap.timeline({ delay });
  tl.to(card, {
    opacity: 1, filter: 'blur(0px)', x: 0, y: 0, scale: 1, rotationX: 0,
    duration: 0.9, ease: EASE,
    onStart: () => begin(card),
    onComplete: () => gsap.set(card, { clearProps: clear }),
  }, 0);
  (Object.keys(CASCADE) as (keyof typeof CASCADE)[]).forEach((k) => {
    const kids = card.querySelectorAll<HTMLElement>(`[data-c="${k}"]`);
    if (!kids.length) return;
    tl.to(kids, {
      opacity: 1, y: 0, duration: 0.6, ease: EASE, stagger: 0.06,
      onStart: () => kids.forEach(begin),
      onComplete: () => gsap.set(kids, { clearProps: clear }),
    }, CASCADE[k]);
  });
  onLand?.(tl);
  return tl;
}

/* ---------- Replay plumbing ---------- */
// One trigger per element. It is visible while it overlaps the reveal zone (top at 85% of
// the viewport down to bottom at 15%), and hidden only once it has (almost) left the screen.
//   onEnter / onEnterBack -> play        onLeave / onLeaveBack -> reset to the start state
const START = 'top 85%';
const END = 'bottom 15%';
const inZone = (r: DOMRect) => r.top < innerHeight * 0.85 && r.bottom > innerHeight * 0.15;

// Hand the main thread back so setup never forms one long task.
const yieldTask = () => new Promise<void>((r) => setTimeout(r, 0));

type Item = { el: Element; hidden: boolean; hide: () => void; show: () => void };
const items: Item[] = [];

// Grid items that start revealing within the same moment are staggered 0.1s apart.
let burst = 0;
let burstTimer = 0;
function nextStagger() {
  const d = Math.min(burst, 8) * 0.1;
  burst++;
  clearTimeout(burstTimer);
  burstTimer = window.setTimeout(() => { burst = 0; }, 120);
  return d;
}

function makeItem(el: Element, hideFn: () => void, play: (delay: number) => gsap.core.Animation, stagger = false): Item {
  let anim: gsap.core.Animation | null = null;
  const it: Item = {
    el,
    hidden: false,
    hide() {
      if (it.hidden) return;
      anim?.kill(); anim = null;
      hideFn();
      it.hidden = true;
    },
    show() {
      if (!it.hidden) return;
      it.hidden = false;
      anim = play(stagger ? nextStagger() : 0);
    },
  };
  items.push(it);
  // No hiding here: setup only reads layout. The final sync() hides everything off screen in
  // one batch, so the browser never has to recalculate layout once per element.
  ScrollTrigger.create({
    trigger: el, start: START, end: END,
    onEnter: it.show, onEnterBack: it.show,
    onLeave: it.hide, onLeaveBack: it.hide,
  });
  return it;
}

/**
 * After every refresh, make each element's state match where it really is now.
 * Elements in the reveal zone are shown at once. Off-screen ones are hidden nearest-first in
 * ~30 ms slices: hiding means GSAP style reads and writes per element, and done in one go on
 * load that formed a single long task. If the page scrolls between slices, the positions are
 * stale, so the pass restarts; a newer sync() cancels an older one.
 */
let syncRun = 0;
async function sync() {
  const run = ++syncRun;
  const startY = scrollY;
  const vh = innerHeight;
  const rects = items.map((it) => (it.el as HTMLElement).offsetParent === null && !(it.el instanceof SVGElement) ? null : it.el.getBoundingClientRect());
  const toHide: { it: Item; d: number }[] = [];
  items.forEach((it, i) => {
    const r = rects[i];
    if (!r) return; // display:none (e.g. filtered out): leave it until it is shown
    if (inZone(r)) it.show();
    else if (!it.hidden) toHide.push({ it, d: r.top >= vh ? r.top - vh : -r.bottom });
  });
  toHide.sort((a, b) => a.d - b.d);
  let t0 = performance.now();
  for (const { it } of toHide) {
    it.hide();
    if (performance.now() - t0 > 30) {
      await yieldTask();
      if (run !== syncRun) return;
      if (scrollY !== startY) { sync(); return; }
      t0 = performance.now();
    }
  }
}

/** Refresh trigger positions once the final layout is known (photo, fonts, translated text). */
let refreshTimer = 0;
function scheduleRefresh() {
  clearTimeout(refreshTimer);
  refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 120);
}
function watchLayout() {
  ScrollTrigger.addEventListener('refresh', sync);
  if (document.readyState !== 'complete') addEventListener('load', scheduleRefresh, { once: true });
  if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(scheduleRefresh);
  const photo = document.querySelector<HTMLImageElement>('.photo img');
  if (photo && !photo.complete) photo.addEventListener('load', scheduleRefresh, { once: true });
  addEventListener('pageshow', (e) => { if ((e as PageTransitionEvent).persisted) scheduleRefresh(); });
  addEventListener('layoutchange', scheduleRefresh);
  // Any change in page height (filters, late fonts, images) moves the triggers below it.
  let lastH = document.documentElement.scrollHeight;
  new ResizeObserver(() => {
    const h = document.documentElement.scrollHeight;
    if (Math.abs(h - lastH) > 1) { lastH = h; scheduleRefresh(); }
  }).observe(document.body);
}

export async function initAnimations() {

  /* Section headings: white part first, highlighted part 0.15s later. */
  document.querySelectorAll<HTMLElement>('[data-sh]').forEach((h) => {
    const main = h.querySelector<HTMLElement>('.sh-main');
    const rest = Array.from(h.querySelectorAll<HTMLElement>('.sh-accent'));
    const parts = [main, ...rest].filter(Boolean) as HTMLElement[];
    makeItem(h,
      () => { gsap.set(parts, { clearProps: clear }); gsap.set(parts, { opacity: 0, y: 24, filter: 'blur(6px)' }); },
      (delay) => gsap.timeline({ delay })
        .to(main, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.75, ease: EASE, onStart: () => main && begin(main), clearProps: clear })
        .to(rest, { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.75, ease: EASE, onStart: () => rest.forEach(begin), clearProps: clear }, 0.15));
  });

  await yieldTask();
  /* Single big cards (about, architecture, contact). */
  document.querySelectorAll<HTMLElement>('[data-card]').forEach((card) => {
    if (card.closest('[data-stagger]') || card.closest('[data-timeline]')) return;
    makeItem(card, () => hideCard(card), (d) => reveal(card, d));
  });

  /* Grids (projects, skills, certifications, languages). */
  for (const grid of document.querySelectorAll<HTMLElement>('[data-stagger]')) {
    await yieldTask();
    const kids = Array.from(grid.children) as HTMLElement[];
    kids.forEach((el) => makeItem(el, () => hideCard(el), (d) => reveal(el, d), true));
  }

  await yieldTask();
  /* Language bars grow in once their card has landed (and again on every replay). */
  document.querySelectorAll<SVGRectElement>('[data-bar]').forEach((bar) => {
    const w = bar.getAttribute('width');
    makeItem(bar,
      () => gsap.set(bar, { attr: { width: 0 } }),
      (d) => gsap.to(bar, { attr: { width: w }, duration: 1.1, delay: 0.4 + d, ease: 'power2.out' }));
  });

  await yieldTask();
  /* Timeline: line fills while scrolling; cards slide in from their own side; dots glow on arrival. */
  const tl = document.querySelector<HTMLElement>('[data-timeline]');
  if (tl) {
    const fill = tl.querySelector<HTMLElement>('[data-tl-fill]');
    if (fill) {
      gsap.fromTo(fill, { scaleY: 0 }, {
        scaleY: 1, ease: 'none',
        scrollTrigger: { trigger: tl, start: 'top 70%', end: 'bottom 55%', scrub: 0.4 },
      });
    }
    const mobile = window.matchMedia('(max-width: 820px)').matches;
    tl.querySelectorAll<HTMLElement>('.tl-item').forEach((item) => {
      const card = item.querySelector<HTMLElement>('[data-slide]');
      const side = item.querySelector<HTMLElement>('.tl-side');
      const dot = item.querySelector<HTMLElement>('[data-tl-dot]');
      if (!card) return;
      // On phones the line sits on the left, so cards rise instead of sliding sideways.
      const from: gsap.TweenVars = mobile
        ? { opacity: 0, filter: 'blur(8px)', y: 50 }
        : { opacity: 0, filter: 'blur(8px)', x: card.dataset.slide === 'left' ? -80 : 80 };
      makeItem(card,
        () => {
          hideCard(card, from);
          if (side) { gsap.set(side, { clearProps: clear }); gsap.set(side, { opacity: 0, y: 16 }); }
          if (dot) { dot.classList.remove('is-lit'); gsap.set(dot, { clearProps: 'transform' }); }
        },
        (d) => reveal(card, d, (t) => {
          if (side) t.to(side, { opacity: 1, y: 0, duration: 0.6, ease: EASE, clearProps: clear }, 0.2);
          if (dot) {
            t.fromTo(dot,
              { scale: 0.6 },
              { scale: 1, duration: 0.6, ease: 'back.out(3)', clearProps: 'transform' }, 0.55);
            t.add(() => dot.classList.add('is-lit'), 0.55);
          }
        }));
    });
  }

  watchLayout();
  sync();
}
