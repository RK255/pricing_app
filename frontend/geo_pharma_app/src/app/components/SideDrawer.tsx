import { useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import { NAV_LINKS, EXTERNAL_LINK } from "./shared/navLinks";

const geoLogo = new URL("../../imports/geo_logo.svg", import.meta.url).href;

interface SideDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function SideDrawer({ open, onClose }: SideDrawerProps) {
  const navigate = useNavigate();
  const drawerRef = useRef<HTMLElement>(null);

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop — click outside to close */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-gray-300/50 dark:bg-black/50 backdrop-blur-sm"
            onClick={onClose}
          />
          {/* Drawer panel */}
          <motion.nav
            key="drawer"
            ref={drawerRef}
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            className="fixed top-0 left-0 h-full w-60 z-50 flex flex-col pt-8 px-6 pb-6 bg-gray-100 dark:bg-[#0c0c1e] backdrop-blur-sm border-r border-gray-200 dark:border-white/5"
          >
            {/* Close button */}
            <button
              onClick={onClose}
              aria-label="Close menu"
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-white/10 text-gray-600 dark:text-white/50 hover:text-gray-900 dark:hover:text-white/80 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <img src={geoLogo} alt="Geo" className="w-9 h-9 opacity-80 mb-10" />
            {NAV_LINKS.filter(({ path }) => path !== "/atc-explorer" && path !== "/").map(({ label, path }) => (
              <button
                key={path}
                onClick={() => { navigate(path); onClose(); }}
                className="text-left text-gray-600 dark:text-white/45 hover:text-gray-900 dark:hover:text-white transition-colors py-4 text-sm font-medium hover:bg-pink-500/5 border-b border-gray-100 dark:border-white/[0.04]"
              >
                {label}
              </button>
            ))}
            <a
              href={EXTERNAL_LINK.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-left text-gray-600 dark:text-white/45 hover:text-gray-900 dark:hover:text-white transition-colors py-4 text-sm font-medium hover:bg-pink-500/5 border-b border-gray-100 dark:border-white/[0.04]"
            >
              {EXTERNAL_LINK.label}
            </a>
            {/* Footer Resume link — pinned to bottom, subtle magenta text glow */}
            <button
              onClick={() => { navigate("/resume"); onClose(); }}
              className="mt-auto mb-2 text-left text-gray-600 dark:text-white/45 hover:text-gray-900 dark:hover:text-white transition-colors py-4 text-sm font-medium hover:bg-pink-500/5 border-t border-gray-200/60 dark:border-white/[0.04] [text-shadow:0_0_8px_rgba(236,72,153,0.35)]"
            >
              Built by:{" "}
              <span className="text-pink-500 dark:text-pink-400 [text-shadow:0_0_8px_rgba(236,72,153,0.35)]">
                @kgrph25509
              </span>
            </button>
          </motion.nav>
        </>
      )}
    </AnimatePresence>
  );
}
