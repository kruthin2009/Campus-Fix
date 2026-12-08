import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { subscribeToActiveTowers } from "../../services/towerService";
import { subscribeToStudentReports } from "../../services/reportService";
import { EmptyState, ErrorState, SkeletonCard } from "../../components/common/Common";
import { Icon } from "../../components/common/Icon";
import type { Report, Tower } from "../../types/models";

export function ReportSteps({ current }: { current: 1 | 2 | 3 }) {
  const steps = ["Choose location", "Describe the issue", "Track progress"];
  return (
    <ol className="sp-steps" aria-label="Reporting steps">
      {steps.map((label, i) => {
        const n = i + 1;
        const state = n < current ? "done" : n === current ? "current" : "todo";
        return (
          <li key={label} className={`sp-steps__item is-${state}`} aria-current={state === "current" ? "step" : undefined}>
            <span className="sp-steps__n">{state === "done" ? <Icon name="check" size={14} strokeWidth={2.4} /> : n}</span>
            <span className="sp-steps__label">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function TowerSelectPage() {
  const navigate = useNavigate();
  const { firebaseUser, profile } = useAuth();
  const [towers, setTowers] = useState<Tower[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reports, setReports] = useState<Report[] | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToActiveTowers(
      setTowers,
      (err) =>
        setError(err instanceof Error ? err.message : "Unable to load towers.")
    );
    return unsubscribe;
  }, []);

  // Live summary of the student's own complaints (same query as My Complaints).
  useEffect(() => {
    if (!firebaseUser) return;
    return subscribeToStudentReports(firebaseUser.uid, setReports, () => setReports([]));
  }, [firebaseUser]);

  const summary = useMemo(() => {
    if (!reports) return null;
    const open = reports.filter((r) => ["submitted", "assigned", "in_progress"].includes(r.status)).length;
    const done = reports.filter((r) => ["completed", "closed"].includes(r.status)).length;
    return { total: reports.length, open, done };
  }, [reports]);

  const firstName = profile?.name?.split(" ")[0];

  return (
    <div className="sp-page">
      <div className="page-header sp-hero">
        <p className="sp-eyebrow">Student portal</p>
        <h1>{firstName ? `Hi ${firstName}, what needs fixing?` : "What needs fixing?"}</h1>
        <p>Start by choosing the tower where the issue is. You'll add the room and details next.</p>
      </div>

      <ReportSteps current={1} />

      {summary && summary.total > 0 && (
        <Link to="/student/complaints" className="sp-summary" aria-label={`My complaints: ${summary.open} open, ${summary.done} resolved. View all.`}>
          <div><strong>{summary.open}</strong><span>Open</span></div>
          <div><strong>{summary.done}</strong><span>Resolved</span></div>
          <div><strong>{summary.total}</strong><span>Total</span></div>
          <span className="sp-summary__go">My complaints <Icon name="arrowRight" size={16} /></span>
        </Link>
      )}

      <h2 className="sp-section-title" id="towers-heading">Select a tower</h2>

      {error && <ErrorState message={error} />}

      {towers === null && !error ? (
        <div className="card-grid">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : towers && towers.length === 0 ? (
        <EmptyState
          title="No towers available"
          description="Please contact the administrator — no towers have been set up yet."
        />
      ) : (
        <div className="tower-select-grid sp-towers" aria-labelledby="towers-heading" role="group">
          {towers?.map((tower) => (
            <button
              key={tower.id}
              type="button"
              className="tower-select-card"
              onClick={() => navigate(`/student/raise/${tower.id}`)}
            >
              <div className="tower-select-card__image">
                {tower.imageUrl ? (
                  <img src={tower.imageUrl} alt="" loading="lazy" />
                ) : (
                  <div className="tower-placeholder"><Icon name="building" size={30} strokeWidth={1.4} /></div>
                )}
              </div>
              <div className="sp-tower__text">
                <div className="tower-select-card__name">{tower.name}</div>
                {tower.description && (
                  <div className="tower-select-card__desc">{tower.description}</div>
                )}
              </div>
              <span className="sp-tower__go" aria-hidden="true"><Icon name="arrowRight" size={18} /></span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
