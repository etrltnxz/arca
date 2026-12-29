---
name: "KINETIC â€” Volt Obsidian"
description: "Sharp industrial dark-mode design system for KINETIC, a PC gaming storefront and game launcher pairing deep obsidian surfaces with electric volt lime and crisp sky cyan."
---

## Overview

KINETIC is a high-precision PC gaming storefront and desktop launcher built for players who care about speed, clarity, and craft. Its visual language combines **Sharp Industrial** geometryâ€”tight 2pxâ€“4px chamfered corners and crisp 1px structural hairlinesâ€”with **Editorial + Crisp** typography (`Syne` display headlines, `Manrope` UI body copy, and `Fira Code` tabular telemetry for prices, discounts, and download speeds).

The default experience is dark mode (`dark` class on `<html>`), using deep obsidian neutrals (`#121416` to `#282A2C`) so game key art, screenshots, and trailers command attention without visual noise. Electric Volt (`#C8FF2E`) is reserved strictly for primary purchase CTAs, active discount badges, and live launcher states, while Sky Cyan (`#38BDF8`) highlights secondary community, tag, and download telemetry.

## Colors

Volt Obsidian uses deep neutral dark surfaces paired with high-contrast Electric Volt (`#C8FF2E`) and Sky Cyan (`#38BDF8`) accents. Never use pure `#000000` for page backgrounds. Always pair every surface or container token with its corresponding `on-` foreground token.

```yaml
colors:
  volt: "#C8FF2E"
  on-volt: "#151F00"
  cyan: "#38BDF8"
  on-cyan: "#001E2C"
  success: "#22C55E"
  on-success: "#052E16"
  warning: "#F59E0B"
  on-warning: "#271800"
  light:
    primary: "#4E6700"
    on-primary: "#FFFFFF"
    primary-container: "#C8FF2E"
    on-primary-container: "#151F00"
    secondary: "#00668A"
    on-secondary: "#FFFFFF"
    secondary-container: "#C4E7FF"
    on-secondary-container: "#001E2C"
    tertiary: "#5D5D6E"
    on-tertiary: "#FFFFFF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    background: "#F9F9FC"
    on-background: "#1A1C1E"
    surface: "#F9F9FC"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F3F3F6"
    surface-container: "#EEEEF0"
    surface-container-high: "#E8E8EA"
    surface-container-highest: "#E2E2E5"
    on-surface: "#1A1C1E"
    on-surface-variant: "#434934"
    outline: "#747A61"
    outline-variant: "#C3C9AD"
  dark:
    primary: "#C8FF2E"
    on-primary: "#151F00"
    primary-container: "#BFF520"
    on-primary-container: "#151F00"
    secondary: "#38BDF8"
    on-secondary: "#001E2C"
    secondary-container: "#004C69"
    on-secondary-container: "#C4E7FF"
    tertiary: "#AAA9BD"
    on-tertiary: "#1A1A29"
    error: "#FFB4AB"
    on-error: "#690005"
    background: "#111315"
    on-background: "#E2E2E5"
    surface: "#111315"
    surface-container-lowest: "#0C0E10"
    surface-container-low: "#181A1D"
    surface-container: "#1E2024"
    surface-container-high: "#26292E"
    surface-container-highest: "#31353B"
    on-surface: "#F1F0F3"
    on-surface-variant: "#A8ACB3"
    outline: "#6E737B"
    outline-variant: "#2E3238"
```

## Typography

Three Google Fonts anchor the hierarchy: **Syne** for bold, distinctive game and section headlines; **Manrope** for crisp, scannable navigation, descriptions, and controls; and **Fira Code** for tabular pricing, discount percentages, review counts, and launcher download telemetry.

```yaml
typography:
  display-lg:
    fontFamily: "Syne"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 52px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: "Syne"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.02em
  display-sm:
    fontFamily: "Syne"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.02em
  display-sm-mobile:
    fontFamily: "Syne"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: "Syne"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: "Syne"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.01em
  title-lg:
    fontFamily: "Manrope"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: 0em
  title-md:
    fontFamily: "Manrope"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0em
  body-lg:
    fontFamily: "Manrope"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0em
  body-md:
    fontFamily: "Manrope"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0em
  body-sm:
    fontFamily: "Manrope"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.01em
  label-lg:
    fontFamily: "Manrope"
    fontSize: 13px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 0.02em
  label-md:
    fontFamily: "Manrope"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: "Manrope"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.04em
  mono-md:
    fontFamily: "Fira Code"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0em
  mono-sm:
    fontFamily: "Fira Code"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.02em
```

## Layout & Spacing

Desktop layouts target a `1440px` viewport with a 4px base grid. Use CSS Grid for multi-column game catalogs, split rails, and card rows, and space siblings using `gap-*` utilities rather than child margins. Keep internal card padding compact (`12px`â€“`16px`) and section vertical rhythm clear (`24px`â€“`32px`).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy is built through **Tonal Layers** paired with **Crisp 1px Hairline Outlines** (`border-light-outline-variant dark:border-dark-outline-variant`). Avoid heavy drop shadows and avoid blurred glassmorphism on main content cards; reserve subtle scrims strictly for text legibility over hero key art.

## Shapes

KINETIC follows a **Sharp Industrial** shape language: tight `2px`â€“`4px` corners on cards, buttons, and inputs, and `9999px` pill radii reserved only for status dots and compact filter chips where needed.

```yaml
rounded:
  none: 0px
  sm: 2px
  DEFAULT: 4px
  md: 6px
  lg: 8px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are immediate and mechanical. Hover states on game cards and buttons snap within `120ms` using `ease-out`, while hero spotlight transitions ease smoothly over `240ms`. Animate only `transform`, `opacity`, and `color`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Direct, gamer-literate, zero hype fluff. Speak in concrete game titles, genres, discounts, and hardware/launcher states.
- **Capitalisation:** Title Case for game titles and primary navigation; Sentence case for descriptions and secondary labels; Uppercase reserved for compact 1â€“2 word status tags (`FREE`, `LIVE`, `NEW`).
- **Button and action labels:** Action-oriented verbs (`Buy Now`, `Add to Wishlist`, `Claim Free`, `Launch Game`, `Install`).
- **Numbers:** Tabular numerals (`tabular-nums`) for all prices (`$59.99`), discount badges (`-40%`), review percentages (`94% Positive`), and download rates (`84.2 MB/s`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** â†’ `@components/button.html` â€” `button-primary`, `button-icon`, `button-with-icon`
- **Card** â†’ `@components/card.html` â€” `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** â†’ `@components/chip.html` â€” `chip-action`, `chip-input`, `chip-with-icon`
- **Searchbar** â†’ `@components/searchbar.html` â€” `searchbar-standard`, `searchbar-with-suggestions`
- **Tabs** â†’ `@components/tabs.html` â€” `tabs-horizontal`, `tabs-with-icon`
