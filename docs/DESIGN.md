# CH.06 — Design Plan

A personal developer portfolio presented as a late-night public-access TV channel broadcasting from a
retro-futuristic city. Every section is a different "program" on the same channel. Visitors flip
through programs by scrolling, the way you'd flip channels on an old CRT.

The art direction borrows the *attitude* of Zenless Zone Zero's promotional material (CRT TVs,
video-rental stores, street stickers, chunky outlined UI, editorial collage) without copying any of
its logos, characters, or interface assets.

---

## 1. Visual direction

| Ingredient | How it shows up |
| --- | --- |
| Analog broadcast | REC indicators, OSD channel numbers, timecodes, color-bar test cards, static, scanlines, rolling bars |
| CRT hardware | A physical TV in the hero (bezel, knobs, speaker grille, antenna, glare, floor shadow), a TV wall in the contact section |
| Video rental store | Projects as VHS sleeves on a shelf, shelf labels, price tags, "BE KIND REWIND" stickers |
| Street / editorial collage | Stickers, masking tape, stamps, barcodes, crop marks, halftone dots, hazard stripes |
| Game UI | Inventory slots, capacity meters, item inspector, "case file" overlays, cut-corner panels |
| Comic print | 3–4px ink outlines, hard offset shadows (no blur), slight misregistration (offset color copies) |

Rules that keep the chaos organized:

1. **One loud element per screen.** The TV, a giant headline, or the tape shelf leads; stickers support it.
2. **Everything decorative is tilted; everything you read is level.** Stickers rotate, body copy never does.
3. **Hard shadows only** for UI and stickers. Soft shadows are reserved for physical objects (TV, tapes).
4. **Sections alternate surface color** so each "channel" feels like a different set.

## 2. Color

| Token | Hex | Role |
| --- | --- | --- |
| `--ink` | `#151515` | Main dark surface, outlines, shadows, text on light colors |
| `--cream` | `#F1EBDD` | Main light surface, text on dark |
| `--orange` | `#F05A28` | Primary accent: CTAs, REC, highlights, the archive set |
| `--yellow` | `#E9D83D` | Secondary accent: tickers, inventory, focus rings |
| `--cyan` | `#64C9C4` | Television glow, OSD, data/ML accents |

Contrast rules (WCAG AA, checked):

- Ink on orange 5.4:1, ink on yellow 12.5:1, ink on cyan 9.3:1, ink on cream 15:1. **Safe for body text.**
- Orange on ink 5.4:1. **Safe.**
- Cream on orange 2.9:1. **Never for text.** Orange on cream 2.9:1: only for display type with an ink outline.

Section surfaces: Hero **ink** → Profile **cream** → Inventory **ink + colored panels** →
Commercial break **yellow/ink** → Archive **orange** → Sign-off **ink** → Shutdown **black**.

## 3. Typography

| Family | Use | Treatment |
| --- | --- | --- |
| Barlow Condensed 600–900 (+ italics) | Names, section titles, tape titles | Uppercase, line-height 0.84, tight tracking, italic for emphasis words |
| Archivo Black | Big numerals, labels, stickers, brand plates | Uppercase, often outlined (`-webkit-text-stroke`) |
| Space Mono 400/700 | OSD, timecodes, metadata, buttons | Uppercase, 0.1–0.16em tracking, 11–14px |
| DM Sans 400–700 | Paragraphs | 16–19px, 1.6 line-height, max ~62ch |

Fluid scale (`clamp`): mega 5→19rem (hero name) · giant 3.75→12rem (section titles) ·
huge 3→8rem · xl 2.25→4.75rem · lg 1.6→2.75rem · md 1.2→1.5rem · body 1→1.15rem · mono 0.69–0.88rem.

Expressive devices: giant outlined numerals behind titles, italic accent words, offset color copies of
headings, text overlapping the TV and photos, OSD-style mono labels everywhere small.

## 4. Section layouts

### CH.01 ON AIR — Hero
- Left: live kicker, the name in mega type (second line overlaps the TV), role tags, two physical buttons.
- Right: a cream CRT (antenna, bezel, curved screen, side panel with a working channel knob).
  The screen carries the introduction, REC, channel number, timecode and date.
- Background: halftone corner, diagonal orange band with hazard edges, giant outlined "ON AIR".
- Bottom: broadcast metadata row and an orange news ticker.

### CH.02 PROFILE — Personal broadcast profile
- Cream "paper" set with graph grid and a torn top edge.
- Huge "WHO'S ON AIR?" headline over an outlined "02".
- Cut-corner character card (artwork placeholder, ID strip, barcode, stamp, tape).
- Dossier sheet: HELLO-MY-NAME-IS sticker, mono data rows with dotted leaders, bio.
- Interests as an FM tuner: four "stations" on a frequency scale with a scroll-driven needle.
- Taped polaroid placeholder and street stickers.

### CH.03 INVENTORY — Equipment
- Dark set with a grid floor. Sticky item inspector (mini-CRT) beside a bento of five cases,
  each with its own treatment:
  1. Languages — yellow **cartridge rack**
  2. Web & app — cyan **module window**
  3. Game dev — orange **arcade tokens**
  4. ML & data — dark **signal analyzer** with a live waveform
  5. Creative tools — cream **sticker sheet**
- Capacity meters show slot counts only. No invented proficiency levels.

### Commercial break
Two crossing tickers between Inventory and Archive, plus an orange wipe into the store.

### CH.04 ARCHIVE — VHS rental shelf
- Desktop: the section pins and vertical scroll drives a horizontal shelf of VHS sleeves.
- Each sleeve has its own palette and composition, a cassette that slides out on hover,
  shelf label, price tag, tech stickers, GitHub link and a "case file" button.
- VCR status bar: REW / FF buttons, current tape, tape counter, progress.
- Case file overlay: a playback monitor (screenshots) next to a paper case file
  (description, tech, features, challenges, links). Opens with a CRT power-on, closes with EJECT.
- Mobile / reduced motion: a native swipe shelf with scroll-snap and the same REW / FF controls.

### CH.05 SIGN-OFF — Final broadcast
- "THAT'S ALL FOR TONIGHT." headline, message, big email plate with copy button.
- A TV wall: every contact channel is its own small CRT.
- Shutdown: a palette test card that collapses to a line, then a dot, leaving
  "END OF BROADCAST" and a REWIND button that scrolls back to the top with a VHS rewind effect.

## 5. Motion map

| Moment | Technique |
| --- | --- |
| Boot (≈2.8s, skippable) | Black → full-screen canvas static → static shrinks into the TV screen (clip-path) → CRT line expands → intro types → hero elements slam in |
| Hero → Profile | Hero pins; TV zooms until its screen fills the viewport, knob turns, screen dissolves to static; profile tears in over it |
| Headlines | Characters rise through masks with skew; numerals scramble |
| Channel changes | When the active section changes: brief static burst + big OSD "CH 03 INVENTORY" |
| Profile | Portrait clip-path wipe, dossier rows decode, stickers slap on, tuner needle scrubbed by scroll, background marquee parallax |
| Inventory | Panels power on like CRTs (line → full), slots load in sequence, meters fill, inspector decodes on hover |
| Commercial break | Tickers skew with scroll velocity; orange wipe scrubbed into the archive |
| Archive | Pinned horizontal scroll, per-tape entrance tied to the horizontal position, parallax shelf text, VCR counter |
| Sign-off | TVs switch on in sequence, shutdown collapse scrubbed by scroll, rewind effect |
| Ambient | Film grain, CRT flicker, rolling bar, blinking REC, tickers, pointer parallax on the hero |
| Hover | TV-interference on buttons (scanlines + RGB split), cassette slide-out, sticker peel, cursor label |

## 6. Accessibility and performance

- Semantic landmarks, skip link, one `h1`, labelled sections, real buttons and links.
- `prefers-reduced-motion` **and** an in-page FX switch turn off the boot, smooth scrolling,
  pinning, parallax, static bursts, flicker and tickers. Content is complete without any animation.
- If GSAP or Lenis fail to load, the site falls back to the static layout automatically.
- Dialogs use native `<dialog>` (focus trapping, Esc). Focus returns to the triggering tape.
- Keyboard focus inside the pinned shelf scrolls the page to that tape.
- Only transforms, opacity and clip-path are animated. Noise canvases are tiny and upscaled.
  Ambient canvases pause off-screen. Images are lazy-loaded with fixed aspect ratios.
