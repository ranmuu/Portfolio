/* ==========================================================================
   CH.06 archive: the VHS shelf and case files
   init()  VCR buttons, current-tape tracking, keyboard focus, case-file dialog
   build() desktop + FX: pin the section and let vertical scroll move the shelf
   ========================================================================== */
(function () {
  'use strict';

  var CH06 = window.CH06;
  var $ = CH06.$;
  var $$ = CH06.$$;
  var clamp = CH06.clamp;

  var archive;
  var viewport;
  var track;
  var items = []; /* intro + tapes, in shelf order */
  var tapes = [];
  var current = null;
  var shelf = null; /* { st, distance } while the pinned shelf is active */
  var vcr = {};
  var RUNTIME = 90 * 60; /* the counter reads 0:00:00 -> 1:30:00 across the shelf */

  /* ---- Current tape + VCR display -------------------------------------- */
  function label(item) {
    if (!item || !item.matches('[data-tape]')) return 'The tape archive';
    var no = $('[data-tape-no]', item);
    var title = $('.tape__title', item);
    return (no ? no.textContent + ' · ' : '') + (title ? title.textContent.replace(/\s+/g, ' ').trim() : '');
  }

  function setCurrent(item) {
    if (item === current) return;
    current = item;
    tapes.forEach(function (tape) {
      tape.classList.toggle('is-current', tape === item);
    });
    if (vcr.title) vcr.title.textContent = label(item);
  }

  function nearestItem() {
    var mid = window.innerWidth / 2;
    var best = items[0];
    var bestDistance = Infinity;
    items.forEach(function (item) {
      var r = item.getBoundingClientRect();
      var d = Math.abs(r.left + r.width / 2 - mid);
      if (d < bestDistance) {
        bestDistance = d;
        best = item;
      }
    });
    return best;
  }

  /* desktop without the pinned shelf shows every tape at once: nothing is "current" */
  function wrapped() {
    return !shelf && CH06.desktop.matches;
  }

  function update(progress) {
    var p = clamp(progress || 0, 0, 1);
    setCurrent(wrapped() ? null : nearestItem());
    if (vcr.progress) vcr.progress.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    if (vcr.counter) {
      var s = Math.round(p * RUNTIME);
      vcr.counter.textContent = Math.floor(s / 3600) + ':' + CH06.pad(Math.floor(s / 60) % 60) + ':' + CH06.pad(s % 60);
    }
  }

  function nativeProgress() {
    var max = viewport.scrollWidth - viewport.clientWidth;
    return max > 0 ? viewport.scrollLeft / max : 0;
  }

  /* ---- Moving between tapes --------------------------------------------- */
  function itemOffset(item) {
    return item.offsetLeft + item.offsetWidth / 2 - viewport.clientWidth / 2;
  }

  function scrollToItem(item, options) {
    var opts = options || {};
    if (shelf) {
      var distance = shelf.distance();
      var p = distance > 0 ? clamp(itemOffset(item) / distance, 0, 1) : 0;
      var y = shelf.st.start + p * (shelf.st.end - shelf.st.start);
      CH06.scrollTo(y, { immediate: !!opts.immediate, duration: 0.9 });
      return;
    }
    var smooth = !opts.immediate && CH06.motion.enabled();
    viewport.scrollTo({ left: Math.max(0, itemOffset(item)), behavior: smooth ? 'smooth' : 'auto' });
  }

  function step(direction) {
    var index = items.indexOf(current || items[0]);
    var next = items[clamp(index + direction, 0, items.length - 1)];
    scrollToItem(next);
    setCurrent(next);
    if (vcr.status) vcr.status.textContent = 'Now showing: ' + label(next);
  }

  /* ======================================================================
     Case file dialog
     ====================================================================== */
  var cf = {};
  var opener = null;
  var closing = false;
  var counterTimer = 0;

  function textList(scope, selector) {
    return $$(selector, scope).map(function (el) {
      return el.textContent.trim();
    });
  }

  function fillList(list, values) {
    list.replaceChildren();
    values.forEach(function (value) {
      var li = document.createElement('li');
      li.textContent = value;
      list.appendChild(li);
    });
  }

  function showShot(index, shots, animate) {
    var shot = shots[index];
    if (!shot) return;
    var swap = function () {
      if (shot.type === 'video') {
        cf.video.pause();
        cf.shot.hidden = true;
        cf.video.hidden = false;
        cf.video.poster = shot.poster || '';
        cf.video.src = shot.src;
        cf.video.load();
        cf.video.play().catch(function (error) {
          console.warn('Could not play project preview:', error);
        });
      } else {
        cf.video.pause();
        cf.video.removeAttribute('src');
        cf.video.load();
        cf.video.hidden = true;
        cf.shot.hidden = false;
        cf.shot.src = shot.src;
        cf.shot.alt = shot.alt;
      }
      cf.shotNo.textContent = index + 1 + '/' + shots.length;
    };
    $$('button', cf.thumbs).forEach(function (thumb, i) {
      thumb.setAttribute('aria-pressed', String(i === index));
    });
    if (animate && CH06.motion.enabled()) {
      cf.screen.classList.remove('is-switching');
      void cf.screen.offsetWidth;
      cf.screen.classList.add('is-switching');
      setTimeout(swap, 120);
      setTimeout(function () {
        cf.screen.classList.remove('is-switching');
      }, 460);
    } else {
      swap();
    }
  }

  function populate(tape) {
    var dossier = $('template.tape__dossier', tape);
    var extra = dossier ? dossier.content : document.createDocumentFragment();
    var no = $('[data-tape-no]', tape).textContent.trim();
    var titleEl = $('.tape__title', tape);

    cf.tape.textContent = no;
    cf.ch.textContent = no.replace(/\D/g, '') || '00';
    cf.genre.textContent = $('[data-tape-genre]', tape).textContent.trim();
    cf.title.replaceChildren.apply(
      cf.title,
      Array.prototype.map.call(titleEl.childNodes, function (node) {
        return node.cloneNode(true);
      })
    );
    cf.desc.textContent = $('[data-tape-desc]', tape).textContent.trim();
    fillList(cf.stack, textList(tape, '[data-tape-stack] li'));
    fillList(cf.features, textList(extra, '[data-field="features"] li'));
    fillList(cf.challenges, textList(extra, '[data-field="challenges"] li'));

    var repo = $('[data-tape-repo]', tape);
    cf.repo.hidden = !repo;
    if (repo) cf.repo.href = repo.href;

    var shots = $$('[data-field="shots"] img, [data-field="shots"] video', extra).map(function (media) {
      if (media.tagName === 'VIDEO') {
        return {
          type: 'video',
          src: media.getAttribute('src'),
          poster: media.getAttribute('poster') || '',
          alt: media.getAttribute('aria-label') || media.getAttribute('alt') || ''
        };
      }
      return { type: 'image', src: media.getAttribute('src'), alt: media.getAttribute('alt') || '' };
    });
    if (!shots.length) {
      var still = $('.tape__still img', tape);
      if (still) shots.push({ src: still.getAttribute('src'), alt: still.getAttribute('alt') || '' });
    }
    cf.thumbs.replaceChildren();
    shots.forEach(function (shot, i) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'casefile__thumb';
      button.setAttribute('aria-label', 'Show screenshot ' + (i + 1) + ': ' + shot.alt);
      var preview;
      if (shot.type === 'video') {
        preview = document.createElement('video');
        preview.src = shot.src;
        preview.poster = shot.poster;
        preview.muted = true;
        preview.playsInline = true;
        preview.preload = 'metadata';
      } else {
        preview = document.createElement('img');
        preview.src = shot.src;
      }
      preview.alt = '';
      preview.setAttribute('aria-hidden', 'true');
      button.appendChild(preview);
      button.addEventListener('click', function () {
        showShot(i, shots, true);
      });
      cf.thumbs.appendChild(button);
    });
    showShot(0, shots, false);
  }

  function startCounter() {
    var started = Date.now();
    var render = function () {
      var s = Math.floor((Date.now() - started) / 1000);
      cf.counter.textContent = CH06.pad(Math.floor(s / 3600)) + ':' + CH06.pad(Math.floor(s / 60) % 60) + ':' + CH06.pad(s % 60);
    };
    render();
    counterTimer = setInterval(render, 1000);
  }

  function openCaseFile(tape, trigger) {
    if (!cf.dialog || typeof cf.dialog.showModal !== 'function') return;
    opener = trigger;
    closing = false;
    populate(tape);
    cf.dialog.showModal();
    cf.dialog.scrollTop = 0;
    $$('.casefile__monitor, .casefile__sheet', cf.dialog).forEach(function (pane) {
      pane.scrollTop = 0;
    });
    if (CH06.lenis) CH06.lenis.stop();
    startCounter();

    var gsap = window.gsap;
    if (gsap && CH06.motion.enabled()) {
      gsap.fromTo(
        cf.frame,
        { clipPath: 'inset(49.5% 0% 49.5% 0%)', filter: 'brightness(2.2)' },
        {
          clipPath: 'inset(0% 0% 0% 0%)',
          filter: 'brightness(1)',
          duration: 0.55,
          ease: 'expo.out',
          onComplete: function () {
            gsap.set(cf.frame, { clearProps: 'clipPath,filter' });
          }
        }
      );
    }
  }

  function finishClose() {
    cf.dialog.close();
    closing = false;
    clearInterval(counterTimer);
    if (window.gsap) window.gsap.set(cf.frame, { clearProps: 'clipPath,filter' });
    if (CH06.lenis) CH06.lenis.start();
    if (opener) opener.focus({ preventScroll: true });
  }

  function closeCaseFile() {
    if (!cf.dialog.open || closing) return;
    closing = true;
    var gsap = window.gsap;
    if (gsap && CH06.motion.enabled()) {
      gsap.to(cf.frame, { clipPath: 'inset(49.5% 0% 49.5% 0%)', duration: 0.26, ease: 'power3.in', onComplete: finishClose });
    } else {
      finishClose();
    }
  }

  function initCaseFile() {
    cf.dialog = $('[data-casefile]');
    if (!cf.dialog) return;
    var d = cf.dialog;
    cf.frame = $('[data-casefile-frame]', d);
    cf.tape = $('[data-cf-tape]', d);
    cf.counter = $('[data-cf-counter]', d);
    cf.screen = $('[data-cf-screen]', d);
    cf.shot = $('[data-cf-shot]', d);
    cf.video = $('[data-cf-video]', d);
    cf.ch = $('[data-cf-ch]', d);
    cf.shotNo = $('[data-cf-shot-no]', d);
    cf.thumbs = $('[data-cf-thumbs]', d);
    cf.genre = $('[data-cf-genre]', d);
    cf.title = $('[data-cf-title]', d);
    cf.desc = $('[data-cf-desc]', d);
    cf.stack = $('[data-cf-stack]', d);
    cf.features = $('[data-cf-features]', d);
    cf.challenges = $('[data-cf-challenges]', d);
    cf.repo = $('[data-cf-repo]', d);

    document.addEventListener('click', function (event) {
      var button = event.target.closest('[data-casefile-open]');
      if (!button) return;
      var tape = button.closest('[data-tape]');
      if (tape) openCaseFile(tape, button);
    });

    $('[data-casefile-close]', d).addEventListener('click', closeCaseFile);
    d.addEventListener('cancel', function (event) {
      event.preventDefault(); /* animate the close instead of snapping shut */
      closeCaseFile();
    });
    d.addEventListener('click', function (event) {
      if (event.target === d) closeCaseFile();
    });
  }

  /* ======================================================================
     Pinned horizontal shelf (GSAP)
     ====================================================================== */
  function build() {
    var gsap = window.gsap;
    var ScrollTrigger = window.ScrollTrigger;

    /* The orange store wipes in over the inventory on a diagonal */
    gsap.fromTo(
      archive,
      { clipPath: 'polygon(0% 100%, 100% 82%, 100% 100%, 0% 100%)' },
      {
        clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)',
        ease: 'none',
        scrollTrigger: { trigger: archive, start: 'top bottom', end: 'top 30%', scrub: true }
      }
    );

    if (!CH06.desktop.matches) return null;

    archive.classList.add('is-scrubbed');
    viewport.scrollLeft = 0;

    var distance = function () {
      return Math.max(0, track.offsetWidth - viewport.clientWidth);
    };

    var move = gsap.to(track, {
      x: function () {
        return -distance();
      },
      ease: 'none',
      paused: true
    });

    var st = ScrollTrigger.create({
      trigger: archive,
      start: 'top top',
      end: function () {
        return '+=' + distance();
      },
      pin: true,
      scrub: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      refreshPriority: 1, /* measure this pin first: everything below it shifts by its length */
      animation: move,
      onUpdate: function (self) {
        update(self.progress);
      },
      onRefresh: function (self) {
        update(self.progress);
      }
    });

    shelf = { st: st, distance: distance };

    /* each tape tips up onto the shelf as it slides in */
    tapes.forEach(function (tape) {
      gsap.from($('.tape__case', tape), {
        yPercent: 8,
        rotate: 4,
        transformOrigin: '50% 100%',
        ease: 'none',
        scrollTrigger: { trigger: tape, containerAnimation: move, start: 'left 100%', end: 'left 62%', scrub: true }
      });
    });

    /* the intro drifts slower than the shelf (animate its children, never the trigger itself) */
    gsap.to('.archive__intro > *', {
      xPercent: 25,
      ease: 'none',
      scrollTrigger: { trigger: '.archive__intro', containerAnimation: move, start: 'left left', end: 'right left', scrub: true }
    });

    return function () {
      shelf = null;
      archive.classList.remove('is-scrubbed');
    };
  }

  CH06.archive = {
    init: function () {
      archive = $('#archive');
      if (!archive) return;
      viewport = $('[data-archive-viewport]', archive);
      track = $('[data-archive-track]', archive);
      tapes = $$('[data-tape]', archive);
      items = [$('.archive__intro', archive)].concat(tapes);
      vcr.title = $('[data-vcr-title]', archive);
      vcr.counter = $('[data-vcr-counter]', archive);
      vcr.progress = $('[data-vcr-progress]', archive);
      vcr.status = $('[data-vcr-status]', archive);

      $('[data-vcr-prev]', archive).addEventListener('click', function () {
        step(-1);
      });
      $('[data-vcr-next]', archive).addEventListener('click', function () {
        step(1);
      });

      /* native swipe shelf (mobile / FX off) */
      viewport.addEventListener(
        'scroll',
        function () {
          if (shelf) {
            /* the pinned shelf is moved by transform; undo any browser auto-scroll */
            if (viewport.scrollLeft) viewport.scrollLeft = 0;
            return;
          }
          update(nativeProgress());
        },
        { passive: true }
      );

      /* keyboard: when focus lands on a tape that is off-screen, bring it into view */
      viewport.addEventListener('focusin', function (event) {
        var item = event.target.closest('[data-tape], .archive__intro');
        if (!item) return;
        if (shelf) {
          viewport.scrollLeft = 0;
          scrollToItem(item, { immediate: true });
        }
        setCurrent(item);
      });

      initCaseFile();
      update(0);
    },
    build: build
  };
})();
