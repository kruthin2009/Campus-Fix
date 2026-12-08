import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getReport } from "../../services/reportService";
import { ErrorState, LoadingScreen, StatusBadge } from "../../components/common/Common";
import { Icon } from "../../components/common/Icon";
import { ReportSteps } from "./TowerSelectPage";
import type { Report } from "../../types/models";

export function ComplaintConfirmationPage() {
  const { reportId } = useParams<{ reportId: string }>();
  const [report, setReport] = useState<Report | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!reportId) return;
    getReport(reportId)
      .then(setReport)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Unable to load complaint.")
      );
  }, [reportId]);

  if (error) return <ErrorState message={error} />;
  if (report === undefined) return <LoadingScreen />;
  if (report === null) return <ErrorState message="Complaint not found." />;

  return (
    <div className="confirmation-screen">
      <div className="confirmation-card">
        <div className="confirmation-card__icon sp-confirm-icon" aria-hidden="true"><Icon name="check" size={30} strokeWidth={2.4} /></div>
        <h1>Complaint submitted</h1>
        <p className="muted">
          We've received your complaint and it's now awaiting review by administration.
        </p>
        <ReportSteps current={3} />

        <dl className="detail-list detail-list--center">
          <div>
            <dt>Complaint ID</dt>
            <dd><code>{report.id}</code></dd>
          </div>
          <div>
            <dt>Tower</dt>
            <dd>{report.towerName}</dd>
          </div>
          <div>
            <dt>Room Number</dt>
            <dd>{report.roomNumber}</dd>
          </div>
          <div>
            <dt>Issue</dt>
            <dd>{report.title}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>
              <StatusBadge status={report.status} />
            </dd>
          </div>
          <div>
            <dt>Date</dt>
            <dd>
              {report.createdAt?.toDate
                ? report.createdAt.toDate().toLocaleString()
                : ""}
            </dd>
          </div>
        </dl>

        <div className="confirmation-card__actions">
          <Link to={`/student/complaints/${report.id}`} className="btn btn--primary">
            Track this complaint
          </Link>
          <Link to="/student" className="btn btn--secondary">
            Report another issue
          </Link>
        </div>
      </div>
    </div>
  );
}
