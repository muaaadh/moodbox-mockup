/* =========================================================
   MOOD BOX — interactions
   Vanilla JS · IntersectionObserver · rAF · no libraries
   ========================================================= */
(function () {
  'use strict';

  var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* =====================================================
     NAV — scrolled state
     ===================================================== */
  var nav = $('#nav');
  function onScroll() {
    if (window.scrollY > 40) nav.classList.add('scrolled');
    else nav.classList.remove('scrolled');
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* =====================================================
     MOBILE MENU
     ===================================================== */
  var hamburger = $('#hamburger');
  var mobileMenu = $('#mobileMenu');
  var mobileScrim = $('#mobileScrim');
  var menuLinks = $$('.mobile-menu__links a');
  var lastFocusBeforeMenu = null;
  // Background regions to hide from AT / take out of tab order while the menu is open.
  var bgRegions = [$('#main'), $('.footer')].filter(Boolean);

  function setBackgroundInert(on) {
    bgRegions.forEach(function (el) {
      if (on) {
        el.setAttribute('inert', '');           // native where supported
        el.setAttribute('aria-hidden', 'true'); // AT + fallback
      } else {
        el.removeAttribute('inert');
        el.removeAttribute('aria-hidden');
      }
    });
  }

  function openMenu() {
    lastFocusBeforeMenu = document.activeElement;
    mobileScrim.hidden = false;
    mobileMenu.setAttribute('aria-hidden', 'false');
    // force reflow so transition runs
    void mobileMenu.offsetWidth;
    mobileMenu.classList.add('open');
    mobileScrim.classList.add('open');
    hamburger.setAttribute('aria-expanded', 'true');
    hamburger.setAttribute('aria-label', 'Close menu');
    document.body.style.overflow = 'hidden';
    setBackgroundInert(true);
    // focus first link
    if (menuLinks[0]) menuLinks[0].focus();
    document.addEventListener('keydown', menuKeydown);
  }

  function closeMenu() {
    mobileMenu.classList.remove('open');
    mobileScrim.classList.remove('open');
    mobileMenu.setAttribute('aria-hidden', 'true');
    hamburger.setAttribute('aria-expanded', 'false');
    hamburger.setAttribute('aria-label', 'Open menu');
    document.body.style.overflow = '';
    setBackgroundInert(false);
    document.removeEventListener('keydown', menuKeydown);
    window.setTimeout(function () { mobileScrim.hidden = true; }, 300);
    if (lastFocusBeforeMenu) lastFocusBeforeMenu.focus();
  }

  function menuKeydown(e) {
    if (e.key === 'Escape') { closeMenu(); return; }
    if (e.key === 'Tab') {
      var focusables = [hamburger].concat(menuLinks);
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  hamburger.addEventListener('click', function () {
    if (hamburger.getAttribute('aria-expanded') === 'true') closeMenu();
    else openMenu();
  });
  mobileScrim.addEventListener('click', closeMenu);
  menuLinks.forEach(function (a) { a.addEventListener('click', closeMenu); });

  /* =====================================================
     SCROLL-REVEAL (staggered cascade)
     ===================================================== */
  var revealEls = $$('.reveal');
  if (prefersReduced || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  } else {
    var revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        // stagger siblings within the same parent
        var siblings = Array.prototype.slice.call(el.parentNode.children).filter(function (c) {
          return c.classList && c.classList.contains('reveal');
        });
        var idx = siblings.indexOf(el);
        el.style.transitionDelay = (Math.max(0, idx) * 60) + 'ms';
        el.classList.add('in');
        revealObs.unobserve(el);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(function (el) { revealObs.observe(el); });
  }

  /* =====================================================
     SCROLL-SPY (active nav link)
     ===================================================== */
  var spyLinks = $$('.nav__links a[data-spy]');
  var spyMap = {};
  spyLinks.forEach(function (l) { spyMap[l.getAttribute('data-spy')] = l; });
  // Map the Process section (no own nav link) to the nearest preceding link
  // (Services) so the active underline never goes blank mid-page.
  if (spyMap.services) spyMap.process = spyMap.services;
  var spySections = ['services', 'gallery', 'process', 'why', 'contact']
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);

  if ('IntersectionObserver' in window) {
    var spyObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          spyLinks.forEach(function (l) { l.classList.remove('active'); });
          var active = spyMap[entry.target.id];
          if (active) active.classList.add('active');
        }
      });
    }, { rootMargin: '-30% 0px -55% 0px', threshold: 0 });
    spySections.forEach(function (s) { spyObs.observe(s); });
  }

  /* =====================================================
     SERVICES — cursor-tracked inner glow (--mx/--my)
     ===================================================== */
  if (!prefersReduced) {
    $$('.service').forEach(function (card) {
      card.addEventListener('mousemove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
        card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
      });
    });
  }

  /* =====================================================
     PROCESS — fill the connecting line on reveal
     ===================================================== */
  var timeline = $('.timeline');
  if (timeline) {
    if (prefersReduced || !('IntersectionObserver' in window)) {
      timeline.classList.add('in');
    } else {
      var tlObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { timeline.classList.add('in'); tlObs.disconnect(); }
        });
      }, { threshold: 0.4 });
      tlObs.observe(timeline);
    }
  }

  /* =====================================================
     COUNT-UP STATS
     ===================================================== */
  var statEls = $$('.stat__num');
  function animateCount(el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    var suffix = el.getAttribute('data-suffix') || '';
    if (prefersReduced) { el.textContent = target + suffix; el.classList.add('done'); return; }
    var dur = 1600;
    var start = null;
    function frame(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3); // ease-out cubic
      el.textContent = Math.round(eased * target) + suffix;
      if (p < 1) requestAnimationFrame(frame);
      else { el.textContent = target + suffix; el.classList.add('done'); }
    }
    requestAnimationFrame(frame);
  }
  if (statEls.length) {
    if (!('IntersectionObserver' in window)) {
      statEls.forEach(animateCount);
    } else {
      var statObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { animateCount(entry.target); statObs.unobserve(entry.target); }
        });
      }, { threshold: 0.6 });
      statEls.forEach(function (el) { statObs.observe(el); });
    }
  }

  /* =====================================================
     LIGHTBOX (vanilla)
     ===================================================== */
  var lightbox = $('#lightbox');
  var lbImg = $('#lbImg');
  var lbCap = $('#lbCap');
  var lbClose = $('#lbClose');
  var lbPrev = $('#lbPrev');
  var lbNext = $('#lbNext');
  var galleryItems = $$('.gallery-item');
  var currentIndex = -1;
  var lastFocusBeforeLb = null;

  function openLightbox(index) {
    currentIndex = index;
    var item = galleryItems[index];
    lastFocusBeforeLb = item;
    var src = item.getAttribute('data-full');
    var cap = item.getAttribute('data-caption');
    lbImg.src = src;
    lbImg.alt = cap || '';
    lbCap.textContent = cap || '';
    lightbox.hidden = false;
    void lightbox.offsetWidth;
    lightbox.classList.add('open');
    document.body.style.overflow = 'hidden';
    lbClose.focus();
    document.addEventListener('keydown', lbKeydown);
  }

  function closeLightbox() {
    lightbox.classList.remove('open');
    document.body.style.overflow = '';
    document.removeEventListener('keydown', lbKeydown);
    window.setTimeout(function () { lightbox.hidden = true; lbImg.src = ''; }, 300);
    if (lastFocusBeforeLb) lastFocusBeforeLb.focus();
  }

  function step(dir) {
    currentIndex = (currentIndex + dir + galleryItems.length) % galleryItems.length;
    var item = galleryItems[currentIndex];
    lastFocusBeforeLb = item;
    lbImg.src = item.getAttribute('data-full');
    var cap = item.getAttribute('data-caption');
    lbImg.alt = cap || '';
    lbCap.textContent = cap || '';
  }

  function lbKeydown(e) {
    if (e.key === 'Escape') { closeLightbox(); }
    else if (e.key === 'ArrowRight') { step(1); }
    else if (e.key === 'ArrowLeft') { step(-1); }
    else if (e.key === 'Tab') {
      // trap focus among the three controls
      var f = [lbClose, lbPrev, lbNext];
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  galleryItems.forEach(function (item, i) {
    item.addEventListener('click', function () { openLightbox(i); });
    item.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(i); }
    });
  });
  lbClose.addEventListener('click', closeLightbox);
  lbPrev.addEventListener('click', step.bind(null, -1));
  lbNext.addEventListener('click', step.bind(null, 1));
  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox) closeLightbox();
  });

  /* =====================================================
     CONTACT FORM — mock validation + success
     ===================================================== */
  var form = $('#bookingForm');
  var submitBtn = $('#submitBtn');
  var toast = $('#toast');
  var toastMsg = $('#toastMsg');
  var toastTimer = null;
  var TOAST_MESSAGE = 'Thanks! We’ll be in touch on WhatsApp shortly.';

  var validators = {
    name: function (v) { return v.trim().length >= 2 ? '' : 'Please enter your name.'; },
    phone: function (v) { return /[0-9]{6,}/.test(v.replace(/\s/g, '')) ? '' : 'Enter a valid phone number.'; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Enter a valid email address.'; },
    eventType: function (v) { return v ? '' : 'Please choose an event type.'; },
    eventDate: function (v) { return v ? '' : 'Please pick a date.'; },
    vision: function (v) { return v.trim().length >= 4 ? '' : 'Tell us a little about your vision.'; }
  };

  function fieldWrap(input) { return input.closest('.field'); }

  function validateField(input) {
    var name = input.name;
    if (!validators[name]) return true;
    var msg = validators[name](input.value);
    var wrap = fieldWrap(input);
    var err = wrap ? wrap.querySelector('.field__err') : null;
    if (msg) {
      wrap.classList.add('invalid');
      if (err) err.textContent = msg;
      input.setAttribute('aria-invalid', 'true');
      return false;
    } else {
      wrap.classList.remove('invalid', 'shake');
      if (err) err.textContent = '';
      input.setAttribute('aria-invalid', 'false');
      return true;
    }
  }

  // validate on blur
  $$('#bookingForm [required]').forEach(function (input) {
    input.addEventListener('blur', function () { validateField(input); });
    input.addEventListener('input', function () {
      if (fieldWrap(input).classList.contains('invalid')) validateField(input);
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var required = $$('#bookingForm [required]');
    var firstInvalid = null;
    required.forEach(function (input) {
      var ok = validateField(input);
      if (!ok && !firstInvalid) firstInvalid = input;
    });

    if (firstInvalid) {
      var wrap = fieldWrap(firstInvalid);
      if (!prefersReduced) {
        wrap.classList.add('shake');
        window.setTimeout(function () { wrap.classList.remove('shake'); }, 450);
      }
      firstInvalid.focus();
      return;
    }

    // success: morph button to checkmark, show toast
    submitBtn.classList.add('success');
    submitBtn.setAttribute('aria-label', 'Sent');
    showToast();

    // reset after a beat
    window.setTimeout(function () {
      form.reset();
      submitBtn.classList.remove('success');
      submitBtn.removeAttribute('aria-label');
      $$('#bookingForm .field').forEach(function (f) { f.classList.remove('invalid', 'shake'); });
      $$('#bookingForm .field__err').forEach(function (er) { er.textContent = ''; });
    }, 3200);
  });

  function showToast() {
    // Set the message AFTER the region is already in the a11y tree so the
    // text change is observed and announced by screen readers.
    if (toastMsg) {
      toastMsg.textContent = '';
      // next frame: write the message so it registers as a change
      window.requestAnimationFrame(function () { toastMsg.textContent = TOAST_MESSAGE; });
    }
    void toast.offsetWidth;
    toast.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('show');
    }, 4500);
  }

  /* =====================================================
     Smooth anchor scroll offset (account for sticky nav)
     handled natively via scroll-behavior; nothing extra needed
     ===================================================== */
})();
