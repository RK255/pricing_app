import { BrowserRouter, Routes, Route } from "react-router";
import { LandingPage }     from "./components/LandingPage";
import MarketCrossSection  from "./components/MarketCrossSection";
import { PharmaDetail }    from "./components/PharmaDetail";
import { BountyCards }     from "./components/BountyCards";
import { BetaLactamStory } from "./components/BetaLactamStory";
import { OntologyView }    from "./components/OntologyView";
import { ATCBountySlide }  from "./components/ATCBountySlide";
import { FDAIndicationsBountySlide } from "./components/FDAIndicationsBountySlide";
import DrugInformationPage from './components/DrugInformationPage';
import Top300Coverage      from './components/Top300Coverage';
import AdminPanel          from './components/AdminPanel';
import { ProtectedAdmin }  from './components/ProtectedAdmin';
import { AdminLogin }      from './components/AdminLogin';
import ResumePage          from './components/ResumePage';
import DownloadsPage       from './components/DownloadsPage';

// New bounty 1-pagers (IDs 3-9)
import { Bounty3AdverseEvents }      from "./components/Bounty3AdverseEvents";
import { Bounty4SupplyChain }        from "./components/Bounty4SupplyChain";
import { Bounty5OncologyRegimens }  from "./components/Bounty5OncologyRegimens";
import { Bounty6Biosimilars }       from "./components/Bounty6Biosimilars";
import { Bounty8DrugPipeline }       from "./components/Bounty8DrugPipeline";
import { Bounty9ClinicalTrials }    from "./components/Bounty9ClinicalTrials";
import { PathogenBountyPage }      from "./components/PathogenBountyPage";

export default function App() {
  return (
    <BrowserRouter>
      <div className="size-full">
        <Routes>
          <Route path="/"            element={<LandingPage />} />
          <Route path="/explorer"    element={<MarketCrossSection />} />
          <Route path="/drug-info" element={<DrugInformationPage />} />
          <Route path="/top-300-coverage" element={<Top300Coverage />} />
          <Route path="/admin"            element={<ProtectedAdmin><AdminPanel /></ProtectedAdmin>} />
          <Route path="/admin/login"      element={<AdminLogin />} />
          <Route path="/pharma-detail" element={<PharmaDetail />} />
          <Route path="/bounties"    element={<BountyCards />} />
          <Route path="/beta-lactam" element={<BetaLactamStory />} />
          <Route path="/ontology"    element={<OntologyView />} />
          <Route path="/atc-bounty" element={<ATCBountySlide />} />
          <Route path="/fda-indications-bounty" element={<FDAIndicationsBountySlide />} />

          {/* New bounty routes (IDs 3-9) */}
          <Route path="/adverse-events-bounty"    element={<Bounty3AdverseEvents />} />
          <Route path="/supply-chain-bounty"      element={<Bounty4SupplyChain />} />
          <Route path="/oncology-regimens-bounty" element={<Bounty5OncologyRegimens />} />
          <Route path="/biosimilar-bounty"        element={<Bounty6Biosimilars />} />
          <Route path="/antibiogram-bounty"       element={<PathogenBountyPage />} />
          <Route path="/drug-pipeline-bounty"      element={<Bounty8DrugPipeline />} />
          <Route path="/clinical-trials-bounty"   element={<Bounty9ClinicalTrials />} />
          <Route path="/resume" element={<ResumePage />} />
          <Route path="/downloads" element={<DownloadsPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
