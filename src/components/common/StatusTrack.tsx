import type { ReportStatus } from "../../types/models";

/**
 * Visual progress of a complaint through the existing workflow:
 * submitted → assigned → in_progress → completed → closed.
 * "rejected" is shown as a terminal state after submission.
 */
const STAGES: { key: ReportStatus; label: string }[] = [
  { key: "submitted", label: "Submitted" },
  { key: "assigned", label: "Assigned" },
  { key: "in_progress", label: "In progress" },
  { key: "completed", label: "Completed" },
  { key: "closed", label: "Closed" },
];

function stageIndex(status: ReportStatus): number {
  const index = STAGES.findIndex((s) => s.key === status);
  return index === -1 ? 0 : index;
}

export function StatusTrack({ status, compact = false }: { status: ReportStatus; compact?: boolean }) {
  const rejected = status === "rejected";
  const current = rejected ? 0 : stageIndex(status);
  const currentLabel = rejected ? "Rejected" : STAGES[current].label;

  return (
    <div
      className={`sp-track${compact ? " sp-track--compact" : ""}${rejected ? " is-rejected" : ""}`}
      role="img"
      aria-label={`Progress: ${currentLabel}, step ${rejected ? 1 : current + 1} of ${STAGES.length}`}
    >
      <ol aria-hidden="true">
        {STAGES.map((stage, i) => {
          const state = rejected
            ? (i === 0 ? "done" : "skipped")
            : i < current ? "done" : i === current ? "current" : "todo";
          return (
            <li key={stage.key} className={`sp-track__step is-${state}`}>
              <span className="sp-track__dot" />
              {!compact && <span className="sp-track__label">{stage.label}</span>}
            </li>
          );
        })}
      </ol>
      {rejected && !compact && <p className="sp-track__note">This complaint was rejected by administration. You can request a review below.</p>}
    </div>
  );
}
