const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};

interface ChapterRefs {
  root: HTMLElement;
  scene: HTMLElement;
  mid: HTMLElement | null;
  near: HTMLElement | null;
  beat: HTMLElement;
  coverTitle?: HTMLElement | null;
}

export function initParallaxStage() {
  const track = document.querySelector<HTMLElement>('.scroll-track');
  const stage = document.querySelector<HTMLElement>('.stage-viewport');
  const loader = document.getElementById('stage-loader');
  const nav = document.querySelector<HTMLElement>('.corner-nav');
  if (!track || !stage) return;

  const params = new URLSearchParams(location.search);
  const isScreenshot = params.get('screenshot') === '1';
  const paramP = params.has('p') ? clamp01(Number(params.get('p')) || 0) : null;
  const reducedMotion =
    params.get('reducedMotion') === '1' ||
    matchMedia('(prefers-reduced-motion: reduce)').matches;

  const chapters: ChapterRefs[] = [1, 2, 3, 4, 5].map((n) => {
    const root = stage.querySelector<HTMLElement>(`[data-chapter="${n}"]`)!;
    return {
      root,
      scene: root.querySelector<HTMLElement>('.z-scene')!,
      mid: root.querySelector<HTMLElement>('.z-mid'),
      near: root.querySelector<HTMLElement>('.z-near'),
      beat: document.querySelector<HTMLElement>(`[data-beat="${n}"]`)!,
      coverTitle: n === 1 ? root.querySelector<HTMLElement>('.cover-title') : null,
    };
  });

  const wipeFoliageLeft = stage.querySelector<HTMLElement>('[data-wipe="foliage-left"]')!;
  const wipeFoliageRight = stage.querySelector<HTMLElement>('[data-wipe="foliage-right"]')!;
  const wipeTrunk = stage.querySelector<HTMLElement>('[data-wipe="trunk"]')!;

  let ptrX = 0;
  let ptrY = 0;
  let targetPtrX = 0;
  let targetPtrY = 0;
  const finePointer = matchMedia('(pointer: fine)').matches && !reducedMotion && !isScreenshot;

  if (finePointer) {
    window.addEventListener(
      'pointermove',
      (e) => {
        targetPtrX = (e.clientX / (window.innerWidth || 1) - 0.5) * 2;
        targetPtrY = (e.clientY / (window.innerHeight || 1) - 0.5) * 2;
      },
      { passive: true }
    );
  }

  function setChapterVisible(ch: ChapterRefs, visible: boolean, clipPath = 'none', incoming = false) {
    ch.root.classList.toggle('is-active', visible);
    ch.root.classList.toggle('is-incoming', visible && incoming);
    ch.root.style.visibility = visible ? 'visible' : 'hidden';
    ch.root.style.clipPath = clipPath;
    if (!visible) {
      ch.scene.style.willChange = 'auto';
      if (ch.mid) ch.mid.style.willChange = 'auto';
      if (ch.near) {
        ch.near.style.willChange = 'auto';
        ch.near.style.filter = 'none';
      }
    }
  }

  function setBeatOpacity(ch: ChapterRefs, opacity: number, shiftY = 0) {
    const visible = opacity > 0.02;
    ch.beat.classList.toggle('is-visible', visible);
    ch.beat.style.opacity = visible ? String(Number(opacity.toFixed(3))) : '0';
    if (ch.beat.classList.contains('beat-center')) {
      ch.beat.style.transform = `translate3d(-50%, ${shiftY.toFixed(1)}px, 0)`;
    } else if (ch.beat.classList.contains('beat-left') && window.innerWidth >= 736) {
      ch.beat.style.transform = `translate3d(0, calc(-50% + ${shiftY.toFixed(1)}px), 0)`;
    } else {
      ch.beat.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0)`;
    }
  }

  function applyDepth(
    ch: ChapterRefs,
    localP: number,
    index: number
  ) {
    const t = reducedMotion ? 0.5 : clamp01(localP);
    const px = reducedMotion ? 0 : ptrX;
    const py = reducedMotion ? 0 : ptrY;

    // Scene pan within 1.08 stage overscan + gentle push
    const sceneScale = lerp(1.06, 1.13, t);
    const sceneX = (index % 2 === 0 ? 1 : -1) * lerp(-1.2, 1.2, t) + px * 0.35;
    const sceneY = lerp(-1.4, 1.4, t) + py * 0.25;
    ch.scene.style.transform = `translate3d(${sceneX.toFixed(2)}%, ${sceneY.toFixed(2)}%, 0) scale(${sceneScale.toFixed(3)})`;

    // Mid-plane subject drifts faster with asymmetric edge clamping so cut seams stay offscreen
    if (ch.mid) {
      const midScale = lerp(1.02, 1.08, t);
      let midX = -px * 0.85;
      let midY = lerp(2.2, -2.8, t) - py * 0.6;
      if (index === 0 || index === 2) {
        // Right-bottom anchored: allow outward right/bottom tuck, prevent inward left gap
        midX = Math.max(-0.5, midX + lerp(1.5, -0.5, t));
        midY = Math.max(-1.0, midY);
      } else if (index === 1) {
        // Monkey anchored at bottom-right
        midX = Math.max(-1.2, midX + lerp(1.2, -0.6, t));
        midY = Math.max(-2.0, midY);
      } else if (index === 3) {
        // Cauldron anchored at bottom-left
        midX = Math.min(0.6, midX + lerp(-1.5, 0.5, t));
        midY = Math.max(-1.5, midY);
      } else {
        // Horizon ridge anchored across bottom
        midY = Math.max(-0.8, midY);
      }
      ch.mid.style.transform = `translate3d(${midX.toFixed(2)}%, ${midY.toFixed(2)}%, 0) scale(${midScale.toFixed(3)})`;
    }

    // Near-lens frame drifts fastest (2.5x) with opposing fine-pointer parallax + subtle optical defocus
    if (ch.near) {
      const nearScale = lerp(1.0, 1.12, t);
      const nearX = -px * 1.45;
      const nearY = lerp(3.4, -4.2, t) - py * 1.1;
      ch.near.style.transform = `translate3d(${nearX.toFixed(2)}%, ${nearY.toFixed(2)}%, 0) scale(${nearScale.toFixed(3)})`;
      if (!reducedMotion && index === 0 && t > 0.65) {
        const blurPx = (t - 0.65) * 8;
        ch.near.style.filter = blurPx >= 0.15 ? `blur(${blurPx.toFixed(2)}px)` : 'none';
      } else {
        ch.near.style.filter = 'none';
      }
    }

    // Z-sandwiched cover title inside Ch1: glides at mid-depth speed behind s1-mid boulders
    if (ch.coverTitle) {
      const titleY = reducedMotion ? 0 : lerp(0, -14, t) - py * 0.45;
      const titleOp = reducedMotion ? 1 : clamp01(1 - Math.max(0, (t - 0.52) / 0.42));
      ch.coverTitle.style.transform = `translate3d(calc(-50% + ${(-px * 0.45).toFixed(2)}%), ${titleY.toFixed(2)}%, 0)`;
      ch.coverTitle.style.opacity = String(Number(titleOp.toFixed(3)));
    }
  }

  function hideWipes() {
    wipeFoliageLeft.style.visibility = 'hidden';
    wipeFoliageRight.style.visibility = 'hidden';
    wipeTrunk.style.visibility = 'hidden';
  }

  function renderReducedMotion(p: number) {
    hideWipes();
    let activeIdx = 0;
    if (p >= 0.83) activeIdx = 4;
    else if (p >= 0.61) activeIdx = 3;
    else if (p >= 0.39) activeIdx = 2;
    else if (p >= 0.17) activeIdx = 1;

    chapters.forEach((ch, idx) => {
      const active = idx === activeIdx;
      setChapterVisible(ch, active);
      applyDepth(ch, 0.5, idx);
      setBeatOpacity(ch, active ? 1 : 0, 0);
    });

    if (nav) {
      const showNav = p >= 0.03;
      nav.classList.toggle('is-shown', showNav);
      if (showNav) nav.removeAttribute('inert');
      else nav.setAttribute('inert', '');
    }
  }

  function render(p: number) {
    if (reducedMotion) {
      renderReducedMotion(p);
      return;
    }

    hideWipes();
    chapters.forEach((ch) => {
      setChapterVisible(ch, false);
      setBeatOpacity(ch, 0, 0);
    });

    if (nav) {
      const showNav = p >= 0.03;
      nav.classList.toggle('is-shown', showNav);
      if (showNav) nav.removeAttribute('inert');
      else nav.setAttribute('inert', '');
    }

    // Chapter windows & one-way transitions:
    // Ch1: 0.00..0.14 | W1->2: 0.14..0.21 | Ch2: 0.21..0.36 | W2->3: 0.36..0.43
    // Ch3: 0.43..0.58 | W3->4: 0.58..0.65 | Ch4: 0.65..0.80 | W4->5: 0.80..0.87 | Ch5: 0.87..1.00
    if (p < 0.14) {
      const local = p / 0.14;
      setChapterVisible(chapters[0], true);
      applyDepth(chapters[0], local, 0);
      setBeatOpacity(chapters[0], 1, lerp(0, -14, local));
    } else if (p < 0.21) {
      // Symmetrical parting foliage curtains closing past center & opening to Ch2
      const u = (p - 0.14) / 0.07;
      const showCh1 = u < 0.5;
      setChapterVisible(chapters[0], showCh1);
      setChapterVisible(chapters[1], !showCh1);
      if (showCh1) {
        applyDepth(chapters[0], 1, 0);
        setBeatOpacity(chapters[0], clamp01(1 - u * 4), -16);
      } else {
        applyDepth(chapters[1], 0, 1);
        setBeatOpacity(chapters[1], clamp01((u - 0.65) / 0.35), 0);
      }

      const closeT = u <= 0.45 ? smoothstep(u / 0.45) : u >= 0.55 ? 1 - smoothstep((u - 0.55) / 0.45) : 1;
      const leftX = lerp(-58, 0, closeT);
      const rightX = lerp(58, 0, closeT);
      wipeFoliageLeft.style.visibility = 'visible';
      wipeFoliageRight.style.visibility = 'visible';
      wipeFoliageLeft.style.transform = `translate3d(${leftX.toFixed(2)}%, 0, 0)`;
      wipeFoliageRight.style.transform = `translate3d(${rightX.toFixed(2)}%, 0, 0)`;
    } else if (p < 0.36) {
      const local = (p - 0.21) / 0.15;
      setChapterVisible(chapters[1], true);
      applyDepth(chapters[1], local, 1);
      const fadeIn = clamp01(local / 0.2);
      const fadeOut = clamp01((1 - local) / 0.15);
      setBeatOpacity(chapters[1], Math.min(fadeIn, fadeOut), lerp(10, -10, local));
    } else if (p < 0.43) {
      // Lateral mossy trunk wipe right -> left, clipping Ch3 strictly behind opaque trunk spine
      const u = (p - 0.36) / 0.07;
      const trunkX = lerp(68, -68, u);
      const centerPct = 50 + trunkX;
      setChapterVisible(chapters[1], true);
      applyDepth(chapters[1], 1, 1);
      setBeatOpacity(chapters[1], clamp01(1 - u * 3), -12);

      if (u > 0.005) {
        const clipLeft = Math.max(0, Math.min(100, centerPct));
        setChapterVisible(chapters[2], true, `inset(0 0 0 ${clipLeft.toFixed(2)}%)`, true);
        applyDepth(chapters[2], 0, 2);
        setBeatOpacity(chapters[2], u > 0.68 ? clamp01((u - 0.68) / 0.32) : 0, 10);
      }
      wipeTrunk.style.visibility = 'visible';
      wipeTrunk.style.transform = `translate3d(${trunkX.toFixed(2)}%, 0, 0)`;
    } else if (p < 0.58) {
      const local = (p - 0.43) / 0.15;
      setChapterVisible(chapters[2], true);
      applyDepth(chapters[2], local, 2);
      const fadeIn = clamp01(local / 0.2);
      const fadeOut = clamp01((1 - local) / 0.15);
      setBeatOpacity(chapters[2], Math.min(fadeIn, fadeOut), lerp(10, -10, local));
    } else if (p < 0.65) {
      // Symmetrical parting foliage curtains Ch3 -> Ch4
      const u = (p - 0.58) / 0.07;
      const showCh3 = u < 0.5;
      setChapterVisible(chapters[2], showCh3);
      setChapterVisible(chapters[3], !showCh3);
      if (showCh3) {
        applyDepth(chapters[2], 1, 2);
        setBeatOpacity(chapters[2], clamp01(1 - u * 4), -12);
      } else {
        applyDepth(chapters[3], 0, 3);
        setBeatOpacity(chapters[3], clamp01((u - 0.65) / 0.35), 0);
      }

      const closeT = u <= 0.45 ? smoothstep(u / 0.45) : u >= 0.55 ? 1 - smoothstep((u - 0.55) / 0.45) : 1;
      const leftX = lerp(-58, 0, closeT);
      const rightX = lerp(58, 0, closeT);
      wipeFoliageLeft.style.visibility = 'visible';
      wipeFoliageRight.style.visibility = 'visible';
      wipeFoliageLeft.style.transform = `translate3d(${leftX.toFixed(2)}%, 0, 0)`;
      wipeFoliageRight.style.transform = `translate3d(${rightX.toFixed(2)}%, 0, 0)`;
    } else if (p < 0.80) {
      const local = (p - 0.65) / 0.15;
      setChapterVisible(chapters[3], true);
      applyDepth(chapters[3], local, 3);
      const fadeIn = clamp01(local / 0.2);
      const fadeOut = clamp01((1 - local) / 0.15);
      setBeatOpacity(chapters[3], Math.min(fadeIn, fadeOut), lerp(10, -10, local));
    } else if (p < 0.87) {
      // Lateral mossy trunk wipe left -> right, clipping Ch5 strictly behind opaque trunk spine
      const u = (p - 0.80) / 0.07;
      const trunkX = lerp(-68, 68, u);
      const centerPct = 50 + trunkX;
      setChapterVisible(chapters[3], true);
      applyDepth(chapters[3], 1, 3);
      setBeatOpacity(chapters[3], clamp01(1 - u * 3), -12);

      if (u > 0.005) {
        const clipRight = Math.max(0, Math.min(100, 100 - centerPct));
        setChapterVisible(chapters[4], true, `inset(0 ${clipRight.toFixed(2)}% 0 0)`, true);
        applyDepth(chapters[4], 0, 4);
        setBeatOpacity(chapters[4], u > 0.68 ? clamp01((u - 0.68) / 0.32) : 0, 10);
      }
      wipeTrunk.style.visibility = 'visible';
      wipeTrunk.style.transform = `translate3d(${trunkX.toFixed(2)}%, 0, 0)`;
    } else {
      const local = (p - 0.87) / 0.13;
      setChapterVisible(chapters[4], true);
      applyDepth(chapters[4], local, 4);
      const fadeIn = clamp01(local / 0.22);
      setBeatOpacity(chapters[4], fadeIn, lerp(8, 0, clamp01(local / 0.4)));
    }
  }

  function currentScrollP(): number {
    if (paramP !== null) return paramP;
    const maxScroll = track!.offsetHeight - window.innerHeight;
    return maxScroll > 0 ? clamp01(window.scrollY / maxScroll) : 0;
  }

  // Initial render
  const initialP = currentScrollP();
  if (paramP !== null && !isScreenshot) {
    const maxScroll = track.offsetHeight - window.innerHeight;
    if (maxScroll > 0) window.scrollTo(0, paramP * maxScroll);
  }
  render(initialP);

  // QA screenshot deterministic readiness hook
  if (isScreenshot) {
    if (loader) loader.style.display = 'none';
    const visibleImgs = [...stage.querySelectorAll<HTMLImageElement>('img')].filter((img) => {
      const parentCh = img.closest<HTMLElement>('.chapter');
      const isWipe = img.classList.contains('wipe-layer');
      if (parentCh) return parentCh.style.visibility === 'visible';
      if (isWipe) return img.style.visibility === 'visible';
      return true;
    });
    Promise.all([
      document.fonts.ready,
      ...visibleImgs.map((img) =>
        img.complete && img.naturalWidth > 0
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              img.addEventListener('load', () => resolve(), { once: true });
              img.addEventListener('error', () => resolve(), { once: true });
              setTimeout(resolve, 6000);
            })
      ),
    ]).then(() => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          document.body.id = 'screenshot-ready';
        });
      });
    });
  } else {
    // Live mode: gate loader strictly on Beat-0 visible images + timeout fallback
    const beat0Imgs = [...chapters[0].root.querySelectorAll<HTMLImageElement>('img')];
    Promise.all(
      beat0Imgs.map((img) =>
        img.complete && img.naturalWidth > 0
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              img.addEventListener('load', () => resolve(), { once: true });
              img.addEventListener('error', () => resolve(), { once: true });
              setTimeout(resolve, 4000);
            })
      )
    ).then(() => {
      loader?.classList.add('is-ready');
      setTimeout(() => loader?.remove(), 350);
      // Warm-decode Ch2-Ch5 & wipe WebPs asynchronously after Beat 0 boots
      stage.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
        if (!beat0Imgs.includes(img)) img.decode().catch(() => {});
      });
    });
  }

  // Smooth interactive loop when scrolling or moving pointer
  let rafId = 0;
  const tick = () => {
    rafId = 0;
    ptrX += (targetPtrX - ptrX) * 0.14;
    ptrY += (targetPtrY - ptrY) * 0.14;
    render(currentScrollP());
    if (
      finePointer &&
      (Math.abs(targetPtrX - ptrX) > 0.002 || Math.abs(targetPtrY - ptrY) > 0.002)
    ) {
      rafId = requestAnimationFrame(tick);
    }
  };

  const requestTick = () => {
    if (!rafId) rafId = requestAnimationFrame(tick);
  };

  if (!isScreenshot) {
    window.addEventListener('scroll', requestTick, { passive: true });
    window.addEventListener('resize', requestTick, { passive: true });
    if (finePointer) window.addEventListener('pointermove', requestTick, { passive: true });
  }

  // Top-left wordmark smooth return to top
  document.querySelectorAll<HTMLAnchorElement>('[data-scroll-top]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    });
  });

  // Wire <dialog> triggers & Safari closedby="any" click-outside fallback
  document.querySelectorAll<HTMLElement>('[data-open-dialog]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-open-dialog');
      const dialog = id ? document.getElementById(id) : null;
      if (!(dialog instanceof HTMLDialogElement)) return;
      const iframe = dialog.querySelector<HTMLIFrameElement>('iframe[data-src]');
      if (iframe && !iframe.src) iframe.src = iframe.dataset.src || '';
      dialog.showModal();
    });
  });

  document.querySelectorAll<HTMLDialogElement>('dialog.site-dialog').forEach((dialog) => {
    dialog.querySelector<HTMLElement>('[data-close-dialog]')?.addEventListener('click', () => {
      dialog.close();
    });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('click', (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width;
        if (!inside) dialog.close();
      });
    }
  });
}
