import { useNavigate } from "react-router";

const geoLogo = new URL("../../imports/geo_logo.svg", import.meta.url).href;

export function Header() {
  const navigate = useNavigate();

  return (
    <header className="w-full flex items-center gap-3 px-8 py-4 border-b border-white/5"
      style={{ background: "#05050f" }}>
      <img
        src={geoLogo}
        alt="Geo"
        className="w-8 h-8 cursor-pointer hover:opacity-70 transition-opacity shrink-0"
        onClick={() => navigate("/")}
      />
      <span className="text-white/30 text-sm font-light tracking-widest uppercase select-none">
        Pharma Space Explorer
      </span>
    </header>
  );
}
