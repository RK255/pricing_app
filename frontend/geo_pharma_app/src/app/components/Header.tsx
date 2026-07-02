import { useState } from "react";
import { useNavigate, useLocation } from "react-router";
import { HeaderDropdown } from "./HeaderDropdown";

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
      <header className="w-full flex items-center gap-3 px-8 py-4 border-b border-white/5"
        style={{ background: "#05050f" }}>
        <img
          src={geoLogo}
          alt="Geo"
          className="w-8 h-8 cursor-pointer hover:opacity-70 transition-opacity shrink-0"
          onClick={handleLogoClick}
        />
        <span
          className="text-white/30 text-sm font-light tracking-widest uppercase select-none cursor-pointer hover:text-white/50 transition-colors"
          onClick={handleLogoClick}
        >
          Pharma Space Explorer
        </span>
      </header>
      <HeaderDropdown open={dropdownOpen} onClose={closeDropdown} />
    </div>
  );
}
