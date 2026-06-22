import { BrowserRouter, Routes, Route } from "react-router";
import { LandingPage }     from "./components/LandingPage";
import MarketCrossSection  from "./components/MarketCrossSection";
import { PharmaDetail }    from "./components/PharmaDetail";
import { BountyCards }     from "./components/BountyCards";
import { BetaLactamStory } from "./components/BetaLactamStory";
import { OntologyView }    from "./components/OntologyView";
import { ATCExplorer }     from "./components/ATCExplorer";
import { ATCBountySlide }  from "./components/ATCBountySlide";
import { FDAIndicationsBountySlide } from "./components/FDAIndicationsBountySlide";
import DrugInformationPage from './components/DrugInformationPage';

export default function App() {
  return (
    <BrowserRouter>
      <div className="size-full">
        <Routes>
          <Route path="/"            element={<LandingPage />} />
          <Route path="/explorer"    element={<MarketCrossSection />} />
          <Route path="/drug-info" element={<DrugInformationPage />} />
          <Route path="/pharma-detail" element={<PharmaDetail />} />
          <Route path="/bounties"    element={<BountyCards />} />
          <Route path="/beta-lactam" element={<BetaLactamStory />} />
          <Route path="/ontology"    element={<OntologyView />} />
          <Route path="/atc-explorer" element={<ATCExplorer />} />
          <Route path="/atc-bounty" element={<ATCBountySlide />} />
          <Route path="/fda-indications-bounty" element={<FDAIndicationsBountySlide />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
