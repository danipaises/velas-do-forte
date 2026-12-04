/* ==========================================================================
   POUSADA VELAS DO FORTE — Interactive Application Script
   Trilingual i18n (PT/ES/EN) · Direct WhatsApp Quote Builder · Modals · Lightbox
   ========================================================================== */

const SITE_CONFIG = {
  // Números oficiais da Pousada Velas do Forte (WhatsApp de reservas + Telefone fixo)
  whatsappNumber: '5522992262312',
  whatsappDisplay: '(22) 99226-2312',
  phoneDisplay: '(22) 2041-7126',
  facebookUrl: 'https://www.facebook.com/pousadavelasdofortecf',
  instagramUrl: 'https://www.instagram.com/pousadavelasdofortecf',
  address: 'Av. Vereador Antônio Ferreira dos Santos, 375 - Braga, Cabo Frio - RJ, 28908-200',
  lat: -22.890946,
  lng: -42.031222
};

(function () {
  const TRANSLATIONS = window.VELAS_TRANSLATIONS || {};
  const state = {
    lang: 'pt',
    suiteFilter: 'all',
    galleryFilter: 'all',
    adults: 2,
    kidsPaid: 0,
    kidsFree: 0,
    payment: 'pix',
    selectedSuiteId: 'any',
    lightboxItems: [],
    lightboxIndex: 0,
    touchStartX: 0
  };

  /* ---------- Utilities ---------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function t() {
    return TRANSLATIONS[state.lang] || TRANSLATIONS.pt;
  }

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function toISODate(date) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  function formatDisplayDate(iso) {
    if (!iso) return '—';
    const [y, m, d] = iso.split('-');
    if (state.lang === 'en') return `${m}/${d}/${y}`;
    return `${d}/${m}/${y}`;
  }

  function diffDays(startIso, endIso) {
    if (!startIso || !endIso) return 0;
    const s = new Date(`${startIso}T12:00:00`);
    const e = new Date(`${endIso}T12:00:00`);
    const ms = e - s;
    return Math.round(ms / (1000 * 60 * 60 * 24));
  }

  function buildWhatsAppUrl(message) {
    return `https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-visible'), 3000);
  }

  /* ---------- Dates Initialization ---------- */
  function initDates() {
    const today = new Date();
    const minIso = toISODate(today);

    const checkinDefault = new Date(today);
    checkinDefault.setDate(today.getDate() + 7);
    const checkoutDefault = new Date(today);
    checkoutDefault.setDate(today.getDate() + 10);

    const ciIso = toISODate(checkinDefault);
    const coIso = toISODate(checkoutDefault);

    ['#quickCheckin', '#qCheckin'].forEach((sel) => {
      const el = $(sel);
      if (el) {
        el.min = minIso;
        el.value = ciIso;
      }
    });

    ['#quickCheckout', '#qCheckout'].forEach((sel) => {
      const el = $(sel);
      if (el) {
        el.min = minIso;
        el.value = coIso;
      }
    });
  }

  /* ---------- Render Dynamic Sections ---------- */
  function renderSuites() {
    const dict = t();
    const grid = $('#suitesGrid');
    if (!grid) return;

    grid.innerHTML = dict.suites
      .map((suite) => {
        const hidden = state.suiteFilter !== 'all' && suite.category !== state.suiteFilter ? 'is-hidden' : '';
        return `
          <article class="suite-card ${hidden}" data-category="${suite.category}" data-suite-id="${suite.id}">
            <div class="suite-card__media" data-open-suite="${suite.id}" role="button" tabindex="0" aria-label="${suite.name}">
              ${suite.photos.length ? `<img src="${suite.photos[0]}" alt="${suite.name} — Pousada Velas do Forte" loading="lazy" />` : `<div class="suite-card__photo-pending">${dict.suitePhotoPending}</div>`}
              <div class="suite-card__tags">
                <span class="suite-tag ${suite.highlight ? 'suite-tag--highlight' : ''}">${suite.tag}</span>
                ${suite.area ? `<span class="suite-tag">${suite.area}</span>` : ''}
              </div>
              ${suite.photos.length ? `<span class="suite-card__photo-count">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>
                ${suite.photos.length}
              </span>` : ''}
            </div>
            <div class="suite-card__body">
              ${suite.capacity || suite.beds ? `<div class="suite-card__meta">
                ${suite.capacity ? `<span>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                  ${suite.capacity}
                </span>` : ''}
                ${suite.beds ? `<span>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/></svg>
                  ${suite.beds}
                </span>` : ''}
              </div>` : ''}
              <h3 class="suite-card__title">${suite.name}</h3>
              <p class="suite-card__inventory">${suite.units} ${suite.units === 1 ? dict.suiteUnitSingular : dict.suiteUnitPlural}</p>
              <p class="suite-card__desc">${suite.desc}</p>
              <div class="suite-card__amenities">
                ${suite.amenities.map((a) => `<span class="amenity-chip">${a}</span>`).join('')}
              </div>
              <div class="suite-card__foot">
                <div class="suite-card__perk">
                  <strong>${dict.suiteDirectPerk}</strong>
                  <span>${dict.suiteDirectSub}</span>
                </div>
                <div class="suite-card__btns">
                  <button type="button" class="btn btn--outline btn--sm" data-open-suite="${suite.id}">${dict.suiteBtnDetails}</button>
                  <button type="button" class="btn btn--whatsapp btn--sm" data-select-suite="${suite.id}">${dict.suiteBtnQuote}</button>
                </div>
              </div>
            </div>
          </article>
        `;
      })
      .join('');

    // Populate "included in all suites" strip
    const allItems = $('#allSuitesItems');
    if (allItems) {
      allItems.innerHTML = dict.allSuitesItems
        .map(
          (item) => `
          <span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#0f6f87" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            ${item}
          </span>`
        )
        .join('');
    }

    // Populate Suite Select in Quote Engine
    const select = $('#qSuite');
    if (select) {
      const currentVal = state.selectedSuiteId || select.value || 'any';
      select.innerHTML =
        `<option value="any">${dict.suiteAnyOption}</option>` +
        dict.suites.map((s) => `<option value="${s.id}">${s.name}${s.capacity ? ` (${s.capacity})` : ''}</option>`).join('');
      select.value = currentVal;
    }
  }

  function renderBentoTags() {
    const dict = t();
    const map = [
      ['#bentoPoolTags', dict.bentoPoolTags, false],
      ['#bentoFoodTags', dict.bentoFoodTags, true],
      ['#bentoParkTags', dict.bentoParkTags, false],
      ['#bentoPatioTags', dict.bentoPatioTags, false]
    ];
    map.forEach(([sel, items, warm]) => {
      const el = $(sel);
      if (el && items) {
        el.innerHTML = items
          .map((txt) => `<span class="bento-spec ${warm ? 'bento-spec--warm' : ''}">${txt}</span>`)
          .join('');
      }
    });
  }

  function renderGallery() {
    const dict = t();
    const grid = $('#galleryGrid');
    if (!grid) return;

    grid.innerHTML = dict.gallery
      .map((item, idx) => {
        const hidden = state.galleryFilter !== 'all' && item.cat !== state.galleryFilter ? 'is-hidden' : '';
        const spanClass = item.span ? `gallery-item--${item.span}` : '';
        return `
          <figure class="gallery-item ${spanClass} ${hidden}" data-gal-cat="${item.cat}" data-gal-idx="${idx}" tabindex="0" role="button" aria-label="${item.label}">
            <img src="${item.src}" alt="${item.label} — Pousada Velas do Forte" loading="lazy" />
            <figcaption class="gallery-item__overlay">
              <span class="gallery-item__label">${item.label}</span>
              <span class="gallery-item__zoom" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
              </span>
            </figcaption>
          </figure>
        `;
      })
      .join('');
  }

  function renderReviews() {
    const dict = t();
    const grid = $('#testimonialsGrid');
    if (!grid) return;

    grid.innerHTML = dict.reviews
      .map(
        (rev) => `
        <article class="testimonial-card">
          <div class="testimonial-card__stars" aria-label="5 stars">★★★★★</div>
          <p class="testimonial-card__quote">“${rev.quote}”</p>
          <div class="testimonial-card__author">
            <div>
              <strong>${rev.author}</strong>
              <span>${rev.origin}</span>
            </div>
            <span class="testimonial-card__score">${rev.score} / 10</span>
          </div>
        </article>
      `
      )
      .join('');
  }

  function renderDistances() {
    const dict = t();
    const panel = $('#distancesPanel');
    if (!panel) return;

    const icons = [
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/></svg>',
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/></svg>',
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>',
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 21c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1 .6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M19.38 20A11.6 11.6 0 0 0 21 14l-9-4-9 4c0 2.9.94 5.34 2.81 7.76"/><path d="M19 13V7a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6"/><path d="M12 10v4"/></svg>',
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>',
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></svg>'
    ];

    panel.innerHTML = dict.distances
      .map(
        (d, idx) => `
        <div class="distance-card ${d.featured ? 'distance-card--featured' : ''}">
          <div class="distance-card__left">
            <div class="distance-card__icon">${icons[idx % icons.length]}</div>
            <div>
              <h4>${d.name}</h4>
              <p>${d.sub}</p>
            </div>
          </div>
          <span class="distance-card__time">${d.time}</span>
        </div>
      `
      )
      .join('');
  }

  function renderFaq() {
    const dict = t();
    const list = $('#faqList');
    if (!list) return;

    list.innerHTML = dict.faqs
      .map(
        (item, idx) => `
        <div class="faq-item ${idx === 0 ? 'is-open' : ''}">
          <button type="button" class="faq-trigger" aria-expanded="${idx === 0 ? 'true' : 'false'}">
            <span>${item.q}</span>
            <span class="faq-trigger__icon" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="6 9 12 15 18 9"/></svg>
            </span>
          </button>
          <div class="faq-panel" style="${idx === 0 ? 'max-height: 260px;' : ''}">
            <div class="faq-panel__inner">${item.a}</div>
          </div>
        </div>
      `
      )
      .join('');
  }

  /* ---------- Language Engine ---------- */
  function applyLanguage(lang) {
    if (!TRANSLATIONS[lang]) lang = 'pt';
    state.lang = lang;
    try {
      localStorage.setItem('velas_lang', lang);
    } catch (_) {}

    const dict = t();
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
    document.title = dict.metaTitle;
    const metaDesc = $('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', dict.metaDesc);

    $$('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (dict[key] !== undefined) el.textContent = dict[key];
    });

    $$('[data-i18n-html]').forEach((el) => {
      const key = el.getAttribute('data-i18n-html');
      if (dict[key] !== undefined) el.innerHTML = dict[key];
    });

    $$('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (dict[key] !== undefined) el.setAttribute('placeholder', dict[key]);
    });

    $$('.lang-btn').forEach((btn) => {
      const active = btn.dataset.lang === lang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    renderSuites();
    renderBentoTags();
    renderGallery();
    renderReviews();
    renderDistances();
    renderFaq();
    updateQuickNights();
    updateQuotePreview();
  }

  /* ---------- Quick Bar & Quote Builder ---------- */
  function updateQuickNights() {
    const ci = $('#quickCheckin')?.value;
    const co = $('#quickCheckout')?.value;
    const nights = diffDays(ci, co);
    const badge = $('#quickNightsBadge');
    if (!badge) return;
    badge.textContent = nights > 0 ? t().nightsLabel(nights) : '';
  }

  function getSelectedSuiteName() {
    const dict = t();
    const id = $('#qSuite')?.value || state.selectedSuiteId;
    if (!id || id === 'any') return dict.suiteAnyOption;
    const found = dict.suites.find((s) => s.id === id);
    return found ? found.name : dict.suiteAnyOption;
  }

  function buildCurrentMessage() {
    const dict = t();
    const checkinIso = $('#qCheckin')?.value;
    const checkoutIso = $('#qCheckout')?.value;
    const nights = diffDays(checkinIso, checkoutIso);

    return dict.waTemplate({
      name: ($('#qName')?.value || '').trim(),
      checkin: formatDisplayDate(checkinIso),
      checkout: formatDisplayDate(checkoutIso),
      nights,
      suite: getSelectedSuiteName(),
      adults: state.adults,
      kidsPaid: state.kidsPaid,
      kidsFree: state.kidsFree,
      pet: Boolean($('#qPet')?.checked),
      payment: state.payment,
      notes: ($('#qNotes')?.value || '').trim()
    });
  }

  function updateQuotePreview() {
    const ci = $('#qCheckin')?.value;
    const co = $('#qCheckout')?.value;
    const nights = diffDays(ci, co);
    const errEl = $('#quoteError');

    if (errEl) {
      const invalid = ci && co && nights <= 0;
      errEl.classList.toggle('is-visible', Boolean(invalid));
    }

    const msg = buildCurrentMessage();
    const bubble = $('#waBubble');
    if (bubble) bubble.textContent = msg;

    const url = buildWhatsAppUrl(msg);
    const sendBtn = $('#waSendBtn');
    if (sendBtn) sendBtn.href = url;

    const fab = $('#waFab');
    if (fab) fab.href = url;

    const mobileBtn = $('#mobileStickyBtn');
    if (mobileBtn) mobileBtn.href = url;
  }

  function selectSuiteAndScroll(suiteId) {
    state.selectedSuiteId = suiteId;
    const select = $('#qSuite');
    if (select) select.value = suiteId;
    updateQuotePreview();
    closeSuiteModal();
    const target = $('#reservar');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  /* ---------- Suite Detail Modal ---------- */
  function openSuiteModal(suiteId) {
    const dict = t();
    const suite = dict.suites.find((s) => s.id === suiteId);
    if (!suite) return;

    const modal = $('#suiteModal');
    const mainImg = $('#suiteModalMainImg');
    const thumbs = $('#suiteModalThumbs');
    const title = $('#suiteModalTitle');
    const meta = $('#suiteModalMeta');
    const desc = $('#suiteModalDesc');
    const list = $('#suiteModalAmenities');
    const cta = $('#suiteModalReserveBtn');

    if (!modal || !mainImg) return;

    const hasPhotos = suite.photos.length > 0;
    const content = mainImg.closest(".suite-modal__content");
    content.classList.toggle("suite-modal__content--no-photos", !hasPhotos);
    if (hasPhotos) mainImg.src = suite.photos[0];
    else mainImg.removeAttribute("src");
    mainImg.alt = hasPhotos ? suite.name : "";

    thumbs.innerHTML = suite.photos
      .map(
        (src, i) => `
        <button type="button" class="suite-modal__thumb ${i === 0 ? 'is-active' : ''}" data-thumb-src="${src}">
          <img src="${src}" alt="${suite.name} ${i + 1}" />
        </button>
      `
      )
      .join('');

    title.textContent = suite.name;
    const facts = [suite.capacity, suite.area, suite.beds].filter(Boolean);
    meta.hidden = facts.length === 0;
    meta.innerHTML = facts.map((fact) => `<span>${fact}</span>`).join(" · ");
    desc.textContent = suite.desc;

    const allItems = [...new Set([...suite.amenities, ...dict.allSuitesItems])];
    list.innerHTML = allItems
      .map(
        (item) => `
        <li>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0f6f87" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          ${item}
        </li>
      `
      )
      .join('');

    cta.onclick = () => selectSuiteAndScroll(suite.id);

    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeSuiteModal() {
    const modal = $('#suiteModal');
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  /* ---------- Gallery Lightbox ---------- */
  function openLightbox(items, startIndex = 0) {
    state.lightboxItems = items;
    state.lightboxIndex = startIndex;
    renderLightboxFrame();
    const modal = $('#lightboxModal');
    if (!modal) return;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function renderLightboxFrame() {
    const item = state.lightboxItems[state.lightboxIndex];
    if (!item) return;
    const img = $('#lightboxImg');
    const caption = $('#lightboxCaption');
    const counter = $('#lightboxCounter');
    if (img) {
      img.src = item.src;
      img.alt = item.label || 'Pousada Velas do Forte';
    }
    if (caption) caption.textContent = item.label || '';
    if (counter) counter.textContent = `${state.lightboxIndex + 1} / ${state.lightboxItems.length}`;
  }

  function stepLightbox(delta) {
    if (!state.lightboxItems.length) return;
    state.lightboxIndex = (state.lightboxIndex + delta + state.lightboxItems.length) % state.lightboxItems.length;
    renderLightboxFrame();
  }

  function closeLightbox() {
    const modal = $('#lightboxModal');
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  /* ---------- Event Listeners ---------- */
  function bindEvents() {
    // Language Switcher
    $$('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyLanguage(btn.dataset.lang));
    });

    // Header scroll shadow
    const header = $('#siteHeader');
    window.addEventListener(
      'scroll',
      () => {
        if (header) header.classList.toggle('is-scrolled', window.scrollY > 18);
      },
      { passive: true }
    );

    // Mobile drawer
    const drawer = $('#mobileDrawer');
    const openDrawer = () => {
      if (!drawer) return;
      drawer.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    };
    const closeDrawer = () => {
      if (!drawer) return;
      drawer.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    };
    $('#menuToggle')?.addEventListener('click', openDrawer);
    $('#drawerClose')?.addEventListener('click', closeDrawer);
    $('#drawerBackdrop')?.addEventListener('click', closeDrawer);
    $$('#mobileDrawer a').forEach((a) => a.addEventListener('click', closeDrawer));

    // Quick Booking Bar
    $('#quickCheckin')?.addEventListener('change', (e) => {
      const ci = e.target.value;
      const coEl = $('#quickCheckout');
      if (coEl && diffDays(ci, coEl.value) <= 0) {
        const next = new Date(`${ci}T12:00:00`);
        next.setDate(next.getDate() + 2);
        coEl.value = toISODate(next);
      }
      updateQuickNights();
    });
    $('#quickCheckout')?.addEventListener('change', updateQuickNights);

    $('#quickQuoteForm')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const ci = $('#quickCheckin').value;
      const co = $('#quickCheckout').value;
      const preset = $('#quickGuests').value;
      const pay = $('#quickPayment').value;

      $('#qCheckin').value = ci;
      $('#qCheckout').value = co;

      if (preset === 'couple') { state.adults = 2; state.kidsPaid = 0; state.kidsFree = 0; }
      else if (preset === 'couple_kid') { state.adults = 2; state.kidsPaid = 1; state.kidsFree = 0; }
      else if (preset === 'three') { state.adults = 3; state.kidsPaid = 0; state.kidsFree = 0; }
      else if (preset === 'family') { state.adults = 3; state.kidsPaid = 2; state.kidsFree = 0; }
      else if (preset === 'solo') { state.adults = 1; state.kidsPaid = 0; state.kidsFree = 0; }

      $('#valAdults').textContent = state.adults;
      $('#valKidsPaid').textContent = state.kidsPaid;
      $('#valKidsFree').textContent = state.kidsFree;

      state.payment = pay;
      $$('.pay-option').forEach((opt) => {
        const isMatch = opt.dataset.pay === pay;
        opt.classList.toggle('is-selected', isMatch);
        const inp = $('input', opt);
        if (inp) inp.checked = isMatch;
      });

      updateQuotePreview();
      $('#reservar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // Suite Filter Pills
    $$('[data-suite-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.suiteFilter = btn.dataset.suiteFilter;
        $$('[data-suite-filter]').forEach((b) => b.classList.toggle('is-active', b === btn));
        renderSuites();
      });
    });

    // Suite Cards Delegation
    $('#suitesGrid')?.addEventListener('click', (e) => {
      const openBtn = e.target.closest('[data-open-suite]');
      if (openBtn) {
        openSuiteModal(openBtn.dataset.openSuite);
        return;
      }
      const quoteBtn = e.target.closest('[data-select-suite]');
      if (quoteBtn) {
        selectSuiteAndScroll(quoteBtn.dataset.selectSuite);
      }
    });

    // Suite Modal Controls
    $('#suiteModalClose')?.addEventListener('click', closeSuiteModal);
    $('#suiteModalBackdrop')?.addEventListener('click', closeSuiteModal);
    $('#suiteModalThumbs')?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-thumb-src]');
      if (!btn) return;
      $('#suiteModalMainImg').src = btn.dataset.thumbSrc;
      $$('#suiteModalThumbs .suite-modal__thumb').forEach((b) => b.classList.toggle('is-active', b === btn));
    });

    // Gallery Filter Pills
    $$('[data-gal-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.galleryFilter = btn.dataset.galFilter;
        $$('[data-gal-filter]').forEach((b) => b.classList.toggle('is-active', b === btn));
        renderGallery();
      });
    });

    // Gallery & Featured Photo Lightbox triggers
    $('#galleryGrid')?.addEventListener('click', (e) => {
      const card = e.target.closest('[data-gal-idx]');
      if (!card) return;
      const items = t().gallery;
      const idx = Number(card.dataset.galIdx);
      openLightbox(items, idx);
    });

    $$('[data-lightbox-src]').forEach((el) => {
      el.addEventListener('click', () => {
        const src = el.dataset.lightboxSrc;
        const items = t().gallery;
        const foundIdx = items.findIndex((i) => i.src === src);
        if (foundIdx >= 0) openLightbox(items, foundIdx);
        else openLightbox([{ src, label: el.dataset.lightboxLabel || 'Pousada Velas do Forte' }], 0);
      });
    });

    // Lightbox Controls & Swipe
    $('#lightboxClose')?.addEventListener('click', closeLightbox);
    $('#lightboxBackdrop')?.addEventListener('click', closeLightbox);
    $('#lightboxPrev')?.addEventListener('click', () => stepLightbox(-1));
    $('#lightboxNext')?.addEventListener('click', () => stepLightbox(1));

    const lbModal = $('#lightboxModal');
    lbModal?.addEventListener('touchstart', (e) => {
      state.touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });
    lbModal?.addEventListener('touchend', (e) => {
      const diff = e.changedTouches[0].screenX - state.touchStartX;
      if (Math.abs(diff) > 45) stepLightbox(diff < 0 ? 1 : -1);
    }, { passive: true });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeSuiteModal();
        closeLightbox();
        closeDrawer();
      }
      if ($('#lightboxModal')?.classList.contains('is-open')) {
        if (e.key === 'ArrowRight') stepLightbox(1);
        if (e.key === 'ArrowLeft') stepLightbox(-1);
      }
    });

    // Quote Form Inputs
    ['#qName', '#qCheckin', '#qCheckout', '#qSuite', '#qPet', '#qNotes'].forEach((sel) => {
      const el = $(sel);
      if (!el) return;
      el.addEventListener('input', updateQuotePreview);
      el.addEventListener('change', () => {
        if (sel === '#qSuite') state.selectedSuiteId = el.value;
        updateQuotePreview();
      });
    });

    // Stepper Buttons
    $$('[data-step-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.stepTarget;
        const delta = Number(btn.dataset.stepDelta);
        if (target === 'adults') {
          state.adults = Math.min(8, Math.max(1, state.adults + delta));
          $('#valAdults').textContent = state.adults;
        } else if (target === 'kidsPaid') {
          state.kidsPaid = Math.min(5, Math.max(0, state.kidsPaid + delta));
          $('#valKidsPaid').textContent = state.kidsPaid;
        } else if (target === 'kidsFree') {
          state.kidsFree = Math.min(4, Math.max(0, state.kidsFree + delta));
          $('#valKidsFree').textContent = state.kidsFree;
        }
        updateQuotePreview();
      });
    });

    // Payment Radio Cards
    $$('.pay-option').forEach((card) => {
      card.addEventListener('click', () => {
        state.payment = card.dataset.pay;
        $$('.pay-option').forEach((c) => c.classList.toggle('is-selected', c === card));
        const radio = $('input', card);
        if (radio) radio.checked = true;
        updateQuotePreview();
      });
    });

    // Copy WhatsApp Message
    $('#waCopyBtn')?.addEventListener('click', async () => {
      const msg = buildCurrentMessage();
      try {
        await navigator.clipboard.writeText(msg);
      } catch (_) {
        const ta = document.createElement('textarea');
        ta.value = msg;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      showToast(t().qCopied);
    });

    // FAQ Accordion Delegation
    $('#faqList')?.addEventListener('click', (e) => {
      const trigger = e.target.closest('.faq-trigger');
      if (!trigger) return;
      const item = trigger.closest('.faq-item');
      const panel = $('.faq-panel', item);
      const isOpen = item.classList.contains('is-open');

      $$('#faqList .faq-item').forEach((other) => {
        other.classList.remove('is-open');
        $('.faq-trigger', other)?.setAttribute('aria-expanded', 'false');
        const p = $('.faq-panel', other);
        if (p) p.style.maxHeight = '0px';
      });

      if (!isOpen) {
        item.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
        if (panel) panel.style.maxHeight = `${panel.scrollHeight + 12}px`;
      }
    });
  }

  /* ---------- Scroll Reveal & Animated Score Bars ---------- */
  function initObservers() {
    const revealEls = $$('.reveal');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 }
      );
      revealEls.forEach((el) => io.observe(el));

      const scorecard = $('#scorecard');
      if (scorecard) {
        const barIo = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                $$('.score-row__fill', scorecard).forEach((bar) => {
                  bar.style.width = `${bar.dataset.score}%`;
                });
                barIo.unobserve(scorecard);
              }
            });
          },
          { threshold: 0.25 }
        );
        barIo.observe(scorecard);
      }
    } else {
      revealEls.forEach((el) => el.classList.add('is-visible'));
      $$('.score-row__fill').forEach((bar) => {
        bar.style.width = `${bar.dataset.score}%`;
      });
    }
  }

  /* ---------- Bootstrap ---------- */
  document.addEventListener('DOMContentLoaded', () => {
    initDates();
    bindEvents();

    // Detect initial language from URL ?lang= or localStorage
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get('lang');
    let savedLang = 'pt';
    try {
      savedLang = localStorage.getItem('velas_lang') || 'pt';
    } catch (_) {}
    applyLanguage(urlLang && TRANSLATIONS[urlLang] ? urlLang : savedLang);

    // Wire social & contact links from SITE_CONFIG
    $$('[data-social="facebook"]').forEach((a) => (a.href = SITE_CONFIG.facebookUrl));
    $$('[data-social="instagram"]').forEach((a) => (a.href = SITE_CONFIG.instagramUrl));

    initObservers();
  });
})();
