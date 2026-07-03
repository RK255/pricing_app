import { useState } from "react";
import { useNavigate, useLocation } from "react-router";
import { HeaderDropdown } from "./HeaderDropdown";
import { ThemeToggle } from "./shared/ThemeToggle";

const geoLogo = new URL("../../imports/geo_logo.svg", import.meta.url).href;

export function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // Click the logo: first click opens dropdown, second click (while open) goes home
  const handleLogoClick = () => {
    if (dropdownOpen) {
      setDropdownOpen(false);
      navigate("/");
    } else {
      setDropdownOpen(true);
    }
  };

  const closeDropdown = () => setDropdownOpen(false);

  return (
    <div className="relative">
      <header className="w-full flex items-center gap-3 px-8 py-4 border-b border-gray-200 dark:border-white/5 bg-white dark:bg-[#05050f]">
        <img
          src={geoLogo}
          alt="Geo"
          className="w-8 h-8 cursor-pointer hover:opacity-70 transition-opacity shrink-0"
          onClick={handleLogoClick}
        />
        <span
          className="text-gray-500 dark:text-white/30 text-sm font-light tracking-widest uppercase select-none cursor-pointer hover:text-gray-700 dark:hover:text-white/50 transition-colors"
          onClick={handleLogoClick}
        >
          Pharma Space Explorer
        </span>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </header>
      <HeaderDropdown open={dropdownOpen} onClose={closeDropdown} />
    </div>
  );
}
