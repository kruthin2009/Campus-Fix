import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { subscribeToStudentReports } from "../../services/reportService";
import {
  EmptyState,
  ErrorState,
  PriorityBadge,
  SkeletonCard,
  StatusBadge,
} from "../../components/common/Common";
import { Icon } from "../../components/common/Icon";
import { StatusTrack } from "../../components/common/StatusTrack";
import type { Report, ReportStatus } from "../../types/models";

type Filter = "all" | "open" | "done" | "closed";

const FILTERS: { key: Filter; label: string; statuses: ReportStatus[] | null }[] = [
  { key: "all", label: "All", statuses: null },
  { key: "open", label: "Open", statuses: ["submitted", "assigned", "in_progress"] },
  { key: "done", label: "Completed", statuses: ["completed"] },
  { key: "closed", label: "Closed", statuses: ["closed", "rejected"] },
];

function formatDate(report: Report): string {
  return report.createdAt?.toDate
    ? report.createdAt.toDate().toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
    : "";
}

export function MyComplaintsPage() {
  const { firebaseUser } = useAuth();
  const [reports, setReports] = useState<Report[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    if (!firebaseUser) return;
    const unsubscribe = subscribeToStudentReports(
      firebaseUser.uid,
      setReports,
      (err) =>
        setError(err instanceof Error ? err.message : "Unable to load complaints.")
    );
    return unsubscribe;
  }, [firebaseUser]);

  const counts = useMemo(() => {
    const result: Record<Filter, number> = { all: 0, open: 0, done: 0, closed: 0 };
    reports?.forEach((r) => {
      result.all += 1;
      FILTERS.forEach((f) => { if (f.statuses?.includes(r.status)) result[f.key] += 1; });
    });
    return result;
  }, [reports]);

  const visible = useMemo(() => {
    const statuses = FILTERS.find((f) => f.key === filter)?.statuses;
    return (reports ?? []).filter((r) => !statuses || statuses.includes(r.status));
  }, [reports, filter]);

  return (
    <div className="sp-page">
      <div className="page-header page-header--row sp-hero">
        <div>
          <p className="sp-eyebrow">Student portal</p>
          <h1>My complaints</h1>
          <p>Live status for everything you have reported. Updates appear here as soon as the team records them.</p>
        </div>
        <Link to="/student" className="btn btn--primary">
          <Icon name="plus" size={18} /> Report an issue
        </Link>
      </div>

      {error && <ErrorState message={error} />}

      {reports && reports.length > 0 && (
        <div className="sp-filters" role="group" aria-label="Filter complaints by status">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`sp-chip${filter === f.key ? " is-active" : ""}`}
              aria-pressed={filter === f.key}
              onClick={() => setFilter(f.key)}
            >
              {f.label} <span>{counts[f.key]}</span>
            </button>
          ))}
        </div>
      )}

      {reports === null && !error ? (
        <div className="card-grid">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : reports && reports.length === 0 ? (
        <EmptyState
          title="No complaints yet"
          description="When you report an issue it will appear here with its live status."
          action={
            <Link to="/student" className="btn btn--primary">
              <Icon name="plus" size={18} /> Report an issue
            </Link>
          }
        />
      ) : visible.length === 0 && reports ? (
        <p className="sp-empty-filter">No complaints in this view. <button type="button" className="link-button" onClick={() => setFilter("all")}>Show all</button></p>
      ) : (
        <ul className="sp-list">
          {visible.map((r) => (
            <li key={r.id}>
              <Link to={`/student/complaints/${r.id}`} className="card complaint-card sp-item">
                <div className="complaint-card__header">
                  <h3>{r.title}</h3>
                  <StatusBadge status={r.status} />
                </div>
                <p className="sp-item__meta">
                  <span><Icon name="pin" size={14} /> {r.towerName} · Room {r.roomNumber}</span>
                  <span>{r.departmentName}</span>
                </p>
                <StatusTrack status={r.status} compact />
                <div className="complaint-card__footer">
                  <PriorityBadge priority={r.priority} />
                  <span className="sp-item__date">{formatDate(r)}</span>
                  <span className="sp-item__go">View <Icon name="arrowRight" size={15} /></span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
