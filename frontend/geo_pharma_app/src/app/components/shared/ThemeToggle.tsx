import { Sun, Moon } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

/**
 * Theme toggle button — switches between light and dark themes.
 *
 * Shows a Sun icon when in dark mode (click → switch to light),
 * and a Moon icon when in light mode (click → switch to dark).
 *
 * Styled to match the existing UI: small, clean, rounded-lg,
 * subtle border, works in both light and dark modes via dark: variants.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
      className={`flex items-center justify-center w-9 h-9 rounded-lg
        border border-gray-200 dark:border-gray-800
        bg-white dark:bg-white/5
        text-gray-600 dark:text-white/60
        hover:text-gray-900 dark:hover:text-white
        hover:border-gray-300 dark:hover:border-gray-700
        shadow-sm transition-all duration-200
        ${className ?? ""}`}
    >
      {theme === "dark" ? (
        <Sun className="w-4 h-4" />
      ) : (
        <Moon className="w-4 h-4" />
      )}
    </button>
  );
}
