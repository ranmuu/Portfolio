/* ==========================================================================
   CH.06 hero: the TV
   Programs + channel knob, typed introduction, name fitting,
   entrance timeline, pointer parallax and the pinned scroll-out.
   ========================================================================== */
(function () {
  'use strict';

  var CH06 = window.CH06;
  var $ = CH06.$;
  var $$ = CH06.$$;

  var hero;
  var screen;
  var programs = [];
  var current = 0;
  var typedEl;
  var typedText = '';
  var typeTimer = 0;

  /* ---- Typed introduction ------------------------------------------------ */
  function type(options) {
    var opts = options || {};
    if (!typedEl) return;
    clearInterval(typeTimer);
    if (opts.instant || !CH06.motion.enabled()) {
      typedEl.textContent = typedText;
      return;
    }
    var i = 0;
    var step = Math.max(1, Math.round(typedText.length / 90));
    typedEl.textContent = '';
    typeTimer = setInterval(function () {
      i = Math.min(typedText.length, i + step);
      typedEl.textContent = typedText.slice(0, i);
      if (i >= typedText.length) clearInterval(typeTimer);
    }, 22);
  }

  /* ---- Programs + knob --------------------------------------------------- */
  function burst() {
    screen.classList.remove('is-switching');
    void screen.offsetWidth; /* restart the CSS animation */
    screen.classList.add('is-switching');
    setTimeout(function () {
      screen.classList.remove('is-switching');
    }, 460);
  }

  function showProgram(index) {
    current = (index + programs.length) % programs.length;
    var reduced = !CH06.motion.enabled();
    if (!reduced) burst();
    setTimeout(
      function () {
        programs.forEach(function (program, i) {
          program.classList.toggle('is-active', i === current);
        });
        if (current === 0) type();
      },
      reduced ? 0 : 140
    );
  }

  function initKnob() {
    var knob = $('[data-tv-knob]');
    if (!knob) return;
    var cap = $('.tv__knob-cap', knob);
    var turns = 0;
    knob.addEventListener('click', function () {
      turns += 1;
      cap.style.setProperty('--knob-turn', turns * 72 + 'deg');
      showProgram(current + 1);
    });
  }

  /* ---- Name fitting ------------------------------------------------------ */
  /* Long names shrink so the widest line fits; on desktop the name may overlap the TV a little. */
  function fitName() {
    var title = $('[data-hero-title]');
    if (!title) return;
    title.style.setProperty('--name-fit', '1');
    var lines = $$('.hero__line', title);
    var titleLeft = title.getBoundingClientRect().left;
    var widest = 0;
    lines.forEach(function (line) {
      var r = line.getBoundingClientRect();
      widest = Math.max(widest, r.right - titleLeft);
    });
    var copy = title.parentElement;
    var available = copy.clientWidth * (window.innerWidth > 860 ? 1.3 : 1);
    var fit = widest > 0 ? Math.min(1, available / widest) : 1;
    title.style.setProperty('--name-fit', fit.toFixed(3));
  }

  /* ---- Entrance (GSAP) ------------------------------------------------- */
  /* Adds the hero entrance to a timeline. When booting, the TV is already on stage. */
  function addIntro(tl, at, options) {
    var opts = options || {};
    var chars = [];
    $$('[data-hero-title] [data-split]').forEach(function (line) {
      chars = chars.concat(CH06.split(line));
    });
    var start = at || 0;

    tl.from(chars, { yPercent: 118, rotate: 7, duration: 0.95, ease: 'power4.out', stagger: 0.04 }, start)
      .from('.hero__band', { scaleX: 0, transformOrigin: '100% 50%', duration: 1, ease: 'expo.out' }, start)
      .from('[data-hero-in]', { y: 22, autoAlpha: 0, duration: 0.6, ease: 'power3.out', stagger: 0.06, clearProps: 'transform,opacity,visibility' }, start + 0.25)
      .from('[data-hero-sticker]', { scale: 0, duration: 0.6, ease: 'back.out(2)', clearProps: 'transform' }, start + 0.55)
      .from('[data-hero-ticker]', { yPercent: 100, duration: 0.6, ease: 'power3.out' }, start + 0.35);

    if (!opts.tvOnStage) {
      tl.from('[data-tv]', { y: 50, autoAlpha: 0, duration: 0.9, ease: 'power3.out' }, start + 0.05);
    }
    return tl;
  }

  /* CRT power-on for the TV screen: a bright line that opens into the picture. */
  function addPowerOn(tl, at) {
    var content = $('[data-tv-content]');
    var stat = $('[data-tv-static]');
    tl.fromTo(
      content,
      { scaleY: 0.006, scaleX: 0.5, filter: 'brightness(3)' },
      { scaleY: 0.006, scaleX: 1, filter: 'brightness(3)', duration: 0.16, ease: 'power2.out' },
      at
    )
      .to(content, { scaleY: 1, filter: 'brightness(1)', duration: 0.42, ease: 'expo.out', clearProps: 'filter' }, at + 0.14)
      .fromTo(stat, { opacity: 0.9 }, { opacity: 0.08, duration: 0.5, ease: 'power2.out' }, at);
    return tl;
  }

  /* ---- Motion build (called inside a gsap.context by main.js) ---------- */
  function build() {
    var gsap = window.gsap;
    var ScrollTrigger = window.ScrollTrigger;
    var copy = $('[data-hero-copy]');
    var tv = $('[data-tv]');
    var stage = $('[data-hero-stage]');
    var band = $('.hero__band');
    var signal = $('[data-tv-signal]'); /* separate from the power-on static */

    /* Scroll-out: the hero stays pinned while the profile slides over it.
       The TV pushes in and loses the signal on the way out. */
    var out = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
    out.fromTo(copy, { yPercent: 0, opacity: 1 }, { yPercent: -14, opacity: 0.15, immediateRender: false }, 0)
      .fromTo(tv, { scale: 1, yPercent: 0 }, { scale: 1.14, yPercent: -4, immediateRender: false }, 0)
      .fromTo(band, { xPercent: 0 }, { xPercent: -8, immediateRender: false }, 0)
      .fromTo(signal, { opacity: 0 }, { opacity: 0.85, immediateRender: false }, 0.2);

    ScrollTrigger.create({
      trigger: hero,
      start: function () {
        return hero.offsetHeight > window.innerHeight + 1 ? 'bottom bottom' : 'top top';
      },
      end: '+=100%',
      pin: true,
      pinSpacing: false,
      scrub: true,
      animation: out
    });

    /* Pointer parallax on the TV stage and band (fine pointers only) */
    if (CH06.finePointer.matches) {
      var stageX = gsap.quickTo(stage, 'x', { duration: 0.9, ease: 'power3' });
      var stageY = gsap.quickTo(stage, 'y', { duration: 0.9, ease: 'power3' });
      var bandY = gsap.quickTo(band, 'y', { duration: 1.1, ease: 'power3' });
      var onMove = function (event) {
        var nx = event.clientX / window.innerWidth - 0.5;
        var ny = event.clientY / window.innerHeight - 0.5;
        stageX(nx * -14);
        stageY(ny * -10);
        bandY(ny * 22);
      };
      hero.addEventListener('pointermove', onMove, { passive: true });
      return function () {
        hero.removeEventListener('pointermove', onMove);
      };
    }
    return null;
  }

  CH06.hero = {
    init: function () {
      hero = $('#on-air');
      screen = $('[data-tv-screen]');
      if (!hero || !screen) return;
      programs = $$('[data-program]', screen);
      typedEl = $('[data-typed]');
      typedText = typedEl ? typedEl.textContent.trim() : '';
      initKnob();
      fitName();
      window.addEventListener('resize', CH06.debounce(fitName, 150));
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitName);
    },
    type: type,
    addIntro: addIntro,
    addPowerOn: addPowerOn,
    build: build,
    screenEl: function () {
      return screen;
    }
  };
})();
