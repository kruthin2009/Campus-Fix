import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { listActiveTowers } from "../../services/towerService";
import { listActiveDepartments } from "../../services/departmentService";
import { findPotentialDuplicateReports, submitReport } from "../../services/reportService";
import { isMediaUploadEnabled } from "../../services/mediaService";
import { ErrorState, LoadingScreen } from "../../components/common/Common";
import { Icon } from "../../components/common/Icon";
import { ReportSteps } from "./TowerSelectPage";
import { DESCRIPTION_MAX, ROOM_MAX, TITLE_MAX, validateComplaint, type FieldErrors } from "./complaintValidation";
import type { Department, ReportPriority, StudentProfile, Tower } from "../../types/models";

const PRIORITIES: { value: ReportPriority; label: string; hint: string }[] = [
  { value: "low", label: "Low", hint: "Can wait" },
  { value: "medium", label: "Medium", hint: "This week" },
  { value: "high", label: "High", hint: "Affects daily use" },
  { value: "urgent", label: "Urgent", hint: "Safety risk" },
];

export function RaiseComplaintPage() {
  const { towerId } = useParams<{ towerId: string }>();
  const { profile } = useAuth();
  const navigate = useNavigate();

  const [tower, setTower] = useState<Tower | null | undefined>(undefined);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  const student = profile as StudentProfile | null;
  const [roomNumber, setRoomNumber] = useState(() => student?.roomNumber ?? "");
  const [departmentId, setDepartmentId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<ReportPriority>("medium");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [honeypot, setHoneypot] = useState("");
  const [openedAt] = useState(() => Date.now());
  const fileInput = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const photoPreview = useMemo(() => (photoFile && typeof URL.createObjectURL === "function" ? URL.createObjectURL(photoFile) : null), [photoFile]);
  useEffect(() => () => { if (photoPreview) URL.revokeObjectURL(photoPreview); }, [photoPreview]);

  useEffect(() => {
    if (!towerId) return;
    Promise.all([listActiveTowers(), listActiveDepartments()])
      .then(([towers, depts]) => {
        setTower(towers.find((t) => t.id === towerId) ?? null);
        setDepartments(depts);
      })
      .catch((err) =>
        setLoadError(
          err instanceof Error ? err.message : "Unable to load form data."
        )
      );
  }, [towerId]);

  if (loadError) return <ErrorState message={loadError} />;
  if (tower === undefined) return <LoadingScreen label="Loading the form..." />;
  if (tower === null) {
    return (
      <ErrorState message="This tower could not be found. It may have been removed." />
    );
  }

  function clearFieldError(key: keyof FieldErrors) {
    if (fieldErrors[key]) setFieldErrors((current) => ({ ...current, [key]: undefined }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    // Lightweight abuse protection for authenticated complaint forms.
    if (honeypot.trim() || Date.now() - openedAt < 1500) {
      setError("Please wait a moment and try again.");
      return;
    }

    const errors = validateComplaint({ roomNumber, departmentId, title, description, photoFile });
    setFieldErrors(errors);
    const firstInvalid = Object.keys(errors)[0];
    if (firstInvalid) {
      setError("Please check the highlighted fields.");
      formRef.current?.querySelector<HTMLElement>(`[data-field="${firstInvalid}"]`)?.focus();
      return;
    }
    if (!student || !tower) return;

    const department = departments.find((d) => d.id === departmentId);
    if (!department) {
      setFieldErrors({ departmentId: "Please select a valid issue category." });
      return;
    }

    setSubmitting(true);
    try {
      const possibleDuplicates = await findPotentialDuplicateReports({
        studentId: student.uid,
        towerId: tower.id,
        roomNumber,
        departmentId: department.id,
        title,
        description,
      });
      if (possibleDuplicates.length > 0) {
        const summary = possibleDuplicates
          .map((item) => `• ${item.title} (${item.status.replace("_", " ")})`)
          .join("\n");
        const continueAnyway = window.confirm(
          `You may already have a similar active complaint for this room:\n\n${summary}\n\nDo you still want to submit a new complaint?`
        );
        if (!continueAnyway) {
          setSubmitting(false);
          return;
        }
      }
      const reportId = await submitReport({
        studentId: student.uid,
        studentName: student.name,
        studentRoomNumber: student.roomNumber,
        towerId: tower.id,
        towerName: tower.name,
        roomNumber,
        departmentId: department.id,
        departmentName: department.name,
        title,
        description,
        priority,
        photoFile,
      });
      navigate(`/student/confirmation/${reportId}`, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Your complaint could not be submitted. Please try again."
      );
      setSubmitting(false);
    }
  }

  const describedBy = (key: keyof FieldErrors, help?: string) =>
    [fieldErrors[key] ? `err-${key}` : null, help].filter(Boolean).join(" ") || undefined;

  return (
    <div className="sp-page">
      <Link to="/student" className="link-button sp-back"><Icon name="arrowLeft" size={16} /> Change tower</Link>
      <div className="page-header sp-hero">
        <p className="sp-eyebrow"><Icon name="pin" size={14} /> {tower.name}</p>
        <h1>Describe the issue</h1>
        <p>Fields marked <span aria-hidden="true">*</span><span className="sr-only">with an asterisk</span> are required. You can follow the complaint from <strong>My complaints</strong> once it is submitted.</p>
      </div>

      <ReportSteps current={2} />

      <form ref={formRef} onSubmit={handleSubmit} className="sp-form" autoComplete="off" noValidate aria-busy={submitting}>
        <label className="form-honeypot" aria-hidden="true">
          <span>Leave this field empty</span>
          <input tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
        </label>

        <fieldset className="sp-fieldset">
          <legend>Where is it?</legend>
          <div className="sp-grid-2">
            <div className="sp-readonly">
              <span>Tower</span>
              <strong>{tower.name}</strong>
            </div>
            <label className={`field${fieldErrors.roomNumber ? " has-error" : ""}`}>
              <span>Room or area *</span>
              <input
                data-field="roomNumber"
                required
                value={roomNumber}
                maxLength={ROOM_MAX}
                placeholder="e.g. 204 or Ground-floor washroom"
                aria-invalid={Boolean(fieldErrors.roomNumber)}
                aria-describedby={describedBy("roomNumber")}
                onChange={(e) => { setRoomNumber(e.target.value); clearFieldError("roomNumber"); }}
              />
              {fieldErrors.roomNumber && <small className="sp-field-error" id="err-roomNumber">{fieldErrors.roomNumber}</small>}
            </label>
          </div>
        </fieldset>

        <fieldset className="sp-fieldset">
          <legend>What is wrong?</legend>
          <label className={`field${fieldErrors.departmentId ? " has-error" : ""}`}>
            <span>Issue category *</span>
            <select
              data-field="departmentId"
              required
              value={departmentId}
              aria-invalid={Boolean(fieldErrors.departmentId)}
              aria-describedby={describedBy("departmentId")}
              onChange={(e) => { setDepartmentId(e.target.value); clearFieldError("departmentId"); }}
            >
              <option value="" disabled>Choose a category</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
            {departments.length === 0 && <small className="field-help">No categories are configured yet. Please contact the administrator.</small>}
            {fieldErrors.departmentId && <small className="sp-field-error" id="err-departmentId">{fieldErrors.departmentId}</small>}
          </label>

          <label className={`field${fieldErrors.title ? " has-error" : ""}`}>
            <span className="sp-label-row">Short title * <em>{title.length}/{TITLE_MAX}</em></span>
            <input
              data-field="title"
              required
              value={title}
              maxLength={TITLE_MAX}
              placeholder="e.g. Leaking tap in the bathroom"
              aria-invalid={Boolean(fieldErrors.title)}
              aria-describedby={describedBy("title")}
              onChange={(e) => { setTitle(e.target.value); clearFieldError("title"); }}
            />
            {fieldErrors.title && <small className="sp-field-error" id="err-title">{fieldErrors.title}</small>}
          </label>

          <label className={`field${fieldErrors.description ? " has-error" : ""}`}>
            <span className="sp-label-row">Details * <em>{description.length}/{DESCRIPTION_MAX}</em></span>
            <textarea
              data-field="description"
              required
              rows={5}
              value={description}
              maxLength={DESCRIPTION_MAX}
              placeholder="What happened, since when, and anything the team should know before visiting."
              aria-invalid={Boolean(fieldErrors.description)}
              aria-describedby={describedBy("description")}
              onChange={(e) => { setDescription(e.target.value); clearFieldError("description"); }}
            />
            {fieldErrors.description && <small className="sp-field-error" id="err-description">{fieldErrors.description}</small>}
          </label>
        </fieldset>

        <fieldset className="sp-fieldset">
          <legend>How urgent is it?</legend>
          <div className="sp-priority" role="radiogroup" aria-label="Priority">
            {PRIORITIES.map((p) => (
              <label key={p.value} className={`sp-priority__option${priority === p.value ? " is-selected" : ""} is-${p.value}`}>
                <input
                  type="radio"
                  name="priority"
                  value={p.value}
                  checked={priority === p.value}
                  onChange={() => setPriority(p.value)}
                />
                <strong>{p.label}</strong>
                <small>{p.hint}</small>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="sp-fieldset">
          <legend>Photo <span className="sp-optional">Optional</span></legend>
          {!isMediaUploadEnabled() ? (
            <p className="field-help">Photo uploads are currently disabled by the administrator.</p>
          ) : photoFile ? (
            <div className={`sp-photo${fieldErrors.photo ? " has-error" : ""}`}>
              {photoPreview && <img src={photoPreview} alt="Selected evidence preview" />}
              <div className="sp-photo__meta">
                <strong>{photoFile.name}</strong>
                <small>{(photoFile.size / 1024 / 1024).toFixed(2)} MB</small>
                <button type="button" className="btn btn--secondary btn--sm" onClick={() => { setPhotoFile(null); clearFieldError("photo"); if (fileInput.current) fileInput.current.value = ""; }}>
                  Remove photo
                </button>
              </div>
            </div>
          ) : (
            <label className="sp-dropzone">
              <Icon name="image" size={26} strokeWidth={1.5} />
              <strong>Add a photo</strong>
              <small>JPG, PNG or WebP · up to 5 MB</small>
              <input
                ref={fileInput}
                data-field="photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                aria-describedby={describedBy("photo", "photo-help")}
                onChange={(e) => { setPhotoFile(e.target.files?.[0] ?? null); clearFieldError("photo"); }}
              />
            </label>
          )}
          <small className="field-help" id="photo-help">A clear photo helps the team arrive with the right tools. Photos are stored privately in CampusFix storage.</small>
          {fieldErrors.photo && <small className="sp-field-error" id="err-photo">{fieldErrors.photo}</small>}
        </fieldset>

        {error && (
          <div className="form-error" role="alert">
            {error}
          </div>
        )}

        <div className="sp-submit">
          <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
            {submitting ? <><span className="button-spinner" aria-hidden="true" /> Submitting…</> : <>Submit complaint <Icon name="arrowRight" size={18} /></>}
          </button>
          <small>Your name and room are attached so the team can reach you.</small>
        </div>
      </form>
    </div>
  );
}
