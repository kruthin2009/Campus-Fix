import { useTheme } from "../../context/ThemeContext";

/**
 * The single theme control used across the public site, sign-in screens and
 * every portal. It is a real switch (role="switch") so assistive technology
 * announces the current state, and the visible label always names the
 * active theme rather than relying on an icon alone.
 */
export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Dark theme"
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className={`cf-theme-switch${isDark ? " is-dark" : ""}${compact ? " is-compact" : ""}`}
      onClick={toggleTheme}
    >
      <span className="cf-theme-switch__track" aria-hidden="true">
        <svg className="cf-theme-switch__sun" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
        </svg>
        <svg className="cf-theme-switch__moon" viewBox="0 0 24 24">
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
        </svg>
        <span className="cf-theme-switch__thumb" />
      </span>
      {!compact && <span className="cf-theme-switch__label">{isDark ? "Dark" : "Light"}</span>}
    </button>
  );
}
