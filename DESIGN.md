---
name: Obsidian Nebula
colors:
  surface: '#131315'
  surface-dim: '#131315'
  surface-bright: '#39393b'
  surface-container-lowest: '#0e0e10'
  surface-container-low: '#1c1b1d'
  surface-container: '#201f22'
  surface-container-high: '#2a2a2c'
  surface-container-highest: '#353437'
  on-surface: '#e5e1e4'
  on-surface-variant: '#cfc2d6'
  inverse-surface: '#e5e1e4'
  inverse-on-surface: '#313032'
  outline: '#988d9f'
  outline-variant: '#4d4354'
  surface-tint: '#ddb7ff'
  primary: '#ddb7ff'
  on-primary: '#490080'
  primary-container: '#b76dff'
  on-primary-container: '#400071'
  inverse-primary: '#842bd2'
  secondary: '#c4c1fb'
  on-secondary: '#2d2a5b'
  secondary-container: '#444173'
  on-secondary-container: '#b3afe9'
  tertiary: '#deb7ff'
  on-tertiary: '#45166e'
  tertiary-container: '#ac7cd7'
  on-tertiary-container: '#3e0c67'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#f0dbff'
  primary-fixed-dim: '#ddb7ff'
  on-primary-fixed: '#2c0051'
  on-primary-fixed-variant: '#6900b3'
  secondary-fixed: '#e3dfff'
  secondary-fixed-dim: '#c4c1fb'
  on-secondary-fixed: '#181445'
  on-secondary-fixed-variant: '#444173'
  tertiary-fixed: '#f1dbff'
  tertiary-fixed-dim: '#deb7ff'
  on-tertiary-fixed: '#2d0050'
  on-tertiary-fixed-variant: '#5d3186'
  background: '#131315'
  on-background: '#e5e1e4'
  surface-variant: '#353437'
typography:
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.01em
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-bold:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 18px
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 30px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  gutter: 16px
  margin-mobile: 16px
  margin-desktop: 24px
  nav-rail-width: 240px
  content-max-width: 600px
  sidebar-width: 350px
---

## Brand & Style

This design system establishes a premium, AI-native social experience through a **Dark-Mode First** aesthetic. The brand personality is enigmatic, high-tech, and immersive, targeting digital creators and tech-forward audiences.

The visual direction combines **Glassmorphism** with a **Corporate Modern** structural backbone. It relies on deep obsidian surfaces, vibrant purple accents, and translucent layers to evoke the feeling of a futuristic interface floating in deep space. Emotional responses should range from focused productivity to late-night creative inspiration.

**Key Visual Principles:**
- **Atmospheric Depth:** Use of background blurs and subtle purple glows to create a sense of vast, 3-D space.
- **Luminance over Flatness:** UI elements gain hierarchy not just through size, but through light emission and "inner glow" effects.
- **AI-Centricity:** Sparkle icons and specialized "Ask AI" input fields are integrated as first-class citizens in the layout.

## Colors

The palette is rooted in the "Obsidian" spectrum—nearly black neutrals that provide a high-contrast foundation for "Nebula" purples.

- **Primary (Nebula Purple):** Used for primary actions, active states, and high-energy highlights.
- **Neutral (Obsidian Black):** The base background layer, ensuring absolute black levels for OLED screens.
- **Surfaces (Midnight Glass):** Semi-transparent layers used for cards and the navigation rail, featuring a subtle purple-tinted backdrop blur.
- **Accents:** Semantic colors for interactions (e.g., heart icons) use the primary purple or a soft magenta-tinted variant to maintain the monochromatic depth.

## Typography

The typography system utilizes **Plus Jakarta Sans** for its modern, clean, and friendly geometric character. It balances the "technical" feel of the dark UI with an approachable human touch.

- **Headlines:** Use Bold (700) weights with slight negative letter-spacing to create a "locked-in" editorial look.
- **Body:** Standard weights for maximum readability against dark backgrounds.
- **Metadata:** Use medium weights in a slightly muted grey-purple hex to establish secondary hierarchy.
- **Link/Hashtag:** Rendered in the Primary Purple color to signify interactivity within the flow of text.

## Layout & Spacing

The layout follows a **Fixed-Column Center** model typical of social feeds, but framed by distinctive structural zones.

1.  **Navigation Rail (Left):** A fixed, narrow vertical bar (or expanded rail) containing high-level destinations. On mobile, this collapses into a bottom bar.
2.  **Primary Feed (Center):** A restricted-width column (600px) that ensures content remains digestible and media-centric.
3.  **Utility Sidebar (Right):** Contains "Trending" and "Who to Follow" widgets. This column disappears on tablet/mobile breakpoints.

The spacing rhythm is based on a **4px grid**. Content within cards uses 16px internal padding, while vertical spacing between feed items is set to 12px to maintain a dense, active feel.

## Elevation & Depth

Depth is communicated through **translucency** rather than traditional drop shadows.

- **Level 0 (Background):** Pure Obsidian Black (#09090B).
- **Level 1 (Feed Cards):** A subtle border-only elevation. Cards are not filled, but defined by a `1px` stroke of `rgba(255, 255, 255, 0.1)`.
- **Level 2 (Glass Containers):** Used for sidebar widgets and the navigation hover states. Features a `20px` backdrop blur and a `rgba(255, 255, 255, 0.05)` fill.
- **Interactions:** Hovering over a card or button triggers a subtle "inner glow" or a slight increase in the border opacity.

## Shapes

The design system uses a **Rounded** (Level 2) shape language to soften the high-contrast dark mode.

- **Buttons:** Fully pill-shaped (rounded-xl) to contrast against the more rectangular card structures.
- **Cards & Containers:** 16px (`1rem`) corner radius.
- **Input Fields:** 12px (`0.75rem`) corner radius.
- **Avatars:** Circular (100% radius) for user profiles to stand out against the geometric feed elements.

## Components

### Buttons
- **Primary:** High-vibrancy purple background with white text. Pill-shaped.
- **Secondary/Ghost:** Transparent background with a thin purple border or subtle grey text for utility actions (e.g., "Reply").

### Glass Cards
- Used for sidebar widgets. Must include `backdrop-filter: blur(20px)` and a subtle `linear-gradient` border that catches "light" from the top-left.

### Navigation Rail
- Vertically stacked icons with labels. The "Active" state is indicated by a bold weight and the primary purple color, often accompanied by a small vertical indicator bar.

### The Composer
- The "What's happening?" input is a specialized card with a faint purple border and a "sparkle" icon in the top right, indicating AI-assistance is available.

### Feed Items (Posts)
- Structured with the avatar on the left, name/timestamp on top, and content flowing to the right of the avatar. Action icons (Reply, Repost, Like, Share) are placed at the bottom with generous horizontal spacing.