# Research Brief: ResumePage Integration into Geo Pharma Explorer

**Task:** t_56eb5008 — Analyze existing app structure and design system for ResumePage integration
**Date:** 2026-07-07
**Workspace:** `frontend/geo_pharma_app`

---

## 1. Current Route Structure (src/app/App.tsx)

The app uses `react-router` v7 (`BrowserRouter` + `Routes` + `Route`) with a **flat route table** — no nested routes, no layout routes. Each page is a self-contained top-level component that renders its own `<Header />` (or hamburger + `<SideDrawer />` on the landing page).

```tsx
// src/app/App.tsx (full file, 55 lines)
import { BrowserRouter, Routes, Route } from "react-router";
import { LandingPage } from "./components/LandingPage";
// ... 15 more page imports ...

export default function App() {
  return (
    <BrowserRouter>
      <div className="size-full">
        <Routes>
          <Route path="/"            element={<LandingPage />} />
          <Route path="/explorer"    element={<MarketCrossSection />} />
          <Route path="/drug-info"   element={<DrugInformationPage />} />
          <Route path="/top-300-coverage" element={<Top300Coverage />} />
          <Route path="/admin"       element={<ProtectedAdmin><AdminPanel /></ProtectedAdmin>} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/pharma-detail" element={<PharmaDetail />} />
          <Route path="/bounties"    element={<BountyCards />} />
          <Route path="/beta-lactam" element={<BetaLactamStory />} />
          <Route path="/ontology"    element={<OntologyView />} />
          <Route path="/atc-bounty"  element={<ATCBountySlide />} />
          <Route path="/fda-indications-bounty" element={<FDAIndicationsBountySlide />} />
          {/* Bounty routes 3-9 ... */}
        </Routes>
      </div>
    </BrowserRouter>
  );
}
```

**To add ResumePage:** import the component and add one `<Route path="/resume" element={<ResumePage />} />` line. No layout wrapper orOutlet needed — each page mounts its own header.

**ThemeProvider** wraps `<App />` in `src/main.tsx`:
```tsx
createRoot(document.getElementById("root")!).render(
  <ThemeProvider>
    <App />
  </ThemeProvider>
);
```

---

## 2. SideDrawer Structure & Footer-Link Insertion Point

`src/app/components/SideDrawer.tsx` is a **shared** component used by `LandingPage` (and only LandingPage). The in-page nav on other pages comes from `<Header>` + `<HeaderDropdown>`, which both consume the **same** `NAV_LINKS` + `EXTERNAL_LINK` constants from `src/app/components/shared/navLinks.ts`.

### SideDrawer render structure (85 lines total)

```
<motion.nav>  (fixed, left, w-60, h-full, flex flex-col, pt-8, px-6)
├── <button> Close (absolute top-4 right-4)
├── <img>    geoLogo  (w-9 h-9, mb-10)
├── {NAV_LINKS
│     .filter(path !== "/atc-explorer" && path !== "/")
│     .map(...)}  →  <button> per nav link  (py-4, border-b)
├── <a>  EXTERNAL_LINK  (target="_blank")
│
│   ╔══════════════════════════════════════════════════════╗
│   ║  INSERTION POINT for footer link — here, after the   ║
│   ║  EXTERNAL_LINK anchor, before </motion.nav>.         ║
│   ║  Use `mt-auto` to pin to the bottom of the flex-col. ║
│   ╚══════════════════════════════════════════════════════╝
└── </motion.nav>
```

### Recommended insertion (SideDrawer.tsx, after line 79, before line 80)

```tsx
{/* Footer link — pinned to bottom of drawer */}
<button
  onClick={() => { navigate("/resume"); onClose(); }}
  className="mt-auto text-left text-gray-600 dark:text-white/45 hover:text-gray-900 dark:hover:text-white transition-colors py-4 text-sm font-medium hover:bg-pink-500/5 border-t border-gray-100 dark:border-white/[0.04]"
>
  Résumé
</button>
```

The `mt-auto` pushes it to the bottom because the parent `motion.nav` is `flex flex-col`. The existing nav links use `border-b`; the footer should use `border-t` instead to visually separate it. Match the exact text/hover classes of the existing links (`text-gray-600 dark:text-white/45 hover:text-gray-900 dark:hover:text-white`, `text-sm font-medium`, `hover:bg-pink-500/5`).

### navLinks.ts (the single source of truth)

```ts
// src/app/components/shared/navLinks.ts
export interface NavLink { label: string; path: string; icon: string; }

export const NAV_LINKS: NavLink[] = [
  { label: "Home",             path: "/",                 icon: "🏠" },
  { label: "Drug Information", path: "/drug-info",        icon: "💊" },
  { label: "Top 300 Coverage", path: "/top-300-coverage", icon: "📊" },
  { label: "Bounties",         path: "/bounties",         icon: "🏆" },
  { label: "Ontology",         path: "/ontology",         icon: "🧬" },
  { label: "Admin",            path: "/admin",            icon: "🔧" },
];

export const EXTERNAL_LINK = {
  label: "Pharma Space Call",
  href: "https://curator.geobrowser.io/...",
  icon: "📞",
};
```

**Decision point for the implementer:** The footer résumé link could either be (a) added directly in `SideDrawer.tsx` as shown above, or (b) added to `NAV_LINKS` so it also appears in the `HeaderDropdown`. Option (b) is one line in `navLinks.ts` but it would show "Résumé" in the main header dropdown too — likely undesirable for a personal footer link. **Recommend option (a): hard-code in SideDrawer only**, keeping it a footer-only entry. If the HeaderDropdown should also surface it, add to `NAV_LINKS` instead.

---

## 3. Design Token System

**Single source of truth:** `src/app/styles/designTokens.ts` (160 lines). Exports const objects for programmatic use; the comment blocks document the equivalent Tailwind utility classes for manual use.

### 3.1 Typography (`typography` export)

| Level | Tailwind classes |
|---|---|
| Page Title (h1) | `text-3xl font-bold text-white` |
| Hero Title (landing) | `text-5xl font-bold text-white tracking-tight` |
| Section Header (h2) | `text-2xl font-semibold text-white` |
| Card Title (h3) | `text-xl font-semibold text-white` |
| Card Subtitle | `text-lg font-medium text-gray-300` |
| Body Text | `text-base text-gray-300` |
| Small Body | `text-sm text-gray-400` |
| Label / Caption | `text-xs uppercase tracking-wider text-gray-500` |
| Badge Text | `text-xs font-medium` |
| Muted / Helper | `text-sm text-gray-500` |

**Font-weight standard:** `font-bold` → page titles only; `font-semibold` → section/card headers; `font-medium` → subtitles; body is `font-normal` (omit the class).

> ⚠️ The token strings above are written for **dark mode** (`text-white`, `text-gray-300`). In actual page code, light-mode support is added via paired `dark:` variants, e.g. `text-gray-900 dark:text-white`. See §5 for the real pattern.

### 3.2 Spacing (`spacing` export)

| Token | Value |
|---|---|
| cardPadding.default | `p-6` |
| cardPadding.compact | `p-4` (stat cards, dense data) |
| cardPadding.mini | `p-3` (price rows, inline items) |
| sectionGap | `gap-8` / `space-y-8` |
| cardGap | `gap-4` |
| elementGap | `gap-3` / `space-y-3` |
| inlineGap | `gap-2` |
| tightGap | `gap-1.5` |

### 3.3 Border Radius (`radius` export)

| Token | Value | Use |
|---|---|---|
| card | `rounded-2xl` | cards / panels |
| button | `rounded-lg` | buttons / inputs |
| badge | `rounded-full` | badges / pills |
| small | `rounded-md` | small inline |

### 3.4 Shadow (`shadow` export)

| Token | Value |
|---|---|
| card | `shadow-lg shadow-black/20` |
| cardHover | `shadow-xl shadow-black/30` |
| glow | `shadow-[0_0_15px_rgba(236,72,153,0.25)]` (magenta — **reserved** for search bars & primary CTAs only) |
| subtle | `shadow-sm` |

### 3.5 Border (`border` export)

| Token | Value |
|---|---|
| card | `border border-gray-800` |
| cardHover | `hover:border-violet-500/30` |
| glow | `border-pink-500/30` (magenta glow elements) |
| subtleDivider | `border-gray-800/50` |

### 3.6 Composite: `standardCard`

The full standard-card class string (with light/dark variants — this is the one to copy for new cards):

```
bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-lg shadow-black/10 dark:shadow-black/20
```

This is also implemented as the `<AppCard>` shared component (see §6).

### 3.7 Color tokens — where defined

CSS custom properties live in **`src/styles/theme.css`** under `:root` (light) and `.dark` (dark), then mapped into Tailwind's `@theme inline` block so they become `bg-background`, `text-foreground`, `border-border`, etc.

Key semantic tokens:
- `--background`, `--foreground`, `--card`, `--card-foreground`
- `--primary` (`#030213` light / `oklch(0.985 0 0)` dark)
- `--muted`, `--muted-foreground`
- `--border` (`rgba(0,0,0,0.1)` light / `oklch(0.269 0 0)` dark)
- `--destructive` (`#d4183d` light)
- chart colors `--chart-1..5`

**However**, most page components do **not** use these semantic tokens directly. They use raw Tailwind palette classes with explicit `dark:` variants (e.g. `bg-gray-50 dark:bg-[#05050f]`, `text-gray-900 dark:text-white`, `border-gray-200 dark:border-gray-800`). The semantic tokens are primarily used by the shadcn/ui components in `src/app/components/ui/*`. **For ResumePage, follow the page-component convention (raw Tailwind + dark: variants), not the semantic-token convention.**

### 3.8 Signature colors (observed in actual pages)

| Role | Light | Dark |
|---|---|---|
| Page background | `bg-gray-50` | `bg-[#05050f]` |
| Card background | `bg-white` or `bg-gray-50` | `bg-[#0a0a14]` |
| Card border | `border-gray-200` | `border-gray-800` |
| Primary text | `text-gray-900` | `text-white` |
| Secondary text | `text-gray-600` | `text-white/45` or `text-gray-400` |
| Muted text | `text-gray-500` | `text-gray-500` |
| Accent (links/active) | `text-violet-600` | `text-violet-400` |
| Magenta glow | `pink-500/30` border + `shadow-[0_0_15px_rgba(236,72,153,0.25)]` | (same) |
| Cyan accent | `cyan-500/*` | `cyan-300/400` |
| Violet accent | `violet-500/*` | `violet-400/300` |

---

## 4. Theme System

- **File:** `src/app/context/ThemeContext.tsx`
- **Type:** `"light" | "dark"`, **default `"light"`**
- **Persistence:** `localStorage` key `"geo-pharma-theme"`
- **DOM mechanism:** adds/removes `dark` class on `<html>`. Tailwind v4 picks it up via `@custom-variant dark (&:is(.dark *))` in `theme.css`.
- **Hook:** `useTheme()` → `{ theme, toggleTheme, setTheme }` (throws if used outside `<ThemeProvider>`, which is already mounted in `main.tsx`).
- **Toggle UI:** `<ThemeToggle />` shared component (Sun/Moon icons from lucide-react, `w-9 h-9 rounded-lg`).

ResumePage should use `<ThemeToggle />` in its header (via `<Header />`) and rely on `dark:` variants — no need to touch ThemeContext.

---

## 5. CSS / Styyling Approach

- **Framework:** Tailwind CSS v4 (`tailwindcss@4.1.12`) via `@tailwindcss/vite` plugin.
- **Entry:** `src/styles/index.css` imports `fonts.css` → `tailwind.css` → `theme.css`.
  - `tailwind.css`: `@import 'tailwindcss' source(none); @source '../**/*.{js,ts,jsx,tsx}';` + `tw-animate-css`.
  - `theme.css`: `@custom-variant dark`, `:root`/`.dark` CSS vars, `@theme inline` mapping, `@layer base` typography defaults for h1-h4/p/label/button/input.
  - `fonts.css` and `globals.css`: **empty** (0 bytes).
- **No CSS modules, no styled-components in page code.** MUI/Emotion are in `package.json` but only used by legacy/figma components. Page components use **plain Tailwind utility classes inline**.
- **One custom CSS class:** `.spl-content` in `index.css` for sanitized package-insert HTML (not relevant to ResumePage).
- **Animation:** `motion` (Framer Motion, imported as `motion/react`) — used for entrance animations (`initial`/`animate`), `AnimatePresence` for modals/drawers. Lucide-react for icons.

---

## 6. Shared Utilities / Hooks / Components to Reuse

All in `src/app/components/shared/`, barrel-exported from `shared/index.ts`:

| Component | Purpose | Relevant to ResumePage? |
|---|---|---|
| `AppCard` | Standard card wrapper with `default`/`compact`/`mini` padding + optional `hover` border-glow. Implements `standardCard` token. | ✅ Yes — use for content sections |
| `SearchBar` | Magenta-glow search input (the signature element). | ❌ No |
| `BackButton` | Violet `<- label` button (`lucide-react` ArrowLeft). Props: `to?`, `onClick?`, `label`, `className?`. | ✅ Optional — if résumé is reached from drawer, a back-to-home affordance is nice |
| `CountryBadge` | US/CA/MX flag pill (`rounded-md`). | ❌ No |
| `TypeBadge` | SCD/SBD mono pill. | ❌ No |
| `CurrencySelector` | USD/CAD/MXN dropdown. | ❌ No |
| `ThemeToggle` | Sun/Moon theme switch (`w-9 h-9 rounded-lg`). | ✅ Already inside `<Header>` |
| `NAV_LINKS`, `EXTERNAL_LINK`, `NavLink` type | Nav source of truth. | ✅ Already consumed by Header/SideDrawer |

**`<Header />`** (`src/app/components/Header.tsx`): the standard top bar for non-landing pages. Renders logo + "PHARMA SPACE EXPLORER" wordmark + `<ThemeToggle />` + `<HeaderDropdown />` (click logo to open nav). **ResumePage should render `<Header />` as its first child** — this gives it the logo, nav, and theme toggle for free.

**`<SideDrawer />`** (`src/app/components/SideDrawer.tsx`): only used by LandingPage. ResumePage does **not** need it (Header covers nav).

**Design tokens:** import from `src/app/styles/designTokens.ts` if you want programmatic class strings, but most pages just copy the Tailwind classes inline.

---

## 7. Page Layout Pattern (from BountyCards / DrugInformationPage / AdminPanel)

All non-landing pages follow the same skeleton:

```tsx
export default function ResumePage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#05050f] text-gray-100 relative overflow-hidden">
      {/* Ambient glow blobs (optional, page-specific colors) */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-violet-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-cyan-500/5 rounded-full blur-3xl" />
      </div>

      <Header />

      <div className="relative max-w-4xl mx-auto px-4 py-8">
        {/* Page title */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Résumé</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">Subtitle / tagline</p>
        </motion.div>

        {/* Content sections — use <AppCard> or the standardCard class string */}
        <div className="space-y-8">
          <AppCard>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Section</h2>
            <p className="text-base text-gray-700 dark:text-gray-300">...</p>
          </AppCard>
        </div>
      </div>
    </div>
  );
}
```

### Observed container widths
- `BountyCards`: `max-w-6xl`
- `AdminPanel`: `max-w-7xl`
- `DrugInformationPage`: `max-w-[1400px]`
- `LandingPage`: `max-w-2xl`

**For a résumé (narrow, document-like), use `max-w-4xl` or `max-w-3xl`.**

### Responsive design approach
Tailwind breakpoints used throughout: `md:` (768px), `lg:` (1024px), occasional `xl:`. Grids use `grid-cols-1 md:grid-cols-2 lg:grid-cols-3`. No custom media queries. No `useMediaQuery` hook in app code (there is `ui/use-mobile.ts` for shadcn). **For ResumePage, mobile-first single column with `md:` two-column for experience/education rows is the established pattern.**

---

## 8. Recommended ResumePage.tsx Component Structure

```tsx
// src/app/components/ResumePage.tsx
import { motion } from "motion/react";
import { Header } from "./Header";
import { AppCard } from "./shared";

export default function ResumePage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#05050f] text-gray-100 relative overflow-hidden">
      {/* Ambient glow (subtle, résumé-appropriate) */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-violet-500/5 rounded-full blur-3xl" />
      </div>

      <Header />

      <div className="relative max-w-4xl mx-auto px-4 py-8">
        {/* Hero / contact header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">[Name]</h1>
          <p className="text-sm text-gray-600 dark:text-gray-400">[Title] · [Location] · [contact]</p>
        </motion.div>

        <div className="space-y-8">
          {/* Summary */}
          <AppCard>...</AppCard>

          {/* Experience — map over entries */}
          <AppCard>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Experience</h2>
            <div className="space-y-6">
              {[/* ... */].map((job, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <div className="flex flex-col md:flex-row md:items-baseline md:justify-between mb-1">
                    <span className="font-semibold text-gray-900 dark:text-white">{job.role}</span>
                    <span className="text-xs text-gray-500 font-mono">{job.period}</span>
                  </div>
                  <div className="text-sm text-violet-600 dark:text-violet-400 mb-2">{job.company}</div>
                  <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{job.description}</p>
                </motion.div>
              ))}
            </div>
          </AppCard>

          {/* Skills / Education — two-col grid on md+ */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AppCard>...</AppCard>
            <AppCard>...</AppCard>
          </div>
        </div>
      </div>
    </div>
  );
}
```

### Integration checklist (for the implementer task)
1. Create `src/app/components/ResumePage.tsx` (structure above).
2. In `src/app/App.tsx`: add `import ResumePage from "./components/ResumePage";` and `<Route path="/resume" element={<ResumePage />} />`.
3. In `src/app/components/SideDrawer.tsx`: add the footer link button (§2) after the `EXTERNAL_LINK` anchor, using `mt-auto` + `border-t`.
4. (Optional) If the link should also appear in the header dropdown, add to `NAV_LINKS` in `shared/navLinks.ts` instead of/ in addition to step 3.
5. No new dependencies needed — `motion`, `lucide-react`, `Header`, `AppCard` all already installed.
6. Verify with `pnpm build` (vite) — no test runner is configured in `package.json` scripts.

---

## 9. Key Files Reference

| File | Lines | Role |
|---|---|---|
| `src/app/App.tsx` | 55 | Route table — add `/resume` here |
| `src/app/components/LandingPage.tsx` | 457 | Landing page (hamburger + SideDrawer) |
| `src/app/components/SideDrawer.tsx` | 85 | Shared drawer — add footer link here |
| `src/app/components/Header.tsx` | 47 | Standard page header (logo + nav + theme toggle) |
| `src/app/components/HeaderDropdown.tsx` | 102 | Header nav dropdown (uses NAV_LINKS) |
| `src/app/components/shared/navLinks.ts` | 24 | Nav links single source of truth |
| `src/app/components/shared/AppCard.tsx` | 30 | Standard card component — reuse |
| `src/app/components/shared/index.ts` | 9 | Shared barrel export |
| `src/app/styles/designTokens.ts` | 160 | Design token definitions |
| `src/app/context/ThemeContext.tsx` | 89 | Theme provider + `useTheme` hook |
| `src/styles/theme.css` | 181 | CSS vars + Tailwind `@theme inline` + base typography |
| `src/styles/tailwind.css` | 4 | Tailwind v4 entry |
| `src/styles/index.css` | 101 | CSS entry (imports + `.spl-content`) |
| `src/main.tsx` | 11 | Root render (ThemeProvider + App) |
| `package.json` | 101 | Deps: react-router 7, motion 12, tailwindcss 4, lucide-react |

### Existing page components to mirror for style
- `BountyCards.tsx` (304 lines) — cleanest example of the page skeleton + card grid + modal.
- `AdminPanel.tsx` (771 lines) — tabbed dashboard, `StatCard`/`StatCardGrid` local components, `CARD`/`CARD_WIDE` local constants mirroring `standardCard`.
- `DrugInformationPage.tsx` (1730 lines) — largest page; shows the full `<Header />` + `max-w-[1400px]` container + search-bar-with-glow pattern.
