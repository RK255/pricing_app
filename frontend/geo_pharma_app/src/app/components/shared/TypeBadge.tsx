type ProductType = "SCD" | "SBD";

const typeStyles: Record<ProductType, string> = {
  // SCD (generic) = cyan
  SCD: "bg-cyan-50 dark:bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-300 dark:border-cyan-500/20",
  // SBD (brand) = amber
  SBD: "bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-500/20",
};

const typeLabels: Record<ProductType, string> = {
  SCD: "Generic",
  SBD: "Brand",
};

interface TypeBadgeProps {
  type: ProductType;
  size?: "sm" | "md" | "xs";
  showLabel?: boolean;
  className?: string;
}

export function TypeBadge({ type, size = "md", showLabel = false, className }: TypeBadgeProps) {
  const sizeClass = size === "xs" ? "text-[10px] px-1.5 py-0.5" : size === "sm" ? "text-xs px-2 py-0.5" : "text-xs px-2 py-0.5";
  return (
    <span
      className={`inline-flex items-center rounded border font-mono font-medium ${sizeClass} ${typeStyles[type]} ${className ?? ""}`}
    >
      {showLabel ? typeLabels[type] : type}
    </span>
  );
}
