import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";

// WORKFLOW CONTEXT
import { FarmWorkflowProvider } from "./context/FarmWorkflowContext";
import { useFarmWorkflow } from "./context/useFarmWorkflow";

// COMPONENTS
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";

// PAGES
import Dashboard from "./pages/Dashboard";
import MyFarm from "./pages/MyFarm";
import CropPlanner from "./pages/CropPlanner";
import StressTest from "./pages/StressTest";
import LandPlanner from "./pages/LandPlanner";
import DecisionPassport from "./pages/DecisionPassport";
import CropTracker from "./pages/CropTracker";
import VoiceAssistant from "./pages/VoiceAssistant";

// TRANSLATIONS
import { translations } from "./utils/translations";

function AppContent() {
  const { language, setLanguage, farmProfile } = useFarmWorkflow();
  const [activePage, setActivePage] = useState("Dashboard");
  const [mobileMenu, setMobileMenu] = useState(false);

  const t = useMemo(
    () => translations[language] || translations.en,
    [language]
  );
  const currentPageName = t.pages?.[activePage] || activePage;

  const navigateTo = useCallback((page) => {
    setActivePage(page);
    setMobileMenu(false);
  }, []);

  // Return to the top when navigating to another page.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  }, [activePage]);

  // Allow the mobile navigation drawer to be dismissed with Escape.
  useEffect(() => {
    if (!mobileMenu) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMobileMenu(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenu]);

  const renderActivePage = () => {
    switch (activePage) {
      case "Dashboard":
        return <Dashboard setActivePage={navigateTo} t={t} />;
      case "My Farm":
        return (
          <MyFarm
            t={t}
            language={language}
            setLanguage={setLanguage}
            setActivePage={navigateTo}
          />
        );
      case "Crop Planner":
        return (
          <CropPlanner
            t={t}
            language={language}
            setActivePage={navigateTo}
          />
        );
      case "Stress Test":
        return (
          <StressTest
            t={t}
            language={language}
            setActivePage={navigateTo}
          />
        );
      case "Land Planner":
        return <LandPlanner t={t} language={language} />;
      case "Decision Passport":
        return <DecisionPassport t={t} language={language} />;
      case "Crop Tracker":
        return <CropTracker t={t} language={language} />;
      case "Voice Assistant":
        return (
          <VoiceAssistant
            t={t}
            language={language}
            setActivePage={navigateTo}
          />
        );
      default:
        return <Dashboard setActivePage={navigateTo} t={t} />;
    }
  };

  const farmerName = farmProfile?.name || "";
  const pageClass = `page-${activePage.toLowerCase().replace(/\s+/g, "-")}`;

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        setActivePage={navigateTo}
        mobileMenu={mobileMenu}
        setMobileMenu={setMobileMenu}
        t={t}
        farmerName={farmerName}
      />

      <main className="main-area">
        <Topbar
          currentPageName={currentPageName}
          mobileMenu={mobileMenu}
          setMobileMenu={setMobileMenu}
          language={language}
          setLanguage={setLanguage}
          t={t}
        />

        <section className={`page-content ${pageClass}`}>
          {renderActivePage()}
        </section>

        <footer className="app-footer">
          <span>© 2026 PantaPariksha AI</span>
          <span>{t.footer}</span>
        </footer>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <FarmWorkflowProvider>
      <AppContent />
    </FarmWorkflowProvider>
  );
}
