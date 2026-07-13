import { motion } from "motion/react";
import { useNavigate } from "react-router";
import { Activity, ArrowLeft } from "lucide-react";
import { ThemeToggle } from "./shared/ThemeToggle";

const geoLogo = new URL("../../imports/geo_logo.svg", import.meta.url).href;

export function PathogenBountyPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#05050f] text-gray-900 dark:text-white flex flex-col items-center px-8 pt-20 pb-10 relative overflow-hidden">
      {/* Back button */}
      <button
        onClick={() => navigate("/bounties", { state: { expandedBountyId: 7 } })}
        className="fixed top-5 left-5 z-50 flex items-center gap-2 text-violet-400 hover:text-violet-300 transition-colors text-sm bg-white dark:bg-white/5 hover:bg-gray-100 dark:bg-white/10 border border-gray-200 dark:border-white/10 rounded-lg px-3 py-2"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Bounties
      </button>

      {/* Theme toggle (upper-right) */}
      <div className="fixed top-5 right-5 z-50">
        <ThemeToggle />
      </div>

      {/* Ambient glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2
          w-[900px] h-[600px] bg-violet-500/5 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2
          w-[400px] h-[300px] bg-cyan-500/5 rounded-full blur-2xl" />
      </div>

      {/* Main content */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative max-w-3xl w-full flex flex-col gap-6"
      >
        {/* Logo */}
        <motion.img
          src={geoLogo}
          alt="Geo"
          className="w-14 h-14 opacity-80 mx-auto"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 0.8, scale: 1 }}
          transition={{ duration: 0.5 }}
        />

        {/* Label */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-xs font-mono uppercase tracking-[0.3em] text-cyan-400/80 text-center"
        >
          Pharma Space · Bounty
        </motion.div>

        {/* Title with Activity icon */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.5 }}
          className="flex items-center justify-center gap-3"
        >
          <div className="bg-gradient-to-br from-violet-500 to-pink-500 rounded-xl p-3 shadow-lg shadow-violet-500/10">
            <Activity className="w-7 h-7 text-gray-900 dark:text-white" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight leading-tight text-center">
            Pathogen Coverage Mapping
          </h1>
        </motion.div>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="text-gray-600 dark:text-white/50 text-lg text-center max-w-xl mx-auto leading-relaxed"
        >
          Bridge the Pharma Ingredients to the microbial world by creating
          Pathogen entities and linking them to antibiotics via a Treats
          relational property. Map 5 antibiotics to the bugs they treat, with
          resistant variants as separate entities.
        </motion.p>

        {/* Content sections */}
        <div className="space-y-4 mt-4">
          {/* DESCRIPTION */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.5 }}
            className="bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-lg shadow-black/10 dark:shadow-black/20"
          >
            <div className="border-l-2 border-violet-500/30 pl-4">
              <h4 className="text-xs font-semibold text-violet-400 uppercase tracking-wider mb-3">Description</h4>
              <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                Create Pathogen entities and link them to Ingredients via a Treats relational property. Map 5 antibiotics to the bugs they treat, with resistant variants as separate entities.
              </p>
            </div>
          </motion.div>

          {/* WHY IT MATTERS */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.5 }}
            className="bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-lg shadow-black/10 dark:shadow-black/20"
          >
            <div className="border-l-2 border-violet-500/30 pl-4">
              <h4 className="text-xs font-semibold text-violet-400 uppercase tracking-wider mb-3">Why It Matters</h4>
              <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                The Pharma space has 16,000+ drug products but no microbiological context. Users can see amoxicillin exists but cannot query which bacteria it kills. This bounty bridges Ingredients to the microbial world.
              </p>
            </div>
          </motion.div>

          {/* WHAT TO DO */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.5 }}
            className="bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-lg shadow-black/10 dark:shadow-black/20"
          >
            <div className="border-l-2 border-violet-500/30 pl-4">
              <h4 className="text-xs font-semibold text-violet-400 uppercase tracking-wider mb-3">What To Do</h4>
              <ul className="space-y-2">
                {[
                  "Create Pathogen entity type with 4 properties: Name, Alias, Resistance Mechanism, WHO BPPL Priority",
                  "Add Treats relational property on Ingredients pointing to Pathogen entities",
                  "Map 5 oral antibiotics to their pathogen coverage per FDA package insert labels",
                  "Create all 14 WHO BPPL 2024 priority pathogens as standalone entities using full formal clinical names from NCBI Taxonomy",
                  "Add Description to each Pathogen entity sourced from authoritative reference (CDC, WHO, NCBI) with URL cited",
                  "Document ontology expansion in Pharma and produce one-page guide",
                ].map((step, idx) => (
                  <li key={idx} className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed flex items-start gap-2">
                    <span className="text-violet-400 mt-0.5 flex-shrink-0">▸</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>

          {/* DELIVERABLES */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 0.5 }}
            className="bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 shadow-lg shadow-black/10 dark:shadow-black/20"
          >
            <div className="border-l-2 border-violet-500/30 pl-4">
              <h4 className="text-xs font-semibold text-violet-400 uppercase tracking-wider mb-3">Deliverables</h4>
              <ul className="space-y-2">
                {[
                  "Pathogen entities (all 14 WHO BPPL 2024 priority pathogens + base species)",
                  "5 Ingredients with Treats relationships to covered Pathogens",
                  "Source attribution on each Treats edge citing DailyMed set ID",
                  "Description sourcing methodology documented",
                  "Contributor guide",
                ].map((item, idx) => (
                  <li key={idx} className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed flex items-start gap-2">
                    <span className="text-violet-400 mt-0.5 flex-shrink-0">▸</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        </div>

        {/* Ontology traversal visualization */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.85, duration: 0.5 }}
          className="flex items-center gap-2 mt-2 flex-wrap justify-center"
        >
          {[
            { code: "IN", label: "Ingredient", color: "cyan", active: true },
            { code: "Treats", label: "Relational Property", color: "violet", active: true },
            { code: "Pathogen", label: "Pathogen", color: "pink", active: true },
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
              {i < 2 && (
                <span className={`text-lg ${node.active ? "text-gray-600 dark:text-white/20" : "text-gray-600 dark:text-white/10"}`}>
                  →
                </span>
              )}
            </div>
          ))}
        </motion.div>

        {/* Pathogen properties */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9, duration: 0.5 }}
          className="px-6 py-4 rounded-xl bg-gray-50 dark:bg-white/[0.03] border border-gray-200 dark:border-white/5 max-w-lg w-full"
        >
          <div className="text-xs text-gray-600 dark:text-white/30 uppercase tracking-wider mb-3">Pathogen Properties</div>
          <ul className="space-y-1.5 text-sm text-gray-600 dark:text-white/70">
            <li><span className="text-violet-400 font-mono">Name</span> — Full formal clinical term (NCBI Taxonomy)</li>
            <li><span className="text-violet-400 font-mono">Alias</span> — Abbreviation via Geo's existing Alias property (MRSA, VRE, CRE, S. pneumoniae, etc.)</li>
            <li><span className="text-violet-400 font-mono">Resistance Mechanism</span> — From CARD, or '—' for base species</li>
            <li><span className="text-violet-400 font-mono">WHO BPPL Priority</span> — Enum: Critical, High, Medium, — (WHO BPPL 2024)</li>
          </ul>
        </motion.div>

        {/* Source references */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.92, duration: 0.5 }}
          className="px-6 py-4 rounded-xl bg-gray-50 dark:bg-white/[0.03] border border-gray-200 dark:border-white/5 max-w-lg w-full"
        >
          <div className="text-xs text-gray-600 dark:text-white/30 uppercase tracking-wider mb-3">Source References</div>
          <ol className="space-y-1.5 text-sm text-gray-600 dark:text-white/70 list-decimal list-inside">
            <li>NCBI Taxonomy — canonical pathogen names</li>
            <li>WHO BPPL 2024 — priority classification</li>
            <li>CARD — resistance mechanisms</li>
          </ol>
          <p className="text-xs text-gray-500 dark:text-white/40 mt-3">
            The contributor researches drug-to-pathogen coverage from DailyMed package inserts and cites their sources. We define the structure — they do the mapping.
          </p>
        </motion.div>

        {/* Example query */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.95, duration: 0.5 }}
          className="px-6 py-4 rounded-xl bg-gray-50 dark:bg-white/[0.03] border border-gray-200 dark:border-white/5 max-w-lg w-full"
        >
          <div className="text-xs text-gray-600 dark:text-white/30 uppercase tracking-wider mb-2">Enables queries like</div>
          <div className="text-gray-600 dark:text-white/70 text-sm font-mono">
            "What bugs does amoxicillin cover?" · "Which antibiotics treat MRSA?"
          </div>
        </motion.div>

        {/* Stats row */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.0, duration: 0.5 }}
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
              <span className="text-2xl font-bold text-cyan-400">5</span>
              <span className="text-xs text-gray-600 dark:text-white/40 uppercase tracking-wider mt-1">Ingredients</span>
            </div>
            <div className="w-px h-10 bg-gray-100 dark:bg-white/10" />
            <div className="flex flex-col items-center">
              <span className="text-2xl font-bold text-pink-400">15+</span>
              <span className="text-xs text-gray-600 dark:text-white/40 uppercase tracking-wider mt-1">Pathogen Entities</span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-gray-600 dark:text-white/30 text-xs">
            <span>Ontology Expansion · Microbiology</span>
            <span>·</span>
            <span>5 Antibiotics · Coverage Mapped by Contributor</span>
          </div>
        </motion.div>

        {/* Claim button */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9, duration: 0.5 }}
          className="mt-2"
        >
          <a
            href="https://curator.geobrowser.io/bounty/19f11bc6f1a62ac434936af814d1f8b5/7fce355f7c0d4a8589f135bc150c7f90"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 bg-gradient-to-r from-violet-500 to-pink-500 hover:from-violet-400 hover:to-pink-400 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
          >
            Claim This Bounty
          </a>
        </motion.div>
      </motion.div>
    </div>
  );
}
