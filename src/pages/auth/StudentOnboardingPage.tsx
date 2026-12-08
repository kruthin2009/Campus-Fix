import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { logout, validateStudentOnboarding } from "../../services/authService";
import { getUserProfile } from "../../services/userService";
import { portalHomeForRole } from "../../routes/ProtectedRoute";
import { hasGoogleProvider, PROFILE_MISSING_ROUTE } from "../../utils/authProviders";
import { LoadingScreen } from "../../components/common/Common";
import { ThemeToggle } from "../../components/common/ThemeToggle";

type Check = "checking" | "needs-profile" | "error";

/**
 * Student onboarding for people who signed in with Google and have no
 * users/{uid} profile yet.
 *
 * Guarantees:
 *  - Only reachable when the signed-in user came through Google and the app
 *    state says "profile-missing". Anyone with a profile is bounced to the
 *    portal for their STORED role.
 *  - Re-reads users/{uid} before showing the form, so a transient read
 *    failure never invites an existing admin/worker to create a student
 *    profile (a failed read shows a retry panel instead).
 *  - The only role this page can ever create is "student" (see
 *    completeStudentOnboarding, which also refuses to overwrite).
 */
export function StudentOnboardingPage() {
  const navigate = useNavigate();
  const { firebaseUser, profile, status, refreshProfile, completeStudentProfile } = useAuth();

  const [check, setCheck] = useState<Check>("checking");
  const [attempt, setAttempt] = useState(0);
  const [form, setForm] = useState({
    name: firebaseUser?.displayName?.trim() ?? "",
    studentId: "",
    rollNumber: "",
    roomNumber: "",
    className: "",
    semester: "",
    phone: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const uid = firebaseUser?.uid;

  useEffect(() => {
    if (!uid || status !== "profile-missing") return;
    let cancelled = false;
    setCheck("checking");
    getUserProfile(uid)
      .then(async (existing) => {
        if (cancelled) return;
        if (existing) {
          // A profile exists after all: load it and let the redirect below
          // send the person to the portal for their stored role.
          await refreshProfile();
        } else {
          setCheck("needs-profile");
        }
      })
      .catch(() => {
        if (!cancelled) setCheck("error");
      });
    return () => {
      cancelled = true;
    };
    // refreshProfile is recreated each render; re-running on it would loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, status, attempt]);

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSignOut() {
    await logout();
    navigate("/login", { replace: true });
  }

  if (status === "loading" && firebaseUser) {
    return <LoadingScreen label="Loading your account..." />;
  }
  if (!firebaseUser) {
    return <Navigate to="/login" replace />;
  }
  if (status === "ready" && profile) {
    return <Navigate to={portalHomeForRole(profile.role)} replace />;
  }
  if (!hasGoogleProvider(firebaseUser)) {
    return <Navigate to={PROFILE_MISSING_ROUTE} replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const problem = validateStudentOnboarding(form);
    if (problem) {
      setError(problem);
      return;
    }
    setSubmitting(true);
    try {
      await completeStudentProfile(form);
      // AuthContext now holds the stored profile; the redirect above runs.
      setSubmitting(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn't save your profile.");
      setSubmitting(false);
    }
  }

  const email = firebaseUser.email ?? "";

  return (
    <main className="auth-screen auth-screen--animated">
      <Link className="auth-home-link" to="/" aria-label="CampusFix home"><b aria-hidden="true">CF</b><span>CampusFix</span></Link>
      <div className="auth-theme-toggle"><ThemeToggle /></div>
      <div className="auth-card auth-card--wide">
        <div className="auth-card__brand">
          <span className="auth-card__logo">CF</span>
          <h1>Complete your student profile</h1>
        </div>

        {check === "checking" && (
          <p className="auth-card__subtitle" role="status">Checking your account…</p>
        )}

        {check === "error" && (
          <>
            <div className="form-error" role="alert">
              We couldn't verify your CampusFix profile. Check your connection and try again.
            </div>
            <div className="auth-onboarding__actions">
              <button type="button" className="btn btn--primary" onClick={() => setAttempt((n) => n + 1)}>
                Try again
              </button>
              <button type="button" className="btn btn--secondary" onClick={handleSignOut}>
                Sign out
              </button>
            </div>
          </>
        )}

        {check === "needs-profile" && (
          <>
            <p className="auth-card__subtitle">
              You're signed in with Google. Add your student details to start reporting
              campus issues. Worker and administrator access can only be granted by a
              CampusFix administrator.
            </p>

            <form onSubmit={handleSubmit} className="auth-form auth-form--grid" noValidate>
              <label className="field">
                <span>Full Name *</span>
                <input
                  required
                  autoComplete="name"
                  maxLength={100}
                  value={form.name}
                  onChange={(e) => update("name", e.target.value)}
                />
              </label>
              <label className="field">
                <span>Google account email</span>
                <input type="email" value={email} readOnly aria-readonly="true" />
              </label>
              <label className="field">
                <span>Student ID *</span>
                <input
                  required
                  maxLength={40}
                  value={form.studentId}
                  onChange={(e) => update("studentId", e.target.value)}
                />
              </label>
              <label className="field">
                <span>Roll Number *</span>
                <input
                  required
                  maxLength={40}
                  value={form.rollNumber}
                  onChange={(e) => update("rollNumber", e.target.value)}
                />
              </label>
              <label className="field">
                <span>Room Number *</span>
                <input
                  required
                  maxLength={40}
                  value={form.roomNumber}
                  onChange={(e) => update("roomNumber", e.target.value)}
                />
              </label>
              <label className="field">
                <span>Class *</span>
                <input
                  required
                  placeholder="e.g. B.Tech CSE"
                  value={form.className}
                  onChange={(e) => update("className", e.target.value)}
                />
              </label>
              <label className="field">
                <span>Semester *</span>
                <input
                  required
                  placeholder="e.g. 5"
                  value={form.semester}
                  onChange={(e) => update("semester", e.target.value)}
                />
              </label>
              <label className="field">
                <span>Phone</span>
                <input
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(e) => update("phone", e.target.value)}
                />
              </label>

              {error && (
                <div className="form-error form-error--span" role="alert">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="btn btn--primary btn--block form-error--span"
                disabled={submitting}
              >
                {submitting ? "Saving profile..." : "Complete profile"}
              </button>
            </form>

            <div className="auth-card__links">
              <button type="button" className="link-button" onClick={handleSignOut}>
                Use a different account
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
