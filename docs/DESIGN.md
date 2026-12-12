# CH.06 — Design Plan

A personal developer portfolio presented as a late-night TV channel. Every section is a different
"program" on the same channel, and scrolling feels like flipping channels on an old CRT.

The art direction borrows the attitude of Zenless Zone Zero's promotional material (CRT TVs,
video-rental stores, bold condensed type, chunky game UI) without copying its logos, characters or
interface assets.

## Revision 2: toned down

The first pass layered collage graphics everywhere (halftone, hazard stripes, paper texture, graph
grids, ghost outline text, tape, stickers, page-wide grain). Revision 2 keeps the game identity but
lets fewer, stronger elements carry it:

1. **Type, the CRT and the palette do the heavy lifting.** Huge condensed headlines, italic accent
   words, mono OSD labels, one physical TV, flat color fields.
2. **Flat surfaces.** No textures or patterns on section backgrounds.
3. **One sticker per section at most.** Hero: the rewind sticker. Profile: the Indonesia stamp.
4. **CRT effects stay inside screens** (TV, item inspector, case file, test card), never over the page.
5. **Offset shadows only on things you can press or pick up** (buttons, tapes, the TV).
6. **One accent per section.**

## Color

| Token | Hex | Role |
| --- | --- | --- |
| `--ink` | `#151515` | Dark surfaces, outlines, text on light colors |
| `--cream` | `#F1EBDD` | Light surfaces, text on dark |
| `--orange` | `#F05A28` | Primary accent: CTAs, REC, the archive set |
| `--yellow` | `#E9D83D` | Inventory accent, highlights |
| `--cyan` | `#64C9C4` | Television glow, OSD, secondary accent |

Contrast (WCAG AA): ink on orange 5.4:1, ink on yellow 12.5:1, ink on cyan 9.3:1, ink on cream 15:1,
orange on ink 5.4:1. Cream on orange (2.9:1) is never used for text. Orange text on cream uses the
darker `--orange-2`.

Section surfaces: Hero **ink** → Profile **cream** → Inventory **ink** → Archive **orange** →
Sign-off **ink** → Shutdown **black**.

## Typography

| Family | Use |
| --- | --- |
| Barlow Condensed 600–900 + italics | Names, section titles, tape titles |
| Archivo Black | Big numerals, item codes, labels |
| Space Mono 400/700 | OSD, timecodes, metadata, buttons |
| DM Sans 400–700 | Paragraphs |

Fluid scale in `css/tokens.css`: mega (hero name) → giant (section titles) → huge → xl → lg → md → body → mono.

## Sections

| Channel | Layout |
| --- | --- |
| CH.01 On Air | Name in mega type overlapping a cream CRT. The TV shows the intro, REC, channel, timecode and date. A working channel knob flips between intro, color bars and "no signal". One orange band, one sticker, metadata row, ticker. |
| CH.02 Profile | Cut-corner ID card (artwork placeholder + stamp) beside a dossier: data rows and bio. Interests as an FM tuner whose needle follows the scroll. |
| CH.03 Inventory | Sticky item inspector (mini CRT) beside five equipment cases. Same panel design, each with its own accent and solid/outline style. Empty slots come from `data-capacity`. No proficiency levels. |
| CH.04 Archive | VHS shelf. Desktop: the section pins and scrolling moves the shelf sideways; the centered tape's cassette slides out. VCR bar with REW/FF, title, counter. Each tape opens a case file (screenshots, tech, features, challenges, repo). Mobile: swipe shelf with snap and the same VCR controls. |
| CH.05 Sign-off | "That's all for tonight." headline, email plate with copy, contact channels as a list. Then a test card that collapses to a line and a dot, "End of broadcast" and a Rewind button. |

## Motion

| Moment | Technique |
| --- | --- |
| Boot (≈3 s, once per session, skippable) | Standby → canvas static → static clips into the TV screen → CRT power-on → intro types → hero slams in |
| Hero → Profile | Hero pins while the profile slides over it; the TV pushes in and loses signal |
| Section changes | Short static burst + big OSD "CH 03 · Inventory" |
| Headlines | Characters rise through word masks; kickers decode from random glyphs |
| Profile | ID card wipes open, stamp slaps on, dossier rows decode, tuner needle scrubbed by scroll |
| Inventory | Panels power on like CRTs (line → full), slots load in, inspector decodes on hover |
| Inventory → Archive | Orange store wipes in on a diagonal clip-path |
| Archive | Pinned horizontal shelf, tapes tip onto the shelf, VCR counter and progress |
| Sign-off | Channels wipe in, shutdown scrubbed by scroll, VHS rewind back to the top |
| Hover | Scanline interference on buttons, cassette pull-out, static on contact channels, cursor label |

## Accessibility and performance

- Landmarks, skip link, one `h1`, labelled sections, real buttons and links, native `<dialog>`s.
- `prefers-reduced-motion` and the in-page **FX** switch turn off the boot, smooth scrolling, pins,
  scroll animations and flashes. All content works without animation.
- Split or scrambled text keeps a visually-hidden copy for screen readers.
- Keyboard focus inside the pinned shelf scrolls the page to that tape.
- If GSAP or Lenis fail to load, the page falls back to the static layout.
- Only transforms, opacity, clip-path and filters animate. Noise canvases are tiny and upscaled.
- Classic scripts and an inline icon sprite, so the page also works when opened from disk.
