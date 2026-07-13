import { Link } from "react-router";
import { motion } from "motion/react";
import {
  ArrowLeft,
  Monitor,
  Apple,
  Terminal,
  Download,
  ExternalLink,
  Package,
  CheckCircle2,
  Github,
  ShieldCheck,
  FileText,
  Lock,
  EyeOff,
  WifiOff,
} from "lucide-react";
import { Header } from "./Header";
import { AppCard } from "./shared";

// ── Constants ────────────────────────────────────────────────────────────────

const APP_VERSION = "v1.0.0";

// GitHub Releases — latest release redirect
const GITHUB_RELEASES_URL = "https://github.com/RK255/csv-to-sdk/releases/latest";

// GitHub source links for documentation
const DOCS_BASE = "https://github.com/RK255/csv-to-sdk/blob/main";

interface DocLink {
  title: string;
  description: string;
  url: string;
}

const DOCUMENT_LINKS: DocLink[] = [
  {
    title: "User Guide (README)",
    description: "Overview, features, installation, and usage reference",
    url: `${DOCS_BASE}/README.md`,
  },
  {
    title: "Quick Start Guide",
    description: "Step-by-step walkthrough from download to first export",
    url: `${DOCS_BASE}/QUICKSTART.md`,
  },
  {
    title: "CSV Format Requirements",
    description: "Relation column rules — semantic Names, not codes or IDs",
    url: `${DOCS_BASE}/README.md#csv-format-requirements`,
  },
  {
    title: "Architecture & Design (Research Brief)",
    description: "Technical design document — project structure and data flow",
    url: `${DOCS_BASE}/RESEARCH_BRIEF.md`,
  },
  {
    title: "Pathogen Bounty Spec",
    description: "Formal specification for the Pathogen Coverage Mapping bounty",
    url: "https://github.com/RK255/pricing_app/blob/main/pathogen_bounty_spec.md",
  },
];

interface PlatformInfo {
  name: string;
  binaryName: string;
  icon: typeof Monitor;
  iconColor: string;
  instructions: string[];
}

const PLATFORMS: PlatformInfo[] = [
  {
    name: "Windows",
    binaryName: "geo-dedup.exe",
    icon: Monitor,
    iconColor: "text-cyan-400",
    instructions: [
      "Download geo-dedup.exe",
      "Double-click to run, or open Command Prompt and type geo-dedup.exe",
      "Your browser opens automatically to the web UI",
    ],
  },
  {
    name: "Linux",
    binaryName: "geo-dedup-linux",
    icon: Terminal,
    iconColor: "text-amber-400",
    instructions: [
      "Download geo-dedup-linux",
      "Make it executable: chmod +x geo-dedup-linux",
      "Run: ./geo-dedup-linux",
      "Your browser opens automatically to the web UI",
    ],
  },
  {
    name: "macOS",
    binaryName: "geo-dedup-macos",
    icon: Apple,
    iconColor: "text-violet-400",
    instructions: [
      "Download geo-dedup-macos",
      "Make it executable: chmod +x geo-dedup-macos",
      "Run: ./geo-dedup-macos",
      "Your browser opens automatically to the web UI",
    ],
  },
];

// ── Component ────────────────────────────────────────────────────────────────

export default function DownloadsPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#05050f] text-gray-900 dark:text-white relative overflow-hidden">
      {/* Ambient glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-violet-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-cyan-500/5 rounded-full blur-3xl" />
      </div>

      <Header />

      <div className="relative max-w-4xl mx-auto px-4 py-8 sm:py-12">
        {/* Back link */}
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Home
        </Link>

        {/* Page header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-10"
        >
          <div className="flex items-center gap-3 mb-2">
            <Download className="w-8 h-8 text-violet-500 dark:text-violet-400" />
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white tracking-tight">
              Downloads
            </h1>
          </div>
          <div className="flex items-center gap-3 mt-2">
            <span className="inline-flex items-center gap-1.5 text-sm text-violet-600 dark:text-violet-400 font-medium">
              <Package className="w-4 h-4" />
              {APP_VERSION}
            </span>
            <a
              href={GITHUB_RELEASES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              <Github className="w-3.5 h-3.5" />
              GitHub Releases
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-3 max-w-2xl leading-relaxed">
            CSV Dedup for Geo — a standalone binary that queries your live Geo
            space and removes duplicate entities and relations from your CSV
            files before import. Download, run, and your browser opens to the
            web UI automatically.
          </p>
        </motion.div>

        {/* Platform cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          {PLATFORMS.map((platform, i) => {
            const Icon = platform.icon;
            return (
              <motion.div
                key={platform.name}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.05 + i * 0.05 }}
              >
                <AppCard hover>
                  {/* Icon + platform name */}
                  <div className="flex items-center gap-3 mb-4">
                    <Icon className={`w-7 h-7 ${platform.iconColor}`} />
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {platform.name}
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                        {platform.binaryName}
                      </p>
                    </div>
                  </div>

                  {/* Instructions */}
                  <ul className="space-y-2 mb-4">
                    {platform.instructions.map((step, j) => (
                      <li
                        key={j}
                        className="text-xs text-gray-700 dark:text-gray-300 flex items-start gap-2 leading-relaxed"
                      >
                        <span className="text-violet-500 dark:text-violet-400 mt-0.5 shrink-0">
                          {j + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Download button */}
                  <a
                    href={`${GITHUB_RELEASES_URL}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 w-full justify-center text-sm font-medium px-4 py-2.5 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 hover:bg-violet-500/20 transition-colors border border-violet-500/20"
                  >
                    <Download className="w-4 h-4" />
                    Download
                  </a>
                </AppCard>
              </motion.div>
            );
          })}
        </div>

        {/* Read-Only / Safety blurb */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="mb-8"
        >
          <AppCard className="border-emerald-500/30 dark:border-emerald-500/20 bg-emerald-50/50 dark:bg-emerald-500/5">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div className="flex-1">
                <h2 className="text-sm font-semibold text-emerald-900 dark:text-emerald-300 mb-3">
                  Read-Only &amp; Private by Design
                </h2>
                <ul className="space-y-2">
                  {[
                    { icon: EyeOff, text: "Read-only — the tool queries your Geo space but never writes to it" },
                    { icon: Lock, text: "No private keys required or stored — no wallet, no signing" },
                    { icon: WifiOff, text: "No network access beyond the GraphQL read query to your space" },
                    { icon: ShieldCheck, text: "All CSV processing is local — no data leaves your machine" },
                  ].map(({ icon: Icon, text }) => (
                    <li
                      key={text}
                      className="text-sm text-emerald-800 dark:text-emerald-200/80 flex items-start gap-2.5 leading-relaxed"
                    >
                      <Icon className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </AppCard>
        </motion.div>

        {/* What's Included */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.25 }}
          className="mb-8"
        >
          <h2 className="flex items-center gap-2 text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-4">
            <CheckCircle2 className="w-4 h-4 text-violet-500 dark:text-violet-400" />
            What's Included
          </h2>
          <AppCard>
            <ul className="space-y-2">
              {[
                "Queries a live Geo space via GraphQL to discover existing entities and relations",
                "Compares CSV rows against on-chain data and removes duplicates before import",
                "Fuzzy name matching catches typos and case/whitespace variants (50–100% threshold)",
                "Outputs deduped CSV files — one per input, original columns preserved",
                "Built-in web UI on http://localhost:7331 with a 5-step guided workflow",
                "Standalone binary — no Node.js, Bun, or runtime installation required",
                "Cross-platform: Windows x64, Linux x64, macOS x64",
              ].map((feature) => (
                <li
                  key={feature}
                  className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-2 leading-relaxed"
                >
                  <span className="text-violet-500 dark:text-violet-400 mt-0.5 shrink-0">
                    •
                  </span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </AppCard>
        </motion.div>

        {/* Document Links */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
        >
          <h2 className="flex items-center gap-2 text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-4">
            <FileText className="w-4 h-4 text-violet-500 dark:text-violet-400" />
            Documentation
          </h2>
          <AppCard>
            <ul className="divide-y divide-gray-200 dark:divide-gray-800">
              {DOCUMENT_LINKS.map((doc) => (
                <li key={doc.url} className="py-3 first:pt-0 last:pb-0">
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-start gap-3 -m-1 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800/50 transition-colors"
                  >
                    <FileText className="w-4 h-4 text-gray-400 dark:text-gray-500 shrink-0 mt-0.5 group-hover:text-violet-500 dark:group-hover:text-violet-400 transition-colors" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-medium text-gray-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                          {doc.title}
                        </span>
                        <ExternalLink className="w-3 h-3 text-gray-400 dark:text-gray-500 shrink-0" />
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed">
                        {doc.description}
                      </p>
                    </div>
                  </a>
                </li>
              ))}
            </ul>
          </AppCard>
        </motion.div>

        {/* Bottom spacing */}
        <div className="h-8" />
      </div>
    </div>
  );
}
