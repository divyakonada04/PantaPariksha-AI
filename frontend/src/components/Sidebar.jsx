import { Sprout, ChevronRight, Settings } from "lucide-react";
import { navigationItems } from "../utils/navigation";

const buttonReset = {
  border: 0,
  background: "transparent",
  color: "inherit",
  textAlign: "left",
};

export default function Sidebar({
  activePage,
  setActivePage,
  mobileMenu,
  setMobileMenu,
  t,
  farmerName,
}) {
  const pageLabels = t?.pages || {};
  const profileLabel = pageLabels["My Farm"] || "My Farm";
  const displayName = farmerName?.trim() || t?.profile || "Farmer";
  const avatarLetter = displayName.charAt(0).toLocaleUpperCase();

  const openPage = (page) => {
    setActivePage(page);
    setMobileMenu(false);
  };

  return (
    <>
      {mobileMenu && (
        <button
          type="button"
          className="mobile-overlay"
          onClick={() => setMobileMenu(false)}
          aria-label="Close navigation menu"
          style={{ border: 0, padding: 0, cursor: "pointer" }}
        />
      )}

      <aside
        className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}
        aria-label="Main navigation"
      >
        <button
          type="button"
          className="brand"
          onClick={() => openPage("Dashboard")}
          aria-label="PantaPariksha AI dashboard"
          style={{ ...buttonReset, width: "100%", cursor: "pointer" }}
        >
          <div className="brand-mark" aria-hidden="true">
            <Sprout size={26} />
          </div>
          <div className="brand-copy">
            <h2>
              PantaPariksha<span> AI</span>
            </h2>
            <p>SMART FARM DECISIONS</p>
          </div>
        </button>

        <div className="workspace-label">{t?.workspace || "WORKSPACE"}</div>

        <nav className="sidebar-nav" aria-label="Pages">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.name;
            const label = pageLabels[item.name] || item.name;

            return (
              <button
                key={item.name}
                type="button"
                className={`nav-item ${isActive ? "active" : ""}`}
                onClick={() => openPage(item.name)}
                aria-current={isActive ? "page" : undefined}
              >
                <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
                <span>{label}</span>
                {isActive && (
                  <ChevronRight
                    className="nav-chevron"
                    size={17}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <button
            type="button"
            className="profile"
            onClick={() => openPage("My Farm")}
            title={profileLabel}
            aria-label={`${profileLabel}: ${displayName}`}
            style={{ ...buttonReset, width: "100%", cursor: "pointer" }}
          >
            <div className="profile-avatar" aria-hidden="true">
              {avatarLetter || "F"}
            </div>
            <div className="profile-details">
              <strong>{displayName}</strong>
              <span>{t?.account || "Account"}</span>
            </div>
            <Settings
              size={17}
              className="profile-settings"
              aria-hidden="true"
            />
          </button>
        </div>
      </aside>
    </>
  );
}
