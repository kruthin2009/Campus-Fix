import { useEffect, useState, type ReactNode } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { logout } from "../../services/authService";
import { NotificationBell } from "./NotificationBell";
import { ThemeToggle } from "../common/ThemeToggle";
import { Icon } from "../common/Icon";
import { isAdministrativeRole } from "../../types/models";

export interface NavItem {
  to: string;
  label: string;
  /** Emoji/text or an <Icon /> element. */
  icon: ReactNode;
  end?: boolean;
  /** Shorter label for the mobile tab bar. */
  shortLabel?: string;
}

export const APP_VERSION = "V2.2.0";

export function PortalLayout({
  navItems,
  portalName,
  mobileTabs,
  children,
}: {
  navItems: NavItem[];
  portalName: string;
  /** Optional bottom tab bar on phones (used by the student portal). */
  mobileTabs?: NavItem[];
  children: ReactNode;
}) {
  const { profile } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Close the drawer with the Escape key (links close it on click).
  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setSidebarOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sidebarOpen]);

  async function handleSignOut() {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : "Unable to sign out.",
        "error"
      );
    }
  }

  const roleLabel = isAdministrativeRole(profile?.role)
    ? "Administrative"
    : profile?.role === "operations"
      ? "Worker / Operations"
      : "Student";

  return (
    <div className={`portal-shell cf-portal${mobileTabs ? " has-mobile-tabs" : ""}`}>
      <aside id="portal-navigation" className={`portal-sidebar ${sidebarOpen ? "is-open" : ""}`} aria-label={`${portalName} navigation`}>
        <div className="portal-sidebar__brand">
          <span className="portal-sidebar__logo" aria-hidden="true">CF</span>
          <div>
            <div className="portal-sidebar__title">CampusFix</div>
            <div className="portal-sidebar__subtitle">{portalName}</div>
          </div>
          <button
            type="button"
            className="portal-sidebar__close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <Icon name="close" size={18} />
          </button>
        </div>
        <nav className="portal-sidebar__nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `portal-sidebar__link ${isActive ? "is-active" : ""}`
              }
              onClick={() => setSidebarOpen(false)}
            >
              <span className="portal-sidebar__icon" aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <button type="button" className="portal-sidebar__signout" onClick={handleSignOut}>
          <Icon name="signout" size={17} /> Sign out
        </button>
      </aside>

      {sidebarOpen && (
        <div
          className="portal-sidebar__backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="portal-main">
        <header className="portal-topbar">
          <button
            type="button"
            className="portal-topbar__menu"
            onClick={() => setSidebarOpen((o) => !o)}
            aria-label={sidebarOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={sidebarOpen}
            aria-controls="portal-navigation"
          >
            <Icon name="menu" size={20} />
          </button>
          <div className="portal-topbar__context">
            <span className="portal-topbar__portal">{portalName}</span>
          </div>
          <div className="portal-topbar__spacer" />
          <span className="portal-version-badge">{APP_VERSION}</span>
          <ThemeToggle compact />
          <NotificationBell />
          <button type="button" className="portal-topbar__signout" onClick={handleSignOut} aria-label="Sign out">
            <Icon name="signout" size={18} /><span>Sign out</span>
          </button>
          <div className="portal-topbar__user">
            <div className="portal-topbar__avatar" aria-hidden="true">
              {profile?.name?.charAt(0).toUpperCase() ?? "?"}
            </div>
            <div className="portal-topbar__identity">
              <div className="portal-topbar__name">{profile?.name}</div>
              <div className="portal-topbar__role">{roleLabel}</div>
            </div>
          </div>
        </header>
        <main className="portal-content" id="main-content">{children}</main>
        <footer className="portal-footer"><span>CampusFix · {APP_VERSION}</span><span><a href="/policies">Policies</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="/policies/rules">Rules</a></span></footer>
      </div>

      {mobileTabs && (
        <nav className="cf-portal-tabs" aria-label={`${portalName} quick navigation`}>
          {mobileTabs.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `cf-portal-tabs__link${isActive ? " is-active" : ""}`}
            >
              <span aria-hidden="true">{item.icon}</span>
              <span>{item.shortLabel ?? item.label}</span>
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
}
