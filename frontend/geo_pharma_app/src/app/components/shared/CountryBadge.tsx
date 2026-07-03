import type { ReactNode } from "react";

type Country = "US" | "CA" | "MX";

const countryStyles: Record<Country, string> = {
  US: "bg-cyan-50 dark:bg-cyan-500/10 border-cyan-300 dark:border-cyan-500/30 text-cyan-700 dark:text-cyan-400",
  CA: "bg-rose-50 dark:bg-rose-500/10 border-rose-300 dark:border-rose-500/30 text-rose-700 dark:text-rose-400",
  MX: "bg-amber-50 dark:bg-amber-500/10 border-amber-300 dark:border-amber-500/30 text-amber-700 dark:text-amber-400",
};

const countryFlags: Record<Country, string> = {
  US: "🇺🇸",
  CA: "🇨🇦",
  MX: "🇲🇽",
};

interface CountryBadgeProps {
  country: Country;
  children?: ReactNode;
  size?: "sm" | "md";
  showFlag?: boolean;
  className?: string;
}

export function CountryBadge({ country, children, size = "md", showFlag = true, className }: CountryBadgeProps) {
  const sizeClass = size === "sm" ? "text-[10px] px-1.5 py-0.5" : "text-xs px-2 py-0.5";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border font-medium ${sizeClass} ${countryStyles[country]} ${className ?? ""}`}
    >
      {showFlag && <span>{countryFlags[country]}</span>}
      {children}
    </span>
  );
}
