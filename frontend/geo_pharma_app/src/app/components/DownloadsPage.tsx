import { useState } from "react";
import { Link } from "react-router";
import { motion } from "motion/react";
import {
  ArrowLeft,
  Monitor,
  Download,
  ExternalLink,
  Package,
  ShieldCheck,
  FileText,
  Lock,
  EyeOff,
  WifiOff,
  Copy,
  Check,
} from "lucide-react";
import { Header } from "./Header";
import { AppCard } from "./shared";

// ── Constants ────────────────────────────────────────────────────────────────

const APP_VERSION = "v1.0.0";

// S3 download bucket (us-east-1) — platform binaries are served from here
const S3_BASE = "https://geopharma-data-bucket.s3.us-east-1.amazonaws.com/downloads";

// GitHub source links for documentation
const DOCS_BASE = "https://github.com/RK255/csv-to-sdk/blob/main";

// SHA256 checksum for geo-dedup.exe
const SHA256_CHECKSUM = "89b7d88daff250cd45adadf3c071bfd911c8b112dc14f043ff88e58d175f7543";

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

// ── Component ────────────────────────────────────────────────────────────────

export default function DownloadsPage() {
  const [copied, setCopied] = useState(false);

  const copyChecksum = async () => {
    try {
      await navigator.clipboard.writeText(SHA256_CHECKSUM);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement("textarea");
      textarea.value = SHA256_CHECKSUM;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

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
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-3 max-w-2xl leading-relaxed">
            CSV Dedup for Geo — a standalone binary that queries your live Geo
            space and removes duplicate entities and relations from your CSV
            files before import. Download, run, and your browser opens to the
            web UI automatically.
          </p>
        </motion.div>

        {/* Windows download card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="mb-8"
        >
          <AppCard hover>
            {/* Icon + platform name */}
            <div className="flex items-center gap-3 mb-4">
              <Monitor className="w-7 h-7 text-cyan-400" />
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Windows
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  geo-dedup.exe
                </p>
              </div>
            </div>

            {/* Instructions */}
            <ul className="space-y-2 mb-4">
              {[
                "Download geo-dedup.exe",
                "Double-click to run, or open Command Prompt and type geo-dedup.exe",
                "Your browser opens automatically to the web UI",
              ].map((step, j) => (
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
              href={`${S3_BASE}/geo-dedup.exe`}
              download
              className="inline-flex flex-col items-center gap-1 w-full text-sm font-medium px-4 py-2.5 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 hover:bg-violet-500/20 transition-colors border border-violet-500/20"
            >
              <span className="inline-flex items-center gap-2">
                <Download className="w-4 h-4" />
                Download
              </span>
              <span className="inline-flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 font-normal">
                <span>95 MB</span>
                <span className="text-gray-300 dark:text-gray-700">·</span>
                <span>Windows .exe</span>
              </span>
            </a>

            {/* SHA256 Checksum */}
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-800">
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  SHA256 Checksum
                </label>
                <button
                  type="button"
                  onClick={copyChecksum}
                  className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400 hover:bg-violet-500/20 transition-colors border border-violet-500/20"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs font-mono text-gray-700 dark:text-gray-300 break-all leading-relaxed bg-gray-100 dark:bg-gray-800/50 rounded-lg px-3 py-2">
                {SHA256_CHECKSUM}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 leading-relaxed">
                Verify the integrity of your download by comparing the checksum.
              </p>
            </div>
          </AppCard>
        </motion.div>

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
