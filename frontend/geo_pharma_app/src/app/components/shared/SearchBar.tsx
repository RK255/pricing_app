import type { ChangeEvent, KeyboardEvent } from "react";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  onClear?: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
  autoFocus?: boolean;
  inputRef?: React.Ref<HTMLInputElement>;
  className?: string;
}

export function SearchBar({
  value,
  onChange,
  placeholder,
  onClear,
  onFocus,
  onBlur,
  onKeyDown,
  autoFocus,
  inputRef,
  className,
}: SearchBarProps) {
  return (
    <div
      className={`flex items-center gap-3 px-5 py-4 rounded-2xl border transition-all
        bg-white dark:bg-white/[0.03] border-pink-500/30 shadow-[0_0_15px_rgba(236,72,153,0.25)] ${className ?? ""}`}
    >
      <svg className="w-5 h-5 text-gray-600 dark:text-white/25 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
      </svg>
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
        onFocus={onFocus}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        autoFocus={autoFocus}
        className="flex-1 bg-transparent text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-white/25 outline-none text-base"
      />
      {value && onClear && (
        <button
          onClick={onClear}
          className="text-gray-600 dark:text-white/25 hover:text-gray-900 dark:hover:text-white/60 transition-colors text-sm leading-none"
        >
          ✕
        </button>
      )}
    </div>
  );
}
