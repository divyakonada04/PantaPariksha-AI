import { useEffect, useRef, useState } from "react";
import { Menu, ChevronRight, Globe2 } from "lucide-react";

export default function Topbar({
  currentPageName,
  mobileMenu,
  setMobileMenu,
  language,
  setLanguage,
  t,
}) {
  const [languageOpen, setLanguageOpen] = useState(false);
  const languageRef = useRef(null);
  const isTelugu = language === "te";

  useEffect(() => {
    if (!languageOpen) return undefined;

    const handlePointerDown = (event) => {
      if (
        languageRef.current &&
        !languageRef.current.contains(event.target)
      ) {
        setLanguageOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setLanguageOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [languageOpen]);

  const chooseLanguage = (nextLanguage) => {
    setLanguage(nextLanguage);
    setLanguageOpen(false);
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={() => setMobileMenu(!mobileMenu)}
          aria-label={mobileMenu ? "Close navigation" : "Open navigation"}
          aria-expanded={Boolean(mobileMenu)}
          aria-controls="app-sidebar"
        >
          <Menu size={23} />
        </button>

        <div className="breadcrumb" aria-label="Breadcrumb">
          <span>{t.workspaceBreadcrumb}</span>
          <ChevronRight size={15} aria-hidden="true" />
          <strong>{currentPageName}</strong>
        </div>
      </div>

      <div className="topbar-right">
        <div className="demo-status">
          <span className="status-dot" aria-hidden="true" />
          {t.demo}
        </div>

        <div className="language-wrapper" ref={languageRef}>
          <button
            type="button"
            className="language-button"
            onClick={() => setLanguageOpen((open) => !open)}
            aria-label="Select language"
            aria-expanded={languageOpen}
            aria-haspopup="menu"
          >
            <Globe2 size={18} aria-hidden="true" />
            <span>{isTelugu ? "తెలుగు" : "English"}</span>
            <ChevronRight
              size={14}
              className={languageOpen ? "language-rotated" : ""}
              aria-hidden="true"
            />
          </button>

          {languageOpen && (
            <div className="language-dropdown" role="menu" aria-label="Language">
              <button
                type="button"
                role="menuitemradio"
                aria-checked={language === "en"}
                className={language === "en" ? "selected-language" : ""}
                onClick={() => chooseLanguage("en")}
              >
                <span aria-hidden="true">🇬🇧</span>
                English
                {language === "en" && <span aria-hidden="true">✓</span>}
              </button>

              <button
                type="button"
                role="menuitemradio"
                aria-checked={language === "te"}
                className={language === "te" ? "selected-language" : ""}
                onClick={() => chooseLanguage("te")}
              >
                <span aria-hidden="true">🇮🇳</span>
                తెలుగు
                {language === "te" && <span aria-hidden="true">✓</span>}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
