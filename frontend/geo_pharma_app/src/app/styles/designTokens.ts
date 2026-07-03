/**
 * Geo Pharma Explorer — Design Tokens
 * ====================================
 *
 * Single source of truth for typography, spacing, radius, shadow, and border
 * scales used across all page components.
 *
 * BASELINE: LandingPage.tsx — simple, clean, cool. Magenta glow is the
 * signature visual element, reserved for search bars and primary CTAs only.
 *
 * USAGE:
 *   - For Tailwind utility classes, reference the comment blocks below.
 *   - For programmatic use (e.g. generating class strings), import the
 *     exported const objects.
 *
 * RULES:
 *   - These are styling-only tokens. Do NOT change functionality.
 *   - The shared components in src/app/components/shared/ are already
 *     standardised — do not modify them.
 *   - The magenta glow is reserved for search bars and primary CTAs.
 *     Do NOT add it to cards or secondary elements.
 */

// ════════════════════════════════════════════════════════════════════════
// 1. TYPOGRAPHY SCALE
// ════════════════════════════════════════════════════════════════════════
//
// Tailwind classes per level:
//   Page Title (h1):          text-3xl font-bold text-white
//   Hero Title (landing):     text-5xl font-bold text-white tracking-tight
//   Section Header (h2):      text-2xl font-semibold text-white
//   Card Title (h3):          text-xl font-semibold text-white
//   Card Subtitle:            text-lg font-medium text-gray-300
//   Body Text:                text-base text-gray-300
//   Small Body:               text-sm text-gray-400
//   Label / Caption:          text-xs uppercase tracking-wider text-gray-500
//   Badge Text:               text-xs font-medium
//   Muted / Helper Text:      text-sm text-gray-500
//
// Font-weight standard:
//   font-bold    → page titles only
//   font-semibold → section / card headers
//   font-medium  → subtitles
//   font-normal  → body text (default — omit the class)

export const typography = {
  pageTitle: "text-3xl font-bold text-white",
  heroTitle: "text-5xl font-bold text-white tracking-tight",
  sectionHeader: "text-2xl font-semibold text-white",
  cardTitle: "text-xl font-semibold text-white",
  cardSubtitle: "text-lg font-medium text-gray-300",
  body: "text-base text-gray-300",
  smallBody: "text-sm text-gray-400",
  label: "text-xs uppercase tracking-wider text-gray-500",
  badge: "text-xs font-medium",
  muted: "text-sm text-gray-500",
} as const;

// ════════════════════════════════════════════════════════════════════════
// 2. SPACING SCALE
// ════════════════════════════════════════════════════════════════════════
//
// Tailwind classes:
//   Card padding — default:  p-6
//   Card padding — compact:  p-4   (stat cards, dense data)
//   Card padding — mini:     p-3   (price rows, inline items)
//   Section gap:             gap-8  / space-y-8   (between major sections)
//   Card grid gap:           gap-4                 (between cards in a grid)
//   Element gap (in card):   gap-3  / space-y-3   (between elements in a card)
//   Inline element gap:      gap-2
//   Tight gap (badges):      gap-1.5
//
// Rule: p-6 for main cards, p-4 for nested/compact cards,
//       gap-4 between cards, gap-3 within cards.

export const spacing = {
  cardPadding: {
    default: "p-6",
    compact: "p-4",
    mini: "p-3",
  },
  sectionGap: "gap-8",
  sectionGapY: "space-y-8",
  cardGap: "gap-4",
  elementGap: "gap-3",
  elementGapY: "space-y-3",
  inlineGap: "gap-2",
  tightGap: "gap-1.5",
} as const;

// ════════════════════════════════════════════════════════════════════════
// 3. BORDER RADIUS SCALE
// ════════════════════════════════════════════════════════════════════════
//
// Tailwind classes:
//   Cards / panels:      rounded-2xl
//   Buttons / inputs:    rounded-lg
//   Badges / pills:      rounded-full
//   Small inline:        rounded-md
//
// Rule: cards are always rounded-2xl, interactive elements are rounded-lg,
//       badges are rounded-full. No exceptions.

export const radius = {
  card: "rounded-2xl",
  button: "rounded-lg",
  badge: "rounded-full",
  small: "rounded-md",
} as const;

// ════════════════════════════════════════════════════════════════════════
// 4. SHADOW SCALE
// ════════════════════════════════════════════════════════════════════════
//
// Tailwind classes:
//   Default card:            shadow-lg shadow-black/20
//   Elevated card (hover):   shadow-xl shadow-black/30
//   Glow (search / CTA):     shadow-[0_0_15px_rgba(236,72,153,0.25)]
//   Subtle:                  shadow-sm
//
// Rule: cards get shadow-lg shadow-black/20 by default, shadow-xl on hover.
//       Magenta glow ONLY for signature interactive elements (search bars,
//       primary CTAs). Remove from cards / secondary elements.

export const shadow = {
  card: "shadow-lg shadow-black/20",
  cardHover: "shadow-xl shadow-black/30",
  glow: "shadow-[0_0_15px_rgba(236,72,153,0.25)]",
  subtle: "shadow-sm",
} as const;

// ════════════════════════════════════════════════════════════════════════
// 5. BORDER SCALE
// ════════════════════════════════════════════════════════════════════════
//
// Tailwind classes:
//   Card border:        border border-gray-800
//   Hover border:       hover:border-violet-500/30   (AppCard hover variant)
//   Glow border:        border-pink-500/30           (magenta glow elements)
//   Subtle divider:     border-gray-800/50
//   Badge border:       varies by country/type (see CountryBadge, TypeBadge)
//
// Rule: cards use border-gray-800, hover states use border-violet-500/30,
//       glow elements use border-pink-500/30.
//       Replace border-gray-700, border-white/10, border-gray-900 with
//       border-gray-800 on cards.

export const border = {
  card: "border border-gray-800",
  cardHover: "hover:border-violet-500/30",
  glow: "border-pink-500/30",
  subtleDivider: "border-gray-800/50",
} as const;

// ════════════════════════════════════════════════════════════════════════
// COMPOSITE: Standard card class string
// ════════════════════════════════════════════════════════════════════════
// Convenience: the full class string for a standard card, matching AppCard.
// Uses dark: variants for light/dark theme support.
export const standardCard = "bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-lg shadow-black/10 dark:shadow-black/20" as const;
