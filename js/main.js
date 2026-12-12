/* ==========================================================================
   CH.06 main
   Starts every module, then builds the motion layer when it's allowed:
   GSAP + ScrollTrigger loaded, FX switch on (or no reduced-motion preference).
   The FX switch tears the motion layer down and rebuilds it without a reload.
   ========================================================================== */
(function () {
  'use strict';

  var CH06 = window.CH06;
  var root = CH06.root;
  var ctx = null;
  var tick = null;

  function safely(name, fn) {
    try {
      return fn();
    } catch (error) {
      /* one broken module must not take the whole page down */
      if (window.console) console.error('[CH06] ' + name + ' failed:', error);
      return null;
    }
  }

  /* ---- Smooth scrolling (Lenis driven by GSAP's ticker) ---------------- */
  function startLenis() {
    if (typeof window.Lenis !== 'function') return null;
    var gsap = window.gsap;
    var lenis = new window.Lenis({ lerp: 0.11, smoothWheel: true });
    lenis.on('scroll', window.ScrollTrigger.update);
    tick = function (time) {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return lenis;
  }

  function stopLenis() {
    if (!CH06.lenis) return;
    window.gsap.ticker.remove(tick);
    window.gsap.ticker.lagSmoothing(500, 33);
    CH06.lenis.destroy();
    CH06.lenis = null;
    tick = null;
  }

  /* ---- Motion layer ------------------------------------------------------ */
  /* mode: 'boot'  first visit: TV boot sequence, then the hero entrance
           'intro' hero entrance only (deep link, repeat visit)
           'none'  rebuild after the FX switch or a breakpoint change */
  function build(mode) {
    var gsap = window.gsap;
    var ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    CH06.lenis = safely('lenis', startLenis);

    ctx = gsap.context(function () {
      var cleanups = [];

      if (mode === 'boot') {
        CH06.boot.run(function () {
          ScrollTrigger.refresh();
          setTimeout(CH06.sections.arm, 600);
        });
      } else if (mode === 'intro') {
        safely('hero intro', function () {
          CH06.hero.addIntro(window.gsap.timeline({ delay: 0.15 }), 0);
          CH06.hero.type();
        });
        setTimeout(CH06.sections.arm, 1200);
      } else {
        CH06.sections.arm();
      }

      /* page order matters for ScrollTrigger: hero, sections, archive (the archive pin refreshes first) */
      cleanups.push(safely('hero', CH06.hero.build));
      cleanups.push(safely('sections', CH06.sections.build));
      cleanups.push(safely('archive', CH06.archive.build));

      return function () {
        cleanups.forEach(function (fn) {
          if (typeof fn === 'function') fn();
        });
      };
    });

    ScrollTrigger.sort();
    ScrollTrigger.refresh();
  }

  function teardown() {
    CH06.sections.disarm();
    if (ctx) {
      ctx.revert();
      ctx = null;
    }
    stopLenis();
  }

  /* Rebuild without losing the visitor's place on the page. */
  function rebuild(on) {
    var anchor = CH06.activeSection;
    if (CH06.boot.active()) CH06.boot.skip();
    teardown();
    if (on) build('none');
    else CH06.hero.type({ instant: true });
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    if (anchor) CH06.scrollTo(anchor, { immediate: true });
  }

  /* ---- Start ------------------------------------------------------------- */
  function start() {
    safely('ui', CH06.ui.init);
    safely('hero', CH06.hero.init);
    safely('sections', CH06.sections.init);
    safely('archive', CH06.archive.init);

    var canAnimate = CH06.hasGSAP() && CH06.motion.enabled();
    if (canAnimate) {
      var booting = root.classList.contains('is-booting');
      var built = safely('motion', function () {
        build(booting ? 'boot' : 'intro');
        return true;
      });
      if (!built) root.classList.remove('is-booting');
    } else {
      root.classList.remove('is-booting');
      CH06.hero.type();
    }

    /* deep links: pins change the page height, so land on the section again */
    if (location.hash.length > 1) {
      var target = document.getElementById(location.hash.slice(1));
      if (target) setTimeout(function () {
        CH06.scrollTo(target, { immediate: true });
      }, 60);
    }

    /* fonts change text widths and heights: re-measure once they're in */
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        if (ctx && window.ScrollTrigger) window.ScrollTrigger.refresh();
      });
    }

    CH06.on('fx', function (on) {
      if (!CH06.hasGSAP()) return; /* CSS already handles the static version */
      rebuild(on);
    });

    /* crossing the desktop breakpoint switches the archive between pinned and swipe */
    var onBreakpoint = function () {
      if (ctx) rebuild(true);
    };
    if (CH06.desktop.addEventListener) CH06.desktop.addEventListener('change', onBreakpoint);
    else if (CH06.desktop.addListener) CH06.desktop.addListener(onBreakpoint);

    window.CH06_READY = true;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
