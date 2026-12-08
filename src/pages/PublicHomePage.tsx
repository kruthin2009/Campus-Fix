import { useState, type CSSProperties, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ThemeToggle } from "../components/common/ThemeToggle";
import { InstallAppButton } from "../components/common/InstallAppButton";
import { Icon, type IconName } from "../components/common/Icon";
import { Signature } from "../components/landing/Signature";
import { APP_VERSION } from "../components/layout/PortalLayout";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useInView, useScrollSpy } from "../hooks/useInView";
import { portalHomeForRole } from "../routes/ProtectedRoute";
import { logout } from "../services/authService";

import washroomLeak from "../assets/campus/washroom-leak.webp";
import classroomCeiling from "../assets/campus/classroom-ceiling.webp";
import pathwayLight from "../assets/campus/pathway-light.webp";
import kruthinKumar from "../assets/team/kruthin-kumar.webp";
import aniket from "../assets/team/aniket.webp";
import yeshaswini from "../assets/team/paruchuri-yeshaswini.webp";
import omPrakash from "../assets/team/om-prakash.webp";

const SECTIONS = [
  { id: "top", label: "Home", short: "Home", icon: "home" },
  { id: "platform", label: "Platform", short: "Platform", icon: "grid" },
  { id: "how-it-works", label: "How it works", short: "How it works", icon: "steps" },
  { id: "portals", label: "Portals", short: "Portals", icon: "dashboard" },
  { id: "team", label: "Team", short: "Team", icon: "team" },
] as const satisfies readonly { id: string; label: string; short: string; icon: IconName }[];

const SECTION_IDS = SECTIONS.map((s) => s.id);
const DESKTOP_LINKS = SECTIONS.filter((s) => s.id !== "top");
const MOBILE_TABS = SECTIONS.filter((s) => s.id !== "portals");

const ISSUES = [
  { img: washroomLeak, alt: "A student crouching beside a leaking washroom tap", label: "Water & plumbing", title: "Something is leaking?", text: "Pin the exact tower and room, add a photo, and the plumbing team sees what you see." },
  { img: classroomCeiling, alt: "Two students pointing at a damaged classroom ceiling panel", label: "Classrooms & facilities", title: "Something isn't working?", text: "Broken fittings in shared spaces get a clear owner instead of a hallway conversation." },
  { img: pathwayLight, alt: "A maintenance worker repairing a pathway light on campus", label: "Campus operations", title: "Work that gets done.", text: "Assigned teams record progress and completion against the original request." },
];

const FEATURES = [
  { title: "Report with context", text: "Tower, room, category, description and an optional photo — captured once, in one organised request." },
  { title: "Know who is responsible", text: "Administrators review each request and assign the right worker or team." },
  { title: "Follow every update", text: "Status changes, work notes and completion details stay attached to the original complaint." },
  { title: "Keep the campus informed", text: "Announcements reach students and workers in their own workspaces." },
];

const STEPS = [
  { role: "Student", title: "Submit a request", text: "Choose the tower, describe the issue, set a priority and attach a photo if it helps." },
  { role: "Administration", title: "Review and assign", text: "Administration checks the request and assigns responsibility to a worker or team." },
  { role: "Operations", title: "Carry out the work", text: "The assigned worker records progress and updates the status as the job moves." },
  { role: "Completion", title: "Close the loop", text: "The outcome is documented, and the student can review it or ask for it to be reopened." },
];

const PORTALS = [
  { role: "Student", title: "Student workspace", text: "Raise complaints, follow live status, read announcements and review completed work." },
  { role: "Administration", title: "Administrator workspace", text: "Review requests, assign teams, manage towers and departments, publish announcements." },
  { role: "Operations", title: "Worker workspace", text: "See assigned work, record progress and submit completion details." },
];

const TEAM = [
  { name: "Kruthin Kumar", role: "Founder · Team lead & developer", img: kruthinKumar },
  { name: "Aniket", role: "CampusFix team", img: aniket },
  { name: "Paruchuri Yeshaswini", role: "CampusFix team", img: yeshaswini },
  { name: "Om Prakash", role: "CampusFix team", img: omPrakash },
];

function Reveal({ as: Tag = "div", className = "", children, delay = 0, id }: {
  as?: "div" | "section" | "article" | "li" | "header";
  className?: string;
  children: ReactNode;
  delay?: number;
  id?: string;
}) {
  const { ref, inView } = useInView<HTMLElement>();
  return (
    <Tag
      id={id}
      ref={ref as never}
      className={`cfx-reveal${inView ? " is-in" : ""}${className ? ` ${className}` : ""}`}
      style={{ "--d": `${delay}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}

function SplitLetters({ text, start = 0 }: { text: string; start?: number }) {
  return (
    <>
      {Array.from(text).map((char, i) => (
        <span key={i} className="cfx-letter" style={{ "--i": start + i } as CSSProperties} aria-hidden="true">{char}</span>
      ))}
    </>
  );
}

export function PublicHomePage() {
  const { firebaseUser, profile, status } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const active = useScrollSpy(SECTION_IDS, "top");
  const [menuOpen, setMenuOpen] = useState(false);

  const portalHref = status === "profile-missing"
    ? "/profile-missing"
    : firebaseUser && profile
      ? portalHomeForRole(profile.role)
      : "/login";
  const signedIn = Boolean(firebaseUser && profile);
  const portalLabel = signedIn ? "Open my workspace" : "Sign in to CampusFix";

  async function handleSignOut() {
    try {
      await logout();
      navigate("/", { replace: true });
      showToast("You have been signed out.", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Unable to sign out.", "error");
    }
  }

  return (
    <div className="cfx">
      <a className="cf-skip-link" href="#main">Skip to content</a>

      {/* ---------- Top navigation ---------- */}
      <header className="cfx-nav" data-menu={menuOpen ? "open" : "closed"}>
        <div className="cfx-nav__inner">
          <a className="cfx-brand" href="#top" aria-label="CampusFix — back to top">
            <span className="cfx-brand__mark" aria-hidden="true">CF</span>
            <span className="cfx-brand__word">CampusFix</span>
          </a>

          <nav className="cfx-nav__links" aria-label="Page sections">
            {DESKTOP_LINKS.map((s) => (
              <a key={s.id} href={`#${s.id}`} className={active === s.id ? "is-active" : undefined} aria-current={active === s.id ? "location" : undefined}>
                {s.label}
              </a>
            ))}
          </nav>

          <div className="cfx-nav__actions">
            <ThemeToggle />
            <span className="cfx-nav__install"><InstallAppButton /></span>
            {firebaseUser && (
              <button type="button" className="cfx-btn cfx-btn--ghost cfx-nav__signout" onClick={handleSignOut}>Sign out</button>
            )}
            <Link className="cfx-btn cfx-btn--primary cfx-nav__cta" to={portalHref}>
              <span>{signedIn ? "Workspace" : "Sign in"}</span>
              <Icon name="arrowUpRight" size={16} />
            </Link>
            <button
              type="button"
              className="cfx-nav__more"
              aria-expanded={menuOpen}
              aria-controls="cfx-more-menu"
              aria-label={menuOpen ? "Close menu" : "More options"}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <Icon name={menuOpen ? "close" : "menu"} size={20} />
            </button>
          </div>
        </div>

        <div id="cfx-more-menu" className="cfx-nav__sheet" hidden={!menuOpen}>
          <a href="#portals" onClick={() => setMenuOpen(false)}>Portals <Icon name="arrowRight" size={16} /></a>
          <Link to="/policies" onClick={() => setMenuOpen(false)}>Policy centre <Icon name="arrowRight" size={16} /></Link>
          {firebaseUser
            ? <button type="button" onClick={() => { setMenuOpen(false); void handleSignOut(); }}>Sign out <Icon name="signout" size={16} /></button>
            : <Link to="/signup" onClick={() => setMenuOpen(false)}>Create a student account <Icon name="arrowRight" size={16} /></Link>}
          <div className="cfx-nav__sheet-install"><InstallAppButton /></div>
        </div>
      </header>

      <main id="main">
        {/* ---------- Hero ---------- */}
        <section className="cfx-hero" id="top" aria-labelledby="cfx-hero-title">
          <div className="cfx-hero__meta" aria-hidden="true">
            <span>Campus service management</span>
            <span>Report · Assign · Update · Resolve</span>
          </div>

          <h1 id="cfx-hero-title" className="cfx-hero__title" aria-label="CampusFix">
            <span className="cfx-hero__campus"><SplitLetters text="CAMPUS" /></span>
            <span className="cfx-hero__fix"><SplitLetters text="FIX" start={6} /><span className="cfx-letter cfx-hero__dot" style={{ "--i": 9 } as CSSProperties} aria-hidden="true">.</span></span>
          </h1>

          <div className="cfx-hero__body">
            <p className="cfx-hero__lede">
              <strong>Fix what matters.</strong> Report a campus issue, see who is responsible, and follow the work until it is done.
            </p>
            <div className="cfx-hero__actions">
              <Link className="cfx-btn cfx-btn--primary cfx-btn--lg" to={portalHref}>
                {portalLabel} <Icon name="arrowUpRight" size={18} />
              </Link>
              <a className="cfx-btn cfx-btn--ghost cfx-btn--lg" href="#how-it-works">
                How it works <Icon name="arrowRight" size={18} className="cfx-rot90" />
              </a>
            </div>
          </div>

          <div className="cfx-dial" aria-hidden="true">
            <svg viewBox="0 0 200 200">
              <circle className="cfx-dial__ring" cx="100" cy="100" r="92" />
              {Array.from({ length: 60 }).map((_, i) => (
                <line key={i} className={i % 15 === 0 ? "cfx-dial__tick is-major" : "cfx-dial__tick"} x1="100" y1={i % 15 === 0 ? 14 : 10} x2="100" y2="6" transform={`rotate(${i * 6} 100 100)`} />
              ))}
              <g className="cfx-dial__hand"><line x1="100" y1="100" x2="100" y2="30" /></g>
              <circle className="cfx-dial__pin" cx="100" cy="100" r="5" />
            </svg>
            <span className="cfx-dial__label cfx-dial__label--n">01 Report</span>
            <span className="cfx-dial__label cfx-dial__label--e">02 Assign</span>
            <span className="cfx-dial__label cfx-dial__label--s">03 Update</span>
            <span className="cfx-dial__label cfx-dial__label--w">04 Resolve</span>
          </div>

          <ol className="cfx-hero__stages" aria-label="The CampusFix process">
            {["Report", "Assign", "Update", "Resolve"].map((stage, i) => (
              <li key={stage} style={{ "--i": i } as CSSProperties}><span>0{i + 1}</span>{stage}</li>
            ))}
          </ol>
        </section>

        {/* ---------- Platform ---------- */}
        <section className="cfx-section" id="platform" aria-labelledby="platform-title">
          <Reveal as="header" className="cfx-head">
            <p className="cfx-kicker">01 / The platform</p>
            <h2 id="platform-title">Small problems.<br /><em>Clear action.</em></h2>
            <p className="cfx-head__text">Campus services work best when every request has the right details, a responsible team and a clear record of what happens next.</p>
          </Reveal>

          <div className="cfx-issues">
            {ISSUES.map((issue, i) => (
              <Reveal as="article" className="cfx-issue" key={issue.title} delay={i * 110}>
                <figure>
                  <img src={issue.img} alt={issue.alt} loading="lazy" decoding="async" width={720} height={724} />
                  <figcaption>Illustrative scene</figcaption>
                </figure>
                <div className="cfx-issue__body">
                  <p className="cfx-issue__label">0{i + 1} / {issue.label}</p>
                  <h3>{issue.title}</h3>
                  <p>{issue.text}</p>
                </div>
              </Reveal>
            ))}
          </div>

          <ol className="cfx-features">
            {FEATURES.map((f, i) => (
              <Reveal as="li" key={f.title} delay={i * 80}>
                <span className="cfx-features__n">0{i + 1}</span>
                <div><h3>{f.title}</h3><p>{f.text}</p></div>
              </Reveal>
            ))}
          </ol>
        </section>

        {/* ---------- How it works ---------- */}
        <section className="cfx-section cfx-section--band" id="how-it-works" aria-labelledby="how-title">
          <Reveal as="header" className="cfx-head">
            <p className="cfx-kicker">02 / How it works</p>
            <h2 id="how-title">Four steps.<br /><em>One clear process.</em></h2>
            <p className="cfx-head__text">Every request follows the same accountable path, so people always know what has happened and what comes next.</p>
          </Reveal>
          <ol className="cfx-steps">
            {STEPS.map((step, i) => (
              <Reveal as="li" key={step.title} delay={i * 120}>
                <span className="cfx-steps__n">0{i + 1}</span>
                <p className="cfx-steps__role">{step.role}</p>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </Reveal>
            ))}
          </ol>
        </section>

        {/* ---------- Signature ---------- */}
        <section className="cfx-sig" aria-label="The CampusFix signature">
          <div className="cfx-sig__rule"><span>The CampusFix signature</span><span>One campus. One connected system.</span></div>
          <Signature />
          <div className="cfx-sig__rule"><span>Built for campus life</span><span>Make every issue visible</span></div>
        </section>

        {/* ---------- Portals ---------- */}
        <section className="cfx-section" id="portals" aria-labelledby="portals-title">
          <Reveal as="header" className="cfx-head">
            <p className="cfx-kicker">03 / Workspaces</p>
            <h2 id="portals-title">One campus.<br /><em>Every role connected.</em></h2>
            <p className="cfx-head__text">Each person signs in to a focused workspace with only the tools their role needs. Access is enforced by role on every request.</p>
          </Reveal>
          <div className="cfx-portals">
            {PORTALS.map((p, i) => (
              <Reveal key={p.title} delay={i * 100}>
                <Link to={signedIn ? portalHref : "/login"} className="cfx-portal-card">
                  <p className="cfx-portal-card__role">0{i + 1} / {p.role}</p>
                  <h3>{p.title}</h3>
                  <p>{p.text}</p>
                  <span className="cfx-portal-card__go">{signedIn ? "Open" : "Sign in"} <Icon name="arrowUpRight" size={16} /></span>
                </Link>
              </Reveal>
            ))}
          </div>
          <p className="cfx-note">Students can <Link to="/signup">create an account</Link>. Worker and administrator accounts are issued by campus administration.</p>
        </section>

        {/* ---------- Team ---------- */}
        <section className="cfx-section" id="team" aria-labelledby="team-title">
          <Reveal as="header" className="cfx-head">
            <p className="cfx-kicker">04 / The people behind CampusFix</p>
            <h2 id="team-title">Built by a team.<br /><em>Made for campus.</em></h2>
          </Reveal>
          <ul className="cfx-team">
            {TEAM.map((m, i) => (
              <Reveal as="li" key={m.name} delay={i * 110}>
                <figure className="cfx-person">
                  <div className="cfx-person__frame">
                    <img src={m.img} alt={`Portrait of ${m.name}`} loading="lazy" decoding="async" width={640} height={800} />
                  </div>
                  <figcaption>
                    <span className="cfx-person__n">0{i + 1}</span>
                    <strong>{m.name}</strong>
                    <small>{m.role}</small>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </ul>
        </section>

        {/* ---------- Closing ---------- */}
        <section className="cfx-section cfx-close" aria-labelledby="close-title">
          <Reveal className="cfx-close__card">
            <p className="cfx-kicker">Ready when you are</p>
            <h2 id="close-title">Seen it? <em>Report it.</em></h2>
            <p>It takes about a minute. You will be able to follow every update afterwards.</p>
            <div className="cfx-hero__actions">
              <Link className="cfx-btn cfx-btn--primary cfx-btn--lg" to={portalHref}>{portalLabel} <Icon name="arrowUpRight" size={18} /></Link>
              <Link className="cfx-btn cfx-btn--ghost cfx-btn--lg" to="/policies">Policy centre</Link>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="cfx-footer">
        <div className="cfx-footer__brand">
          <span className="cfx-brand__mark" aria-hidden="true">CF</span>
          <div><strong>CampusFix</strong><small>Campus operations, connected.</small></div>
        </div>
        <nav className="cfx-footer__links" aria-label="Policies">
          <Link to="/policies">Policies</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/policies/rules">Platform rules</Link>
          <Link to="/accessibility">Accessibility</Link>
        </nav>
        <small className="cfx-footer__meta">{APP_VERSION} · © 2026 CampusFix</small>
      </footer>

      {/* ---------- Mobile tab bar (LOCK IN reference) ---------- */}
      <nav className="cfx-tabbar" aria-label="Page sections">
        {MOBILE_TABS.map((s) => (
          <a key={s.id} href={`#${s.id}`} className={active === s.id ? "is-active" : undefined} aria-current={active === s.id ? "location" : undefined}>
            <Icon name={s.icon} size={21} />
            <span>{s.short}</span>
          </a>
        ))}
      </nav>
    </div>
  );
}
