/**
 * Shared navigation links — single source of truth.
 * Used by HeaderDropdown, SideDrawer, and LandingPage.
 */
export interface NavLink {
  label: string;
  path: string;
  icon: string;
}

export const NAV_LINKS: NavLink[] = [
  { label: "Home",             path: "/",                  icon: "🏠" },
  { label: "Drug Information", path: "/drug-info",         icon: "💊" },
  { label: "Top 300 Coverage", path: "/top-300-coverage",  icon: "📊" },
  { label: "Bounties",         path: "/bounties",          icon: "🏆" },
  { label: "Ontology",         path: "/ontology",         icon: "🧬" },
  // Downloads page offline — component retained, link removed from nav
  // { label: "Downloads",        path: "/downloads",        icon: "⬇️" },
  { label: "Admin",            path: "/admin",            icon: "🔧" },
];

export const EXTERNAL_LINK = {
  label: "Pharma Space Call",
  href: "https://curator.geobrowser.io/community/f4b2c309f04048e7afdd0172fa10a1d4/details?spaceId=19f11bc6f1a62ac434936af814d1f8b5&occurrenceStart=1783526400000",
  icon: "📞",
};
