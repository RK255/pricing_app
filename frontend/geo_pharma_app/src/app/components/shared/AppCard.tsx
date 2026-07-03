import type { ReactNode } from "react";

type Variant = "default" | "compact" | "mini";

const variantPadding: Record<Variant, string> = {
  default: "p-6",
  compact: "p-4",
  mini: "p-3",
};

interface AppCardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  variant?: Variant;
}

export function AppCard({ children, className, hover = false, variant = "default" }: AppCardProps) {
  return (
    <div
      className={`bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-2xl ${variantPadding[variant]} ${
        hover
          ? "transition-all hover:border-violet-500/30 hover:shadow-lg hover:shadow-violet-500/5"
          : ""
      } ${className ?? ""}`}
    >
      {children}
    </div>
  );
}
