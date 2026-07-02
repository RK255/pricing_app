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
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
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
            className="fixed top-0 left-0 h-full w-60 z-50 flex flex-col pt-8 px-6 bg-[#0c0c1e] backdrop-blur-sm border-r border-white/5"
          >
            {/* Close button */}
            <button
              onClick={onClose}
              aria-label="Close menu"
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/10 text-white/50 hover:text-white/80 transition-colors"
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
                className="text-left text-white/45 hover:text-white transition-colors py-4 text-sm font-medium hover:bg-pink-500/5"
                style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}
              >
                {label}
              </button>
            ))}
            <a
              href={EXTERNAL_LINK.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-left text-white/45 hover:text-white transition-colors py-4 text-sm font-medium hover:bg-pink-500/5"
              style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}
            >
              {EXTERNAL_LINK.label}
            </a>
          </motion.nav>
        </>
      )}
    </AnimatePresence>
  );
}
