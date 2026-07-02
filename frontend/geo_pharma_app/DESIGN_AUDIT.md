# Design Audit: Geo Pharma Explorer

**Date:** 2026-07-02
**Auditor:** Researcher Agent
**Scope:** All page-level components in `src/app/components/`, global CSS, theme config
**Baseline:** LandingPage.tsx (simple, clean, cool aesthetic)

---

## Design Catalog

### 1. LandingPage.tsx (BASELINE)

**File:** `src/app/components/LandingPage.tsx`

**Colors:**
- Page background: `bg-[#05050f]` (line 258)
- Search bar bg: `bg-white/[0.03]` (line 330)
- Dropdown bg: `bg-[#0c0c1e]` (line 367)
- Primary text: `text-white` (line 314)
- Secondary text: `text-white/35` (line 317)
- Muted text: `text-white/25`, `text-white/30`, `text-white/40` (lines 333, 378, 371)
- Accent border: `border-pink-500/30` (line 331)
- Accent glow: `shadow-[0_0_15px_rgba(236,72,153,0.25)]` (line 331)
- Dropdown border: `border-white/10` (line 367)
- Item border: `border-white/5` (line 394)
- Hamburger button bg: `bg-white/5 hover:bg-white/10` (line 264)
- Hamburger border: `border-pink-500/30` (line 264)
- Ambient glow: `bg-cyan-500/5`, `bg-purple-500/8` (lines 292-294)
- Badge colors: IN=`bg-violet-500/15 text-violet-300 border-violet-500/20`, PIN=`bg-pink-500/15 text-pink-300 border-pink-500/20`, MIN=`bg-cyan-500/15 text-cyan-300 border-cyan-500/20` (lines 400-402)
- Product badge: `bg-amber-500/15 text-amber-300 border-amber-500/20` (line 436)

**Typography:**
- h1: `text-5xl font-bold text-white tracking-tight leading-tight` (line 314)
- Subtitle: `text-white/35 text-sm font-light tracking-wide` (line 317)
- Body/input: `text-base` (line 347)
- Placeholder: `text-white/25` (line 346)
- Badge text: `text-xs font-mono` (line 399)
- Item name: `text-sm font-medium` (line 406)
- Section header: `text-xs text-white/30 uppercase tracking-wider` (line 378)

**Spacing:**
- Page: `px-4` (line 258)
- Main container: `max-w-2xl`, `gap-10` (line 298)
- Search bar: `px-5 py-4` (line 330)
- Logo-title gap: `gap-4` (line 305)
- Dropdown items: `px-5 py-3.5` (line 391)
- Section header: `px-5 py-2` (line 378)

**Borders/Radius:**
- Search bar: `rounded-2xl` (line 330)
- Dropdown: `rounded-2xl` (line 367)
- Hamburger: `rounded-lg` (line 264)
- Badges: `rounded` (line 399) (i.e. rounded-md default)
- Border widths: `border` (1px) throughout

**Shadows:**
- Search bar: `shadow-[0_0_15px_rgba(236,72,153,0.25)]` (line 331)
- Hamburger: `shadow-[0_0_15px_rgba(236,72,153,0.25)]` (line 264)
- Dropdown: `shadow-2xl` (line 367)
- Logo: `drop-shadow-lg` (line 310)

**Interactive:**
- Hover (hamburger): `hover:bg-white/10` (line 264)
- Hover (dropdown items): `hover:bg-white/5` (line 393)
- Active item: `bg-white/8` (line 393)
- Transitions: `transition-colors`, `transition-all`, `transition-opacity` (lines 264, 330, 310)
- Clear button hover: `hover:text-white/60` (line 353)

**Animations:**
- Logo entrance: `initial={{ opacity: 0, y: -24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}` (line 302)
- Search entrance: `initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.15 }}` (line 325)
- Dropdown: `initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.12 }}` (line 362)
- Hamburger lines: motion.span with rotate/scale animations (lines 266-283)

---

### 2. DrugInformationPage.tsx

**File:** `src/app/components/DrugInformationPage.tsx`

**Colors:**
- Page background: `bg-[#05050f]` (line 1190)
- Text: `text-gray-100` (line 1190)
- Card bg: `bg-[#0a0a14]` (lines 687, 1365, 1528, 1559, 1602, 1623)
- Alt card bg: `bg-[#0c0c1e]` (line 1227, dropdown)
- Table header bg: `bg-gray-900/30`, `bg-gray-900/20` (lines 1529, 1536)
- Row zebra: `bg-[#0a0a14]` / `bg-gray-900/10` (line 1544)
- Primary text: `text-white` (line 1196), `text-white/90` (line 1368)
- Secondary: `text-gray-300`, `text-gray-400`, `text-gray-500`, `text-gray-600` (various)
- Price card text: `text-gray-100`, `text-gray-400`, `text-gray-500`, `text-gray-600` (lines 706-779)
- Border: `border-gray-800` (lines 687, 1528, 1559), `border-gray-700/50` (line 1365)
- Search border: `border-pink-500/30` (line 1202) — matches LandingPage
- Search glow: `shadow-[0_0_15px_rgba(236,72,153,0.25)]` (line 1202) — matches LandingPage
- Pricing toggle border: `border-pink-500/20` (line 1407)
- Pricing toggle glow: `shadow-[0_0_15px_rgba(236,72,153,0.25)]` (line 1407)
- Accent dot: inline `style={{ background: accent }}` with hex values (line 698)
- US accent: `#60a5fa` (blue-400) (lines 1465, 1479)
- CA accent: `#f87171` (red-400) (line 1492)
- MX accent: `#34d399` (emerald-400) (line 1508)
- Hover border: `hover:border-violet-500/40` (line 1365)
- Hover bg: `hover:bg-violet-500/5` (line 1365)
- Badge: SCD=`bg-amber-500/15 text-amber-300 border-amber-500/20`, SBD=`bg-emerald-500/15 text-emerald-300 border-emerald-500/20` (lines 1281-1283, 1356-1358)

**Typography:**
- h1: `text-3xl font-bold text-white mb-2` (line 1196) — **smaller than LandingPage**
- h2 (product list): `text-sm font-semibold text-gray-400 uppercase` (line 1349)
- h3 (NDC/DIN headers): `text-[10px] font-semibold text-gray-400 uppercase` (lines 1530, 1561)
- h3 (package insert): `text-sm font-semibold text-gray-300` (lines 1627, 1651)
- Body: `text-sm`, `text-xs`, `text-[10px]`, `text-[11px]` — very small, dense
- Price: `text-lg font-bold text-gray-100` (line 706)
- Input: `text-sm` (line 1214)
- Placeholder: `text-white/25` (line 1214) — matches LandingPage

**Spacing:**
- Container: `max-w-[1400px] mx-auto px-2 py-4` (line 1193) — **much wider than LandingPage**
- Page header: `mb-6 px-6` (line 1195)
- Search: `mb-4` (line 1200)
- Search bar: `px-4 py-3` (line 1202) — **tighter than LandingPage's px-5 py-4**
- Breadcrumb: `mb-4` (line 1311)
- Product grid: `gap-3` (line 1352)
- Product card: `p-4` (line 1365)
- Price card: `p-1.5` (line 687) — **very tight**
- NDC/DIN table: `px-2 py-1.5` (line 1545)
- Package insert: `h-[750px]` (line 1623)

**Borders/Radius:**
- Search bar: `rounded-xl` (line 1202) — **smaller than LandingPage's rounded-2xl**
- Dropdown: `rounded-xl` (line 1227) — **smaller than LandingPage's rounded-2xl**
- Product card: `rounded-xl` (line 1365)
- Price card: `rounded-lg` (line 687)
- NDC/DIN container: `rounded-lg` (lines 1528, 1559)
- Provenance: `rounded-lg` (line 1602)
- Package insert: `rounded-lg` (line 1623)
- Empty state: `rounded-lg` (line 1667)
- Currency/qty input: `rounded-md` (lines 1437, 1447)
- Pricing toggle button: `rounded-full` (line 1407)
- Border widths: `border` (1px) throughout, `border-l-2` on price card accent (line 688, inline style)

**Shadows:**
- Search: `shadow-[0_0_15px_rgba(236,72,153,0.25)]` (line 1202) — matches LandingPage
- Pricing toggle: `shadow-[0_0_15px_rgba(236,72,153,0.25)]` (line 1407)
- Dropdown: `shadow-2xl` (line 1227) — matches LandingPage
- No card shadows

**Interactive:**
- Product card hover: `hover:border-violet-500/40 hover:bg-violet-500/5` (line 1365)
- Breadcrumb hover: `hover:text-violet-400`, `hover:text-violet-300` (lines 1314, 1321)
- Toggle hover: `hover:text-white`, `hover:bg-white/[0.03]` (line 1407)
- Transitions: `transition-all`, `transition-colors`, `transition-opacity` (various)

---

### 3. Top300Coverage.tsx

**File:** `src/app/components/Top300Coverage.tsx`

**Colors:**
- Page background: `bg-[#05050f]` (line 680)
- Card bg: `bg-[#0a0a14]` (lines 399, 427, 692, 719, 806)
- Nested bg: `bg-[#05050f]` (lines 722, 741, 766) — used inside cards for filter groups
- Primary text: `text-white` (lines 685, 833), `text-white` (line 404)
- Secondary: `text-gray-400` (line 686), `text-gray-500` (lines 402, 800), `text-gray-600` (lines 740, 880)
- Border: `border-gray-800` (lines 399, 427, 692, 719, 806) — consistent
- Country colors: US=`text-cyan-400` (line 153), CA=`text-rose-400` (line 153), MX=`text-amber-400` (line 153) — consistent with DrugInfo
- Cheapest badge: US=`bg-cyan-500/10 border-cyan-500/30 text-cyan-400`, CA=`bg-rose-500/10 border-rose-500/30 text-rose-400`, MX=`bg-amber-500/10 border-amber-500/30 text-amber-400` (lines 242-244)
- Progress bar bg: `bg-gray-800` (line 407)
- Progress fill: `bg-cyan-500`, `bg-rose-500`, `bg-amber-500`, `bg-green-500`, `bg-red-500` (lines 389-393)
- Coverage bg: `bg-green-500/5`, `bg-red-500/5`, `bg-gray-500/5` (lines 163-165)
- Active tab: `bg-violet-500 text-white` (line 699)
- Active filter: `bg-violet-500 text-white` (line 729)
- Active sort: `bg-violet-500/20 text-violet-300 border border-violet-500/30` (line 748)
- Search focus: `focus:border-violet-500` (line 766)
- Error: `bg-red-500/10 border-red-500/30` (line 646)
- Spinner: `border-violet-500 border-t-transparent` (line 633)

**Typography:**
- h1: `text-3xl font-bold text-white mb-2` (line 685) — matches DrugInfo
- Subtitle: `text-gray-400` (line 686)
- Stat number: `text-2xl font-bold` (line 404)
- Stat label: `text-xs text-gray-500` (line 402)
- Table header: `text-gray-500 text-xs uppercase tracking-wider` (line 810)
- Table body: `text-sm` (line 808), `text-xs` (line 830)
- Section header (highlights): `text-sm font-semibold text-white` (line 432)
- Sub-section: `text-sm font-medium text-red-400` (line 446), `text-amber-400` (line 463), `text-orange-400` (line 483)
- Body: `text-xs` (lines 451, 468, 488)

**Spacing:**
- Container: `max-w-7xl mx-auto px-4 py-8` (line 682)
- Title section: `mb-6` (line 684)
- Tab container: `mb-6` (line 692)
- Stat bar: `gap-3 mb-6` (line 397)
- Stat card: `p-4` (line 399)
- Highlights: `mb-6` (line 427)
- Controls: `p-4 mb-4` (line 719)
- Table: no padding on container, `px-3 py-2.5` on cells (line 830)
- Loading/error: `px-4 py-20` (lines 631, 645)

**Borders/Radius:**
- Tab container: `rounded-xl` (line 692)
- Tab buttons: `rounded-lg` (line 697)
- Stat card: `rounded-xl` (line 399)
- Highlights panel: `rounded-2xl` (line 427)
- Controls: `rounded-2xl` (line 719)
- Filter/sort groups: `rounded-xl` (lines 722, 741)
- Filter/sort buttons: `rounded-lg` (lines 727, 746)
- Search input: `rounded-lg` (line 766)
- Main table: `rounded-2xl` (line 806)
- ProductList: `rounded-xl` (line 289)
- Product item: `rounded-lg` (line 329)
- Cheapest badge: `rounded-md` (line 248)
- Progress bar: `rounded-full` (line 407)
- Error box: `rounded-2xl` (line 646)
- Border widths: `border` (1px)

**Shadows:**
- No card shadows at all
- No magenta glow effect

**Interactive:**
- Table row hover: `hover:bg-violet-500/5` (line 826)
- Active row: `bg-violet-500/5` (line 827)
- Tab hover: `hover:text-white` (line 700)
- Filter hover: `hover:text-white` (line 730)
- Transitions: `transition-all` (lines 697, 727, 746, 826)

---

### 4. Header.tsx

**File:** `src/app/components/Header.tsx`

**Colors:**
- Background: `style={{ background: "#05050f" }}` (line 27)
- Border: `border-white/5` (line 26)
- Logo: `w-8 h-8` (line 31)
- Title text: `text-white/30 text-sm font-light tracking-widest uppercase` (line 35)
- Title hover: `hover:text-white/50` (line 35)
- Logo hover: `hover:opacity-70` (line 31)

**Spacing:**
- `px-8 py-4` (line 26)

**Borders/Radius:**
- Bottom border only: `border-b border-white/5` (line 26)
- No border radius on header

---

### 5. HeaderDropdown.tsx

**File:** `src/app/components/HeaderDropdown.tsx`

**Colors:**
- Background: `rgba(8, 8, 20, 0.96)` (line 73, inline style) — slightly different from #0a0a14
- Backdrop: `backdropFilter: "blur(12px)"` (line 74)
- Border: `1px solid rgba(236, 72, 153, 0.15)` (line 75, inline style) — pink/magenta
- Shadow: `0 8px 32px rgba(0, 0, 0, 0.6), 0 0 20px rgba(236, 72, 153, 0.08)` (line 77, inline style) — magenta glow
- Nav item text: `text-white/45 hover:text-white` (line 86)
- Nav item hover bg: `hover:bg-pink-500/5` (line 86)
- Nav item border: `1px solid rgba(255,255,255,0.03)` (line 87, inline style)
- Arrow: `color: "rgb(236, 72, 153)"` (line 93, inline style) — magenta

**Typography:**
- Nav items: `text-sm font-medium` (line 86)
- Icon: `text-base` (line 89)

**Spacing:**
- Panel: `minWidth: 220` (line 78), `py-2` (line 81)
- Nav items: `px-5 py-3` (line 86)

**Borders/Radius:**
- `borderRadius: "0 0 12px 12px"` (line 76, inline style) — 12px = rounded-xl-ish, only bottom corners

**Animations:**
- `initial={{ opacity: 0, y: -8, height: 0 }} animate={{ opacity: 1, y: 0, height: "auto" }}` (lines 67-68)
- `transition={{ duration: 0.25, ease: "easeOut" }}` (line 70)

---

### 6. SideDrawer.tsx

**File:** `src/app/components/SideDrawer.tsx`

**Colors:**
- Backdrop: `bg-black/50 backdrop-blur-sm` (line 45)
- Panel bg: `#06060e` (line 57, inline style) — slightly different from #05050f and #0a0a14
- Panel border: `1px solid rgba(255,255,255,0.06)` (line 57, inline style)
- Nav text: `text-white/45 hover:text-violet-400` (line 75) — **violet hover, NOT pink/magenta like HeaderDropdown**
- Nav border: `1px solid rgba(255,255,255,0.04)` (line 76, inline style)
- Close button: `text-white/50 hover:text-white/80` (line 63)
- Close bg: `hover:bg-white/10` (line 63)

**Typography:**
- Nav items: `text-sm font-medium` (line 75)

**Spacing:**
- Panel: `w-60`, `pt-8 px-6` (line 56)
- Logo: `w-9 h-9`, `mb-10` (line 70)
- Nav items: `py-4` (line 75)

**Borders/Radius:**
- Close button: `rounded-lg` (line 63)
- No border radius on panel

**Animations:**
- Backdrop: `initial={{ opacity: 0 }} animate={{ opacity: 1 }}` (line 41)
- Panel: `initial={{ x: "-100%" }} animate={{ x: 0 }}` (line 52)
- Spring: `type: "spring", damping: 30, stiffness: 300` (line 55)

---

### 7. BountyCards.tsx

**File:** `src/app/components/BountyCards.tsx`

**Colors:**
- Page bg: `bg-[#05050f]` (line 133)
- Card bg: `bg-[#0a0a14]` (line 169)
- Border: `border-gray-800` (line 175), high-priority: `border-l-4 border-l-pink-500` (line 174)
- Ambient glow: `bg-violet-500/5`, `bg-cyan-500/5` (lines 135-136)
- Icon container: `bg-gradient-to-br from-violet-500 to-pink-500` (line 179)
- Icon shadow: `shadow-lg shadow-violet-500/10` (line 179)
- Card hover: `hover:border-violet-500/30 hover:shadow-lg hover:shadow-violet-500/5` (line 171)
- Title: `text-white` (line 157, 182)
- Body: `text-gray-400` (lines 158, 202)
- Badges: `bg-cyan-500/20 text-cyan-300`, `bg-pink-500/20 text-pink-300`, `bg-gray-500/20 text-gray-400` (lines 185, 190, 195)
- Back button: `text-violet-400 hover:text-violet-300` (line 146)
- Modal bg: `bg-[#0a0a14]` (line 232)
- Modal border: `border-gray-700` (line 232)
- Modal shadow: `shadow-2xl shadow-violet-500/10` (line 232)
- CTA button: `bg-gradient-to-r from-cyan-500 to-violet-500 hover:from-cyan-400 hover:to-violet-400` (line 270)
- Claim button: `bg-violet-500 hover:bg-violet-600` (line 281)
- Disabled: `bg-gray-700 text-gray-400` (line 288)

**Typography:**
- h1: `text-4xl font-bold text-white mb-2` (line 157) — **different from LandingPage (text-5xl) and DrugInfo (text-3xl)**
- Subtitle: `text-gray-400` (line 158)
- Card title: `font-bold text-white text-sm` (line 182) — **small for a title**
- Body: `text-sm text-gray-400` (line 202)
- Badge: `text-[10px] font-bold uppercase` (lines 185, 190, 195)
- Section title: `text-xs font-bold text-violet-400 uppercase tracking-wider` (line 310)
- Section body: `text-sm text-gray-300` (line 311)
- Modal h2: `text-2xl font-bold text-white` (line 244)

**Spacing:**
- Container: `max-w-6xl mx-auto px-4 py-8` (line 141)
- Grid: `gap-6` (line 161)
- Card: `p-6` (line 169)
- Icon container: `p-3` (line 179)
- Modal header: `p-6` (line 238)
- Modal body: `p-6 space-y-6` (line 260)

**Borders/Radius:**
- Card: `rounded-2xl` (line 169) — matches Top300 highlights
- Icon container: `rounded-xl` (line 179)
- Badges: `rounded-full` (lines 185, 190, 195)
- Modal: `rounded-2xl` (line 232)
- CTA button: `rounded-xl` (line 270)
- Claim button: `rounded-xl` (line 281)
- Section: no radius, `border-l-2 border-violet-500/30 pl-4` (line 309)

**Shadows:**
- Card hover: `hover:shadow-lg hover:shadow-violet-500/5` (line 171)
- Icon: `shadow-lg shadow-violet-500/10` (line 179)
- Modal: `shadow-2xl shadow-violet-500/10` (line 232)
- **No magenta glow on this page**

---

### 8. OntologyView.tsx

**File:** `src/app/components/OntologyView.tsx`

**Colors:**
- Page bg: `bg-[#05050f]` (line 612)
- Card bg: `bg-[#0a0a14]` (line 658)
- Border: `border-gray-800` (line 663), attachment=`border-cyan-500/40`, new=`border-amber-500/30` (lines 660-663)
- Attachment shadow: `shadow-[0_0_20px_rgba(34,211,238,0.1)]` (line 660) — **cyan glow, not magenta**
- Ambient glow: `bg-cyan-500/5`, `bg-violet-500/5` (lines 614-615)
- Layer badge: `bg-pink-500/20 text-pink-300 border-pink-500/30` (layer 0), `bg-violet-500/20 text-violet-300 border-violet-500/30` (layer 1), `bg-cyan-500/20 text-cyan-300 border-cyan-500/30` (layer 2) (lines 587-589)
- New badge: `bg-amber-500/20 text-amber-300 border-amber-500/30` (line 673)
- Property tag: `bg-gray-800 text-gray-300 border-gray-700` (line 736), new=`bg-cyan-500/15 text-cyan-300 border-cyan-500/30` (line 735)
- Back button: `text-violet-400 hover:text-violet-300` (line 625)
- Title: `text-white` (line 640)
- Subtitle: `text-gray-400 text-sm` (line 641)

**Typography:**
- h1: `text-3xl font-bold text-white mb-2` (line 640) — matches DrugInfo/Top300
- Layer title: `font-bold text-white` (line 679) — no size class, inherits
- Entity count: `text-sm text-gray-500` (line 680)
- Entity name: `font-semibold text-white` (line 703)
- Property label: `text-xs` (line 733)
- Body: `text-xs` (lines 716, 726)

**Spacing:**
- Container: `max-w-5xl mx-auto px-4 py-8` (line 620)
- Section spacing: `space-y-12` (line 631)
- Layer spacing: `space-y-4` (line 650)
- Card header: `px-6 py-4` (line 668)
- Entity header: `px-6 py-3` (line 700)
- Entity body: `px-6 pb-4 pt-2` (line 714)

**Borders/Radius:**
- Card: `rounded-2xl` (line 658)
- Badge: `rounded-lg` (line 671)
- Property tag: `rounded border` (line 733)
- Attachment pulse dot: `rounded-full` (line 644)

---

### 9. Bounty3AdverseEvents.tsx (representative bounty slide)

**File:** `src/app/components/Bounty3AdverseEvents.tsx`

**Colors:**
- Page bg: `bg-[#05050f]` (line 11)
- Text: `text-white` (line 11)
- Ambient glow: `bg-cyan-500/5`, `bg-purple-500/8` (lines 24-26) — matches LandingPage
- Back button: `bg-white/5 hover:bg-white/10 border border-white/10` (line 15) — **different from other back buttons**
- Back text: `text-violet-400 hover:text-violet-300` (line 15)
- Label: `text-cyan-400/80` (line 52)
- Icon container: `bg-gradient-to-br from-violet-500 to-pink-500` (line 63) — matches BountyCards
- Card border: `border-white/5` (line 121) — **lighter than border-gray-800**
- Card bg: `bg-white/[0.03]` (line 121) — **different from bg-[#0a0a14]**
- Node border: `border-${color}-500/20` with dynamic classes (line 99)
- Stat numbers: `text-amber-400`, `text-violet-400`, `text-cyan-400` (lines 159, 164, 169)

**Typography:**
- h1: `text-5xl font-bold tracking-tight leading-tight` (line 66) — **matches LandingPage**
- Label: `text-xs font-mono uppercase tracking-[0.3em]` (line 51)
- Subtitle: `text-white/50 text-lg` (line 76)
- Body: `text-sm` (lines 124, 137)
- Stat: `text-2xl font-bold` (lines 159, 164, 169)

**Spacing:**
- Container: `max-w-3xl` (line 34) — **narrower than most**
- Page: `px-8 pt-20 pb-10` (line 11) — **different padding pattern**
- Content gap: `gap-4` (line 34)
- Card: `px-6 py-4` (lines 121, 134)

**Borders/Radius:**
- Back button: `rounded-lg` (line 15)
- Icon container: `rounded-xl` (line 63)
- Node: `rounded-xl` (line 97)
- Card: `rounded-xl` (line 121) — **not rounded-2xl like most cards**

**Shadows:**
- Icon: `shadow-lg shadow-violet-500/10` (line 63)
- No magenta glow

---

### 10. MarketCrossSection.tsx

**File:** `src/app/components/MarketCrossSection.tsx`

**Colors:**
- Card bg: `bg-[#0a0a14]` (line 121)
- Nested bg: `bg-[#05050f]` (lines 130, 510, 516, 522, 547, 567)
- Border: `border-gray-800` (line 121), `border-gray-700` (line 130)
- Country colors: US=`#22d3ee` (cyan), CA=`#f43f5e` (rose), MX=`#f59e0b` (amber) (lines 36-38) — hex equivalents
- Text: `text-gray-300`, `text-gray-400`, `text-gray-500` (various)
- TTY badge: SBD=`bg-pink-500/20 text-pink-300`, SCD=`bg-cyan-500/20 text-cyan-300` (lines 446-448)
- Avg line: `#a78bfa` (violet-400) (line 167)

**Typography:**
- h2: `text-2xl font-bold text-white` (line 497)
- Table header: no explicit size class, `text-gray-400` (line 400)
- Body: `text-xs` (line 124), `text-sm` (line 442)

**Spacing:**
- Chart card: `p-4` (line 121)
- Table cell: `p-3` (lines 403, 442)
- Detail grid: `gap-4` (line 509), `gap-3` (lines 541, 561)

**Borders/Radius:**
- Chart card: `rounded-2xl` (line 121)
- Detail card: `rounded-2xl` (line 484)
- Stat card: `rounded-xl` (lines 510, 516, 522, 547, 567)
- TTY badge: `rounded-full` (line 445)
- Select: `rounded-lg` (line 130)

---

### 11. PharmaDetail.tsx

**File:** `src/app/components/PharmaDetail.tsx`

**Colors:**
- Page bg: `bg-[#05050f]` (line 38)
- Card bg: `bg-[#0a0a14]` (lines 63, 97, 122, 145)
- Nested bg: `bg-[#05050f]` (line 166)
- Border: `border-gray-800` (lines 63, 97, 122, 145, 166)
- Icon container: `bg-gradient-to-br from-cyan-500 to-blue-500` (line 68) — **different gradient from BountyCards**
- Type badge: `bg-cyan-500/20 text-cyan-300` (line 73)
- Price colors: `text-emerald-400`, `text-blue-400`, `text-rose-400` (line 105-107) — **different from Top300's cyan/rose/amber**
- NDC tag: `bg-gray-800 text-gray-300 border-gray-700` (line 152)
- Ambient glow: `bg-cyan-500/5`, `bg-violet-500/5` (lines 41-42)

**Typography:**
- h1: `text-2xl font-bold text-white` (line 72) — **smaller than all other pages**
- h2: `font-bold text-white` (lines 101, 126, 147) — no size class
- Body: `text-gray-400` (line 78), `text-sm text-gray-300` (line 131)
- NDC: `text-sm font-mono` (line 152)

**Spacing:**
- Container: `max-w-4xl mx-auto px-4 py-8` (line 47)
- Card: `p-6` (lines 63, 97, 122, 145)
- Grid: `gap-6` (line 91)
- Price row: `p-3` (line 166)

**Borders/Radius:**
- All cards: `rounded-2xl` (lines 63, 97, 122, 145)
- Icon: `rounded-xl` (line 68)
- Badge: `rounded-full` (line 73)
- NDC tag: `rounded-lg` (line 152)
- Price row: `rounded-xl` (line 166)

---

### 12. ATCExplorer.tsx

**File:** `src/app/components/ATCExplorer.tsx`

**Colors:**
- Node bg (default): `bg-white/[0.02] border-white/5` (line 160)
- Node hover: `hover:bg-white/[0.05]` (line 160)
- Level colors: L1=cyan, L2=violet, L3=pink, L4=amber (lines 135-147)
- Level bg: `bg-cyan-500/10 border-cyan-500/20`, `bg-violet-500/10 border-violet-500/20`, etc. (lines 142-147)

**Typography:**
- Code: `text-xs font-mono` (line 173)
- Name: `text-white/50 text-xs` (line 179)
- Count: `text-white/30 text-xs font-mono` (line 182)

**Borders/Radius:**
- Node: `rounded-lg` (line 159)
- Badge: `rounded border` (line 173)

---

### 13. UI Primitives (shadcn/ui)

**Files:** `src/app/components/ui/card.tsx`, `src/app/components/ui/button.tsx`

**card.tsx:**
- Card: `bg-card text-card-foreground flex flex-col gap-6 rounded-xl border` (line 10)
- CardHeader: `px-6 pt-6` (line 23)
- CardContent: `px-6 [&:last-child]:pb-6` (line 68)
- Uses CSS variables from theme.css (--card, --card-foreground, --border)

**button.tsx:**
- Base: `rounded-md text-sm font-medium transition-all` (line 8)
- Default: `bg-primary text-primary-foreground hover:bg-primary/90` (line 12)
- Sizes: default `h-9 px-4 py-2`, sm `h-8`, lg `h-10`, icon `size-9`
- Uses CSS variables from theme.css (--primary, --secondary, etc.)

**NOTE:** These UI primitives use the theme.css CSS variable system (light-mode defaults, oklch colors) and are NOT used by any of the main page components. The main pages all use hardcoded Tailwind classes with dark hex values. This is a fundamental split — the shadcn/ui component library exists but is unused by the app's actual pages.

---

### 14. Global CSS / Theme

**Files:**
- `src/styles/index.css` — imports fonts, tailwind, theme
- `src/styles/tailwind.css` — `@import 'tailwindcss' source(none)`, `@source '../**/*.{js,ts,jsx,tsx}'`, imports `tw-animate-css`
- `src/styles/theme.css` — CSS variables for light/dark mode, base element styles
- `src/styles/fonts.css` — empty
- `src/styles/globals.css` — empty

**theme.css key values:**
- `--background: #ffffff` (light), `oklch(0.145 0 0)` (dark)
- `--primary: #030213`
- `--radius: 0.625rem` (10px)
- Base h1: `text-2xl`, h2: `text-xl`, h3: `text-lg`, h4: `text-base` — all `font-weight-medium`, `line-height: 1.5`
- Body: `@apply bg-background text-foreground`

**NOTE:** The theme defines a light-mode default (`#ffffff` background) but all app pages hardcode `bg-[#05050f]`. The theme's dark mode is not applied via a `.dark` class on any root element. The base heading styles in `@layer base` (h1=text-2xl, etc.) are overridden by Tailwind utilities in every component.

---

## Inconsistencies Found

### Color Palette

1. **Dropdown background differs:** LandingPage dropdown uses `bg-[#0c0c1e]` (line 367), DrugInfo dropdown uses `bg-[#0c0c1e]` (line 1227) — consistent. But HeaderDropdown uses `rgba(8, 8, 20, 0.96)` (HeaderDropdown.tsx line 73) which is a different color and has a blur backdrop. SideDrawer uses `#06060e` (SideDrawer.tsx line 57). Three different dark backgrounds for navigation overlays.

2. **Navigation hover accent mismatch:** HeaderDropdown nav items hover to `hover:bg-pink-500/5` with magenta arrow (HeaderDropdown.tsx lines 86, 93). SideDrawer nav items hover to `hover:text-violet-400` (SideDrawer.tsx line 75). Two different accent colors for the same navigation action.

3. **Card border color varies:** Most cards use `border-gray-800` but DrugInfo product cards use `border-gray-700/50` (DrugInformationPage.tsx line 1365), Bounty3 cards use `border-white/5` (Bounty3AdverseEvents.tsx line 121), and MarketCrossSection chart uses `border-gray-700` (MarketCrossSection.tsx line 130).

4. **Bounty3 card background differs:** Bounty3AdverseEvents uses `bg-white/[0.03]` for info cards (line 121) while all other pages use `bg-[#0a0a14]` for cards.

5. **PharmaDetail price colors differ:** PharmaDetail uses `text-emerald-400`, `text-blue-400`, `text-rose-400` for US/US/CA prices (lines 105-107). Top300 and DrugInfo use `text-cyan-400` for US, `text-rose-400` for CA, `text-amber-400` for MX. Emerald and blue are not used elsewhere for country coding.

6. **PharmaDetail icon gradient differs:** Uses `from-cyan-500 to-blue-500` (line 68). BountyCards and all bounty slides use `from-violet-500 to-pink-500` (BountyCards.tsx line 179, Bounty3AdverseEvents.tsx line 63).

7. **Border opacity varies for subtle borders:** Header uses `border-white/5` (Header.tsx line 26), SideDrawer uses `rgba(255,255,255,0.06)` (line 57), HeaderDropdown uses `rgba(255,255,255,0.03)` (line 87). Three different opacity values for the same "subtle white border" pattern.

### Typography

8. **h1 size varies across pages:** LandingPage = `text-5xl` (line 314), BountyCards = `text-4xl` (line 157), DrugInfo = `text-3xl` (line 1196), Top300 = `text-3xl` (line 685), OntologyView = `text-3xl` (line 640), Bounty3 = `text-5xl` (line 66), PharmaDetail = `text-2xl` (line 72). Four different h1 sizes.

9. **h2 has no consistent size:** Some h2s use `text-2xl` (MarketCrossSection line 497), some have no size class and inherit base (OntologyView line 679, PharmaDetail lines 101/126/147), some use `font-bold` only.

10. **Subtitle styling varies:** LandingPage subtitle = `text-white/35 text-sm font-light tracking-wide` (line 317). Top300 subtitle = `text-gray-400` (line 686, no size class). BountyCards subtitle = `text-gray-400` (line 158). OntologyView subtitle = `text-gray-400 text-sm` (line 641). Bounty3 subtitle = `text-white/50 text-lg` (line 76). Inconsistent color (white/35 vs gray-400 vs white/50) and size (text-sm vs text-lg).

11. **Card title size varies:** BountyCards card title = `text-sm` (line 182). OntologyView layer title = no size class (line 679). Top300 highlights header = `text-sm` (line 432). PharmaDetail card h2 = no size class (line 101).

12. **Base CSS headings are overridden everywhere:** theme.css defines h1=text-2xl, h2=text-xl, h3=text-lg, h4=text-base (lines 140-162) but every component overrides these with explicit Tailwind classes. The base styles are effectively dead code.

### Spacing and Layout

13. **Container max-width varies significantly:** LandingPage = `max-w-2xl` (672px), Bounty3 = `max-w-3xl` (768px), PharmaDetail = `max-w-4xl` (896px), OntologyView = `max-w-5xl` (1024px), BountyCards = `max-w-6xl` (1152px), Top300 = `max-w-7xl` (1280px), DrugInfo = `max-w-[1400px]` (1400px). Seven different widths with no clear progression.

14. **Container padding varies:** LandingPage = `px-4`, DrugInfo = `px-2`, Top300/BountyCards/OntologyView/PharmaDetail = `px-4`, Bounty3 = `px-8`. DrugInfo's `px-2` is notably tighter.

15. **Card padding varies:** Top300 stat cards = `p-4` (line 399), Top300 controls = `p-4` (line 719), DrugInfo product cards = `p-4` (line 1365), BountyCards = `p-6` (line 169), OntologyView = `px-6 py-4` (line 668), PharmaDetail = `p-6` (line 63). No standard card padding.

16. **Search bar padding differs:** LandingPage search = `px-5 py-4` (line 330), DrugInfo search = `px-4 py-3` (line 1202). The baseline is more spacious.

17. **Section spacing varies:** Top300 uses `mb-6` between sections (lines 684, 692, 718). OntologyView uses `space-y-12` between sections (line 631). BountyCards uses `mb-10` after header (line 155) and `mb-6` for back button (line 146).

### Borders and Radius

18. **Card border radius varies:** BountyCards = `rounded-2xl` (line 169), OntologyView = `rounded-2xl` (line 658), Top300 highlights/controls/table = `rounded-2xl` (lines 427, 719, 806), PharmaDetail = `rounded-2xl` (line 63), MarketCrossSection = `rounded-2xl` (lines 121, 484). DrugInfo product cards = `rounded-xl` (line 1365), DrugInfo price cards = `rounded-lg` (line 687), DrugInfo NDC/DIN = `rounded-lg` (line 1528). Bounty3 cards = `rounded-xl` (line 121). The main content pages use `rounded-2xl` but DrugInfo mixes `rounded-xl` and `rounded-lg`.

19. **Search bar radius differs:** LandingPage search = `rounded-2xl` (line 330), DrugInfo search = `rounded-xl` (line 1202). The baseline uses the larger radius.

20. **Dropdown radius differs:** LandingPage dropdown = `rounded-2xl` (line 367), DrugInfo dropdown = `rounded-xl` (line 1227). Same inconsistency as search bars.

21. **Badge radius varies:** Type badges in Top300 cheapestBadge = `rounded-md` (line 248). TTY badges in MarketCrossSection = `rounded-full` (line 445). Kind badges in LandingPage = `rounded` (line 399, default rounded-md). BountyCards priority badges = `rounded-full` (line 190). No standard for pill vs rounded badges.

### Shadows

22. **Magenta glow is inconsistent:** LandingPage search bar and hamburger have `shadow-[0_0_15px_rgba(236,72,153,0.25)]` (lines 264, 331). DrugInfo search bar and pricing toggle also use it (lines 1202, 1407). But Top300, BountyCards, OntologyView, PharmaDetail, and bounty slides have NO magenta glow at all. The signature visual effect of the baseline is absent from most pages.

23. **Card shadow strategy differs:** BountyCards has `hover:shadow-lg hover:shadow-violet-500/5` (line 171). OntologyView has `shadow-[0_0_20px_rgba(34,211,238,0.1)]` for attachment points (line 660). Top300 has no card shadows. DrugInfo has no card shadows. No unified shadow system.

24. **HeaderDropdown uses inline shadow styles:** `boxShadow: "0 8px 32px rgba(0, 0, 0, 0.6), 0 0 20px rgba(236, 72, 153, 0.08)"` (line 77). This is a different magenta glow opacity (0.08 vs 0.25) and spread (20px vs 15px) than the LandingPage standard.

### Interactive Elements

25. **Button styles are ad hoc:** Top300 active tabs/filters = `bg-violet-500 text-white` (line 699, 729). BountyCards CTA = `bg-gradient-to-r from-cyan-500 to-violet-500` (line 270). BountyCards claim = `bg-violet-500 hover:bg-violet-600` (line 281). DrugInfo pricing toggle = `bg-transparent hover:bg-white/[0.03] border-pink-500/20 rounded-full` (line 1407). Bounty3 back button = `bg-white/5 hover:bg-white/10 border-white/10` (line 15). No shared button system.

26. **Back button style varies:** BountyCards back = `text-violet-400 hover:text-violet-300 text-sm` with ArrowLeft icon (line 146). OntologyView back = same pattern (line 625). PharmaDetail back = same pattern (line 53). But Bounty3 back = `bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg px-3 py-2` (line 15). Three pages share a text-only back link; Bounty3 uses a bordered button.

27. **Hover background varies:** Table rows in Top300 = `hover:bg-violet-500/5` (line 826). Table rows in MarketCrossSection = `hover:bg-white/5` (line 439). Dropdown items in LandingPage = `hover:bg-white/5` (line 393). Dropdown items in DrugInfo = `hover:bg-white/5` (line 1256). Two different hover backgrounds for the same row-hover pattern.

28. **shadcn/ui Button component is unused:** The `ui/button.tsx` component defines a proper variant system (default, destructive, outline, secondary, ghost, link) with size variants. None of the page components use it. All buttons are styled with inline Tailwind classes.

### Navigation

29. **Two navigation systems with different aesthetics:** HeaderDropdown (from Header) uses magenta/pink accent (`hover:bg-pink-500/5`, magenta arrows). SideDrawer (from LandingPage hamburger) uses violet accent (`hover:text-violet-400`). Same nav links, different visual language.

30. **Header title differs:** Header.tsx shows "Pharma Space Explorer" (line 38). LandingPage shows "Pharma Explorer" (line 315). Two different product names.

31. **NAV_LINKS arrays duplicated:** LandingPage.tsx (lines 11-17), SideDrawer.tsx (lines 7-13), and HeaderDropdown.tsx (lines 5-11) all define their own NAV_LINKS arrays with slightly different content (HeaderDropdown has icons and a Home link, SideDrawer filters out ATC Explorer, LandingPage has no icons).

### Animation

32. **Animation timing varies:** LandingPage logo = `duration: 0.5` (line 303). LandingPage search = `duration: 0.45, delay: 0.15` (line 327). LandingPage dropdown = `duration: 0.12` (line 365). HeaderDropdown = `duration: 0.25, ease: "easeOut"` (line 70). BountyCards stagger = `delay: i * 0.05` (line 167). Bounty3 title = `duration: 0.6` (line 33). No standard animation timing.

33. **Entrance animation patterns differ:** LandingPage uses `y: -24` for logo (line 302) and `y: 16` for search (line 325). BountyCards uses `y: 20` for cards (line 165) and `y: -20` for header (line 154). OntologyView uses `y: 20` (line 636). Bounty3 uses `y: 20` for content (line 31) and `y: 12` for title (line 58). No standard entrance offset.

---

## Standardization Recommendations

### 1. Define a Unified Color System

Standardize on the LandingPage's palette as the baseline:

```
Page background:     bg-[#05050f]
Card background:     bg-[#0a0a14]
Dropdown background: bg-[#0c0c1e]
Nav overlay bg:      bg-[#0c0c1e] with backdrop-blur-sm

Primary text:        text-white
Secondary text:      text-gray-400
Muted text:          text-gray-500
Very muted:          text-gray-600

Subtle border:       border-white/5  (replace all rgba variants)
Card border:         border-gray-800
Hover border:        hover:border-violet-500/30

Accent (glow):       border-pink-500/30 + shadow-[0_0_15px_rgba(236,72,153,0.25)]
Accent (hover):      hover:text-violet-400 (links/back buttons)

Country colors:      US=cyan-400, CA=rose-400, MX=amber-400
```

**Action items:**
- Replace HeaderDropdown `rgba(8, 8, 20, 0.96)` with `bg-[#0c0c1e]` + `backdrop-blur-sm` class
- Replace SideDrawer `#06060e` with `bg-[#0c0c1e]` + `backdrop-blur-sm` class
- Replace SideDrawer `hover:text-violet-400` with `hover:bg-pink-500/5 hover:text-white` to match HeaderDropdown
- Replace SideDrawer border `rgba(255,255,255,0.06)` with `border-white/5` class
- Replace HeaderDropdown border `rgba(255,255,255,0.03)` with `border-white/5` class
- Replace Bounty3 `bg-white/[0.03]` cards with `bg-[#0a0a14]`
- Replace Bounty3 `border-white/5` with `border-gray-800` for consistency with other card borders
- Replace PharmaDetail price colors with the standard cyan/rose/amber country colors
- Replace PharmaDetail icon gradient `from-cyan-500 to-blue-500` with `from-violet-500 to-pink-500`

### 2. Standardize Typography Hierarchy

Adopt a consistent heading scale across all pages:

```
h1 (page title):     text-3xl font-bold text-white tracking-tight
h2 (section title):  text-xl font-bold text-white
h3 (card title):     text-base font-semibold text-white
h4 (sub-section):    text-sm font-semibold text-gray-400 uppercase tracking-wider
Body:                text-sm text-gray-300
Small/meta:          text-xs text-gray-500
Micro/badge:         text-[10px] or text-xs font-mono
Subtitle:            text-gray-400 text-sm (standardize on this)
```

**Rationale:** text-3xl for h1 is the most common (3 of 7 pages). text-5xl is too large for content pages (only suitable for landing/bounty slides). LandingPage and Bounty3 can keep text-5xl as "hero" titles since they are full-page centered landing experiences.

**Action items:**
- PharmaDetail h1: change `text-2xl` to `text-3xl` (line 72)
- BountyCards h1: change `text-4xl` to `text-3xl` (line 157) — or keep as hero variant
- Standardize all subtitles to `text-gray-400 text-sm`
- LandingPage subtitle: change `text-white/35 text-sm font-light` to `text-gray-400 text-sm` (line 317)
- Bounty3 subtitle: change `text-white/50 text-lg` to `text-gray-400 text-sm` (line 76)
- Remove dead base heading styles from theme.css (lines 140-162) or update them to match the standard

### 3. Standardize Spacing and Container Widths

Define a small set of standard container widths:

```
Landing/hero:    max-w-2xl   (672px)  — centered, spacious
Standard page:   max-w-6xl   (1152px) — default for content pages
Wide data page:  max-w-7xl   (1280px) — tables, data-heavy
Ultra-wide:      max-w-[1400px]       — DrugInfo only (keep as exception)
```

**Standard card padding:**
```
Standard card:   p-6  (24px)
Compact card:    p-4  (16px)  — stat cards, dense data
Mini card:       p-3  (12px)  — price rows, inline items
```

**Action items:**
- PharmaDetail: change `max-w-4xl` to `max-w-6xl` (line 47)
- OntologyView: change `max-w-5xl` to `max-w-6xl` (line 620)
- Bounty3: change `max-w-3xl` to `max-w-2xl` (line 34) to match LandingPage hero
- DrugInfo: change `px-2` to `px-4` (line 1193) for consistency
- Bounty3: change `px-8` to `px-4` (line 11)
- DrugInfo search bar: change `px-4 py-3` to `px-5 py-4` (line 1202) to match LandingPage
- Standardize card padding: use `p-6` for primary content cards (BountyCards, OntologyView, PharmaDetail already do), `p-4` for data-dense cards (Top300, DrugInfo)

### 4. Standardize Border Radius

Adopt a two-tier radius system:

```
Large containers (cards, modals, dropdowns, search bars): rounded-2xl
Medium elements (buttons, inputs, stat cards):             rounded-xl
Small elements (badges, tags, pills):                      rounded-md or rounded-full
```

**Action items:**
- DrugInfo search bar: change `rounded-xl` to `rounded-2xl` (line 1202)
- DrugInfo dropdown: change `rounded-xl` to `rounded-2xl` (line 1227)
- DrugInfo product cards: change `rounded-xl` to `rounded-2xl` (line 1365)
- DrugInfo price cards: change `rounded-lg` to `rounded-xl` (line 687)
- DrugInfo NDC/DIN containers: change `rounded-lg` to `rounded-xl` (lines 1528, 1559)
- Bounty3 info cards: change `rounded-xl` to `rounded-2xl` (line 121)
- HeaderDropdown: change inline `borderRadius: "0 0 12px 12px"` to `rounded-b-xl` class (line 76)
- Standardize TTY/kind badges to `rounded-full` for pills or `rounded` for tags — pick one

### 5. Standardize Shadow System

Define three shadow levels:

```
Glow (accent):    shadow-[0_0_15px_rgba(236,72,153,0.25)]  — magenta, for search/toggle
Card hover:       hover:shadow-lg hover:shadow-violet-500/5  — subtle violet
Dropdown/modal:   shadow-2xl                                  — heavy lift
```

**Action items:**
- Add the magenta glow to Top300 search input (line 766) — add `shadow-[0_0_15px_rgba(236,72,153,0.25)]` and `border-pink-500/30`
- Add subtle card hover shadows to Top300 stat cards, DrugInfo product cards
- Standardize HeaderDropdown shadow to use the same magenta glow: replace inline `boxShadow` with `shadow-[0_8px_32px_rgba(0,0,0,0.6)] shadow-[0_0_15px_rgba(236,72,153,0.25)]` or a custom class
- Replace OntologyView cyan glow `shadow-[0_0_20px_rgba(34,211,238,0.1)]` (line 660) with the standard magenta glow for consistency, or keep cyan but use it consistently for "attachment point" indicators

### 6. Standardize Interactive Elements

Create a shared button style system. Either adopt the existing `ui/button.tsx` shadcn component or define Tailwind utility classes:

```
Primary button:    bg-violet-500 text-white hover:bg-violet-600 rounded-xl px-4 py-2 text-sm font-medium transition-all
Secondary button:  bg-white/5 text-white hover:bg-white/10 border border-white/10 rounded-xl px-4 py-2 text-sm font-medium transition-all
Ghost/back link:   text-violet-400 hover:text-violet-300 text-sm transition-colors
Pill/toggle:       bg-transparent border-pink-500/20 rounded-full shadow-[0_0_15px_rgba(236,72,153,0.25)] text-gray-300 hover:text-white hover:bg-white/[0.03] text-sm font-medium transition-all
```

**Action items:**
- Standardize all "Back to Explorer" buttons to the ghost link pattern: `text-violet-400 hover:text-violet-300 text-sm` with ArrowLeft icon (BountyCards, OntologyView, PharmaDetail already use this; Bounty3 needs updating)
- Standardize all tab/filter toggle buttons to `bg-violet-500 text-white` for active and `text-gray-400 hover:text-white` for inactive (Top300 pattern, line 699)
- Standardize all hover backgrounds for table rows to `hover:bg-violet-500/5` (Top300 pattern, line 826)

### 7. Unify Navigation

**Action items:**
- Merge the three NAV_LINKS arrays into a single shared constant (export from a `navLinks.ts` file)
- Make SideDrawer use the same pink/magenta accent as HeaderDropdown (or make both use violet — pick one)
- Fix the product name: "Pharma Explorer" (LandingPage line 315) vs "Pharma Space Explorer" (Header line 38) — choose one
- Consider using only one navigation pattern (either HeaderDropdown or SideDrawer) to reduce complexity, or clearly differentiate their roles (e.g., HeaderDropdown for page navigation, SideDrawer for filters/tools)

### 8. Standardize Animations

Define standard animation presets:

```
Entrance (page):   initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
Entrance (hero):   initial={{ opacity: 0, y: -24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
Dropdown:          initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.15 }}
Stagger:           transition={{ delay: index * 0.05 }}
```

**Action items:**
- Standardize entrance y-offset to 20 for content, -24 for hero/logo
- Standardize duration to 0.4 for entrances, 0.15 for dropdowns
- Keep stagger at 0.05 per item

---

## Opportunities for Shared Components

### 1. Standard Card Component
Create a `Card` wrapper that enforces the standard styling:
```tsx
// src/app/components/ui/AppCard.tsx
export function AppCard({ children, className, hover = false }) {
  return (
    <div className={`bg-[#0a0a14] border border-gray-800 rounded-2xl p-6 ${
      hover ? "transition-all hover:border-violet-500/30 hover:shadow-lg hover:shadow-violet-500/5" : ""
    } ${className ?? ""}`}>
      {children}
    </div>
  );
}
```
Currently 6+ pages independently write `bg-[#0a0a14] border border-gray-800 rounded-2xl p-6`. A shared component would ensure consistency and allow global updates.

### 2. Standard Search Bar Component
LandingPage and DrugInfo both build nearly identical search bars with the magenta glow. Extract a `SearchBar` component:
```tsx
// src/app/components/ui/SearchBar.tsx
export function SearchBar({ value, onChange, placeholder, onClear }) {
  // Shared: rounded-2xl, border-pink-500/30, bg-white/[0.03], shadow-[0_0_15px_rgba(236,72,153,0.25)]
  // Shared: search icon, clear button, px-5 py-4
}
```

### 3. Standard Dropdown/Autocomplete Component
LandingPage and DrugInfo both build autocomplete dropdowns with `bg-[#0c0c1e] border border-white/10 rounded-2xl shadow-2xl`. Extract a `AutoCompleteDropdown` component.

### 4. Standard Back Button
BountyCards, OntologyView, and PharmaDetail share the same back button pattern. Bounty3 differs. Extract:
```tsx
export function BackButton({ to, label }) {
  return (
    <button onClick={() => navigate(to)} className="mb-6 flex items-center gap-2 text-violet-400 hover:text-violet-300 transition-colors text-sm">
      <ArrowLeft className="w-4 h-4" /> {label}
    </button>
  );
}
```

### 5. Standard Country Badge
Top300, DrugInfo, and MarketCrossSection all define country-colored badges independently. Extract:
```tsx
export function CountryBadge({ country, children }) {
  const styles = {
    US: "bg-cyan-500/10 border-cyan-500/30 text-cyan-400",
    CA: "bg-rose-500/10 border-rose-500/30 text-rose-400",
    MX: "bg-amber-500/10 border-amber-500/30 text-amber-400",
  };
  // ...
}
```

### 6. Standard Type Badge (SCD/SBD)
DrugInfo, Top300, and MarketCrossSection all define SCD/SBD badges. Note: DrugInfo uses amber for SCD and emerald for SBD (line 1281-1283), while MarketCrossSection uses pink for SBD and cyan for SCD (line 446-448). These should be unified. Extract a `TypeBadge` component with one consistent color mapping.

### 7. Shared Currency Selector
DrugInfo and Top300 both build currency `<select>` dropdowns with nearly identical styling but different backgrounds (`bg-[#0a0a14]` vs `bg-[#05050f]`) and border colors (`border-gray-800` vs `border-gray-800`). Extract a `CurrencySelector` component.

### 8. Shared Page Layout Wrapper
Every page repeats `min-h-screen bg-[#05050f]` + `<Header />` + container div. Extract:
```tsx
export function PageLayout({ children, maxWidth = "max-w-6xl" }) {
  return (
    <div className="min-h-screen bg-[#05050f]">
      <Header />
      <div className={`relative ${maxWidth} mx-auto px-4 py-8`}>
        {children}
      </div>
    </div>
  );
}
```

### 9. Shared Ambient Glow
LandingPage, BountyCards, OntologyView, PharmaDetail, and Bounty3 all define their own ambient glow divs with slightly different colors and positions. Extract an `AmbientGlow` component with standard presets.

### 10. Adopt or Remove shadcn/ui Primitives
The `src/app/components/ui/` directory contains a full shadcn/ui component library (card, button, tabs, dialog, etc.) that uses the theme.css CSS variable system. None of the main pages use these. Either:
- **(A)** Migrate pages to use shadcn/ui primitives and theme.css variables (major refactor, but gives proper theming)
- **(B)** Remove unused shadcn/ui components to reduce confusion and bundle size

Given the "simple is cool" principle and the fact that the app has a strong custom dark aesthetic, option (B) or a lightweight version of (A) (just adopt the Card and Button) is recommended.

---

## Summary

| Metric | Count |
|--------|-------|
| Components analyzed | 13 page components + 2 UI primitives + 5 CSS files |
| Inconsistencies found | 33 |
| Shared component opportunities | 10 |
| Standardization recommendations | 8 categories |

**Top 5 most impactful standardization opportunities:**

1. **Unify the magenta glow across all pages** — It's the signature visual element of the baseline (LandingPage) but only appears on 2 of 7 pages. Adding `border-pink-500/30 shadow-[0_0_15px_rgba(236,72,153,0.25)]` to search inputs and key interactive elements on Top300, BountyCards, OntologyView, and PharmaDetail would instantly tie the whole app together.

2. **Standardize card styling** — Create a shared `AppCard` component with `bg-[#0a0a14] border border-gray-800 rounded-2xl` and use it everywhere. Currently 4 different border colors and 3 different radius values are used for cards.

3. **Standardize h1 and subtitle typography** — Four different h1 sizes and four different subtitle styles exist. Pick `text-3xl font-bold text-white` for content pages and `text-5xl` for hero/landing pages. Use `text-gray-400 text-sm` for all subtitles.

4. **Unify navigation accent color** — HeaderDropdown uses pink/magenta, SideDrawer uses violet. Pick one (magenta matches the baseline glow) and apply it to both. Also merge the 3 duplicated NAV_LINKS arrays.

5. **Standardize container widths** — Seven different max-widths create inconsistent content widths. Standardize to 3 tiers: `max-w-2xl` (hero), `max-w-6xl` (standard), `max-w-7xl` (data-heavy).
