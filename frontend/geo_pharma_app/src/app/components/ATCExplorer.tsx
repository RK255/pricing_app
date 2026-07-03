import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";

// ── Types ──────────────────────────────────────────────────────────────
interface ATCNode {
  code: string;
  name: string;
  level: 1 | 2 | 3 | 4;
  children?: ATCNode[];
  ingredients?: string[];
}

// ── Demo Data ───────────────────────────────────────────────────────────
const ATC_TREE: ATCNode[] = [
  {
    code: "J",
    name: "Antiinfectives for Systemic Use",
    level: 1,
    children: [
      {
        code: "J01",
        name: "Antibacterials for Systemic Use",
        level: 2,
        children: [
          {
            code: "J01D",
            name: "Other Beta-Lactam Antibacterials",
            level: 3,
            children: [
              { code: "J01DB", name: "First-generation cephalosporins", level: 4, ingredients: ["Cefazolin"] },
              { code: "J01DC", name: "Second-generation cephalosporins", level: 4, ingredients: ["Cefuroxime"] },
              { code: "J01DE", name: "Third-generation cephalosporins", level: 4, ingredients: ["Cefepime"] },
            ],
          },
          {
            code: "J01CA",
            name: "Penicillins with extended spectrum",
            level: 3,
            children: [
              { code: "J01CA04", name: "Amoxicillin", level: 4, ingredients: ["Amoxicillin"] },
              { code: "J01CA01", name: "Ampicillin", level: 4, ingredients: ["Ampicillin"] },
              { code: "J01CA12", name: "Piperacillin", level: 4, ingredients: ["Piperacillin"] },
            ],
          },
        ],
      },
    ],
  },
  {
    code: "C",
    name: "Cardiovascular System",
    level: 1,
    children: [
      {
        code: "C09",
        name: "Agents acting on the renin-angiotensin system",
        level: 2,
        children: [
          {
            code: "C09A",
            name: "ACE inhibitors, plain",
            level: 3,
            children: [
              { code: "C09AA", name: "ACE inhibitors, plain", level: 4, ingredients: ["Lisinopril", "Enalapril", "Ramipril"] },
            ],
          },
        ],
      },
      {
        code: "C10",
        name: "Lipid modifying agents",
        level: 2,
        children: [
          {
            code: "C10A",
            name: "Lipid modifying agents, plain",
            level: 3,
            children: [
              { code: "C10AA", name: "HMG CoA reductase inhibitors (Statins)", level: 4, ingredients: ["Atorvastatin", "Simvastatin", "Rosuvastatin"] },
            ],
          },
        ],
      },
      {
        code: "C07",
        name: "Beta blocking agents",
        level: 2,
        children: [
          {
            code: "C07A",
            name: "Beta blocking agents",
            level: 3,
            children: [
              { code: "C07AB", name: "Beta blocking agents, selective", level: 4, ingredients: ["Metoprolol", "Atenolol"] },
            ],
          },
        ],
      },
    ],
  },
];

// ── Helpers ─────────────────────────────────────────────────────────────
function collectIngredients(node: ATCNode): string[] {
  if (node.ingredients) return node.ingredients;
  if (!node.children) return [];
  return node.children.flatMap(collectIngredients);
}

function countIngredients(node: ATCNode): number {
  return collectIngredients(node).length;
}

// ── Component ───────────────────────────────────────────────────────────
export function ATCExplorer() {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<ATCNode | null>(null);

  const toggle = (code: string) => {
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const handleSelect = (node: ATCNode) => {
    setSelected(node);
    if (node.level < 4) toggle(node.code);
  };

  const activeIngredients = selected ? collectIngredients(selected) : [];

  const levelColors: Record<number, string> = {
    1: "text-cyan-400",
    2: "text-violet-400",
    3: "text-pink-400",
    4: "text-amber-400",
  };

  const levelBg: Record<number, string> = {
    1: "bg-cyan-500/10 border-cyan-500/20",
    2: "bg-violet-500/10 border-violet-500/20",
    3: "bg-pink-500/10 border-pink-500/20",
    4: "bg-amber-500/10 border-amber-500/20",
  };

  const renderNode = (node: ATCNode, depth: number): JSX.Element => {
    const isExpanded = expanded.has(node.code);
    const isSelected = selected?.code === node.code;
    const count = countIngredients(node);
    const hasChildren = node.children && node.children.length > 0;

    return (
      <div key={node.code} style={{ marginLeft: depth * 20 }}>
        <button
          onClick={() => handleSelect(node)}
          className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border transition-all text-left
            ${isSelected ? levelBg[node.level] : "bg-white/[0.02] border-gray-200 dark:border-white/5 hover:bg-white/[0.05]"}`}
        >
          {hasChildren ? (
            <motion.span
              animate={{ rotate: isExpanded ? 90 : 0 }}
              transition={{ duration: 0.15 }}
              className="text-gray-600 dark:text-white/30 text-xs shrink-0 w-4"
            >
              ▶
            </motion.span>
          ) : (
            <span className="w-4 shrink-0" />
          )}
          <span className={`text-xs font-mono px-1.5 py-0.5 rounded border shrink-0 ${levelBg[node.level]} ${levelColors[node.level]}`}>
            L{node.level}
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="text-gray-600 dark:text-white/90 text-sm font-medium font-mono">{node.code}</span>
              <span className="text-gray-600 dark:text-white/50 text-xs truncate">{node.name}</span>
            </div>
          </div>
          <span className="text-gray-600 dark:text-white/30 text-xs shrink-0 font-mono">
            {count} {count === 1 ? "drug" : "drugs"}
          </span>
        </button>
        <AnimatePresence>
          {isExpanded && hasChildren && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden mt-1 space-y-1"
            >
              {node.children!.map(child => renderNode(child, depth + 1))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#05050f] text-gray-900 dark:text-white">
      <div className="border-b border-gray-200 dark:border-white/5 px-8 py-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-3 mb-2">
            <span className="text-xs font-mono px-2 py-1 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/20">
              DEMO
            </span>
            <h1 className="text-2xl font-bold tracking-tight">ATC Classification Explorer</h1>
          </div>
          <p className="text-gray-600 dark:text-white/40 text-sm">
            WHO ATC hierarchy drill-down — L1 (anatomical) → L4 (chemical substance).
            Click any node to filter ingredients. Demonstrates the value of mapping
            ATC codes to existing Pharma ingredients.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-8 py-8 flex gap-8">
        <div className="w-1/2 space-y-2">
          <div className="text-xs text-gray-600 dark:text-white/30 uppercase tracking-wider mb-4">
            ATC Hierarchy
          </div>
          {ATC_TREE.map(node => renderNode(node, 0))}
        </div>

        <div className="w-1/2">
          <div className="text-xs text-gray-600 dark:text-white/30 uppercase tracking-wider mb-4">
            {selected ? (
              <span>
                Ingredients in <span className="text-gray-600 dark:text-white/60 font-mono">{selected.code}</span> —{" "}
                <span className="text-gray-600 dark:text-white/60">{selected.name}</span>
              </span>
            ) : (
              "Select an ATC node to see ingredients"
            )}
          </div>

          <AnimatePresence mode="wait">
            {selected ? (
              <motion.div
                key={selected.code}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="space-y-2"
              >
                {activeIngredients.length === 0 ? (
                  <div className="text-gray-600 dark:text-white/30 text-sm py-8 text-center">
                    No ingredients mapped to this node
                  </div>
                ) : (
                  activeIngredients.map((name, i) => (
                    <motion.div
                      key={name}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="flex items-center gap-3 px-4 py-3 rounded-lg bg-white dark:bg-white/[0.03] border border-gray-200 dark:border-white/5 hover:bg-white/[0.06] transition-colors"
                    >
                      <span className="text-xs font-mono px-1.5 py-0.5 rounded border bg-cyan-500/15 text-cyan-300 border-cyan-500/20 shrink-0">
                        IN
                      </span>
                      <span className="text-gray-600 dark:text-white/90 text-sm font-medium capitalize flex-1">
                        {name}
                      </span>
                      <span className="text-gray-600 dark:text-white/20 text-xs">
                        → View in Geo
                      </span>
                    </motion.div>
                  ))
                )}
              </motion.div>
            ) : (
              <div className="text-gray-600 dark:text-white/30 text-sm py-8 text-center">
                Click any ATC node on the left to see filtered ingredients
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
