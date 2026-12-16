const clamp = (value: number) => Math.max(0, Math.min(1, value));

const boundaries = [0.175, 0.395, 0.615, 0.835];
const stops = [0, 0.285, 0.505, 0.725, 1];
const radius = 0.058;

export function initParallaxStage(stage: HTMLElement, signal: AbortSignal) {
  const chapters = [...stage.querySelectorAll<HTMLElement>('.chapter')].map((root, i) => ({
    root,
    picture: root.querySelector('img')!,
    start: i === 0 ? 0 : boundaries[i - 1] - radius,
    end: i === boundaries.length ? 1 : boundaries[i] + radius,
  }));
  const number = stage.querySelector<HTMLElement>('[data-number]')!;
  const markers = [...stage.querySelectorAll<HTMLAnchorElement>('.progress a')];
  const fills = markers.map(marker => marker.querySelector('span')!);
  const next = stage.querySelector<HTMLAnchorElement>('.continue')!;
  const params = new URLSearchParams(location.search);
  const screenshot = params.get('screenshot') === '1';
  const position = params.has('p') ? clamp(Number(params.get('p')) || 0) : null;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = () => motion.matches || params.get('reducedMotion') === '1';
  let active = -1;
  let instant = true;
  let navigating = false;
  // A small buffer on either side keeps an inertial scroll from toggling twice.
  const deadband = .004;
  let previousP = -1;
  let x = 0, y = 0, targetX = 0, targetY = 0;
  let frame = 0, lastTime = 0;
  let distance = 1;

  function select(index: number) {
    if (index === active) return;
    const animate = !instant && Math.abs(active - index) === 1 && !reduced() && !screenshot;
    stage.toggleAttribute('data-animate', animate);
    active = index;
    const last = index === chapters.length - 1;
    number.textContent = String(index + 1).padStart(2, '0');
    markers.forEach((marker, i) => {
      chapters[i].root.inert = i !== index;
      chapters[i].root.toggleAttribute('data-ahead', i > index);
      if (i === index) marker.setAttribute('aria-current', 'step');
      else marker.removeAttribute('aria-current');
    });
    // Keep the fragment relative so the in-page click handler can find it.
    next.setAttribute('href', '#' + chapters[last ? 0 : index + 1].root.id);
    next.querySelector('span')!.textContent =
      (last ? next.dataset.top : index ? next.dataset.next : next.dataset.explore)!;
    next.classList.toggle('back', last);
    stage.dispatchEvent(new CustomEvent('chapterchange', { detail: chapters[index].root.id }));
  }

  function render(p: number) {
    const still = reduced();
    const changed = p !== previousP;
    previousP = p;
    const margin = instant || still ? 0 : deadband;
    const index = boundaries.filter((point, i) =>
      p >= point + (i < active ? -margin : margin)
    ).length;
    select(index);
    instant = false;

    chapters.forEach(({picture, start, end}, i) => {
      if (p < start || p > end) return;
      if (still) {
        picture.style.transform = 'none';
        return;
      }

      // Pan within the original photograph, never move a cut-out independently.
      const depth = clamp((p - start) / (end - start)) - .5;
      const dx = depth * (i % 2 ? -1 : 1) + x * .45;
      const dy = -depth * 3 + y * .35;
      picture.style.transform = `translate3d(${dx}%,${dy}%,0) scale(${1.08 + depth * .055})`;
    });

    if (!changed) return;
    fills.forEach((fill, i) => {
      const start = boundaries[i - 1] ?? 0;
      const end = boundaries[i] ?? 1;
      const progress = still ? Number(i <= index) : clamp((p - start) / (end - start));
      fill.style.transform = `scaleX(${progress})`;
    });
  }

  function tick(now: number) {
    frame = 0;
    const blend = 1 - Math.exp(-Math.min(now - lastTime, 32) / 90);
    lastTime = now;
    x += (targetX - x) * blend;
    y += (targetY - y) * blend;
    render(screenshot && position !== null ? position : clamp(scrollY / distance));
    if (Math.abs(targetX - x) + Math.abs(targetY - y) > .001) schedule();
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(tick);
  }
  function resetPointer() {
    previousP = -1;
    if (reduced()) stage.removeAttribute('data-animate');
    targetX = targetY = 0;
    schedule();
  }
  function measure() {
    distance = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  }
  function goTo(hash: string, animate = false) {
    const index = chapters.findIndex(({root}) => '#' + root.id === hash);
    if (index < 0) return;
    instant = !animate || reduced() || screenshot;
    navigating = !instant;
    schedule();
    // "auto" follows the root scroll-behavior. Direct entry stays immediate.
    window.scrollTo({top: stops[index] * distance, behavior: instant ? 'instant' : 'auto'});
  }

  if (screenshot) stage.dataset.capture = '';
  stage.dataset.ready = '';
  measure();
  if (position !== null) window.scrollTo({top: position * distance, behavior: 'instant'});
  else if (location.hash) goTo(location.hash);
  tick(performance.now());

  const decoded = Promise.allSettled(chapters.map(({picture}) => picture.decode()));
  if (screenshot) {
    Promise.all([document.fonts.ready, decoded])
      .then(() => requestAnimationFrame(() => { document.body.id = 'screenshot-ready'; }));
    return;
  }
  window.addEventListener('scroll', schedule, { passive: true, signal });
  window.addEventListener('scrollend', () => { navigating = false; }, { signal });
  function interruptNavigation() {
    if (!navigating) return;
    navigating = false;
    window.scrollTo({ top: scrollY, behavior: 'instant' });
  }
  for (const event of ['wheel', 'touchstart', 'keydown']) {
    window.addEventListener(event, interruptNavigation, { passive: true, signal });
  }
  window.addEventListener('resize', () => { measure(); schedule(); }, { signal });
  window.addEventListener('hashchange', () => goTo(location.hash), { signal });
  motion.addEventListener('change', resetPointer, { signal });
  document.addEventListener('pointerleave', resetPointer, { signal });
  window.addEventListener('pointermove', event => {
    if (reduced() || !pointer.matches || event.pointerType === 'touch') return;
    targetX = 2 * event.clientX / innerWidth - 1;
    targetY = 2 * event.clientY / innerHeight - 1;
    schedule();
  }, { passive: true, signal });
  signal.addEventListener('abort', () => cancelAnimationFrame(frame));
  stage.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const destination = chapters.findIndex(({root}) => '#' + root.id === link.hash);
      const adjacentClick = event.detail > 0 && Math.abs(destination - active) === 1;
      goTo(link.hash, link === next || adjacentClick);
    }, { signal });
  });
}
