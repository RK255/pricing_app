import { useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import { NAV_LINKS, EXTERNAL_LINK } from "./shared/navLinks";

interface HeaderDropdownProps {
  open: boolean;
  onClose: () => void;
}

export function HeaderDropdown({ open, onClose }: HeaderDropdownProps) {
  const navigate = useNavigate();
  const panelRef = useRef<HTMLDivElement>(null);

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  // Close on click outside
  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    // Use setTimeout to avoid the same click that opened the panel from closing it
    const timer = setTimeout(() => {
      document.addEventListener("mousedown", handleClickOutside);
    }, 0);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open, onClose]);

  const handleNavClick = (path: string) => {
    navigate(path);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          key="header-dropdown"
          initial={{ opacity: 0, y: -8, height: 0 }}
          animate={{ opacity: 1, y: 0, height: "auto" }}
          exit={{ opacity: 0, y: -8, height: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="absolute left-8 top-full z-50 overflow-hidden"
          style={{
            background: "rgba(8, 8, 20, 0.96)",
            backdropFilter: "blur(12px)",
            border: "1px solid rgba(236, 72, 153, 0.15)",
            borderRadius: "0 0 12px 12px",
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.6), 0 0 20px rgba(236, 72, 153, 0.08)",
            minWidth: 220,
          }}
        >
          <nav className="flex flex-col py-2">
            {NAV_LINKS.map(({ label, path, icon }) => (
              <button
                key={path}
                onClick={() => handleNavClick(path)}
                className="group flex items-center gap-3 px-5 py-3 text-left text-sm font-medium text-white/45 hover:text-white transition-all duration-200 hover:bg-pink-500/5"
                style={{ borderBottom: "1px solid rgba(255,255,255,0.03)" }}
              >
                <span className="text-base opacity-60 group-hover:opacity-100 transition-opacity">{icon}</span>
                <span className="group-hover:translate-x-0.5 transition-transform duration-200">{label}</span>
                <span
                  className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                  style={{ color: "rgb(236, 72, 153)" }}
                >
                  →
                </span>
              </button>
            ))}
            <a
              href={EXTERNAL_LINK.href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onClose}
              className="group flex items-center gap-3 px-5 py-3 text-left text-sm font-medium text-white/45 hover:text-white transition-all duration-200 hover:bg-pink-500/5"
            >
              <span className="text-base opacity-60 group-hover:opacity-100 transition-opacity">{EXTERNAL_LINK.icon}</span>
              <span className="group-hover:translate-x-0.5 transition-transform duration-200">{EXTERNAL_LINK.label}</span>
              <span
                className="ml-auto opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                style={{ color: "rgb(236, 72, 153)" }}
              >
                ↗
              </span>
            </a>
          </nav>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
