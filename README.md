# CH.06 — Personal Broadcast

A developer portfolio styled as a late-night TV channel, inspired by the art direction of
Zenless Zone Zero. Plain HTML, CSS and vanilla JavaScript, with GSAP, ScrollTrigger and Lenis
loaded from a CDN.

## View it

Open `index.html` in a browser. No build step or server is needed.

You need an internet connection for the fonts and the animation libraries. Without one, the page
still works, with fallback fonts and no animation.

## Replace the placeholders

Everything you need to edit is in `index.html`. Search for `EDIT:` to find each spot. Sample
content shows a yellow **Sample** tag on the page; remove the `data-sample` attribute from an
element once its content is real.

| What | Where |
| --- | --- |
| Name, page title, description | `<title>`, the meta tags, `.brand__name`, the hero `<h1>` (two lines), the ticker, `.idcard__name`, the dossier rows, the footer |
| Intro on the TV | `[data-typed]` in the hero, plus the visually-hidden paragraph above it (keep both the same) |
| Profile | Dossier rows and bio in `#profile`; interests are the four `.station` items (`data-freq` sets where each sits on the dial) |
| Skills | Each `<li class="slot">` in `#inventory`. `slot__code` is the short label, `slot__name` the full name, `data-note` an optional line for the item-detail panel. `data-capacity` on a case sets its total slots; empty ones are drawn automatically and the counts update themselves |
| Projects | Each `<li class="tape">` in `#archive`. The `<template class="tape__dossier">` inside holds the case-file screenshots, features and challenges. Tape colors come from the `.tape--01` … `.tape--05` classes in `css/sections/archive.css` |
| Contact | The email plate and the `.channel` links in `#sign-off` |
| Résumé | Replace `assets/misc/resume.pdf` |

## Assets

| Folder | Contents |
| --- | --- |
| `assets/characters/` | Character artwork or portrait for the ID card (3:4) |
| `assets/projects/` | Project screenshots (16:10 works best) |
| `assets/textures/` | TV static noise |
| `assets/icons/` | Icon sprite master copy (an inline copy lives in `index.html` so icons work offline from disk) |
| `assets/decor/` | Indonesia stamp, the TV mascot |
| `assets/misc/` | Favicon, résumé |

## Code map

```
css/tokens.css        colors, fonts, type scale, spacing, motion tokens
css/base.css          reset, accessibility helpers, motion switches
css/components.css    header, buttons, tags, ticker, section heads
css/effects.css       CRT layers, boot screen, channel flash, split text
css/sections/*.css    one file per section
js/core.js            helpers, motion state, scrolling, text effects, TV static
js/ui.js              clocks, header, program guide, FX switch, cursor label, copy email
js/boot.js            TV boot sequence
js/hero.js            TV programs, knob, typing, hero entrance and scroll-out
js/sections.js        channel flash, reveals, profile, inventory, shutdown
js/archive.js         VHS shelf, VCR controls, case-file dialog
js/main.js            start-up, Lenis + ScrollTrigger, FX rebuild
docs/DESIGN.md        visual direction, type system, layouts, motion plan
```

## Motion and accessibility

- The **FX** switch in the header turns animation on or off and remembers the choice.
  Without a stored choice, the system's reduced-motion setting decides.
- The boot sequence plays once per browser session, is skippable (button or Esc), and is
  skipped for links that point at a section (`index.html#archive`).

## Credits

Fan-made design inspired by the art direction of Zenless Zone Zero. Not affiliated with or
endorsed by HoYoverse. GitHub mark from Octicons (MIT).
