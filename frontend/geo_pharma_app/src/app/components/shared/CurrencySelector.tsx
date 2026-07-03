type Currency = "USD" | "CAD" | "MXN";

interface CurrencySelectorProps {
  value: Currency;
  onChange: (value: Currency) => void;
  className?: string;
}

export function CurrencySelector({ value, onChange, className }: CurrencySelectorProps) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as Currency)}
      className={`bg-gray-50 dark:bg-[#0a0a14] border border-gray-200 dark:border-gray-800 rounded-lg px-3 py-2 text-sm text-gray-700 dark:text-gray-300 focus:border-violet-500 focus:outline-none cursor-pointer ${className ?? ""}`}
    >
      <option value="USD">USD ($)</option>
      <option value="CAD">CAD (C$)</option>
      <option value="MXN">MXN (MX$)</option>
    </select>
  );
}
