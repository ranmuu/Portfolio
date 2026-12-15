/* ==========================================================================
   CH.06 sections
   init()  behaviour that works without GSAP: inventory slots + inspector,
           tuner hover, rewind button
   build() GSAP animations (called inside a gsap.context by main.js):
           channel-change flash, headline reveals, profile, inventory,
           contact channels and the shutdown
   ========================================================================== */
(function () {
  'use strict';

  var CH06 = window.CH06;
  var $ = CH06.$;
  var $$ = CH06.$$;

  /* ======================================================================
     Channel-change flash: short static burst + big OSD when a new section
     takes over the screen.
     ====================================================================== */
  var flash = { armed: false, last: 0, pending: 0, noise: null };

  function playFlash(numText, labelText, options) {
    var gsap = window.gsap;
    var opts = options || {};
    var el = $('[data-channel-flash]');
    if (!el || !gsap) return;
    var canvas = $('[data-channel-static]', el);
    var osd = $('[data-channel-osd]', el);
    if (!flash.noise) flash.noise = CH06.createStatic(canvas, { width: 160, height: 90 });

    $('[data-channel-num]', el).textContent = numText;
    $('[data-channel-label]', el).textContent = labelText;
    el.classList.toggle('is-rewind', !!opts.rewind);
    el.classList.add('is-on');
    flash.noise.start();

    gsap.killTweensOf([canvas, osd]);
    var hold = opts.hold || 1.1;
    var tl = gsap.timeline({
      onComplete: function () {
        if (opts.rewind) return; /* the rewind closes the flash itself */
        el.classList.remove('is-on');
        flash.noise.stop();
      }
    });
    tl.fromTo(canvas, { opacity: 0 }, { opacity: opts.rewind ? 0.35 : 0.2, duration: 0.06, ease: 'steps(2)' }, 0)
      .to(canvas, { opacity: opts.rewind ? 0.18 : 0, duration: 0.28, ease: 'steps(3)' }, 0.12)
      .fromTo(osd, { opacity: 0, x: 14 }, { opacity: 1, x: 0, duration: 0.16, ease: 'steps(3)' }, 0.02);
    if (!opts.rewind) tl.to(osd, { opacity: 0, duration: 0.25 }, hold);
    return tl;
  }

  function closeFlash() {
    var gsap = window.gsap;
    var el = $('[data-channel-flash]');
    if (!el) return;
    var done = function () {
      el.classList.remove('is-on', 'is-rewind');
      if (flash.noise) flash.noise.stop();
    };
    if (!gsap) return done();
    gsap.to([$('[data-channel-static]', el), $('[data-channel-osd]', el)], { opacity: 0, duration: 0.25, onComplete: done });
  }

  CH06.on('section', function (section) {
    if (!flash.armed || !CH06.motion.enabled() || !CH06.hasGSAP()) return;
    if (CH06.boot && CH06.boot.active()) return;
    clearTimeout(flash.pending);
    /* wait a moment so fast scrolling through several sections only flashes once */
    flash.pending = setTimeout(function () {
      if (CH06.activeSection !== section) return;
      var now = performance.now();
      if (now - flash.last < 700) return;
      flash.last = now;
      playFlash('CH ' + section.getAttribute('data-channel'), section.getAttribute('data-channel-label'));
    }, 160);
  });

  /* ======================================================================
     Inventory: empty slots, live counts, item inspector
     ====================================================================== */
  function initInventory() {
    var total = 0;
    $$('[data-case]').forEach(function (box) {
      var list = $('.case__slots', box);
      var items = $$('.slot', list);
      var capacity = parseInt(box.getAttribute('data-capacity'), 10) || items.length;
      total += items.length;
      var count = $('[data-count]', box);
      if (count) count.textContent = items.length;
      for (var i = items.length; i < capacity; i++) {
        var empty = document.createElement('li');
        empty.className = 'slot slot--empty';
        empty.setAttribute('aria-hidden', 'true');
        empty.innerHTML = '<span>Empty</span>';
        list.appendChild(empty);
      }
    });
    $$('[data-item-total]').forEach(function (el) {
      el.textContent = total;
    });

    var inspector = $('[data-inspector]');
    if (!inspector) return;
    var fields = {
      code: $('[data-inspector-code]', inspector),
      cat: $('[data-inspector-cat]', inspector),
      name: $('[data-inspector-name]', inspector),
      type: $('[data-inspector-type]', inspector),
      slot: $('[data-inspector-slot]', inspector),
      note: $('[data-inspector-note]', inspector)
    };
    var shown = null;

    function inspect(slot, quiet) {
      if (!slot || slot === shown) return;
      shown = slot;
      var box = slot.closest('[data-case]');
      var items = $$('.slot:not(.slot--empty)', box);
      var capacity = parseInt(box.getAttribute('data-capacity'), 10) || items.length;
      var code = $('.slot__code', slot).textContent.trim();
      var name = $('.slot__name', slot).textContent.trim();
      var note = (slot.getAttribute('data-note') || '').trim();

      inspector.style.setProperty('--accent', getComputedStyle(box).getPropertyValue('--accent'));
      fields.cat.textContent = $('.case__cat', box).textContent + ' · ' + $('.case__title', box).textContent;
      fields.name.textContent = name;
      fields.type.textContent = box.getAttribute('data-type') || 'Item';
      fields.slot.textContent = CH06.pad(items.indexOf(slot) + 1) + ' / ' + CH06.pad(capacity);
      fields.note.textContent = note || 'Equipped.';
      if (quiet || !CH06.motion.enabled()) fields.code.textContent = code;
      else CH06.scramble(fields.code, code, { duration: 320 });
    }

    document.addEventListener('pointerover', function (event) {
      var slot = event.target.closest('.slot:not(.slot--empty)');
      if (slot && slot.closest('#inventory')) inspect(slot);
    });

    inspect($('#inventory .slot'), true);
  }

  /* ======================================================================
     Tuner: highlight the station nearest the needle
     ====================================================================== */
  var stations = [];

  function tuneTo(position) {
    var freq = 88 + position * 20;
    stations.forEach(function (station) {
      var f = parseFloat(station.getAttribute('data-freq'));
      station.classList.toggle('is-tuned', Math.abs(f - freq) < 1.6);
    });
  }

  /* ======================================================================
     Rewind button: VHS rewind back to the top
     ====================================================================== */
  function initRewind() {
    var button = $('[data-rewind]');
    if (!button) return;
    button.addEventListener('click', function () {
      var title = $('[data-hero-title]');
      var focusTop = function () {
        if (title) title.focus({ preventScroll: true });
      };
      if (!CH06.motion.enabled() || !CH06.hasGSAP()) {
        CH06.scrollTo(0, { immediate: true, onComplete: focusTop });
        return;
      }
      flash.armed = false;
      playFlash('◀◀', 'Rewinding', { rewind: true });
      CH06.scrollTo(0, {
        duration: 1.6,
        easing: function (t) {
          return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        },
        onComplete: function () {
          closeFlash();
          focusTop();
          setTimeout(function () {
            flash.armed = true;
          }, 400);
        }
      });
    });
  }

  /* ======================================================================
     GSAP build
     ====================================================================== */
  function build() {
    var gsap = window.gsap;
    var ScrollTrigger = window.ScrollTrigger;

    /* ---- Headlines rise through word masks ------------------------------ */
    $$('[data-split]').forEach(function (el) {
      if (el.closest('#on-air')) return; /* the hero has its own entrance */
      var chars = CH06.split(el);
      gsap.from(chars, {
        yPercent: 118,
        rotate: 6,
        duration: 0.85,
        ease: 'power4.out',
        stagger: 0.022,
        scrollTrigger: { trigger: el, start: 'top 88%', once: true }
      });
    });

    /* ---- Kickers decode -------------------------------------------------- */
    $$('[data-scramble]').forEach(function (el) {
      var visual = CH06.srWrap(el);
      var text = visual.textContent;
      ScrollTrigger.create({
        trigger: el,
        start: 'top 90%',
        once: true,
        onEnter: function () {
          CH06.scramble(visual, text, { duration: 700 });
        }
      });
    });

    /* ---- Section numbers drift against the scroll ------------------------ */
    $$('.section-head__num').forEach(function (num) {
      gsap.fromTo(
        num,
        { yPercent: 18 },
        {
          yPercent: -18,
          ease: 'none',
          scrollTrigger: { trigger: num.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
        }
      );
    });

    /* ---- Profile --------------------------------------------------------- */
    var idcard = $('[data-idcard]');
    if (idcard) {
      var cardTl = gsap.timeline({ scrollTrigger: { trigger: idcard, start: 'top 80%', once: true } });
      cardTl
        .fromTo(
          idcard,
          { clipPath: 'inset(0% 0% 100% 0%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 1,
            ease: 'expo.inOut',
            onComplete: function () {
              gsap.set(idcard, { clearProps: 'clipPath' }); /* let the stamp overhang the card */
            }
          }
        )
        .from('[data-idcard-art]', { scale: 1.18, yPercent: 6, duration: 1.3, ease: 'expo.out' }, 0.2)
        .from('[data-stamp]', { scale: 2.4, rotate: -50, autoAlpha: 0, duration: 0.45, ease: 'back.out(2.5)' }, 0.95);
    }

    var rows = $$('.dossier__row');
    if (rows.length) {
      ScrollTrigger.create({
        trigger: '.dossier__rows',
        start: 'top 82%',
        once: true,
        onEnter: function () {
          gsap.from(rows, { x: -24, autoAlpha: 0, duration: 0.5, ease: 'power3.out', stagger: 0.06, clearProps: 'transform,opacity,visibility' });
          $$('[data-decode]').forEach(function (el, i) {
            var visual = CH06.srWrap(el);
            CH06.scramble(visual, visual.textContent, { duration: 600, delay: 120 + i * 90 });
          });
        }
      });
    }

    var tuner = $('[data-tuner]');
    if (tuner) {
      var scale = $('.tuner__scale', tuner);
      var needle = { p: 0.04 };
      gsap.to(needle, {
        p: 0.96,
        ease: 'none',
        scrollTrigger: { trigger: tuner, start: 'top 85%', end: 'bottom 45%', scrub: 0.6 },
        onUpdate: function () {
          scale.style.setProperty('--needle', needle.p.toFixed(4));
          tuneTo(needle.p);
        }
      });
    }

    /* ---- Inventory: panels power on like CRTs ---------------------------- */
    $$('[data-case]').forEach(function (box) {
      var slots = $$('.slot', box);
      var tl = gsap.timeline({ scrollTrigger: { trigger: box, start: 'top 85%', once: true } });
      tl.fromTo(
        box,
        { clipPath: 'inset(49.5% 0% 49.5% 0%)' },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.55,
          ease: 'expo.out',
          onComplete: function () {
            gsap.set(box, { clearProps: 'clipPath' }); /* restore the cut corner */
          }
        }
      ).from(slots, { y: 16, autoAlpha: 0, duration: 0.4, ease: 'power3.out', stagger: 0.03, clearProps: 'transform,opacity,visibility' }, 0.25); /* CSS hover lift needs the transform back */
    });

    /* ---- Contact channels wipe in ---------------------------------------- */
    var channels = $$('.channel');
    if (channels.length) {
      gsap.fromTo(
        channels,
        { clipPath: 'inset(0% 100% 0% 0%)' },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          duration: 0.7,
          ease: 'expo.out',
          stagger: 0.06,
          scrollTrigger: { trigger: '.channels', start: 'top 88%', once: true },
          onComplete: function () {
            gsap.set(channels, { clearProps: 'clipPath' });
          }
        }
      );
    }

    /* ---- Shutdown: picture -> line -> dot -> end card ---------------------- */
    var shutdown = $('[data-shutdown]');
    if (shutdown) {
      shutdown.classList.add('is-scrubbed');
      var screen = $('[data-shutdown-screen]', shutdown);
      var dot = $('[data-shutdown-dot]', shutdown);
      var end = $('[data-shutdown-end]', shutdown);
      gsap.set(end, { autoAlpha: 0 });
      var off = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: shutdown, start: 'top top', end: 'bottom bottom', scrub: true }
      });
      off
        .to(screen, { '--glow': 0.85, duration: 0.22 }, 0.08)
        .to(screen, { scaleY: 0.008, duration: 0.24, ease: 'power2.in' }, 0.28)
        .to(screen, { scaleX: 0, duration: 0.14, ease: 'power2.in' }, 0.52)
        .to(dot, { opacity: 1, duration: 0.04 }, 0.52)
        .to(dot, { scale: 0, opacity: 0, duration: 0.14 }, 0.68)
        .fromTo(end, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.14, immediateRender: false }, 0.8)
        .to({}, { duration: 0.06 });

      return function () {
        shutdown.classList.remove('is-scrubbed');
      };
    }
    return null;
  }

  CH06.sections = {
    init: function () {
      stations = $$('[data-station]');
      initInventory();
      initRewind();
    },
    build: build,
    arm: function () {
      flash.armed = true;
    },
    disarm: function () {
      flash.armed = false;
    },
    flash: playFlash
  };
})();
