import { ArrowLeft } from "lucide-react";

interface BackButtonProps {
  to?: string;
  onClick?: () => void;
  label: string;
  className?: string;
}

export function BackButton({ to, onClick, label, className }: BackButtonProps) {
  // If `to` is provided, render a link-style button that navigates.
  // If `onClick` is provided, use that directly.
  // We use onClick for both patterns since react-router's useNavigate
  // is needed for programmatic navigation — callers should pass onClick
  // when they have a navigate function, or `to` when they want a simple
  // back navigation (but we still need onClick from parent for routing).
  return (
    <button
      onClick={onClick}
      className={`mb-6 flex items-center gap-2 text-violet-600 dark:text-violet-400 hover:text-violet-500 dark:hover:text-violet-300 transition-colors text-sm ${className ?? ""}`}
    >
      <ArrowLeft className="w-4 h-4" />
      {label}
    </button>
  );
}
