(() => {
  const deckStage = document.querySelector('.deck-stage');
  const slides = Array.from(document.querySelectorAll('.slide'));
  if (!deckStage || !slides.length) return;

  const prevBtn = document.getElementById('prev-slide');
  const nextBtn = document.getElementById('next-slide');
  const replayBtn = document.getElementById('replay-slide');
  const overviewBtn = document.getElementById('toggle-overview');
  const printBtn = document.getElementById('print-deck');
  const fullscreenBtn = document.getElementById('toggle-fullscreen');
  const helpBtn = document.getElementById('open-shortcuts');
  const counterEl = document.getElementById('slide-counter');
  const statusEl = document.getElementById('slide-live-status');
  const toolbar = document.querySelector('.deck-controls');

  const helpDialog = document.getElementById('shortcuts-dialog');
  const closeHelpBtn = document.getElementById('close-shortcuts-dialog');

  const ICON_GRID_2 = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="8" height="7" rx="1.5"/><rect x="13" y="4" width="8" height="7" rx="1.5"/><rect x="3" y="13" width="8" height="7" rx="1.5"/><rect x="13" y="13" width="8" height="7" rx="1.5"/></svg>`;
  const ICON_PRINT = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 8V4h10v4"/><rect x="4" y="8" width="16" height="9" rx="2"/><path d="M7 14h10v6H7z" fill="#fff"/></svg>`;
  const ICON_CLOSE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>`;
  const ICON_COPY = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2.5"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
  const ICON_CHECK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;

  let current = 0;
  let activeFilter = 'all';
  let searchQuery = '';
  let slots = [];
  let overviewCountEl = null;
  let emptyStateEl = null;

  function replayCssOnly() {
    const activeSlide = slides[current];
    if (!activeSlide) return;
    activeSlide.classList.remove('is-active');
    void activeSlide.offsetWidth;
    activeSlide.classList.add('is-active');
  }

  function syncSlotStates() {
    slots.forEach((slot, idx) => {
      slot.classList.toggle('is-current', idx === current);
    });
  }

  function ensureProgressTrack(slideEl) {
    if (!slideEl) return null;
    let track = slideEl.querySelector('.deck-progress-track');
    if (!track) {
      track = document.createElement('div');
      track.className = 'deck-progress-track';
      track.setAttribute('aria-hidden', 'true');
      const fill = document.createElement('div');
      fill.className = 'deck-progress-fill';
      track.appendChild(fill);
      slideEl.prepend(track);
    }
    return track.querySelector('.deck-progress-fill');
  }

  function showSlide(index) {
    const nextIdx = Math.max(0, Math.min(index, slides.length - 1));
    current = nextIdx;

    const pct = `${((current + 1) / slides.length) * 100}%`;
    slides.forEach((s, i) => {
      const active = i === current;
      s.classList.toggle('is-active', active);
      s.setAttribute('aria-hidden', active ? 'false' : 'true');
      const fill = ensureProgressTrack(s);
      if (fill && active) fill.style.inlineSize = pct;
    });

    if (counterEl) {
      counterEl.textContent = `${current + 1} / ${slides.length}`;
    }
    if (prevBtn) prevBtn.setAttribute('aria-disabled', current === 0 ? 'true' : 'false');
    if (nextBtn) nextBtn.setAttribute('aria-disabled', current === slides.length - 1 ? 'true' : 'false');

    const currentSlide = slides[current];
    if (statusEl) {
      const heading = currentSlide.querySelector('h1, h2')?.textContent?.trim() || currentSlide.getAttribute('aria-label') || '';
      statusEl.textContent = `Slide ${current + 1} of ${slides.length}: ${heading}`;
    }

    syncSlotStates();
  }

  function replayCurrentSlide() {
    replayCssOnly();
  }

  function updateThumbScales() {
    if (!document.body.classList.contains('overview-mode')) return;
    slots.forEach((slot) => {
      const frame = slot.querySelector('.slide-frame');
      if (frame && frame.clientWidth > 0) {
        const scale = frame.clientWidth / 1280;
        frame.style.setProperty('--thumb-scale', scale.toFixed(4));
      }
    });
  }

  function applyOverviewFilters() {
    let visibleCount = 0;
    const needle = searchQuery.trim().toLowerCase();

    slots.forEach((slot, idx) => {
      const slide = slides[idx];
      const hasQuiz = slide.querySelectorAll('.quiz-card').length > 0;
      const hasCode = slide.querySelectorAll('.code-block, .code-box').length > 0;
      const matchesCategory =
        activeFilter === 'all' ||
        (activeFilter === 'code' && hasCode) ||
        (activeFilter === 'quiz' && hasQuiz);

      const haystack = (slot.dataset.searchText || '').toLowerCase();
      const matchesSearch = !needle || haystack.includes(needle);
      const show = matchesCategory && matchesSearch;
      slot.hidden = !show;
      if (show) visibleCount += 1;
    });

    if (overviewCountEl) {
      overviewCountEl.textContent = `${visibleCount} / ${slides.length}`;
    }
    if (emptyStateEl) {
      emptyStateEl.hidden = visibleCount > 0;
    }
    requestAnimationFrame(updateThumbScales);
  }

  function toggleOverview(forceState) {
    const isOverview = document.body.classList.toggle('overview-mode', forceState);
    if (overviewBtn) {
      overviewBtn.setAttribute('aria-pressed', isOverview ? 'true' : 'false');
    }
    if (isOverview) {
      requestAnimationFrame(() => {
        updateThumbScales();
        applyOverviewFilters();
      });
    } else {
      showSlide(current);
    }
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  function buildOverviewWorkspace() {
    const bar = document.createElement('section');
    bar.id = 'overview-toolbar';
    bar.className = 'overview-toolbar';
    bar.setAttribute('aria-label', 'All slides overview toolbar');
    bar.innerHTML = `
      <div class="overview-title-group">
        <span class="overview-heading">All Slides</span>
        <span id="overview-count" class="overview-count-badge">${slides.length} / ${slides.length}</span>
      </div>
      <div class="overview-search-wrap">
        <input id="overview-search" class="overview-search" type="search" placeholder="Search slides or topics..." aria-label="Search slides">
      </div>
      <div class="overview-filters" role="group" aria-label="Filter slides">
        <button type="button" class="overview-chip" data-filter="all" aria-pressed="true">All</button>
        <button type="button" class="overview-chip" data-filter="code" aria-pressed="false">Code</button>
        <button type="button" class="overview-chip" data-filter="quiz" aria-pressed="false">Quiz</button>
      </div>
      <div class="overview-actions">
        <button id="overview-density-btn" class="overview-icon-btn" type="button" aria-pressed="false" aria-label="Toggle grid columns (2 / 3)" title="Toggle grid size">${ICON_GRID_2}</button>
        <button id="overview-print-btn" class="overview-icon-btn" type="button" aria-label="Print or save PDF" title="Print / Save PDF">${ICON_PRINT}</button>
        <button id="overview-close-btn" class="overview-icon-btn" type="button" aria-label="Close overview (Esc)" title="Close overview (Esc)">${ICON_CLOSE}</button>
      </div>
    `;
    deckStage.parentNode.insertBefore(bar, deckStage);
    overviewCountEl = bar.querySelector('#overview-count');

    const searchInput = bar.querySelector('#overview-search');
    searchInput.addEventListener('input', () => {
      searchQuery = searchInput.value;
      applyOverviewFilters();
    });

    bar.querySelectorAll('.overview-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        activeFilter = chip.dataset.filter || 'all';
        bar.querySelectorAll('.overview-chip').forEach((c) => {
          c.setAttribute('aria-pressed', c === chip ? 'true' : 'false');
        });
        applyOverviewFilters();
      });
    });

    const densityBtn = bar.querySelector('#overview-density-btn');
    densityBtn.addEventListener('click', () => {
      const dense2 = document.body.classList.toggle('overview-dense-2');
      densityBtn.setAttribute('aria-pressed', dense2 ? 'true' : 'false');
      requestAnimationFrame(updateThumbScales);
    });

    bar.querySelector('#overview-print-btn').addEventListener('click', () => window.print());
    bar.querySelector('#overview-close-btn').addEventListener('click', () => toggleOverview(false));

    const thumbObserver = new ResizeObserver(() => updateThumbScales());
    slots = slides.map((slide, idx) => {
      const slot = document.createElement('article');
      slot.className = 'slide-slot';
      const rawTitle =
        slide.querySelector('h1, h2')?.textContent?.trim() ||
        slide.getAttribute('aria-label') ||
        `Slide ${idx + 1}`;
      const pillTitle = slide.querySelector('.lesson-pill')?.textContent?.trim() || '';
      slot.dataset.searchText = `${rawTitle} ${pillTitle} ${slide.textContent || ''}`.replace(/\s+/g, ' ');

      const frame = document.createElement('div');
      frame.className = 'slide-frame';
      frame.tabIndex = 0;
      frame.setAttribute('role', 'button');
      frame.setAttribute('aria-label', `Go to slide ${idx + 1}: ${rawTitle}`);

      slide.parentNode.insertBefore(slot, slide);
      frame.appendChild(slide);
      slot.appendChild(frame);
      thumbObserver.observe(frame);

      const meta = document.createElement('div');
      meta.className = 'slide-meta-bar';

      const mainInfo = document.createElement('div');
      mainInfo.className = 'slide-meta-main';
      mainInfo.innerHTML = `<span class="slide-num-pill">${String(idx + 1).padStart(2, '0')}</span><span class="slide-title-meta"></span>`;
      mainInfo.querySelector('.slide-title-meta').textContent = rawTitle;

      const icons = document.createElement('div');
      icons.className = 'slide-meta-icons';

      if (slide.querySelectorAll('.code-block, .code-box').length > 0) {
        const codeBadge = document.createElement('span');
        codeBadge.className = 'slide-tag-badge';
        codeBadge.textContent = '💻';
        codeBadge.title = 'Code slide';
        icons.appendChild(codeBadge);
      }

      if (slide.querySelectorAll('.quiz-card').length > 0) {
        const quizBadge = document.createElement('span');
        quizBadge.className = 'slide-tag-badge';
        quizBadge.textContent = '🏆';
        quizBadge.title = 'Quiz slide';
        icons.appendChild(quizBadge);
      }

      meta.append(mainInfo, icons);
      slot.appendChild(meta);

      const openSlide = () => {
        if (document.body.classList.contains('overview-mode')) {
          current = idx;
          toggleOverview(false);
        }
      };

      frame.addEventListener('click', openSlide);
      frame.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openSlide();
        }
      });

      return slot;
    });

    emptyStateEl = document.createElement('div');
    emptyStateEl.className = 'overview-empty';
    emptyStateEl.hidden = true;
    emptyStateEl.innerHTML = `
      <span>No slides match your search or filter.</span>
      <button type="button" class="overview-chip" id="reset-overview-filters">Show All Slides</button>
    `;
    emptyStateEl.querySelector('#reset-overview-filters').addEventListener('click', () => {
      searchQuery = '';
      activeFilter = 'all';
      searchInput.value = '';
      bar.querySelectorAll('.overview-chip').forEach((c) => {
        c.setAttribute('aria-pressed', c.dataset.filter === 'all' ? 'true' : 'false');
      });
      applyOverviewFilters();
    });
    deckStage.appendChild(emptyStateEl);

    window.addEventListener('resize', updateThumbScales);
  }

  function setupToolbarRovingFocus() {
    if (!toolbar || 'focusGroup' in HTMLElement.prototype) return;
    const getItems = () => Array.from(toolbar.querySelectorAll('button')).filter((b) => !b.hidden);
    const items = getItems();
    items.forEach((b, i) => (b.tabIndex = i ? -1 : 0));

    toolbar.addEventListener('focusin', ({ target }) => {
      const visible = getItems();
      if (visible.includes(target)) {
        visible.forEach((b) => (b.tabIndex = b === target ? 0 : -1));
      }
    });

    toolbar.addEventListener('keydown', (e) => {
      const visible = getItems();
      const idx = visible.indexOf(document.activeElement);
      if (idx === -1) return;
      const rtl = getComputedStyle(toolbar).direction === 'rtl';
      let next = null;
      if (e.key === 'ArrowRight') next = (idx + (rtl ? -1 : 1) + visible.length) % visible.length;
      else if (e.key === 'ArrowLeft') next = (idx + (rtl ? 1 : -1) + visible.length) % visible.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = visible.length - 1;
      if (next !== null) {
        e.preventDefault();
        visible[next].focus();
      }
    });
  }

  function copyTextFallback(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) {
      ok = false;
    }
    ta.remove();
    return ok;
  }

  function getCodeText(block) {
    const pre = block.tagName === 'PRE' ? block : block.querySelector('pre');
    if (pre) {
      return (pre.textContent || '').replace(/\r\n/g, '\n').trim();
    }
    const clone = block.cloneNode(true);
    clone.querySelectorAll('.copy-code-btn').forEach((el) => el.remove());
    return (clone.textContent || '').replace(/\r\n/g, '\n').trim();
  }

  function initCopyCodeButtons() {
    const blocks = Array.from(document.querySelectorAll('.slide .code-block, .slide .code-box'));
    blocks.forEach((block) => {
      // Skip nested blocks or blocks already enhanced
      if (block.parentElement?.closest('.code-block, .code-box')) return;
      if (block.querySelector('.copy-code-btn') || block.parentElement?.classList.contains('code-copy-wrap')) return;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'copy-code-btn';
      btn.setAttribute('aria-label', 'Copy code');
      btn.title = 'Copy code';
      btn.innerHTML = `${ICON_COPY}<span>Copy</span>`;

      let host = block;
      if (block.tagName === 'PRE') {
        const wrap = document.createElement('div');
        wrap.className = 'code-copy-wrap';
        if (block.style.marginTop) {
          wrap.style.marginTop = block.style.marginTop;
          block.style.marginTop = '0';
        }
        if (block.style.flex) {
          wrap.style.flex = block.style.flex;
        }
        block.parentNode.insertBefore(wrap, block);
        wrap.appendChild(block);
        host = wrap;
      } else {
        block.classList.add('has-copy-btn');
      }

      host.appendChild(btn);

      let resetTimer = null;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const text = getCodeText(block);
        if (!text) return;

        const showCopied = () => {
          btn.classList.add('is-copied');
          btn.innerHTML = `${ICON_CHECK}<span>Copied!</span>`;
          btn.setAttribute('aria-label', 'Copied');
          clearTimeout(resetTimer);
          resetTimer = setTimeout(() => {
            btn.classList.remove('is-copied');
            btn.innerHTML = `${ICON_COPY}<span>Copy</span>`;
            btn.setAttribute('aria-label', 'Copy code');
          }, 1800);
        };

        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(text).then(showCopied).catch(() => {
            if (copyTextFallback(text)) showCopied();
          });
        } else if (copyTextFallback(text)) {
          showCopied();
        }
      });
    });
  }

  function initStudentChecklists() {
    const lists = Array.from(document.querySelectorAll('[data-student-checklist]'));
    lists.forEach((list) => {
      const storageKey = list.dataset.studentChecklist || `ali_checklist_${window.location.pathname}`;
      let state = {};
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') state = parsed;
        }
      } catch (_) {
        state = {};
      }

      const boxes = Array.from(list.querySelectorAll('input[type="checkbox"]'));
      const progressEl = list.querySelector('[data-checklist-progress]');

      const syncUI = () => {
        let doneCount = 0;
        boxes.forEach((box, idx) => {
          const key = box.dataset.itemKey || `item_${idx}`;
          const checked = Boolean(state[key]);
          box.checked = checked;
          if (checked) doneCount += 1;
          box.closest('.checklist-item')?.classList.toggle('is-done', checked);
        });
        if (progressEl) {
          progressEl.textContent = `${doneCount} / ${boxes.length} done`;
        }
      };

      boxes.forEach((box, idx) => {
        const key = box.dataset.itemKey || `item_${idx}`;
        box.addEventListener('change', () => {
          state[key] = box.checked;
          try {
            localStorage.setItem(storageKey, JSON.stringify(state));
          } catch (_) {}
          syncUI();
        });
      });

      syncUI();
    });
  }

  // Control buttons
  prevBtn?.addEventListener('click', () => {
    if (prevBtn.getAttribute('aria-disabled') === 'true') return;
    toggleOverview(false);
    showSlide(current - 1);
  });

  nextBtn?.addEventListener('click', () => {
    if (nextBtn.getAttribute('aria-disabled') === 'true') return;
    toggleOverview(false);
    showSlide(current + 1);
  });

  replayBtn?.addEventListener('click', () => {
    toggleOverview(false);
    replayCurrentSlide();
  });

  overviewBtn?.addEventListener('click', () => toggleOverview());
  printBtn?.addEventListener('click', () => window.print());
  fullscreenBtn?.addEventListener('click', () => toggleFullscreen());

  document.addEventListener('fullscreenchange', () => {
    if (fullscreenBtn) {
      fullscreenBtn.setAttribute('aria-pressed', document.fullscreenElement ? 'true' : 'false');
    }
  });

  helpBtn?.addEventListener('click', () => {
    if (helpDialog?.open) helpDialog.close();
    else helpDialog?.showModal();
  });
  closeHelpBtn?.addEventListener('click', () => helpDialog?.close());

  helpDialog?.addEventListener('click', (e) => {
    if (e.target === helpDialog) helpDialog.close();
  });

  // Keyboard shortcuts (Student Study Edition)
  document.addEventListener('keydown', (e) => {
    const activeTag = document.activeElement?.tagName;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(activeTag)) {
      if (e.key === 'Escape') {
        document.activeElement.blur();
      }
      return;
    }

    const key = e.key.toLowerCase();

    if (e.key === 'Escape') {
      if (helpDialog?.open) {
        e.preventDefault();
        helpDialog.close();
        return;
      }
      if (document.body.classList.contains('overview-mode')) {
        e.preventDefault();
        toggleOverview(false);
      }
      return;
    }

    if (helpDialog?.open) {
      if (key === '?' || key === 'h') {
        e.preventDefault();
        helpDialog.close();
      }
      return;
    }

    // Let toolbar arrow keys handle navigation when focus is inside the toolbar itself
    if (toolbar && toolbar.contains(document.activeElement) && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      return;
    }

    if (e.key === 'ArrowRight' || e.key === 'PageDown' || key === 'n') {
      e.preventDefault();
      if (document.body.classList.contains('overview-mode')) toggleOverview(false);
      showSlide(current + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp' || key === 'p') {
      e.preventDefault();
      if (document.body.classList.contains('overview-mode')) toggleOverview(false);
      showSlide(current - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      if (document.body.classList.contains('overview-mode')) toggleOverview(false);
      showSlide(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      if (document.body.classList.contains('overview-mode')) toggleOverview(false);
      showSlide(slides.length - 1);
    } else if (key === 'r') {
      e.preventDefault();
      if (document.body.classList.contains('overview-mode')) toggleOverview(false);
      replayCurrentSlide();
    } else if (key === 'g') {
      e.preventDefault();
      toggleOverview();
    } else if (key === 'f') {
      e.preventDefault();
      toggleFullscreen();
    } else if (e.key === '?' || key === 'h') {
      e.preventDefault();
      helpDialog?.showModal();
    }
  });

  // Interactive Quiz Buttons (click-to-check self-study feedback)
  document.querySelectorAll('.quiz-card').forEach((card) => {
    const buttons = card.querySelectorAll('.quiz-btn');
    const feedback = card.querySelector('.quiz-feedback');

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        buttons.forEach((b) => {
          b.classList.remove('is-correct', 'is-wrong');
          b.setAttribute('aria-pressed', 'false');
        });
        const isCorrect = btn.dataset.correct === 'true';
        btn.classList.add(isCorrect ? 'is-correct' : 'is-wrong');
        btn.setAttribute('aria-pressed', 'true');
        if (feedback) {
          feedback.textContent = isCorrect
            ? `✅ ${btn.dataset.feedback || 'Awesome job! Correct answer.'}`
            : `💡 ${btn.dataset.feedback || 'Try again! You got this.'}`;
          feedback.classList.add('is-visible');
        }
      });
    });
  });

  window.addEventListener('beforeprint', () => {
    helpDialog?.close();
  });

  initCopyCodeButtons();
  initStudentChecklists();
  buildOverviewWorkspace();
  setupToolbarRovingFocus();
  showSlide(0);

  window.TechHeroDeck = {
    showSlide,
    replayCurrentSlide,
    toggleOverview,
    total: slides.length,
  };
})();
