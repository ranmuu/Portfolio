/* ==========================================================================
   CH.06 core
   Namespace, DOM helpers, motion state, tiny event bus, scrolling,
   text effects (split + decode), canvas TV static and the toast.
   Every other script registers itself on window.CH06.
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var CH06 = (window.CH06 = window.CH06 || {});

  /* ---- DOM helpers ------------------------------------------------------ */
  function $(selector, scope) {
    return (scope || document).querySelector(selector);
  }

  function $$(selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function pad(value, size) {
    return String(value).padStart(size || 2, '0');
  }

  function debounce(fn, wait) {
    var timer;
    return function () {
      var args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(null, args);
      }, wait);
    };
  }

  /* ---- Capabilities ----------------------------------------------------- */
  function hasGSAP() {
    return typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  }

  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  var desktop = window.matchMedia('(min-width: 900px)');

  /* ---- Motion state ----------------------------------------------------- */
  /* <html> carries .is-animated or .is-reduced (set before first paint in index.html).
     The FX switch stores an explicit choice; otherwise prefers-reduced-motion decides. */
  var motion = {
    enabled: function () {
      return root.classList.contains('is-animated');
    },
    set: function (on) {
      root.classList.toggle('is-animated', on);
      root.classList.toggle('is-reduced', !on);
      try {
        localStorage.setItem('ch06:fx', on ? 'on' : 'off');
      } catch (e) {
        /* storage can be unavailable (private mode, file://) */
      }
    }
  };

  /* ---- Event bus -------------------------------------------------------- */
  var listeners = {};

  function on(name, fn) {
    (listeners[name] = listeners[name] || []).push(fn);
  }

  function emit(name, payload) {
    (listeners[name] || []).forEach(function (fn) {
      fn(payload);
    });
  }

  /* ---- Scrolling -------------------------------------------------------- */
  /* Pinned sections live inside a ScrollTrigger pin-spacer; measure that instead so
     "scroll to #archive" lands at the start of the pin. */
  function scrollTargetY(target, offset) {
    if (typeof target === 'number') return target;
    var node = target;
    if (node.parentElement && node.parentElement.classList.contains('pin-spacer')) node = node.parentElement;
    return node.getBoundingClientRect().top + window.scrollY + (offset || 0);
  }

  function scrollToTarget(target, options) {
    var opts = options || {};
    var y = Math.max(0, scrollTargetY(target, opts.offset));
    var lenis = CH06.lenis;
    if (lenis) {
      lenis.scrollTo(y, {
        immediate: !!opts.immediate,
        duration: opts.duration,
        easing: opts.easing,
        force: true,
        onComplete: opts.onComplete
      });
      return;
    }
    var smooth = !opts.immediate && motion.enabled();
    window.scrollTo({ top: y, behavior: smooth ? 'smooth' : 'auto' });
    if (opts.onComplete) setTimeout(opts.onComplete, smooth ? 700 : 0);
  }

  /* ---- Accessible text effects ----------------------------------------- */
  /* Keeps a visually-hidden copy of the text for screen readers and returns an
     aria-hidden span that can be split, scrambled or animated freely. */
  function srWrap(el) {
    if (el._ch06Visual) return el._ch06Visual;
    var sr = document.createElement('span');
    sr.className = 'visually-hidden';
    sr.textContent = el.textContent.replace(/\s+/g, ' ').trim();
    var visual = document.createElement('span');
    visual.setAttribute('aria-hidden', 'true');
    while (el.firstChild) visual.appendChild(el.firstChild);
    el.appendChild(sr);
    el.appendChild(visual);
    el._ch06Visual = visual;
    return visual;
  }

  /* Splits text into words (masks) and characters. Keeps inline elements such as <em>. */
  function split(el) {
    if (el._ch06Chars) return el._ch06Chars;
    var visual = srWrap(el);
    var chars = [];

    function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(' '));
              return;
            }
            var word = document.createElement('span');
            word.className = 'split-word';
            Array.from(part).forEach(function (ch) {
              var c = document.createElement('span');
              c.className = 'split-char';
              c.textContent = ch;
              word.appendChild(c);
              chars.push(c);
            });
            frag.appendChild(word);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      });
    }

    walk(visual);
    el._ch06Chars = chars;
    return chars;
  }

  /* "Decodes" text from random glyphs to the final string, left to right. */
  var GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=/<>?';

  function scramble(target, finalText, options) {
    var opts = options || {};
    var text = finalText != null ? String(finalText) : target.textContent;
    var duration = opts.duration || 650;
    var delay = opts.delay || 0;
    var start = null;
    if (target._ch06Scramble) cancelAnimationFrame(target._ch06Scramble);

    function frame(now) {
      if (start === null) start = now + delay;
      var t = clamp((now - start) / duration, 0, 1);
      var revealed = Math.floor(t * text.length);
      var out = '';
      for (var i = 0; i < text.length; i++) {
        var ch = text.charAt(i);
        out += i < revealed || ch === ' ' || ch === '·' ? ch : GLYPHS.charAt((Math.random() * GLYPHS.length) | 0);
      }
      target.textContent = out;
      if (t < 1) {
        target._ch06Scramble = requestAnimationFrame(frame);
      } else {
        target.textContent = text;
        target._ch06Scramble = 0;
      }
    }

    target._ch06Scramble = requestAnimationFrame(frame);
  }

  /* ---- Canvas TV static ------------------------------------------------- */
  /* Draws grey noise into a small canvas that CSS scales up (pixelated). */
  function createStatic(canvas, options) {
    var opts = options || {};
    var width = opts.width || 160;
    var height = opts.height || 90;
    var ctx = canvas.getContext('2d');
    canvas.width = width;
    canvas.height = height;
    var image = ctx.createImageData(width, height);
    var pixels = new Uint32Array(image.data.buffer);
    var raf = 0;
    var last = 0;

    function draw() {
      var band = (Math.random() * height) | 0;
      for (var y = 0; y < height; y++) {
        var boost = Math.abs(y - band) < 4 ? 70 : 0;
        for (var x = 0; x < width; x++) {
          var v = Math.min(255, ((Math.random() * 230) | 0) + boost);
          pixels[y * width + x] = 0xff000000 | (v << 16) | (v << 8) | v;
        }
      }
      ctx.putImageData(image, 0, 0);
    }

    function loop(now) {
      if (now - last > 45) {
        draw();
        last = now;
      }
      raf = requestAnimationFrame(loop);
    }

    return {
      start: function () {
        if (raf) return;
        draw();
        raf = requestAnimationFrame(loop);
      },
      stop: function () {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
  }

  /* ---- Toast ------------------------------------------------------------ */
  var toastTimer;

  function toast(message) {
    var el = $('[data-toast]');
    if (!el) return;
    el.textContent = '';
    clearTimeout(toastTimer);
    setTimeout(function () {
      el.textContent = message;
      el.classList.add('is-visible');
      toastTimer = setTimeout(function () {
        el.classList.remove('is-visible');
      }, 2600);
    }, 30);
  }

  /* ---- Public API ------------------------------------------------------- */
  CH06.root = root;
  CH06.$ = $;
  CH06.$$ = $$;
  CH06.clamp = clamp;
  CH06.pad = pad;
  CH06.debounce = debounce;
  CH06.hasGSAP = hasGSAP;
  CH06.finePointer = finePointer;
  CH06.desktop = desktop;
  CH06.motion = motion;
  CH06.on = on;
  CH06.emit = emit;
  CH06.scrollTo = scrollToTarget;
  CH06.srWrap = srWrap;
  CH06.split = split;
  CH06.scramble = scramble;
  CH06.createStatic = createStatic;
  CH06.toast = toast;
  CH06.lenis = null;
})();
