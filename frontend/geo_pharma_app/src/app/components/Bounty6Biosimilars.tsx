import { motion } from "motion/react";
import { useNavigate } from "react-router";
import { Dna } from "lucide-react";
import { ThemeToggle } from "./shared/ThemeToggle";

const geoLogo = new URL("../../imports/geo_logo.svg", import.meta.url).href;

export function Bounty6Biosimilars() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#05050f] text-gray-900 dark:text-white flex flex-col items-center px-8 pt-20 pb-10 relative overflow-hidden">
      <button
        onClick={() => navigate("/bounties", { state: { expandedBountyId: 6 } })}
        className="fixed top-5 left-5 z-50 flex items-center gap-2 text-violet-400 hover:text-violet-300 transition-colors text-sm bg-white dark:bg-white/5 hover:bg-gray-100 dark:bg-white/10 border border-gray-200 dark:border-white/10 rounded-lg px-3 py-2"
      >
        <span className="text-lg">←</span>
        Back to Bounties
      </button>

      {/* Theme toggle (upper-right) */}
      <div className="fixed top-5 right-5 z-50">
        <ThemeToggle />
      </div>

      {/* Ambient glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2
          w-[900px] h-[600px] bg-cyan-500/5 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2
          w-[400px] h-[300px] bg-purple-500/8 rounded-full blur-2xl" />
      </div>

      {/* Main content - pulled up */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative max-w-3xl w-full flex flex-col items-center text-center gap-4"
      >

        {/* Logo */}
        <motion.img
          src={geoLogo}
          alt="Geo"
          className="w-14 h-14 opacity-80"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 0.8, scale: 1 }}
          transition={{ duration: 0.5 }}
        />

        {/* Label */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-xs font-mono uppercase tracking-[0.3em] text-cyan-400/80"
        >
          Pharma Space · Bounty
        </motion.div>

        {/* Title with icon */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="flex items-center gap-3"
        >
          <Dna className="w-8 h-8 text-cyan-400" />
          <h1 className="text-5xl font-bold tracking-tight leading-tight">
            Biosimilar Reference Product Mapping
          </h1>
        </motion.div>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-gray-600 dark:text-white/50 text-lg max-w-xl leading-relaxed"
        >
          Group FDA-approved biosimilars by their reference product and build
          explicit Biosimilar-To and Interchangeable-With relationships using
          FDA Purple Book data.
        </motion.p>

        {/* Node chain visualization: IN → PIN → SBD → BN */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="flex items-center gap-2 mt-2 flex-wrap justify-center"
        >
          {[
            { code: "IN", label: "Reference Biologic", color: "cyan", active: true },
            { code: "PIN", label: "Biosimilar", color: "violet", active: true },
            { code: "SBD", label: "Branded Biosimilar", color: "pink", active: true },
            { code: "BN", label: "Brand Name", color: "amber", active: true },
          ].map((node, i) => (
            <div key={node.code} className="flex items-center gap-2">
              <div className={`flex flex-col items-center px-4 py-3 rounded-xl border ${
                node.active
                  ? `bg-${node.color}-500/10 border-${node.color}-500/20`
                  : "bg-white/[0.02] border-gray-200 dark:border-white/5 opacity-40"
              }`}>
                <span className={`font-mono text-sm font-bold ${
                  node.active ? `text-${node.color}-400` : "text-gray-600 dark:text-white/40"
                }`}>{node.code}</span>
                <span className="text-gray-600 dark:text-white/40 text-xs mt-1">{node.label}</span>
              </div>
              {i < 3 && (
                <span className={`text-lg ${node.active ? "text-gray-600 dark:text-white/20" : "text-gray-600 dark:text-white/10"}`}>
                  →
                </span>
              )}
            </div>
          ))}
        </motion.div>

        {/* Example query */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="px-6 py-4 rounded-xl bg-white dark:bg-white/[0.03] border border-gray-200 dark:border-white/5 max-w-lg"
        >
          <div className="text-xs text-gray-600 dark:text-white/30 uppercase tracking-wider mb-2">Enables queries like</div>
          <div className="text-gray-600 dark:text-white/70 text-sm font-mono">
            "Show all interchangeable biosimilars of Humira" · "Which reference products still hold monopoly pricing?"
          </div>
        </motion.div>

        {/* Example mapping: adalimumab cluster */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.75 }}
          className="px-6 py-4 rounded-xl bg-white dark:bg-white/[0.03] border border-gray-200 dark:border-white/5 max-w-lg"
        >
          <div className="text-xs text-gray-600 dark:text-white/30 uppercase tracking-wider mb-2">Example mapping</div>
          <div className="text-gray-600 dark:text-white/70 text-sm">
            <div className="text-cyan-400 font-mono text-xs mb-1">Reference Product (IN)</div>
            <div className="mb-2">adalimumab [Humira] — 351(a), marketed since 2002-12-31</div>
            <div className="text-gray-600 dark:text-white/30 text-xs">↓ BIOSIMILAR_TO (reverse)</div>
            <div className="text-violet-400 font-mono text-xs mt-1 mb-1">Biosimilars (PIN)</div>
            <div>Amjevita · Cyltezo (interchangeable) · Hyrimoz (interchangeable) · Hadlima · Hulio · Yusimry · Idacio · Abrilada · Yufleney</div>
          </div>
        </motion.div>

        {/* Stats row */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="flex flex-col items-center gap-3 mt-2"
        >
          <div className="flex items-center gap-6">
            <div className="flex flex-col items-center">
              <span className="text-2xl font-bold text-amber-400">1,000</span>
              <span className="text-xs text-gray-600 dark:text-white/40 uppercase tracking-wider mt-1">Points</span>
            </div>
            <div className="w-px h-10 bg-gray-100 dark:bg-white/10" />
            <div className="flex flex-col items-center">
              <span className="text-2xl font-bold text-violet-400">Medium</span>
              <span className="text-xs text-gray-600 dark:text-white/40 uppercase tracking-wider mt-1">Difficulty</span>
            </div>
            <div className="w-px h-10 bg-gray-100 dark:bg-white/10" />
            <div className="flex flex-col items-center">
              <span className="text-2xl font-bold text-cyan-400">~50</span>
              <span className="text-xs text-gray-600 dark:text-white/40 uppercase tracking-wider mt-1">Biosimilars</span>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center gap-4 text-gray-600 dark:text-white/30 text-xs">
            <span>Research · Ontology Extension</span>
            <span>·</span>
            <span>FDA Purple Book · DailyMed</span>
          </div>
        </motion.div>

      </motion.div>

    </div>
  );
}
