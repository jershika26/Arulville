(function () {
  const DATA = window.ARULVILLE_DATA;
  if (!DATA) return;

  const mainEl = document.getElementById('app-main');
  const desktopNavEl = document.getElementById('desktop-nav');
  const mobileDrawerEl = document.getElementById('mobile-drawer');
  const mobileDrawerListEl = document.getElementById('mobile-drawer-list');
  const mobileActiveLabelEl = document.getElementById('mobile-active-label');
  const hamburgerBtn = document.getElementById('hamburger-btn');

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

  // Words that should not be left hanging at the end of a line.
  const LEADING_WORDS = new Set(
    ('a an the of to in on at by for from with and or but nor as is are be not no its our it ' +
      'has have was we that this these can may might must should do does did into than between within beneath').split(' ')
  );

  // Names and word pairs that must stay on one line.
  const FIXED_PHRASES = [
    'East Coast Road',
    'Bay of Bengal',
    'Tamil Nadu',
    'Edakalinadu Island',
    'Cheyyur Taluk',
    'Chengalpattu District',
    'architectural legacy',
    'Vedanta studies',
    'Khaleej Times',
    'Deccan Chronicle',
    'Antony Raj',
    'beach house',
    'hilltop cottage',
    'open spaces',
    'built form',
    'carry forward',
    'prevailing winds',
  ];

  // Longest run of characters kept on one line. Phones need a shorter limit.
  const MAX_GROUP = Math.min(window.screen.width, window.screen.height) >= 600 ? 32 : 24;

  // Headings and photo titles are set larger, so their groups are shorter.
  const TITLE_GROUP = 18;

  // Adds invisible no-break characters so lines wrap between phrases.
  // The wording itself is never altered.
  function keepPhrases(text, limit = MAX_GROUP) {
    let str = String(text);
    FIXED_PHRASES.forEach((name) => {
      str = str.split(name).join(name.replace(/ /g, '\u00a0'));
    });

    const words = str.split(' ');
    let out = words[words.length - 1];
    let group = out.length;
    for (let i = words.length - 2; i >= 0; i -= 1) {
      const word = words[i];
      const size = word.length + 1 + group;
      const leads = LEADING_WORDS.has(word.split('—').pop().toLowerCase());
      const startsSentence = i > 0 && /[.?!:]$/.test(words[i - 1]);
      const isLastPair = i === words.length - 2;
      const join = words[i + 1] === '—' || ((leads || startsSentence || isLastPair) && size <= limit);
      out = word + (join ? '\u00a0' : ' ') + out;
      group = join ? size : word.length;
    }

    return out.replace(/—/g, '\u2060—').replace(/(\w)-(?=\w)/g, '$1-\u2060');
  }

  function textHtml(text, limit) {
    return escapeHtml(keepPhrases(text, limit));
  }

  function getPageIndex(id) {
    return DATA.pages.findIndex((p) => p.id === id);
  }

  function getPagePath(id) {
    return id === 'home' ? 'index.html' : `${id}.html`;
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
          `<a class="desktop-nav-link" href="${getPagePath(p.id)}" data-page-link="${p.id}">${p.label}</a>`
      )
      .join('');

    const galleryPage = DATA.pages.find((p) => p.id === 'gallery');
    const galleryLink = galleryPage
      ? `<span class="nav-divider" aria-hidden="true"></span>
         <a class="desktop-nav-link desktop-nav-gallery" href="${getPagePath(galleryPage.id)}" data-page-link="${galleryPage.id}">${galleryPage.label}</a>`
      : '';

    desktopNavEl.innerHTML = mainLinks + galleryLink;

    mobileDrawerListEl.innerHTML = DATA.pages
      .map(
        (p) => `
        <li>
          <a class="mobile-drawer-link" href="${getPagePath(p.id)}" data-page-link="${p.id}">
            <span>${p.label}</span>
            <span class="mobile-drawer-num">${p.num}</span>
          </a>
        </li>`
      )
      .join('');
  }

  function updateActiveChrome(sectionId) {
    if (!sectionId) return;

    const idx = getPageIndex(sectionId);
    const activePage = DATA.pages[idx] || DATA.pages[0];

    desktopNavEl.querySelectorAll('[data-page-link]').forEach((el) => {
      const active = el.getAttribute('data-page-link') === activePage.id;
      el.classList.toggle('is-active', active);
      if (active) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    });

    mobileDrawerListEl.querySelectorAll('[data-page-link]').forEach((el) => {
      const active = el.getAttribute('data-page-link') === activePage.id;
      el.classList.toggle('is-active', active);
      if (active) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    });

    mobileActiveLabelEl.textContent = activePage.label;
  }

  function galleryStyleCardHtml(opts) {
    const animStyle = opts.animateFilter ? ` style="animation-delay:${opts.index * 55}ms"` : '';
    const imgStyle = opts.position ? ` style="object-position:${escapeHtml(opts.position)}"` : '';
    const extraClass = opts.animateFilter ? ' gallery-card--filtered' : '';

    const tag = opts.isStatic ? 'div' : 'button';
    const triggerAttrs = opts.isStatic
      ? 'class="gallery-card-btn gallery-card-btn--static"'
      : `type="button"
          class="gallery-card-btn"
          data-modal-group="${escapeHtml(opts.groupKey)}"
          data-modal-index="${opts.index}"
          aria-label="Enlarge photograph: ${escapeHtml(opts.title)}"`;

    return `
      <figure class="gallery-card${extraClass}"${animStyle}>
        <${tag}
          ${triggerAttrs}
        >
          <img
            class="gallery-card-img"
            src="${escapeHtml(opts.src)}"
            alt="${escapeHtml(opts.title)}"${imgStyle}
            loading="lazy"
          />
          <figcaption class="gallery-card-overlay">
            <h3 class="gallery-card-title">${textHtml(opts.title, TITLE_GROUP)}</h3>
            ${opts.meta ? `<span class="gallery-card-meta">${escapeHtml(opts.meta)}</span>` : ''}
          </figcaption>
        </${tag}>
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
      isStatic: true,
    });
  }

  function renderHomeSection() {
    return `
      <section class="page-stage page-stage--home" id="home" data-section-id="home" aria-label="Home — Arulville">
        <h1 class="skip-link">Arulville — An Architectural Legacy</h1>
        <div class="home-hero">
          <div class="home-hero-media">
            <img
              class="home-hero-img-desktop"
              src="assets/hero-desktop.jpg"
              alt="Arulville brick-jali entrance gateway beneath mature trees"
            />
            <img
              class="home-hero-img-mobile"
              src="assets/hero-mobile-banner.png"
              alt="Arulville brick-jali entrance gateway beneath mature trees"
            />
            <div class="home-hero-mobile-scrim" aria-hidden="true"></div>
            <img
              class="home-hero-mobile-wordmark"
              src="assets/hero-mobile-wordmark.png"
              alt="Arulville — An Architectural Legacy"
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
            <h1 class="page-title" id="about-title">${textHtml(d.title, TITLE_GROUP)}</h1>
            <p class="page-subtitle">${textHtml(d.subtitle)}</p>
          </header>

          <div class="photo-grid photo-grid--two">
            ${d.photos.map((p, i) => photoCardHtml(p, i, 'about')).join('')}
          </div>

          <div class="prose-block">
            ${d.paragraphs.map((p) => `<p>${textHtml(p)}</p>`).join('')}
          </div>
        </div>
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
            <h1 class="page-title" id="philosophy-title">${textHtml(d.title, TITLE_GROUP)}</h1>
            <p class="page-subtitle">${textHtml(d.subtitle)}</p>
          </header>

          <div class="photo-grid photo-grid--three">
            ${d.photos.map((p, i) => photoCardHtml(p, i, 'philosophy')).join('')}
          </div>

          <div class="prose-block">
            ${d.paragraphs.map((p) => `<p>${textHtml(p)}</p>`).join('')}
          </div>
        </div>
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
            <h1 class="page-title" id="landscape-title">${textHtml(d.title, TITLE_GROUP)}</h1>
            <p class="page-subtitle">${textHtml(d.subtitle)}</p>
          </header>

          <div class="photo-grid photo-grid--three photo-grid--landscape">
            ${d.photos.map((p, i) => photoCardHtml(p, i, 'landscape')).join('')}
          </div>

          <div class="prose-block">
            ${d.paragraphs.map((p) => `<p>${textHtml(p)}</p>`).join('')}
          </div>
        </div>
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
            <h1 class="page-title" id="legacy-title">${textHtml(d.title, TITLE_GROUP)}</h1>
            <p class="page-subtitle">${textHtml(d.subtitle)}</p>
          </header>

          <div class="photo-grid photo-grid--three legacy-photo-grid">
            ${d.photos.map((p, i) => photoCardHtml(p, i, 'legacy')).join('')}
          </div>

          <div class="prose-block">
            ${d.paragraphs.map((p) => `<p>${textHtml(p)}</p>`).join('')}
            ${d.closing ? `<p class="prose-closing">${escapeHtml(d.closing)}</p>` : ''}
          </div>
        </div>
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
            <h1 class="page-title" id="beyond-title">${textHtml(d.title, TITLE_GROUP)}</h1>
            <p class="page-subtitle">${textHtml(d.subtitle)}</p>
          </header>

          <div class="photo-grid photo-grid--beyond">
            ${d.projects.map((p, i) => photoCardHtml(p, i, 'beyond')).join('')}
          </div>

          <div class="prose-block">
            ${d.paragraphs.map((p) => `<p>${textHtml(p)}</p>`).join('')}
            ${d.closing ? `<p class="prose-closing">${escapeHtml(d.closing)}</p>` : ''}
          </div>
        </div>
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

    // Same cards as the About photos, but clickable. Press clippings are tall,
    // so anchor the crop to the top to keep each headline visible.
    const cardsHtml = d.photos
      .map((p, i) =>
        galleryStyleCardHtml({
          src: p.src,
          title: p.caption,
          meta: p.tag,
          position: 'center top',
          index: i,
          groupKey: 'media',
        })
      )
      .join('');

    return `
      <section class="page-stage" id="media" data-section-id="media" aria-labelledby="media-title">
        <div class="page-content-wrap">
          <header class="page-header-block">
            <h1 class="page-title" id="media-title">${textHtml(d.title, TITLE_GROUP)}</h1>
            <p class="page-subtitle">${textHtml(d.subtitle)}</p>
          </header>

          <div class="photo-grid photo-grid--three">
            ${cardsHtml}
          </div>

          <div class="prose-block">
            <p><strong>${textHtml(d.closingTitle)}</strong></p>
            ${d.closingSub ? `<p class="prose-closing">${escapeHtml(d.closingSub)}</p>` : ''}
          </div>
        </div>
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
          position: item.position,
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
            <h1 class="page-title" id="gallery-title">${textHtml(d.title, TITLE_GROUP)}</h1>
            <p class="page-subtitle">${textHtml(d.subtitle)}</p>
          </header>

          <div class="gallery-tabs" id="gallery-filters" role="tablist" aria-label="Filter gallery photographs">
            ${filtersHtml}
          </div>

          <div class="gallery-grid" id="gallery-grid">
            ${buildGalleryCardsHtml(false)}
          </div>
        </div>
      </section>
    `;
  }

  function initScrollReveals() {
    const targets = Array.from(
      mainEl.querySelectorAll('.page-header-block, .gallery-card, .prose-block')
    );
    if (!targets.length) return;

    targets.forEach((el) => {
      el.classList.add('reveal-item', 'is-revealed');
    });
  }

  function renderRoute(sectionId) {
    const renderers = {
      home: renderHomeSection,
      about: renderAboutSection,
      philosophy: renderPhilosophySection,
      landscape: renderLandscapeSection,
      legacy: renderLegacySection,
      beyond: renderBeyondSection,
      media: renderMediaSection,
      gallery: renderGallerySection,
    };

    currentGalleryFilter = 'All';
    if (!desktopNavEl.children.length) {
      renderNavShell();
    }
    mainEl.innerHTML = (renderers[sectionId] || renderers.home)();
    updateActiveChrome(sectionId);
    initScrollReveals();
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
    lightboxTitle.textContent = keepPhrases(item.title || '');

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
      .map((p) => `<p>${textHtml(p)}</p>`)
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

  hamburgerBtn.addEventListener('click', function () {
    const isOpen = mobileDrawerEl.classList.contains('is-open');
    setDrawerOpen(!isOpen);
  });

  mobileDrawerEl.addEventListener('click', function (e) {
    if (e.target === mobileDrawerEl) {
      setDrawerOpen(false);
    }
  });

  if (floatingTopBtn) {
    floatingTopBtn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    window.addEventListener(
      'scroll',
      function () {
        floatingTopBtn.classList.toggle('is-visible', window.scrollY > 240);
      },
      { passive: true }
    );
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

  const requestedPage = (document.body.dataset.page || 'home').toLowerCase();
  const initialPage = DATA.pages.some((p) => p.id === requestedPage) ? requestedPage : 'home';
  renderRoute(initialPage);
  window.scrollTo({ top: 0, behavior: 'instant' });
})();
