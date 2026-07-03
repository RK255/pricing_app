import { motion } from "motion/react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { useNavigate } from "react-router";
import { ThemeToggle } from "./shared/ThemeToggle";

const amoxicillinImg = "https://pubchem.ncbi.nlm.nih.gov/image/imagefly.cgi?cid=33613&width=245&height=170";
const augmentinImg = "https://pubchem.ncbi.nlm.nih.gov/image/imagefly.cgi?cid=23695837&width=245&height=170";

export function BetaLactamStory() {
  const navigate = useNavigate();

  const panels = [
    {
      title: "Amoxicillin — β-lactam ring intact",
      description: "The beta-lactam ring is the key structure that makes penicillin-like antibiotics work.",
      image: amoxicillinImg,
      highlight: "cyan",
    },
    {
      title: "β-lactamase secreted — ring under attack",
      description: "Bacteria evolved to produce enzymes (β-lactamase) that specifically target and cleave this ring.",
      image: amoxicillinImg,
      showEnzymes: true,
    },
    {
      title: "Ring cleaved — amoxicillin inactive",
      description: "Once the ring is broken, the antibiotic can no longer function.",
      image: amoxicillinImg,
      highlight: "red",
      broken: true,
    },
    {
      title: "Augmentin — clavulanate added as decoy",
      description: "Augmentin combines amoxicillin with clavulanate, which has its own beta-lactam-like ring.",
      image: augmentinImg,
      highlight: "both",
    },
    {
      title: "β-lactamase targets clavulanate instead",
      description: "The enzyme preferentially attacks clavulanate, leaving amoxicillin protected.",
      image: augmentinImg,
      showEnzymes: true,
      highlight: "magenta",
    },
    {
      title: "Clavulanate sacrificed — amoxicillin survives",
      description: "Clavulanate is destroyed, but amoxicillin remains intact and can fight the infection.",
      image: augmentinImg,
      highlight: "cyan",
      clavulanateDestroyed: true,
    },
  ];

  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-gray-50 dark:bg-[#0a1628]">
      <ThemeToggle className="fixed top-4 right-4 z-50" />
      <div className="max-w-7xl w-full">
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={() => navigate("/")}
          className="mb-8 flex items-center gap-2 text-cyan-600 dark:text-cyan-400 hover:text-cyan-500 dark:hover:text-cyan-300 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Pillars
        </motion.button>

        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">The Beta-Lactam Story</h1>
          <p className="text-xl text-cyan-400">How Augmentin Overcomes Bacterial Resistance</p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {panels.map((panel, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="relative rounded-2xl overflow-hidden"
              style={{
                background: "#0d1f3c",
                border: "2px solid #1a4a6b",
              }}
            >
              {/* Panel number */}
              <div className="absolute top-4 left-4 w-10 h-10 rounded-full bg-cyan-400 text-gray-900 font-bold flex items-center justify-center z-10 text-lg">
                {index + 1}
              </div>

              {/* Image container */}
              <div className="relative flex items-center justify-center p-4 bg-gray-100 dark:bg-white/10">
                <img
                  src={panel.image}
                  alt={panel.title}
                  className="w-full h-auto"
                />

                {/* Enzyme visualization */}
                {panel.showEnzymes && (
                  <div className="absolute inset-0">
                    <motion.div
                      drag
                      dragMomentum={false}
                      dragElastic={0}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.3 + index * 0.1 }}
                      className="absolute top-1/4 right-1/4 cursor-move"
                      whileDrag={{ scale: 1.1, cursor: "grabbing" }}
                    >
                      <div className="relative pointer-events-auto">
                        <div className="w-12 h-8 rounded-full bg-purple-600 opacity-70 border-2 border-purple-400" />
                        <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-orange-500" />
                        <div className="absolute -bottom-1 -right-2 w-4 h-4 rounded-full bg-orange-500" />
                        <ArrowRight className="absolute -bottom-8 left-0 text-orange-400 w-6 h-6" />
                        <div className="absolute -top-6 left-0 text-xs text-cyan-400 whitespace-nowrap opacity-0 group-hover:opacity-100">
                          Drag me!
                        </div>
                      </div>
                    </motion.div>
                  </div>
                )}

                {/* Broken indicator */}
                {panel.broken && (
                  <motion.div
                    drag
                    dragMomentum={false}
                    dragElastic={0}
                    initial={{ scale: 0, rotate: -45 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ delay: 0.3 + index * 0.1 }}
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-move"
                    whileDrag={{ scale: 1.1, cursor: "grabbing" }}
                  >
                    <X className="w-20 h-20 text-red-500" strokeWidth={4} />
                  </motion.div>
                )}
              </div>

              {/* Content */}
              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">{panel.title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{panel.description}</p>
              </div>

              {/* Row transition arrow */}
              {index === 2 && (
                <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 z-20">
                  <div className="bg-red-500 rounded-full p-2">
                    <X className="w-6 h-6 text-gray-900 dark:text-white" />
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </div>

        {/* Legend */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="mt-16 flex justify-center gap-8"
        >
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-cyan-400 shadow-lg shadow-cyan-400/50" />
            <span className="text-sm text-gray-600 dark:text-gray-400">Amoxicillin β-lactam ring</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-pink-500 shadow-lg shadow-pink-500/50" />
            <span className="text-sm text-gray-600 dark:text-gray-400">Clavulanate ring</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-orange-500" />
            <span className="text-sm text-gray-600 dark:text-gray-400">β-lactamase enzyme</span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
