import { motion } from "motion/react";
import { ArrowLeft, Pill, DollarSign, Package, Activity } from "lucide-react";
import { useNavigate } from "react-router";
import { Header } from "./Header";

interface DrugData {
  name: string;
  type: string;
  description: string;
  indications: string[];
  pricing: {
    nadac?: number;
    costplus?: number;
    canadian?: number;
  };
  ndcs: string[];
  manufacturer?: string;
}

const sampleDrug: DrugData = {
  name: "Atorvastatin Calcium",
  type: "SBD",
  description: "HMG-CoA reductase inhibitor used to lower cholesterol and prevent cardiovascular disease.",
  indications: ["Primary hyperlipidemia", "Prevention of cardiovascular events", "Homozygous familial hypercholesterolemia"],
  pricing: {
    nadac: 0.2345,
    costplus: 0.1890,
    canadian: 0.1560,
  },
  ndcs: ["0071-0155-23", "0071-0155-40", "0071-0156-23"],
  manufacturer: "Pfizer",
};

export function PharmaDetail() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#05050f] text-gray-100 relative overflow-hidden">
      {/* Ambient glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/3 w-[500px] h-[500px] bg-cyan-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 right-1/4 w-[400px] h-[400px] bg-violet-500/5 rounded-full blur-3xl" />
      </div>

      <Header />

      <div className="relative max-w-4xl mx-auto px-4 py-8">
        {/* Back button */}
        <motion.button
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          onClick={() => navigate("/")}
          className="mb-6 flex items-center gap-2 text-violet-400 hover:text-violet-300 transition-colors text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Explorer
        </motion.button>

        {/* Drug Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl p-6 mb-6 shadow-lg shadow-black/10 dark:shadow-black/20"
        >
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="bg-gradient-to-br from-cyan-500 to-blue-500 rounded-xl p-3">
                  <Pill className="w-6 h-6 text-gray-900 dark:text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{sampleDrug.name}</h1>
                  <span className="px-2 py-0.5 bg-cyan-500/20 text-cyan-300 text-xs rounded-full">
                    {sampleDrug.type}
                  </span>
                </div>
              </div>
              <p className="text-gray-600 dark:text-gray-400 mt-3 max-w-xl">{sampleDrug.description}</p>
            </div>
          </div>

          {sampleDrug.manufacturer && (
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-800 flex items-center gap-2 text-sm text-gray-500">
              <Package className="w-4 h-4" />
              Manufactured by <span className="text-gray-700 dark:text-gray-300">{sampleDrug.manufacturer}</span>
            </div>
          )}
        </motion.div>

        {/* Two column layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Pricing Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl p-6"
          >
            <div className="flex items-center gap-2 mb-4">
              <DollarSign className="w-5 h-5 text-violet-400" />
              <h2 className="font-bold text-gray-900 dark:text-white">Pricing Comparison</h2>
            </div>

            <div className="space-y-3">
              <PriceRow flag="🇺🇸" label="CMS NADAC" value={sampleDrug.pricing.nadac} color="text-emerald-400" />
              <PriceRow flag="🇺🇸" label="Cost Plus" value={sampleDrug.pricing.costplus} color="text-blue-400" />
              <PriceRow flag="🇨🇦" label="Canadian" value={sampleDrug.pricing.canadian} color="text-rose-400" />
            </div>

            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-800">
              <p className="text-xs text-gray-500">
                Prices shown per unit. Actual dispensing includes $5.00 fee.
              </p>
            </div>
          </motion.div>

          {/* Indications Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl p-6"
          >
            <div className="flex items-center gap-2 mb-4">
              <Activity className="w-5 h-5 text-pink-400" />
              <h2 className="font-bold text-gray-900 dark:text-white">Indications</h2>
            </div>

            <ul className="space-y-2">
              {sampleDrug.indications.map((ind, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-pink-500 mt-2 flex-shrink-0" />
                  {ind}
                </li>
              ))}
            </ul>
          </motion.div>
        </div>

        {/* NDCs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-6 bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl p-6"
        >
          <h2 className="font-bold text-gray-900 dark:text-white mb-4">NDC Codes</h2>
          <div className="flex flex-wrap gap-2">
            {sampleDrug.ndcs.map((ndc) => (
              <span
                key={ndc}
                className="px-3 py-1.5 bg-gray-800 text-gray-700 dark:text-gray-300 text-sm font-mono rounded-lg border border-gray-300 dark:border-gray-700"
              >
                {ndc}
              </span>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function PriceRow({ flag, label, value, color }: { flag: string; label: string; value?: number; color: string }) {
  return (
    <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-[#05050f] rounded-xl border border-gray-200 dark:border-gray-800">
      <div className="flex items-center gap-2">
        <span className="text-lg">{flag}</span>
        <span className="text-sm text-gray-600 dark:text-gray-400">{label}</span>
      </div>
      <span className={`font-mono font-bold ${color}`}>
        {value ? `$${value.toFixed(4)}` : "N/A"}
      </span>
    </div>
  );
}
