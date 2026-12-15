/* ==========================================================================
   CH.06 boot sequence (about 3 seconds, skippable)
   1. Standby  2. Full-screen static  3. The static shrinks into the TV screen
   4. The screen powers on and the intro types  5. The hero animates in
   Runs only with GSAP, FX on, no deep link, and once per browser session.
   ========================================================================== */
(function () {
  'use strict';

  var CH06 = window.CH06;
  var $ = CH06.$;
  var root = CH06.root;

  var done = false;
  var tl = null;
  var noise = null;
  var finishCallback = null;

  function setInert(on) {
    ['.site-header', '#main', '.site-footer'].forEach(function (selector) {
      var el = $(selector);
      if (!el) return;
      if (on) el.setAttribute('inert', '');
      else el.removeAttribute('inert');
    });
  }

  /* skipped = the visitor pressed Skip or Esc: jump to the end state, finish typing at once. */
  function finish(skipped) {
    if (done) return;
    done = true;
    if (tl) {
      tl.progress(1);
      tl.kill();
    }
    if (skipped === true) CH06.hero.type({ instant: true });
    if (noise) noise.stop();
    root.classList.remove('is-booting');
    setInert(false);
    window.removeEventListener('keydown', onKey);
    try {
      sessionStorage.setItem('ch06:booted', '1');
    } catch (e) {
      /* ignore */
    }
    if (CH06.lenis) CH06.lenis.start();
    if (finishCallback) finishCallback();
  }

  function onKey(event) {
    if (event.key === 'Escape') finish(true);
  }

  /* inset() that frames the TV screen, so the full-screen static can shrink into it */
  function screenInset(screen) {
    var r = screen.getBoundingClientRect();
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var onScreen = r.width > 60 && r.top >= 0 && r.bottom <= vh;
    if (!onScreen) return null;
    return 'inset(' + r.top + 'px ' + (vw - r.right) + 'px ' + (vh - r.bottom) + 'px ' + r.left + 'px round 22px)';
  }

  CH06.boot = {
    active: function () {
      return root.classList.contains('is-booting') && !done;
    },

    /* onDone runs once the hero is fully on screen (or immediately when skipped). */
    run: function (onDone) {
      var gsap = window.gsap;
      var boot = $('[data-boot]');
      finishCallback = onDone;

      if (!boot || !gsap || !CH06.boot.active()) {
        root.classList.remove('is-booting');
        done = true;
        CH06.hero.type();
        if (onDone) onDone(false);
        return;
      }

      setInert(true);
      if (CH06.lenis) CH06.lenis.stop();
      window.addEventListener('keydown', onKey);
      $('[data-boot-skip]', boot).addEventListener('click', function () {
        finish(true);
      });

      var canvas = $('[data-boot-static]', boot);
      noise = CH06.createStatic(canvas, { width: 192, height: 108 });
      var standby = $('[data-boot-standby]', boot);
      var osd = $('[data-boot-osd]', boot);
      var msg = $('[data-boot-msg]', boot);
      var screen = CH06.hero.screenEl();
      var target = screen && screenInset(screen) !== null;

      tl = gsap.timeline({
        onComplete: function () {
          finish(false);
        }
      });
      gsap.set(boot, { clipPath: 'inset(0px 0px 0px 0px round 0px)' });

      /* 1. standby */
      tl.to(standby, { autoAlpha: 0, duration: 0.15 }, 0.4)
        /* 2. static */
        .call(function () {
          noise.start();
        }, null, 0.4)
        .to(canvas, { opacity: 1, duration: 0.12, ease: 'steps(3)' }, 0.42)
        .to(osd, { opacity: 1, duration: 0.01 }, 0.55)
        .call(function () {
          msg.textContent = 'Signal found';
        }, null, 1.05);

      /* 3. into the TV screen (or a plain fade when the TV is off-screen) */
      tl.to(osd, { opacity: 0, duration: 0.1 }, 1.25);
      if (target) {
        /* measured when the tween starts, after fonts have settled the layout */
        var inset = function () {
          return screenInset(screen) || 'inset(50% 50% 50% 50% round 22px)';
        };
        tl.to(boot, { clipPath: inset, duration: 0.6, ease: 'expo.inOut' }, 1.3).to(boot, { autoAlpha: 0, duration: 0.18 }, 1.9);
      } else {
        tl.to(boot, { autoAlpha: 0, duration: 0.35 }, 1.3);
      }

      /* 4. power on + typing, 5. hero entrance */
      CH06.hero.addPowerOn(tl, 1.9);
      tl.call(function () {
        CH06.hero.type();
      }, null, 2.3);
      CH06.hero.addIntro(tl, 1.95, { tvOnStage: target });
    },

    skip: function () {
      finish(true);
    }
  };
})();
