# ResumePage.tsx — Implementation Specification

**Task:** t_0c00f70e — Design ResumePage.tsx component architecture and footer link integration
**Implementer task:** t_f192b40e (Coder)
**Workspace:** `frontend/geo_pharma_app`
**Date:** 2026-07-07

This document is the complete, implementation-ready spec. The Coder should be able to apply these changes verbatim without further design decisions. All content is hardcoded — no backend, no fetches, no props from parent routes.

---

## 0. Files to create / modify

| # | File | Action | Section |
|---|------|--------|---------|
| 1 | `src/app/components/ResumePage.tsx` | **CREATE** | §2 |
| 2 | `src/app/App.tsx` | MODIFY — add import + one `<Route>` | §3 |
| 3 | `src/app/components/SideDrawer.tsx` | MODIFY — add footer link button | §4 |
| 4 | `src/app/components/LandingPage.tsx` | **NO CHANGE** — see §5 | §5 |

No new dependencies. `motion` (motion/react), `lucide-react`, `Header`, `AppCard` are all already installed and imported elsewhere in the app.

---

## 1. Design constraints (verified against source)

- **Styling approach:** Tailwind CSS v4 utility classes inline, with explicit `dark:` variants. Do **not** use semantic CSS variables (`bg-background` etc.) — page components in this app use raw Tailwind palette classes (`bg-gray-50 dark:bg-[#0a0a14]`, `text-gray-900 dark:text-white`). Match that convention.
- **Theme:** light is default; `.dark` class on `<html>` toggles dark. `<Header />` already renders `<ThemeToggle />`, so theme switching is free. Do **not** touch `ThemeContext.tsx`.
- **Container width:** `max-w-4xl mx-auto px-4 py-8` (résumé is a narrow document-like page; matches the research brief's recommendation).
- **Page background:** `bg-gray-50 dark:bg-[#05050f]` (the app's standard page background).
- **Cards:** use the shared `<AppCard>` component (named export from `./shared`). It already implements the standard card token: `bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl p-6`. Pass `className` for extra spacing; pass `variant="compact"` (`p-4`) for dense sections like skills.
- **Header:** render `<Header />` as the first child inside the page root div. It provides logo + "Pharma Space Explorer" wordmark + theme toggle + nav dropdown. No props.
- **Typography scale (with light/dark pairs):**
  - Page title (h1): `text-3xl font-bold text-gray-900 dark:text-white`
  - Name block: `text-4xl font-bold text-gray-900 dark:text-white tracking-tight`
  - Section header (h2): `text-xl font-semibold text-gray-900 dark:text-white`
  - Subtitle / role line: `text-base text-violet-600 dark:text-violet-400 font-medium`
  - Body: `text-base text-gray-700 dark:text-gray-300` (leading-relaxed for paragraphs)
  - Small / muted: `text-sm text-gray-500 dark:text-gray-400`
  - Period / date mono: `text-xs text-gray-500 font-mono`
  - Label / eyebrow: `text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400`
- **Accent colors:** violet for role/company emphasis (`text-violet-600 dark:text-violet-400`), cyan and pink reserved for the ambient glow blobs only (do not use for text on the résumé).
- **Animation:** use `motion` from `motion/react` for entrance animations (`initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}`). Keep it subtle. Stagger experience cards with `transition={{ delay: i * 0.05 }}`.
- **Icons:** `lucide-react` is available. For contact line use `Mail` (16px). For section eyebrows, optional `Code2`, `Briefcase`, `GraduationCap`, `FolderGit2` icons (18px, `text-violet-500 dark:text-violet-400`). If an icon isn't in lucide-react, fall back to no icon — do not invent imports.
- **Responsive:** mobile-first single column. Two-column grids use `grid-cols-1 md:grid-cols-2`. The header name/email row is `flex flex-col sm:flex-row sm:items-baseline sm:justify-between`. Experience entries use `flex flex-col md:flex-row md:items-baseline md:justify-between` for role/dates. No custom media queries; only `sm:` (640px) and `md:` (768px) breakpoints.

---

## 2. `src/app/components/ResumePage.tsx` — CREATE (full file)

Create this file exactly. It is a default export (matches `App.tsx`'s default-import style for `DrugInformationPage`, `Top300Coverage`, `AdminPanel`).

```tsx
import { motion } from "motion/react";
import { Mail, Code2, Briefcase, GraduationCap, FolderGit2 } from "lucide-react";
import { Header } from "./Header";
import { AppCard } from "./shared";

// ── Hardcoded content ────────────────────────────────────────────────────────
// All content is static — no backend, no props. Edit content here, not in JSX.

const TECHNICAL_SKILLS: string[] = [
  "TypeScript / React / Tailwind CSS",
  "Python (data engineering, ETL)",
  "Knowledge graph modeling (RxNorm, DailyMed, NDC)",
  "Vector search / RAG architecture",
  "Multi-agent AI orchestration",
  "PostgreSQL / Neo4j / SQLite",
  "AWS Lambda / S3 / API Gateway",
  "Docker / CI/CD pipelines",
];

const DOMAIN_EXPERTISE: string[] = [
  "Clinical pharmacy practice (PharmD)",
  "Managed care / formulary management (MBA)",
  "Pharmaceutical pricing & cross-border analysis",
  "Drug entity resolution & normalization",
  "Regulatory data (FDA, Health Canada, COFEPRIS)",
  "Drug class & ATC taxonomy",
  "Medication therapy management",
  "Healthcare data governance",
];

interface Project {
  title: string;
  tagline: string;
  bullets: string[];
}

const PROJECTS: Project[] = [
  {
    title: "Geo Pharma Explorer",
    tagline: "Production pharmaceutical knowledge graph platform",
    bullets: [
      "Ingested RxNorm, DailyMed, and NDC datasets into a unified drug entity graph with normalized ingredient/product relationships.",
      "Implemented cross-border pricing across US, Canada, and Mexico with entity resolution at scale.",
      "Built React + TypeScript frontend with Tailwind v4, theme-aware design system, and motion-based UX.",
    ],
  },
  {
    title: "RAG Memory System",
    tagline: "Vector search memory for AI-driven development",
    bullets: [
      "Designed a retrieval-augmented memory store with vector similarity search over session and codebase embeddings.",
      "Enabled persistent context across agent runs, reducing redundant re-discovery of project facts.",
      "Integrated with multi-agent orchestration for autonomous software development workflows.",
    ],
  },
  {
    title: "Multi-Agent AI Orchestration",
    tagline: "Autonomous software development pipeline",
    bullets: [
      "Architected a shared Kanban task board driving specialized agent profiles (researcher, coder, reviewer).",
      "Coordinated parallel workstreams with dependency edges, structured handoffs, and automated dispatch.",
      "Routed work to the right specialist via a dispatcher that reads the board and spawns workers headlessly.",
    ],
  },
];

interface Job {
  role: string;
  company: string;
  period: string;
  location: string;
  bullets: string[];
}

const EXPERIENCE: Job[] = [
  {
    role: "Clinical Pharmacist",
    company: "ELMCRX",
    period: "—",
    location: "Remote",
    bullets: [
      "Delivered clinical pharmacy services across a multi-state telepharmacy practice.",
      "Supported formulary management and medication therapy review workflows.",
    ],
  },
  {
    role: "Pharmacist",
    company: "Omnicare — King of Prussia, PA",
    period: "—",
    location: "King of Prussia, PA",
    bullets: [
      "Dispensed and verified long-term care and institutional pharmacy orders.",
      "Coordinated with nursing facilities on medication regimens and adherence.",
    ],
  },
  {
    role: "Pharmacist",
    company: "Omnicare — Moorestown, NJ",
    period: "—",
    location: "Moorestown, NJ",
    bullets: [
      "Managed dispensing operations for long-term care pharmacy services.",
      "Ensured regulatory compliance and quality control across prescription workflows.",
    ],
  },
];

interface Education {
  degree: string;
  school: string;
  detail: string;
}

const EDUCATION: Education[] = [
  { degree: "MBA", school: "Rowan University", detail: "Master of Business Administration" },
  { degree: "PharmD", school: "University of Rhode Island", detail: "Doctor of Pharmacy" },
];

// ── Component ────────────────────────────────────────────────────────────────

export default function ResumePage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#05050f] text-gray-900 dark:text-white relative overflow-hidden">
      {/* Ambient glow — subtle, résumé-appropriate */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-violet-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-cyan-500/5 rounded-full blur-3xl" />
      </div>

      <Header />

      <div className="relative max-w-4xl mx-auto px-4 py-8 sm:py-12">
        {/* ── 1. Header: name + contact ─────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-10"
        >
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white tracking-tight mb-2">
            KEVIN GARVEY, PHARM D, MBA
          </h1>
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
            <p className="text-base text-violet-600 dark:text-violet-400 font-medium">
              Clinical Pharmacist · Pharmaceutical Data Engineer
            </p>
            <a
              href="mailto:kgarvey115@gmail.com"
              className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              <Mail className="w-4 h-4" />
              kgarvey115@gmail.com
            </a>
          </div>
        </motion.div>

        <div className="space-y-8">
          {/* ── 2. Positioning statement ────────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.05 }}
          >
            <AppCard>
              <p className="text-base text-gray-700 dark:text-gray-300 leading-relaxed">
                Clinical Pharmacist (PharmD, MBA) and Pharmaceutical Data Engineer with
                10+ years in clinical pharmacy and managed care. Self-taught technical
                portfolio includes a production pharmaceutical knowledge graph platform
                (RxNorm/DailyMed/NDC ingestion, 3-country cross-border pricing, entity
                resolution at scale), a RAG memory system with vector search, and
                multi-agent AI orchestration for autonomous software development.
                Bridging clinical expertise with AI infrastructure, data engineering, and
                product development.
              </p>
            </AppCard>
          </motion.div>

          {/* ── 3. Core Competencies (two columns) ──────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
          >
            <h2 className="flex items-center gap-2 text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-4">
              <Code2 className="w-4 h-4 text-violet-500 dark:text-violet-400" />
              Core Competencies
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <AppCard variant="compact">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                  Technical Skills
                </h3>
                <ul className="space-y-2">
                  {TECHNICAL_SKILLS.map((skill) => (
                    <li
                      key={skill}
                      className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-2"
                    >
                      <span className="text-violet-500 dark:text-violet-400 mt-0.5 shrink-0">•</span>
                      <span>{skill}</span>
                    </li>
                  ))}
                </ul>
              </AppCard>
              <AppCard variant="compact">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">
                  Domain Expertise
                </h3>
                <ul className="space-y-2">
                  {DOMAIN_EXPERTISE.map((skill) => (
                    <li
                      key={skill}
                      className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-2"
                    >
                      <span className="text-violet-500 dark:text-violet-400 mt-0.5 shrink-0">•</span>
                      <span>{skill}</span>
                    </li>
                  ))}
                </ul>
              </AppCard>
            </div>
          </motion.div>

          {/* ── 4. Technical Projects (three blocks) ───────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15 }}
          >
            <h2 className="flex items-center gap-2 text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-4">
              <FolderGit2 className="w-4 h-4 text-violet-500 dark:text-violet-400" />
              Technical Projects
            </h2>
            <div className="space-y-4">
              {PROJECTS.map((project, i) => (
                <motion.div
                  key={project.title}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.2 + i * 0.05 }}
                >
                  <AppCard hover>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                      {project.title}
                    </h3>
                    <p className="text-sm text-violet-600 dark:text-violet-400 font-medium mb-3">
                      {project.tagline}
                    </p>
                    <ul className="space-y-2">
                      {project.bullets.map((bullet) => (
                        <li
                          key={bullet}
                          className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-2 leading-relaxed"
                        >
                          <span className="text-violet-500 dark:text-violet-400 mt-0.5 shrink-0">•</span>
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </AppCard>
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* ── 5. Professional Experience ─────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
          >
            <h2 className="flex items-center gap-2 text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-4">
              <Briefcase className="w-4 h-4 text-violet-500 dark:text-violet-400" />
              Professional Experience
            </h2>
            <AppCard>
              <div className="space-y-6">
                {EXPERIENCE.map((job, i) => (
                  <motion.div
                    key={`${job.company}-${i}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.25 + i * 0.05 }}
                    className={i < EXPERIENCE.length - 1 ? "pb-6 border-b border-gray-200 dark:border-white/[0.04]" : ""}
                  >
                    <div className="flex flex-col md:flex-row md:items-baseline md:justify-between mb-1 gap-1">
                      <span className="font-semibold text-gray-900 dark:text-white">{job.role}</span>
                      <span className="text-xs text-gray-500 font-mono">{job.period}</span>
                    </div>
                    <div className="text-sm text-violet-600 dark:text-violet-400 mb-2">
                      {job.company}
                    </div>
                    <ul className="space-y-1.5">
                      {job.bullets.map((bullet) => (
                        <li
                          key={bullet}
                          className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-2 leading-relaxed"
                        >
                          <span className="text-violet-500 dark:text-violet-400 mt-0.5 shrink-0">•</span>
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                ))}
              </div>
            </AppCard>
          </motion.div>

          {/* ── 6. Education ───────────────────────────────────────────────── */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.25 }}
          >
            <h2 className="flex items-center gap-2 text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-4">
              <GraduationCap className="w-4 h-4 text-violet-500 dark:text-violet-400" />
              Education
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {EDUCATION.map((edu) => (
                <AppCard key={edu.degree} variant="compact">
                  <div className="flex items-baseline gap-3 mb-1">
                    <span className="text-base font-semibold text-gray-900 dark:text-white">{edu.degree}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">{edu.school}</span>
                  </div>
                  <p className="text-sm text-gray-700 dark:text-gray-300">{edu.detail}</p>
                </AppCard>
              ))}
            </div>
          </motion.div>

          {/* Bottom spacing */}
          <div className="h-8" />
        </div>
      </div>
    </div>
  );
}
```

### Notes for the implementer
- The `period` fields are `"—"` placeholders. If the user supplies real dates later, update the `EXPERIENCE` array only — JSX stays the same.
- All content arrays are at the top of the file so future edits are data-only.
- The `hover` prop on project cards adds the violet border-glow transition already defined in `AppCard`.
- Bullets use a violet `•` marker to match the app's accent color. Do **not** use a native `<ul>` bullet style — the app's convention is custom marker spans.
- If `lucide-react` is missing any of `Mail`, `Code2`, `Briefcase`, `GraduationCap`, `FolderGit2` (all are standard lucide icons and should be present), remove the icon import and the `<Icon />` usage for that one — the section eyebrow text alone is acceptable. Verify with `pnpm build`.

---

## 3. `src/app/App.tsx` — MODIFY (exact)

### 3a. Add import (after line 14, the `AdminLogin` import)

Insert this line. Place it near the other page imports; exact line number doesn't matter as long as it's in the import block and before `export default function App()`.

```tsx
import ResumePage from "./components/ResumePage";
```

### 3b. Add Route (inside `<Routes>`, after the clinical-trals bounty route on line 50)

Add this single line as the last `<Route>` before `</Routes>`:

```tsx
          <Route path="/resume" element={<ResumePage />} />
```

### Resulting relevant excerpt of App.tsx

```tsx
import { AdminLogin }      from './components/AdminLogin';
import ResumePage          from "./components/ResumePage";   // ← added

// ... (bounty imports unchanged) ...

export default function App() {
  return (
    <BrowserRouter>
      <div className="size-full">
        <Routes>
          {/* ...existing routes... */}
          <Route path="/clinical-trials-bounty"   element={<Bounty9ClinicalTrials />} />
          <Route path="/resume" element={<ResumePage />} />   {/* ← added */}
        </Routes>
      </div>
    </BrowserRouter>
  );
}
```

`ResumePage` is a **default export** (see §2), so the import has no braces — matching the style of `DrugInformationPage`, `Top300Coverage`, and `AdminPanel`.

---

## 4. `src/app/components/SideDrawer.tsx` — MODIFY (exact footer link)

### Context
`SideDrawer` is rendered by `LandingPage` (line 286: `<SideDrawer open={menuOpen} onClose={() => setMenuOpen(false)} />`). Adding the footer link here makes it appear in the landing-page hamburger drawer. The parent `motion.nav` (line 42) is `flex flex-col`, so `mt-auto` pins the footer to the bottom.

### Exact insertion: after the `EXTERNAL_LINK` anchor (after line 79), before `</motion.nav>` (line 80)

Add this block between the closing `</a>` of `EXTERNAL_LINK` and `</motion.nav>`:

```tsx
            {/* Footer résumé link — pinned to bottom, visually separated from nav items */}
            <button
              onClick={() => { navigate("/resume"); onClose(); }}
              className="mt-auto text-left text-gray-500 dark:text-white/30 hover:text-gray-900 dark:hover:text-white/70 transition-colors pt-4 text-xs font-light border-t border-gray-200/60 dark:border-white/[0.04]"
            >
              Built by Kevin Garvey — Résumé
            </button>
```

### Why these classes (spec rationale)
- `mt-auto` — pushes the button to the bottom of the `flex flex-col` drawer. The nav links above do not use `mt-auto`, so this is what creates the visual separation from nav items.
- `text-xs font-light` — smaller and lighter than the nav items (which are `text-sm font-medium`). This is the "subtle, small, muted" requirement.
- `text-gray-500 dark:text-white/30` — more muted than nav links (`text-gray-600 dark:text-white/45`).
- `hover:text-gray-900 dark:hover:text-white/70` — subtle hover lift.
- `border-t border-gray-200/60 dark:border-white/[0.04]` — top border (not `border-b` like the nav items) creates the visual divider the task asks for. The `/60` and `/[0.04]` opacity keep it subtle.
- `pt-4` — padding above the border (the nav links use `py-4`).
- No `hover:bg-pink-500/5` — the footer link intentionally does NOT get the pink hover wash that nav items get, reinforcing its visual separation from nav items.
- `onClick` calls `navigate("/resume")` then `onClose()` to close the drawer — exactly matching the pattern the nav-link buttons use (line 66: `onClick={() => { navigate(path); onClose(); }}`).
- Text: **"Built by Kevin Garvey — Résumé"** — matches the task's "Built by Kevin Garvey - Resume" wording, using an em dash for typographic polish (the rest of the app uses `—` in places). If the user prefers a plain hyphen, change to `"Built by Kevin Garvey - Résumé"`.

### Resulting relevant excerpt of SideDrawer.tsx

```tsx
            <a
              href={EXTERNAL_LINK.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-left text-gray-600 dark:text-white/45 hover:text-gray-900 dark:hover:text-white transition-colors py-4 text-sm font-medium hover:bg-pink-500/5 border-b border-gray-100 dark:border-white/[0.04]"
            >
              {EXTERNAL_LINK.label}
            </a>
            {/* Footer résumé link — pinned to bottom, visually separated from nav items */}
            <button
              onClick={() => { navigate("/resume"); onClose(); }}
              className="mt-auto text-left text-gray-500 dark:text-white/30 hover:text-gray-900 dark:hover:text-white/70 transition-colors pt-4 text-xs font-light border-t border-gray-200/60 dark:border-white/[0.04]"
            >
              Built by Kevin Garvey — Résumé
            </button>
          </motion.nav>
```

`navigate` and `onClose` are already in scope in `SideDrawer` (`navigate` from `useNavigate()` line 14; `onClose` from props line 13). No new imports needed.

---

## 5. `src/app/components/LandingPage.tsx` — NO CHANGE

The task mentions "LandingPage.tsx modification," but **no modification to LandingPage.tsx is required**. Here's why:

- `LandingPage.tsx` already renders `<SideDrawer open={menuOpen} onClose={() => setMenuOpen(false)} />` (line 286).
- The footer résumé link lives inside `SideDrawer.tsx`, so it automatically appears in the landing-page drawer once §4 is applied.
- `LandingPage.tsx` has no direct reference to the résumé route, no footer of its own, and no nav structure that needs the link duplicated.

If a future requirement wants the résumé link *also* in the `HeaderDropdown` (the click-logo dropdown shown on non-landing pages), that would be a one-line addition to `NAV_LINKS` in `src/app/components/shared/navLinks.ts` — but per the research brief and this spec, the footer link is drawer-only and should NOT pollute the main nav. Leave `navLinks.ts` unchanged.

---

## 6. CSS approach summary

- **No new CSS files.** No CSS modules, no styled-components, no new classes in `theme.css` or `index.css`.
- **All styling is inline Tailwind utility classes** with explicit `dark:` variants — matching every other page component in the app.
- **Tailwind v4** picks up new utility classes automatically via the `@source '../**/*.{js,ts,jsx,tsx}'` directive in `src/styles/tailwind.css`, so no config change is needed for any utility classes used here.
- **Theme switching** is handled by `<Header />`'s built-in `<ThemeToggle />` and the existing `ThemeContext`. The `dark:` variants on every text/background class make the page theme-aware with zero extra code.

---

## 7. Responsive breakpoints

| Breakpoint | Behavior |
|------------|----------|
| `< 640px` (mobile, default) | All sections single column. Name/email stack vertically. Role/dates in experience stack vertically. |
| `sm:` (640px+) | Name row becomes `flex-row` with `justify-between` (name left, email right). |
| `md:` (768px+) | Core Competencies → two columns (`md:grid-cols-2`). Education → two columns. Experience role/dates row becomes `flex-row` with `justify-between`. |
| `lg:` / `xl:` | Not used — `max-w-4xl` (896px) caps the content width, so wider screens just get more margin. |

No `useMediaQuery`, no custom media queries, no container queries. This matches the app's established responsive pattern (e.g. `BountyCards`, `AdminPanel`).

---

## 8. Content specification (single source of truth)

All hardcoded content lives in the const arrays at the top of `ResumePage.tsx` (see §2). The mapping to the task's required page structure:

| Task section | Source const / JSX |
|--------------|--------------------|
| 1. Header (name + email) | Inline `<h1>` + `<a href="mailto:...">` |
| 2. Positioning statement | Inline `<p>` inside first `<AppCard>` |
| 3. Core Competencies (two cols) | `TECHNICAL_SKILLS` + `DOMAIN_EXPERTISE` arrays |
| 4. Technical Projects (three blocks) | `PROJECTS` array (3 entries: Geo Pharma, RAG Memory System, Multi-Agent AI Orchestration) |
| 5. Professional Experience (ELMCRX, Omnicare KofP, Omnicare Moorestown) | `EXPERIENCE` array (3 entries) |
| 6. Education (Rowan MBA, URI PharmD) | `EDUCATION` array (2 entries) |
| Footer link | "Built by Kevin Garvey — Résumé" button in `SideDrawer.tsx` |

**Important content notes for the implementer:**
- The positioning statement text in §2 is a lightly punctuated version of the task's wording. Preserve the substance (PharmD MBA, 10+ years, RxNorm/DailyMed/NDC, 3-country cross-border pricing, entity resolution at scale, RAG memory system, vector search, multi-agent AI orchestration, autonomous software development, bridging clinical + AI + data engineering + product).
- Experience `period` and detailed bullet descriptions are placeholders (`"—"` and generic bullets). The task did not provide specific dates or detailed accomplishments for each role. If the user supplies these, update only the `EXPERIENCE` array. Do not invent dates.
- ELMCRX, Omnicare King of Prussia, and Omnicare Moorestown are the three required employers — all present.

---

## 9. Verification steps for the Coder

1. Apply §2 (create `ResumePage.tsx`), §3 (App.tsx), §4 (SideDrawer.tsx). Do **not** touch `LandingPage.tsx`, `navLinks.ts`, `ThemeContext.tsx`, or any design token file.
2. Run `pnpm build` (vite) from `frontend/geo_pharma_app`. It must compile with no type errors. If `lucide-react` reports a missing icon, remove that icon's import and JSX usage (see §2 note).
3. Manual checks (dev server `pnpm dev` if available):
   - Navigate to `/resume` — page renders with `<Header>`, name, email, all six sections.
   - Toggle theme via header `<ThemeToggle />` — all sections switch light↔dark correctly.
   - On landing page (`/`), open hamburger drawer — footer link "Built by Kevin Garvey — Résumé" appears pinned to the bottom, separated from nav items by a top border, smaller/muted. Clicking it navigates to `/resume` and closes the drawer.
   - Resize to mobile width (<640px) — name/email stack, competencies single column. Resize to ≥768px — competencies and education go two-column.
4. No test runner is configured in `package.json` — `pnpm build` is the gate.

---

## 10. Out of scope (do not do)

- Do not add the résumé link to `NAV_LINKS` (it would pollute the header dropdown).
- Do not create a separate CSS file or styled-component for the résumé.
- Do not fetch résumé data from any backend — all content is hardcoded.
- Do not add a print stylesheet unless explicitly requested in a follow-up task.
- Do not refactor `SideDrawer`, `Header`, or `AppCard` — only the targeted insertions in §3 and §4.
