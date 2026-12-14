(function () {
  const DATA = window.ARULVILLE_DATA;
  if (!DATA) return;

  const mainEl = document.getElementById('app-main');
  const desktopNavEl = document.getElementById('desktop-nav');
  const mobileDrawerEl = document.getElementById('mobile-drawer');
  const mobileDrawerListEl = document.getElementById('mobile-drawer-list');
  const mobileActiveLabelEl = document.getElementById('mobile-active-label');
  const hamburgerBtn = document.getElementById('hamburger-btn');

  const footerPrevBtn = document.getElementById('footer-prev-btn');
  const footerNextBtn = document.getElementById('footer-next-btn');
  const footerPageNumEl = document.getElementById('footer-page-num');
  const footerMobilePrev = document.getElementById('footer-mobile-prev');
  const footerMobileNext = document.getElementById('footer-mobile-next');
  const footerMobileCounter = document.getElementById('footer-mobile-counter');
  const floatingTopBtn = document.getElementById('floating-top-btn');

  const lightboxBackdrop = document.getElementById('lightbox-backdrop');
  const lightboxCloseBtn = document.getElementById('lightbox-close');
  const lightboxKicker = document.getElementById('lightbox-kicker');
  const lightboxTitle = document.getElementById('lightbox-title');
  const lightboxImgWrap = document.getElementById('lightbox-img-wrap');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxBody = document.getElementById('lightbox-body');
  const lightboxNav = document.getElementById('lightbox-nav');
  const lightboxPrev = document.getElementById('lightbox-prev');
  const lightboxNext = document.getElementById('lightbox-next');
  const lightboxStagePrev = document.getElementById('lightbox-stage-prev');
  const lightboxStageNext = document.getElementById('lightbox-stage-next');

  let currentPageId = 'home';
  let currentGalleryFilter = 'All';

  const modalGroups = {};
  let activeModalList = [];
  let modalIndex = 0;
  let isPhotoModal = false;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getPageIndex(id) {
    return DATA.pages.findIndex((p) => p.id === id);
  }

  function setDrawerOpen(open) {
    mobileDrawerEl.classList.toggle('is-open', open);
    mobileDrawerEl.setAttribute('aria-hidden', String(!open));
    hamburgerBtn.setAttribute('aria-expanded', String(open));
    hamburgerBtn.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
  }

  function renderNavShell() {
    const mainLinks = DATA.pages
      .filter((p) => p.navGroup === 'main')
      .map(
        (p) =>
          `<a class="desktop-nav-link" href="#${p.id}" data-scroll-nav="${p.id}">${p.label}</a>`
      )
      .join('');

    const galleryPage = DATA.pages.find((p) => p.id === 'gallery');
    const galleryLink = galleryPage
      ? `<span class="nav-divider" aria-hidden="true"></span>
         <a class="desktop-nav-link desktop-nav-gallery" href="#${galleryPage.id}" data-scroll-nav="${galleryPage.id}">${galleryPage.label}</a>`
      : '';

    desktopNavEl.innerHTML = mainLinks + galleryLink;

    mobileDrawerListEl.innerHTML = DATA.pages
      .map(
        (p) => `
        <li>
          <a class="mobile-drawer-link" href="#${p.id}" data-scroll-nav="${p.id}">
            <span>${p.label}</span>
            <span class="mobile-drawer-num">${p.num}</span>
          </a>
        </li>`
      )
      .join('');
  }

  function updateActiveChrome(sectionId) {
    if (!sectionId) return;
    currentPageId = sectionId;

    const idx = getPageIndex(sectionId);
    const activePage = DATA.pages[idx] || DATA.pages[0];

    desktopNavEl.querySelectorAll('[data-scroll-nav]').forEach((el) => {
      el.classList.toggle('is-active', el.getAttribute('data-scroll-nav') === activePage.id);
    });

    mobileDrawerListEl.querySelectorAll('[data-scroll-nav]').forEach((el) => {
      el.classList.toggle('is-active', el.getAttribute('data-scroll-nav') === activePage.id);
    });

    mobileActiveLabelEl.textContent = activePage.label;
    footerPageNumEl.textContent = `PAGE ${activePage.num}`;
    footerMobileCounter.textContent = `${activePage.num} / 0${DATA.pages.length}`;

    const hasPrev = idx > 0;
    const hasNext = idx < DATA.pages.length - 1;
    footerPrevBtn.disabled = !hasPrev;
    footerMobilePrev.disabled = !hasPrev;
    footerNextBtn.disabled = !hasNext;
    footerMobileNext.disabled = !hasNext;
  }

  function scrollToSection(sectionId, instant) {
    const valid = DATA.pages.some((p) => p.id === sectionId) ? sectionId : 'home';
    setDrawerOpen(false);

    if (valid === 'home') {
      window.scrollTo({ top: 0, behavior: instant ? 'instant' : 'smooth' });
    } else {
      const target = document.getElementById(valid);
      if (target) {
        target.querySelectorAll('.reveal-item').forEach((el) => el.classList.add('is-revealed'));
        target.scrollIntoView({ behavior: instant ? 'instant' : 'smooth', block: 'start' });
      }
    }

    updateActiveChrome(valid);
    try {
      window.history.replaceState(null, '', '#' + valid);
    } catch (_) {
      // Ignore on restricted file:// origins
    }
  }

  function stepSection(delta) {
    const idx = getPageIndex(currentPageId);
    const nextIdx = idx + delta;
    if (nextIdx >= 0 && nextIdx < DATA.pages.length) {
      scrollToSection(DATA.pages[nextIdx].id);
    }
  }

  function galleryStyleCardHtml(opts) {
    const animStyle = opts.animateFilter ? ` style="animation-delay:${opts.index * 55}ms"` : '';
    const imgStyle = opts.position ? ` style="object-position:${escapeHtml(opts.position)}"` : '';
    const extraClass = opts.animateFilter ? ' gallery-card--filtered' : '';

    return `
      <figure class="gallery-card${extraClass}"${animStyle}>
        <button
          type="button"
          class="gallery-card-btn"
          data-modal-group="${escapeHtml(opts.groupKey)}"
          data-modal-index="${opts.index}"
          aria-label="Enlarge photograph: ${escapeHtml(opts.title)}"
        >
          <img
            class="gallery-card-img"
            src="${escapeHtml(opts.src)}"
            alt="${escapeHtml(opts.title)}"${imgStyle}
            loading="lazy"
          />
          <figcaption class="gallery-card-overlay">
            <h3 class="gallery-card-title">${escapeHtml(opts.title)}</h3>
            ${opts.meta ? `<span class="gallery-card-meta">${escapeHtml(opts.meta)}</span>` : ''}
          </figcaption>
        </button>
      </figure>
    `;
  }

  function photoCardHtml(photo, index, groupKey) {
    return galleryStyleCardHtml({
      src: photo.src,
      title: photo.caption,
      meta: photo.tag ? `Arulville · ${photo.tag}` : '',
      position: photo.position,
      index,
      groupKey,
      animateFilter: false,
    });
  }

  function watermarkHtml() {
    return `<img class="page-watermark" src="assets/palm-hut-watermark.png" alt="" aria-hidden="true" />`;
  }

  function renderHomeSection() {
    return `
      <section class="page-stage page-stage--home" id="home" data-section-id="home" aria-label="Home — Arulville">
        <div class="home-hero">
          <div class="home-hero-media">
            <img
              class="home-hero-img-desktop"
              src="assets/hero-desktop.jpg"
              alt="Arulville brick-jali entrance gateway beneath mature trees"
            />
            <img
              class="home-hero-img-mobile"
              src="assets/hero-mobile.jpg"
              alt="Arulville brick-jali entrance gateway beneath mature trees"
            />
          </div>
        </div>
      </section>
    `;
  }

  function renderAboutSection() {
    const d = DATA.about;
    modalGroups.about = d.photos.map((p) => ({
      kicker: p.tag,
      title: p.caption,
      src: p.src,
      body: [p.detail],
    }));

    return `
      <section class="page-stage page-stage--tinted" id="about" data-section-id="about" aria-labelledby="about-title">
        <div class="page-content-wrap">
          <header class="page-header-block">
            <h2 class="page-title" id="about-title">${escapeHtml(d.title)}</h2>
            <p class="page-subtitle">${escapeHtml(d.subtitle)}</p>
          </header>

          <div class="photo-grid photo-grid--two">
            ${d.photos.map((p, i) => photoCardHtml(p, i, 'about')).join('')}
          </div>

          <div class="prose-block">
            ${d.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
          </div>
        </div>
        ${watermarkHtml()}
      </section>
    `;
  }

  function renderPhilosophySection() {
    const d = DATA.philosophy;
    modalGroups.philosophy = d.photos.map((p) => ({
      kicker: p.tag,
      title: p.caption,
      src: p.src,
      body: [p.detail],
    }));

    return `
      <section class="page-stage" id="philosophy" data-section-id="philosophy" aria-labelledby="philosophy-title">
        <div class="page-content-wrap">
          <header class="page-header-block">
            <div class="page-overline">03 · PHILOSOPHY</div>
            <h2 class="page-title" id="philosophy-title">${escapeHtml(d.title)}</h2>
            <p class="page-subtitle">${escapeHtml(d.subtitle)}</p>
          </header>

          <div class="photo-grid photo-grid--three">
            ${d.photos.map((p, i) => photoCardHtml(p, i, 'philosophy')).join('')}
          </div>

          <div class="prose-block">
            ${d.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
          </div>
        </div>
        ${watermarkHtml()}
      </section>
    `;
  }

  function renderLandscapeSection() {
    const d = DATA.landscape;
    modalGroups.landscape = d.photos.map((p) => ({
      kicker: p.tag,
      title: p.caption,
      src: p.src,
      body: [p.detail],
    }));

    return `
      <section class="page-stage page-stage--tinted" id="landscape" data-section-id="landscape" aria-labelledby="landscape-title">
        <div class="page-content-wrap">
          <header class="page-header-block">
            <div class="page-overline">04 · LANDSCAPE</div>
            <h2 class="page-title" id="landscape-title">${escapeHtml(d.title)}</h2>
            <p class="page-subtitle">${escapeHtml(d.subtitle)}</p>
          </header>

          <div class="photo-grid photo-grid--three">
            ${d.photos.map((p, i) => photoCardHtml(p, i, 'landscape')).join('')}
          </div>

          <div class="prose-block">
            ${d.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
          </div>
        </div>
        ${watermarkHtml()}
      </section>
    `;
  }

  function renderLegacySection() {
    const d = DATA.legacy;
    modalGroups.legacy = d.photos.map((p) => ({
      kicker: p.tag,
      title: p.caption,
      src: p.src,
      body: [p.detail],
    }));

    return `
      <section class="page-stage" id="legacy" data-section-id="legacy" aria-labelledby="legacy-title">
        <div class="page-content-wrap">
          <header class="page-header-block">
            <div class="page-overline">05 · LEGACY</div>
            <h2 class="page-title" id="legacy-title">${escapeHtml(d.title)}</h2>
            <p class="page-subtitle">${escapeHtml(d.subtitle)}</p>
          </header>

          <div class="photo-grid photo-grid--three legacy-photo-grid">
            ${d.photos.map((p, i) => photoCardHtml(p, i, 'legacy')).join('')}
          </div>

          <div class="prose-block">
            ${d.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
            <p class="prose-closing">${escapeHtml(d.closing)}</p>
          </div>
        </div>
        ${watermarkHtml()}
      </section>
    `;
  }

  function renderBeyondSection() {
    const d = DATA.beyond;
    modalGroups.beyond = d.projects.map((p) => ({
      kicker: `Beyond Arulville · ${p.tag}`,
      title: p.caption,
      src: p.src,
      body: [p.detail],
    }));

    return `
      <section class="page-stage page-stage--tinted" id="beyond" data-section-id="beyond" aria-labelledby="beyond-title">
        <div class="page-content-wrap">
          <header class="page-header-block">
            <div class="page-overline">06 · ${escapeHtml(d.overline)}</div>
            <h2 class="page-title" id="beyond-title">${escapeHtml(d.title)}</h2>
            <p class="page-subtitle">${escapeHtml(d.subtitle)}</p>
          </header>

          <div class="photo-grid photo-grid--beyond">
            ${d.projects.map((p, i) => photoCardHtml(p, i, 'beyond')).join('')}
          </div>

          <div class="prose-block">
            ${d.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
            <p class="prose-closing">${escapeHtml(d.closing)}</p>
          </div>
        </div>
        ${watermarkHtml()}
      </section>
    `;
  }

  function renderMediaSection() {
    const d = DATA.media;
    modalGroups.media = d.photos.map((p) => ({
      kicker: p.tag,
      title: p.caption,
      src: p.src,
      body: [p.detail],
    }));

    const tilesHtml = d.photos
      .map(
        (p, i) => `
        <figure class="media-mosaic-tile media-mosaic-tile--d${p.colDesktop} media-mosaic-tile--m${p.colMobile}">
          <button
            type="button"
            class="media-mosaic-btn"
            data-modal-group="media"
            data-modal-index="${i}"
            aria-label="Enlarge press feature: ${escapeHtml(p.caption)}"
          >
            <img
              class="media-mosaic-img media-mosaic-img--${p.fit}"
              src="${escapeHtml(p.src)}"
              alt="${escapeHtml(p.caption)}"
              loading="lazy"
            />
            <figcaption class="media-mosaic-overlay">
              <span class="media-mosaic-tag">${escapeHtml(p.tag)}</span>
              <h3 class="media-mosaic-title">${escapeHtml(p.caption)}</h3>
            </figcaption>
          </button>
        </figure>`
      )
      .join('');

    return `
      <section class="page-stage" id="media" data-section-id="media" aria-labelledby="media-title">
        <div class="page-content-wrap">
          <header class="page-header-block">
            <div class="page-overline">07 · ${escapeHtml(d.overline)}</div>
            <h2 class="page-title" id="media-title">${escapeHtml(d.title)}</h2>
            <p class="page-subtitle">${escapeHtml(d.subtitle)}</p>
          </header>

          <div class="media-prototype-card">
            <div class="media-mosaic-grid">
              ${tilesHtml}
            </div>
          </div>

          <div class="prose-block">
            <p><strong>${escapeHtml(d.closingTitle)}</strong></p>
            <p class="prose-closing">${escapeHtml(d.closingSub)}</p>
          </div>
        </div>
        ${watermarkHtml()}
      </section>
    `;
  }

  function buildGalleryCardsHtml(animateFilter) {
    const d = DATA.gallery;
    const filtered =
      currentGalleryFilter === 'All'
        ? d.items
        : d.items.filter((item) => item.category === currentGalleryFilter);

    modalGroups.gallery = filtered.map((item) => ({
      kicker: item.category,
      title: item.title,
      src: item.src,
      body: [item.caption],
    }));

    return filtered
      .map((item, i) =>
        galleryStyleCardHtml({
          src: item.src,
          title: item.title,
          meta: `Arulville · ${item.category}`,
          index: i,
          groupKey: 'gallery',
          animateFilter,
        })
      )
      .join('');
  }

  function renderGallerySection() {
    const d = DATA.gallery;
    const filtersHtml = d.categories
      .map(
        (cat) =>
          `<button type="button" role="tab" aria-selected="${
            cat === currentGalleryFilter ? 'true' : 'false'
          }" class="gallery-tab ${
            cat === currentGalleryFilter ? 'is-active' : ''
          }" data-gallery-filter="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
      )
      .join('');

    return `
      <section class="page-stage page-stage--tinted" id="gallery" data-section-id="gallery" aria-labelledby="gallery-title">
        <div class="page-content-wrap">
          <header class="page-header-block">
            <div class="page-overline">08 · ${escapeHtml(d.overline)}</div>
            <h2 class="page-title" id="gallery-title">${escapeHtml(d.title)}</h2>
            <p class="page-subtitle">${escapeHtml(d.subtitle)}</p>
          </header>

          <div class="gallery-tabs" id="gallery-filters" role="tablist" aria-label="Filter gallery photographs">
            ${filtersHtml}
          </div>

          <div class="gallery-grid" id="gallery-grid">
            ${buildGalleryCardsHtml(false)}
          </div>
        </div>
        ${watermarkHtml()}
      </section>
    `;
  }

  function initScrollReveals() {
    const targets = Array.from(
      mainEl.querySelectorAll('.page-header-block, .gallery-card, .media-prototype-card, .prose-block')
    );
    if (!targets.length) return;

    targets.forEach((el) => {
      el.classList.add('reveal-item');
      const siblings = el.parentElement
        ? Array.from(el.parentElement.children).filter((c) => c.classList.contains(el.classList[0]))
        : [];
      const siblingIndex = siblings.indexOf(el);
      if (siblingIndex > 0) {
        el.style.transitionDelay = `${Math.min(siblingIndex, 5) * 80}ms`;
      }
    });

    if (!('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-revealed'));
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target;
            el.classList.add('is-revealed');
            obs.unobserve(el);
            window.setTimeout(function () {
              el.style.transitionDelay = '0ms';
            }, 850);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );

    targets.forEach((el) => revealObserver.observe(el));
  }

  function renderSinglePage() {
    renderNavShell();
    mainEl.innerHTML = [
      renderHomeSection(),
      renderAboutSection(),
      renderPhilosophySection(),
      renderLandscapeSection(),
      renderLegacySection(),
      renderBeyondSection(),
      renderMediaSection(),
      renderGallerySection(),
    ].join('');

    initScrollReveals();
    initScrollSpy();
  }

  function initScrollSpy() {
    const sections = Array.from(mainEl.querySelectorAll('[data-section-id]'));
    if (!sections.length) return;

    function syncByScrollPosition() {
      if (floatingTopBtn) {
        floatingTopBtn.classList.toggle('is-visible', window.scrollY > 240);
      }

      // Check if user reached bottom of document -> highlight final section
      const scrollBottom = window.scrollY + window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;
      if (docHeight - scrollBottom < 36) {
        updateActiveChrome(sections[sections.length - 1].getAttribute('data-section-id'));
        return;
      }

      const headerOffset = window.innerWidth >= 960 ? 110 : 95;
      const targetY = window.scrollY + headerOffset + window.innerHeight * 0.22;

      let active = sections[0].getAttribute('data-section-id');
      for (const sec of sections) {
        if (sec.offsetTop <= targetY) {
          active = sec.getAttribute('data-section-id');
        }
      }
      updateActiveChrome(active);
    }

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        () => {
          syncByScrollPosition();
        },
        { rootMargin: '-18% 0px -55% 0px', threshold: [0, 0.15, 0.5] }
      );
      sections.forEach((sec) => observer.observe(sec));
    }

    let scrollTicking = false;
    window.addEventListener(
      'scroll',
      function () {
        if (!scrollTicking) {
          scrollTicking = true;
          window.requestAnimationFrame(function () {
            syncByScrollPosition();
            scrollTicking = false;
          });
        }
      },
      { passive: true }
    );

    syncByScrollPosition();
  }

  function fitPhotoToStage() {
    if (!isPhotoModal || !lightboxImg.naturalWidth || !lightboxImg.naturalHeight) {
      lightboxImg.style.width = '';
      lightboxImg.style.height = '';
      return;
    }
    const maxW = Math.min(window.innerWidth * 0.88, 980);
    const maxH = window.innerHeight * 0.84;
    const ratio = lightboxImg.naturalWidth / lightboxImg.naturalHeight;
    let w = maxW;
    let h = w / ratio;
    if (h > maxH) {
      h = maxH;
      w = h * ratio;
    }
    lightboxImg.style.width = `${Math.round(w)}px`;
    lightboxImg.style.height = `${Math.round(h)}px`;
  }

  function updateModalContent() {
    const item = activeModalList[modalIndex];
    if (!item) return;

    lightboxKicker.textContent = item.kicker || '';
    lightboxTitle.textContent = item.title || '';

    if (item.src) {
      lightboxImg.style.width = '';
      lightboxImg.style.height = '';
      lightboxImg.src = item.src;
      lightboxImg.alt = item.title || '';
      lightboxImgWrap.style.display = 'block';
      if (isPhotoModal) {
        if (lightboxImg.complete && lightboxImg.naturalWidth) {
          fitPhotoToStage();
        } else {
          lightboxImg.onload = fitPhotoToStage;
        }
      } else {
        lightboxImg.onload = null;
      }
    } else {
      lightboxImgWrap.style.display = 'none';
    }

    lightboxBody.innerHTML = (item.body || [])
      .map((p) => `<p>${escapeHtml(p)}</p>`)
      .join('');

    const multiple = activeModalList.length > 1;
    lightboxNav.style.display = multiple ? 'flex' : 'none';
    lightboxPrev.disabled = modalIndex <= 0;
    lightboxNext.disabled = modalIndex >= activeModalList.length - 1;

    if (lightboxStagePrev && lightboxStageNext) {
      lightboxStagePrev.classList.toggle('is-shown', isPhotoModal && multiple);
      lightboxStageNext.classList.toggle('is-shown', isPhotoModal && multiple);
      lightboxStagePrev.disabled = modalIndex <= 0;
      lightboxStageNext.disabled = modalIndex >= activeModalList.length - 1;
    }
  }

  function openModal(groupKey, index) {
    const list = modalGroups[groupKey];
    if (!list || !list.length) return;
    isPhotoModal = true;
    lightboxBackdrop.classList.toggle('lightbox-backdrop--photo', isPhotoModal);
    activeModalList = list;
    modalIndex = Math.max(0, Math.min(index, list.length - 1));
    updateModalContent();
    lightboxBackdrop.classList.add('is-open');
    lightboxBackdrop.setAttribute('aria-hidden', 'false');
    lightboxCloseBtn.focus();
  }

  function stepModal(delta) {
    const nextIdx = modalIndex + delta;
    if (nextIdx >= 0 && nextIdx < activeModalList.length) {
      modalIndex = nextIdx;
      updateModalContent();
    }
  }

  function closeModal() {
    lightboxBackdrop.classList.remove('is-open');
    lightboxBackdrop.setAttribute('aria-hidden', 'true');
  }

  // Event Listeners
  document.addEventListener('click', function (e) {
    const navTrigger = e.target.closest('[data-scroll-nav]');
    if (navTrigger) {
      e.preventDefault();
      const targetId = navTrigger.getAttribute('data-scroll-nav');
      scrollToSection(targetId);
    }
  });

  hamburgerBtn.addEventListener('click', function () {
    const isOpen = mobileDrawerEl.classList.contains('is-open');
    setDrawerOpen(!isOpen);
  });

  mobileDrawerEl.addEventListener('click', function (e) {
    if (e.target === mobileDrawerEl) {
      setDrawerOpen(false);
    }
  });

  footerPrevBtn.addEventListener('click', function () {
    stepSection(-1);
  });
  footerNextBtn.addEventListener('click', function () {
    stepSection(1);
  });
  footerMobilePrev.addEventListener('click', function () {
    stepSection(-1);
  });
  footerMobileNext.addEventListener('click', function () {
    stepSection(1);
  });
  if (floatingTopBtn) {
    floatingTopBtn.addEventListener('click', function () {
      scrollToSection('home');
    });
  }

  mainEl.addEventListener('click', function (e) {
    const modalTrigger = e.target.closest('[data-modal-group][data-modal-index]');
    if (modalTrigger) {
      const group = modalTrigger.getAttribute('data-modal-group');
      const idx = parseInt(modalTrigger.getAttribute('data-modal-index'), 10);
      if (group && !Number.isNaN(idx)) {
        openModal(group, idx);
      }
      return;
    }

    const galleryBtn = e.target.closest('[data-gallery-filter]');
    if (galleryBtn) {
      currentGalleryFilter = galleryBtn.getAttribute('data-gallery-filter') || 'All';
      document.getElementById('gallery-filters').querySelectorAll('[data-gallery-filter]').forEach((b) => {
        const active = b.getAttribute('data-gallery-filter') === currentGalleryFilter;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      document.getElementById('gallery-grid').innerHTML = buildGalleryCardsHtml(true);
    }
  });

  lightboxCloseBtn.addEventListener('click', closeModal);
  lightboxBackdrop.addEventListener('click', function (e) {
    if (e.target === lightboxBackdrop) closeModal();
  });

  lightboxPrev.addEventListener('click', function () {
    stepModal(-1);
  });

  lightboxNext.addEventListener('click', function () {
    stepModal(1);
  });

  if (lightboxStagePrev && lightboxStageNext) {
    lightboxStagePrev.addEventListener('click', function () {
      stepModal(-1);
    });
    lightboxStageNext.addEventListener('click', function () {
      stepModal(1);
    });
  }

  window.addEventListener('resize', function () {
    if (lightboxBackdrop.classList.contains('is-open') && isPhotoModal) {
      fitPhotoToStage();
    }
  });

  document.addEventListener('keydown', function (e) {
    const modalOpen = lightboxBackdrop.classList.contains('is-open');
    const drawerOpen = mobileDrawerEl.classList.contains('is-open');

    if (e.key === 'Escape') {
      if (modalOpen) closeModal();
      if (drawerOpen) setDrawerOpen(false);
      return;
    }

    if (modalOpen) {
      if (e.key === 'ArrowLeft') stepModal(-1);
      else if (e.key === 'ArrowRight') stepModal(1);
    }
  });

  // Initial Boot
  renderSinglePage();

  window.addEventListener('hashchange', function () {
    const hash = (window.location.hash || '#home').replace(/^#\/?/, '').toLowerCase();
    if (DATA.pages.some((p) => p.id === hash)) {
      scrollToSection(hash);
    }
  });

  const initialHash = (window.location.hash || '').replace(/^#\/?/, '').toLowerCase();
  if (initialHash && DATA.pages.some((p) => p.id === initialHash) && initialHash !== 'home') {
    window.requestAnimationFrame(function () {
      scrollToSection(initialHash, true);
    });
  }
})();
