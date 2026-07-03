import { motion } from "motion/react";
import { useNavigate } from "react-router";
import { useState } from "react";
import { ATCExplorer } from "./ATCExplorer";
import { ThemeToggle } from "./shared/ThemeToggle";

const geoLogo = new URL("../../imports/geo_logo.svg", import.meta.url).href;

export function ATCBountySlide() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<"overview" | "ontology">("overview");

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#05050f] text-gray-900 dark:text-white relative overflow-hidden">
      <button
        onClick={() => navigate("/bounties", { state: { expandedBountyId: 2 } })}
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

      {/* Header section */}
      <div className="relative flex flex-col items-center px-8 pt-20 pb-6 gap-4 text-center">
        <motion.img
          src={geoLogo}
          alt="Geo"
          className="w-14 h-14 opacity-80"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 0.8, scale: 1 }}
          transition={{ duration: 0.5 }}
        />

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-xs font-mono uppercase tracking-[0.3em] text-cyan-400/80"
        >
          Pharma Space · Bounty
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="text-5xl font-bold tracking-tight leading-tight"
        >
          ATC Classification Mapping
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-gray-600 dark:text-white/50 text-lg max-w-xl leading-relaxed"
        >
          Map WHO ATC classification codes to existing Pharma ingredients to enable
          hierarchical drug class queries and cross-walks to international datasets.
        </motion.p>

        {/* Tab buttons */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="flex gap-2 mt-4"
        >
          <button
            onClick={() => setActiveTab("overview")}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "overview"
                ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                : "bg-white dark:bg-white/[0.03] text-gray-600 dark:text-white/40 border border-gray-200 dark:border-white/5 hover:text-gray-600 dark:text-white/60"
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab("ontology")}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "ontology"
                ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                : "bg-white dark:bg-white/[0.03] text-gray-600 dark:text-white/40 border border-gray-200 dark:border-white/5 hover:text-gray-600 dark:text-white/60"
            }`}
          >
            Example Ontology
          </button>
        </motion.div>
      </div>

      {/* Tab content */}
      {activeTab === "overview" ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="relative max-w-3xl w-full mx-auto flex flex-col items-center text-center gap-4 px-8 pb-10"
        >
          {/* ATC chain visualization */}
          <div className="flex items-center gap-2 mt-2 flex-wrap justify-center">
            {[
              { code: "L1", label: "Anatomical", color: "cyan", active: true },
              { code: "L2", label: "Therapeutic", color: "violet", active: true },
              { code: "L3", label: "Pharmacological", color: "pink", active: true },
              { code: "L4", label: "Chemical", color: "amber", active: true },
              { code: "L5", label: "Substance", color: "white", active: false },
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
                {i < 4 && (
                  <span className={`text-lg ${node.active ? "text-gray-600 dark:text-white/20" : "text-gray-600 dark:text-white/10"}`}>
                    →
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Example query */}
          <div className="px-6 py-4 rounded-xl bg-white dark:bg-white/[0.03] border border-gray-200 dark:border-white/5 max-w-lg">
            <div className="text-xs text-gray-600 dark:text-white/30 uppercase tracking-wider mb-2">Enables queries like</div>
            <div className="text-gray-600 dark:text-white/70 text-sm font-mono">
              "Show all ACE inhibitors" · "All cardiovascular drugs"
            </div>
          </div>

          {/* Stats row */}
          <div className="flex flex-col items-center gap-3 mt-2">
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
                <span className="text-2xl font-bold text-cyan-400">10</span>
                <span className="text-xs text-gray-600 dark:text-white/40 uppercase tracking-wider mt-1">Ingredients</span>
              </div>
            </div>

            <div className="flex items-center gap-4 text-gray-600 dark:text-white/30 text-xs">
              <span>Research · Data Mapping</span>
              <span>·</span>
              <span>WHO ATC/DDD Index 2026</span>
            </div>
          </div>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="relative pb-10"
        >
          <ATCExplorer />
        </motion.div>
      )}

    </div>
  );
}
