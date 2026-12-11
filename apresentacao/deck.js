/* ============================================================================
   JC BOTELHO — EXECUTIVE SLIDE DECK ENGINE
   Handles continuous motion state, keyboard/wheel/touch navigation,
   URL hash sync, accessible overview modal, and subtle pointer parallax.
   ============================================================================ */

(() => {
  'use strict';

  const slides = Array.from(document.querySelectorAll('.slide'));
  const totalSlides = slides.length;
  if (!totalSlides) return;

  const root = document.documentElement;
  const body = document.body;

  // Controls & HUD elements
  const prevBtn = document.getElementById('prevSlideBtn');
  const nextBtn = document.getElementById('nextSlideBtn');
  const startDeckBtn = document.getElementById('startDeckBtn');
  const restartDeckBtn = document.getElementById('restartDeckBtn');
  const brandHomeBtn = document.getElementById('brandHomeBtn');
  const progressBar = document.getElementById('progressBar');
  const hudChapterIndex = document.getElementById('hudChapterIndex');
  const hudChapterSep = document.getElementById('hudChapterSep');
  const hudChapterName = document.getElementById('hudChapterName');
  const mobileCounter = document.getElementById('mobileCounter');
  const timerBtn = document.getElementById('presentationTimer');
  const timerValueEl = document.getElementById('timerValue');
  const announcer = document.getElementById('slideAnnouncer');
  const chapterBtns = Array.from(document.querySelectorAll('.chapter-btn'));

  // Overview modal & fullscreen
  const overviewBtn = document.getElementById('overviewBtn');
  const overviewModal = document.getElementById('overviewModal');
  const overviewBackdrop = document.getElementById('overviewBackdrop');
  const overviewCloseBtn = document.getElementById('overviewCloseBtn');
  const overviewCards = Array.from(document.querySelectorAll('[data-overview-goto]'));
  const fullscreenBtn = document.getElementById('fullscreenBtn');
  const gradientField = document.querySelector('.gradient-field');

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const slugToIndex = new Map(slides.map((slide, idx) => [slide.dataset.slug, idx]));
  const codeToIndex = new Map(
    slides
      .filter((slide) => slide.dataset.code)
      .map((slide, idx) => [slide.dataset.code.toLowerCase(), idx])
  );

  let currentIndex = 0;
  let lastWheelTime = 0;
  let wheelLockMs = 760;
  let lastFocusedBeforeModal = null;

  // Presentation elapsed timer state (starts when leaving Slide 0 -> Slide 1+)
  let timerStarted = false;
  let timerRunning = false;
  let timerAccumulatedMs = 0;
  let timerStartedAt = 0;
  let timerIntervalId = null;

  const pad2 = (n) => String(n).padStart(2, '0');

  function formatElapsed(ms) {
    const totalSeconds = Math.floor(Math.max(0, ms) / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) {
      return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`;
    }
    return `${pad2(minutes)}:${pad2(seconds)}`;
  }

  function renderTimer() {
    if (!timerBtn || !timerValueEl) return;
    const elapsedMs = timerRunning
      ? timerAccumulatedMs + (Date.now() - timerStartedAt)
      : timerAccumulatedMs;
    const formatted = formatElapsed(elapsedMs);
    if (timerValueEl.textContent !== formatted) {
      timerValueEl.textContent = formatted;
      const stateText = timerRunning ? 'em andamento' : 'pausado';
      timerBtn.setAttribute(
        'aria-label',
        `Tempo decorrido da apresentação: ${formatted} (${stateText}). Clique para pausar ou retomar.`
      );
    }
  }

  function startTimer() {
    if (!timerBtn || !timerValueEl) return;
    if (timerIntervalId) {
      clearInterval(timerIntervalId);
      timerIntervalId = null;
    }
    timerStarted = true;
    timerRunning = true;
    timerStartedAt = Date.now();
    timerBtn.classList.remove('is-hidden', 'is-paused');
    timerBtn.tabIndex = 0;
    timerBtn.setAttribute('aria-hidden', 'false');
    renderTimer();
    timerIntervalId = setInterval(renderTimer, 250);
  }

  function toggleTimerPause() {
    if (!timerBtn || !timerStarted) return;
    if (timerRunning) {
      timerAccumulatedMs += Date.now() - timerStartedAt;
      timerRunning = false;
      if (timerIntervalId) {
        clearInterval(timerIntervalId);
        timerIntervalId = null;
      }
      timerBtn.classList.add('is-paused');
      const formatted = formatElapsed(timerAccumulatedMs);
      timerBtn.setAttribute(
        'aria-label',
        `Tempo decorrido da apresentação: ${formatted} (pausado). Clique para retomar.`
      );
    } else {
      timerRunning = true;
      timerStartedAt = Date.now();
      timerBtn.classList.remove('is-paused');
      renderTimer();
      timerIntervalId = setInterval(renderTimer, 250);
    }
  }

  function resetTimer({ hide = false } = {}) {
    if (!timerBtn || !timerValueEl) return;
    if (timerIntervalId) {
      clearInterval(timerIntervalId);
      timerIntervalId = null;
    }
    timerAccumulatedMs = 0;
    timerStartedAt = 0;
    timerRunning = false;
    timerValueEl.textContent = '00:00';

    if (hide) {
      timerStarted = false;
      timerBtn.classList.add('is-hidden');
      timerBtn.classList.remove('is-paused');
      timerBtn.tabIndex = -1;
      timerBtn.setAttribute('aria-hidden', 'true');
      timerBtn.setAttribute(
        'aria-label',
        'Tempo decorrido da apresentação: 00:00. Clique para pausar ou retomar.'
      );
    } else {
      startTimer();
    }
  }

  /**
   * Resolves initial slide index from URL hash (e.g., #quem-sou-eu, #3.1, or #3)
   */
  function getInitialSlideFromHash() {
    const rawHash = window.location.hash.replace(/^#/, '').trim().toLowerCase();
    if (!rawHash) return 0;

    if (slugToIndex.has(rawHash)) {
      return slugToIndex.get(rawHash);
    }

    // Match explicit hierarchical codes like #3.1, #3.2, #3.3 before parseInt
    if (rawHash.includes('.') && codeToIndex.has(rawHash)) {
      return codeToIndex.get(rawHash);
    }

    if (/^\d+$/.test(rawHash)) {
      const numeric = Number.parseInt(rawHash, 10);
      if (numeric >= 1 && numeric <= totalSlides) {
        return numeric - 1;
      }
    }

    return 0;
  }

  /**
   * Navigates cleanly to target slide index with directional choreography
   */
  function goToSlide(targetIndex, { updateHash = true, announce = true } = {}) {
    const prevIndex = currentIndex;
    const clamped = Math.max(0, Math.min(totalSlides - 1, targetIndex));
    const direction = clamped >= prevIndex ? 'next' : 'prev';

    const prevSlide = slides[prevIndex];
    const nextSlideEl = slides[clamped];
    const isMorphPair =
      prevIndex !== clamped &&
      prevSlide &&
      nextSlideEl &&
      Boolean(prevSlide.dataset.morphGroup) &&
      prevSlide.dataset.morphGroup === nextSlideEl.dataset.morphGroup;

    currentIndex = clamped;

    // Update global continuity tokens for GPU-accelerated ambient stage & SVG ribbon
    body.dataset.transition = isMorphPair ? 'morph' : 'slide';
    body.dataset.direction = direction;
    body.dataset.slide = String(currentIndex);
    root.style.setProperty('--slide-index', String(currentIndex));
    root.style.setProperty('--slide-progress', String(currentIndex / Math.max(1, totalSlides - 1)));

    // Position all slides along the horizontal continuum (past <- active -> future)
    slides.forEach((slide, idx) => {
      const isActive = idx === currentIndex;
      slide.classList.toggle('is-active', isActive);
      slide.classList.toggle('is-past', idx < currentIndex);
      slide.classList.toggle('is-future', idx > currentIndex);
      slide.setAttribute('aria-hidden', String(!isActive));

      // Keep off-screen slides out of keyboard Tab order
      if ('inert' in slide) {
        slide.inert = !isActive;
      }

      if (isActive) {
        slide.scrollTop = 0;
      }
    });

    const activeSlide = slides[currentIndex];
    const title = activeSlide.dataset.title || `Slide ${currentIndex + 1}`;
    const code = activeSlide.dataset.code || '';
    const slug = activeSlide.dataset.slug || String(currentIndex + 1);
    const humanIndex = pad2(currentIndex + 1);
    const humanTotal = pad2(totalSlides);
    const displayLabel = code && code !== humanIndex ? `${code} · ${title}` : title;

    // Update HUD & progress rail
    if (hudChapterIndex) hudChapterIndex.textContent = humanIndex;
    if (hudChapterSep) hudChapterSep.textContent = `/ ${humanTotal}`;
    if (hudChapterName) hudChapterName.textContent = displayLabel;
    if (mobileCounter) mobileCounter.textContent = `${humanIndex} / ${humanTotal}`;

    if (brandHomeBtn) {
      const isCover = currentIndex === 0;
      brandHomeBtn.tabIndex = isCover ? -1 : 0;
      brandHomeBtn.setAttribute('aria-hidden', String(isCover));
    }

    // Start elapsed timer automatically upon leaving Slide 0 -> Slide 1+; reset & hide on Slide 0
    if (currentIndex === 0) {
      resetTimer({ hide: true });
    } else if (!timerStarted) {
      startTimer();
    }

    if (progressBar) {
      const ratio = (currentIndex + 1) / totalSlides;
      progressBar.style.transform = `scaleX(${ratio})`;
    }

    // Update arrow button boundaries
    if (prevBtn) prevBtn.disabled = currentIndex === 0;
    if (nextBtn) nextBtn.disabled = currentIndex === totalSlides - 1;

    // Update bottom stepper & overview current indicators
    chapterBtns.forEach((btn, idx) => {
      const active = idx === currentIndex;
      btn.classList.toggle('is-active', active);
      if (active) {
        btn.setAttribute('aria-current', 'step');
      } else {
        btn.removeAttribute('aria-current');
      }
    });

    overviewCards.forEach((card, idx) => {
      card.classList.toggle('is-current', idx === currentIndex);
    });

    // Update document title & URL hash without cluttering browser history excessively
    document.title =
      currentIndex === 0 ? 'JC — Apresentação Executiva' : `${title} — JC | Apresentação Executiva`;
    if (updateHash && window.location.hash !== `#${slug}`) {
      history.replaceState(null, '', `#${slug}`);
    }

    if (announce && announcer) {
      announcer.textContent = `Slide ${currentIndex + 1} de ${totalSlides}: ${displayLabel}`;
    }
  }

  function nextSlide() {
    if (currentIndex < totalSlides - 1) {
      goToSlide(currentIndex + 1);
    }
  }

  function prevSlide() {
    if (currentIndex > 0) {
      goToSlide(currentIndex - 1);
    }
  }

  /* --------------------------------------------------------------------------
     OVERVIEW MODAL (Accessible Focus Trap + Escape + Focus Restore)
     -------------------------------------------------------------------------- */
  function isOverviewOpen() {
    return overviewModal && !overviewModal.hidden;
  }

  function openOverview() {
    if (!overviewModal || isOverviewOpen()) return;
    lastFocusedBeforeModal = document.activeElement;
    overviewModal.hidden = false;

    const currentCard = overviewCards[currentIndex] || overviewCloseBtn;
    if (currentCard) {
      requestAnimationFrame(() => currentCard.focus());
    }
  }

  function closeOverview({ restoreFocus = true } = {}) {
    if (!overviewModal || !isOverviewOpen()) return;
    overviewModal.hidden = true;

    if (restoreFocus && lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
      lastFocusedBeforeModal.focus();
    }
    lastFocusedBeforeModal = null;
  }

  function handleModalFocusTrap(event) {
    if (!isOverviewOpen() || event.key !== 'Tab') return;

    const focusables = overviewModal.querySelectorAll(
      'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
    );
    if (!focusables.length) return;

    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  /* --------------------------------------------------------------------------
     FULLSCREEN TOGGLE
     -------------------------------------------------------------------------- */
  function toggleFullscreen() {
    if (!document.fullscreenEnabled) return;

    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  document.addEventListener('fullscreenchange', () => {
    body.classList.toggle('is-fullscreen', Boolean(document.fullscreenElement));
  });

  /* --------------------------------------------------------------------------
     KEYBOARD NAVIGATION
     -------------------------------------------------------------------------- */
  document.addEventListener('keydown', (event) => {
    // Allow normal browser shortcuts (Cmd/Ctrl/Alt combinations)
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    if (isOverviewOpen()) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeOverview();
      } else {
        handleModalFocusTrap(event);
      }
      return;
    }

    const activeTag = document.activeElement ? document.activeElement.tagName : '';
    const isInteractiveFocus = activeTag === 'BUTTON' || activeTag === 'A';

    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
      case 'PageDown':
        event.preventDefault();
        nextSlide();
        break;

      case 'ArrowLeft':
      case 'ArrowUp':
      case 'PageUp':
        event.preventDefault();
        prevSlide();
        break;

      case ' ':
        if (!isInteractiveFocus) {
          event.preventDefault();
          if (event.shiftKey) {
            prevSlide();
          } else {
            nextSlide();
          }
        }
        break;

      case 'Home':
        event.preventDefault();
        goToSlide(0);
        break;

      case 'End':
        event.preventDefault();
        goToSlide(totalSlides - 1);
        break;

      case 'o':
      case 'O':
      case 'g':
      case 'G':
        event.preventDefault();
        openOverview();
        break;

      case 'f':
      case 'F':
        event.preventDefault();
        toggleFullscreen();
        break;

      default:
        if (/^[1-9]$/.test(event.key)) {
          const num = Number.parseInt(event.key, 10);
          if (num <= totalSlides) {
            event.preventDefault();
            goToSlide(num - 1);
          }
        }
        break;
    }
  });

  /* --------------------------------------------------------------------------
     BUTTON & CHAPTER EVENT LISTENERS
     -------------------------------------------------------------------------- */
  if (prevBtn) prevBtn.addEventListener('click', prevSlide);
  if (nextBtn) nextBtn.addEventListener('click', nextSlide);
  if (startDeckBtn) startDeckBtn.addEventListener('click', () => goToSlide(1));
  if (restartDeckBtn) restartDeckBtn.addEventListener('click', () => goToSlide(0));
  if (brandHomeBtn) brandHomeBtn.addEventListener('click', () => goToSlide(0));

  if (timerBtn) {
    timerBtn.addEventListener('click', toggleTimerPause);
    timerBtn.addEventListener('dblclick', () => resetTimer({ hide: false }));
  }

  chapterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = Number.parseInt(btn.dataset.goto, 10);
      if (!Number.isNaN(target)) goToSlide(target);
    });
  });

  if (overviewBtn) overviewBtn.addEventListener('click', openOverview);
  if (overviewCloseBtn) overviewCloseBtn.addEventListener('click', () => closeOverview());
  if (overviewBackdrop) overviewBackdrop.addEventListener('click', () => closeOverview());

  overviewCards.forEach((card) => {
    card.addEventListener('click', () => {
      const target = Number.parseInt(card.dataset.overviewGoto, 10);
      closeOverview({ restoreFocus: false });
      if (!Number.isNaN(target)) goToSlide(target);
    });
  });

  if (fullscreenBtn) {
    if (!document.fullscreenEnabled) {
      fullscreenBtn.hidden = true;
    } else {
      fullscreenBtn.addEventListener('click', toggleFullscreen);
    }
  }

  /* --------------------------------------------------------------------------
     WHEEL / TRACKPAD NAVIGATION (Smart Scroll-Aware Debounce)
     -------------------------------------------------------------------------- */
  window.addEventListener(
    'wheel',
    (event) => {
      if (isOverviewOpen()) return;

      const activeSlide = slides[currentIndex];
      const absX = Math.abs(event.deltaX);
      const absY = Math.abs(event.deltaY);
      const isHorizontalIntent = absX > absY && absX > 22;
      const isVerticalIntent = absY >= absX && absY > 28;

      if (!isHorizontalIntent && !isVerticalIntent) return;

      // If current slide scrolls vertically (e.g. mobile/short window), respect inner scroll first
      if (isVerticalIntent && activeSlide) {
        const canScrollVertically = activeSlide.scrollHeight > activeSlide.clientHeight + 4;
        if (canScrollVertically) {
          const atTop = activeSlide.scrollTop <= 2;
          const atBottom = activeSlide.scrollTop + activeSlide.clientHeight >= activeSlide.scrollHeight - 2;
          if ((event.deltaY > 0 && !atBottom) || (event.deltaY < 0 && !atTop)) {
            return;
          }
        }
      }

      const now = Date.now();
      if (now - lastWheelTime < wheelLockMs) return;

      const delta = isHorizontalIntent ? event.deltaX : event.deltaY;
      if (delta > 0 && currentIndex < totalSlides - 1) {
        lastWheelTime = now;
        nextSlide();
      } else if (delta < 0 && currentIndex > 0) {
        lastWheelTime = now;
        prevSlide();
      }
    },
    { passive: true }
  );

  /* --------------------------------------------------------------------------
     TOUCH SWIPE NAVIGATION (Mobile & Tablet)
     -------------------------------------------------------------------------- */
  let touchStartX = 0;
  let touchStartY = 0;
  let touchTracking = false;

  window.addEventListener(
    'touchstart',
    (event) => {
      if (isOverviewOpen() || event.touches.length !== 1) return;
      touchStartX = event.touches[0].clientX;
      touchStartY = event.touches[0].clientY;
      touchTracking = true;
    },
    { passive: true }
  );

  window.addEventListener(
    'touchend',
    (event) => {
      if (!touchTracking || isOverviewOpen() || !event.changedTouches.length) return;
      touchTracking = false;

      const dx = event.changedTouches[0].clientX - touchStartX;
      const dy = event.changedTouches[0].clientY - touchStartY;

      // Require clear horizontal swipe gesture so vertical scrolling never triggers slide changes
      if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        if (dx < 0) {
          nextSlide();
        } else {
          prevSlide();
        }
      }
    },
    { passive: true }
  );

  /* --------------------------------------------------------------------------
     SUBTLE AMBIENT POINTER PARALLAX (Desktop GPU LERP)
     -------------------------------------------------------------------------- */
  if (gradientField && window.matchMedia('(pointer: fine)').matches && !reducedMotionQuery.matches) {
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = null;

    const animateField = () => {
      currentX += (targetX - currentX) * 0.06;
      currentY += (targetY - currentY) * 0.06;

      gradientField.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0)`;

      if (Math.abs(targetX - currentX) > 0.05 || Math.abs(targetY - currentY) > 0.05) {
        rafId = requestAnimationFrame(animateField);
      } else {
        rafId = null;
      }
    };

    window.addEventListener(
      'pointermove',
      (event) => {
        if (reducedMotionQuery.matches) return;
        const nx = event.clientX / window.innerWidth - 0.5;
        const ny = event.clientY / window.innerHeight - 0.5;
        targetX = -nx * 24;
        targetY = -ny * 18;

        if (!rafId) {
          rafId = requestAnimationFrame(animateField);
        }
      },
      { passive: true }
    );
  }

  /* --------------------------------------------------------------------------
     URL HASH SYNC & INITIAL BOOT
     -------------------------------------------------------------------------- */
  window.addEventListener('hashchange', () => {
    const idx = getInitialSlideFromHash();
    if (idx !== currentIndex) {
      goToSlide(idx, { updateHash: false });
    }
  });

  // Boot directly on hash target (or Slide 0: Capa)
  const initialIndex = getInitialSlideFromHash();
  goToSlide(initialIndex, { updateHash: false, announce: false });
})();
