/* ==========================================================================
   CH.06 UI
   Clocks and timecode, header (active channel, progress, in-page links),
   program guide dialog, FX switch, cursor label, copy-email.
   None of this needs GSAP.
   ========================================================================== */
(function () {
  'use strict';

  var CH06 = window.CH06;
  var $ = CH06.$;
  var $$ = CH06.$$;
  var pad = CH06.pad;

  /* ---- Clocks (Western Indonesia Time, UTC+7) --------------------------- */
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function jakartaNow() {
    return new Date(Date.now() + 7 * 3600 * 1000);
  }

  function initClocks() {
    var clocks = $$('[data-clock]');
    var dates = $$('[data-date]');
    var years = $$('[data-year]');

    function tick() {
      var d = jakartaNow();
      var time = pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds());
      clocks.forEach(function (el) {
        el.textContent = time;
      });
      var date = MONTHS[d.getUTCMonth()] + ' ' + pad(d.getUTCDate()) + ' ' + d.getUTCFullYear();
      dates.forEach(function (el) {
        el.textContent = date;
      });
      years.forEach(function (el) {
        el.textContent = d.getUTCFullYear();
      });
    }

    tick();
    setInterval(tick, 1000);
  }

  /* TV timecode: HH:MM:SS:FF since the page loaded, only while the hero is visible. */
  function initTimecode() {
    var els = $$('[data-timecode]');
    var hero = $('#on-air');
    if (!els.length || !hero) return;
    var started = performance.now();
    var timer = 0;

    function render() {
      var t = (performance.now() - started) / 1000;
      var frames = Math.floor((t % 1) * 30);
      var s = Math.floor(t);
      var text = pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60) + ':' + pad(frames);
      els.forEach(function (el) {
        el.textContent = text;
      });
    }

    function setRunning(run) {
      if (run && !timer) timer = setInterval(render, 100);
      if (!run && timer) {
        clearInterval(timer);
        timer = 0;
      }
    }

    render();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        setRunning(entries[0].isIntersecting);
      }).observe(hero);
    } else {
      setRunning(true);
    }
  }

  /* ---- Active channel -------------------------------------------------- */
  /* A section is "on air" when it crosses the middle of the viewport. When two do
     (the hero stays pinned while the profile slides over it), the later one wins. */
  function initActiveSection() {
    var sections = $$('[data-section]');
    var links = $$('.channel-nav a, .guide__list a');
    var visible = new Set();
    var current = null;

    function update() {
      var active = null;
      sections.forEach(function (section) {
        if (visible.has(section)) active = section;
      });
      if (!active || active === current) return;
      current = active;
      links.forEach(function (link) {
        if (link.getAttribute('href') === '#' + active.id) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
      CH06.activeSection = active;
      CH06.emit('section', active);
    }

    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) visible.add(entry.target);
          else visible.delete(entry.target);
        });
        update();
      },
      { rootMargin: '-48% 0px -48% 0px' }
    );
    sections.forEach(function (section) {
      io.observe(section);
    });
  }

  /* ---- Scroll progress bar --------------------------------------------- */
  function initProgress() {
    var bar = $('[data-progress]');
    if (!bar) return;
    var queued = false;

    function render() {
      queued = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? window.scrollY / max : 0;
      bar.style.transform = 'scaleX(' + CH06.clamp(p, 0, 1).toFixed(4) + ')';
    }

    window.addEventListener(
      'scroll',
      function () {
        if (!queued) {
          queued = true;
          requestAnimationFrame(render);
        }
      },
      { passive: true }
    );
    window.addEventListener('resize', render);
    render();
  }

  /* ---- Program guide (mobile menu) ------------------------------------- */
  var guide;
  var guideButton;

  function closeGuide() {
    if (guide && guide.open) guide.close();
  }

  function initGuide() {
    guide = $('[data-guide]');
    guideButton = $('[data-guide-open]');
    if (!guide || !guideButton || typeof guide.showModal !== 'function') return;
    guideButton.setAttribute('aria-expanded', 'false');

    guideButton.addEventListener('click', function () {
      guide.showModal();
      guideButton.setAttribute('aria-expanded', 'true');
      if (CH06.lenis) CH06.lenis.stop();
    });

    $('[data-guide-close]', guide).addEventListener('click', closeGuide);

    guide.addEventListener('click', function (event) {
      if (event.target === guide) closeGuide();
    });

    guide.addEventListener('close', function () {
      guideButton.setAttribute('aria-expanded', 'false');
      if (CH06.lenis) CH06.lenis.start();
    });
  }

  /* ---- In-page links ---------------------------------------------------- */
  function focusTarget(target) {
    if (!target.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(target.tagName)) {
      target.setAttribute('tabindex', '-1');
    }
    target.focus({ preventScroll: true });
  }

  function initNavLinks() {
    document.addEventListener('click', function (event) {
      var link = event.target.closest('[data-nav-link]');
      if (!link) return;
      var hash = link.getAttribute('href');
      if (!hash || hash.charAt(0) !== '#') return;
      var target = document.getElementById(hash.slice(1));
      if (!target) return;
      event.preventDefault();

      var fromGuide = guide && guide.open && guide.contains(link);
      closeGuide();
      if (history.replaceState) history.replaceState(null, '', hash);

      CH06.scrollTo(target, {
        immediate: fromGuide && !CH06.motion.enabled(),
        onComplete: function () {
          focusTarget(target);
        }
      });
    });
  }

  /* ---- FX switch -------------------------------------------------------- */
  function initFxSwitch() {
    var button = $('[data-fx-toggle]');
    if (!button) return;

    function sync() {
      button.setAttribute('aria-pressed', String(CH06.motion.enabled()));
    }

    button.addEventListener('click', function () {
      var on = !CH06.motion.enabled();
      CH06.motion.set(on);
      sync();
      CH06.emit('fx', on);
      CH06.toast(on ? 'Effects on' : 'Effects off. Animations paused');
    });

    sync();
  }

  /* ---- Cursor label (fine pointers only) ------------------------------- */
  function initCursorLabel() {
    var label = $('[data-cursor-label]');
    if (!label || !CH06.finePointer.matches) return;
    var x = -100;
    var y = -100;
    var queued = false;

    function render() {
      queued = false;
      label.style.setProperty('--cx', x + 16 + 'px');
      label.style.setProperty('--cy', y + 18 + 'px');
    }

    window.addEventListener(
      'pointermove',
      function (event) {
        x = event.clientX;
        y = event.clientY;
        if (!queued) {
          queued = true;
          requestAnimationFrame(render);
        }
      },
      { passive: true }
    );

    document.addEventListener('pointerover', function (event) {
      var target = event.target.closest('[data-cursor]');
      if (target && CH06.motion.enabled()) {
        label.textContent = target.getAttribute('data-cursor');
        label.classList.add('is-visible');
      } else {
        label.classList.remove('is-visible');
      }
    });

    document.addEventListener('pointerleave', function () {
      label.classList.remove('is-visible');
    });
  }

  /* ---- Copy email ------------------------------------------------------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      var ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (e) {
        ok = false;
      }
      area.remove();
      if (ok) resolve();
      else reject(new Error('copy failed'));
    });
  }

  function initCopyEmail() {
    $$('[data-copy-email]').forEach(function (button) {
      button.addEventListener('click', function () {
        var link = $('[data-email]');
        if (!link) return;
        var email = link.textContent.trim();
        copyText(email).then(
          function () {
            CH06.toast('Copied ' + email);
          },
          function () {
            CH06.toast('Copy failed. Select the address instead');
          }
        );
      });
    });
  }

  CH06.ui = {
    init: function () {
      initClocks();
      initTimecode();
      initActiveSection();
      initProgress();
      initGuide();
      initNavLinks();
      initFxSwitch();
      initCursorLabel();
      initCopyEmail();
    },
    closeGuide: closeGuide
  };
})();
