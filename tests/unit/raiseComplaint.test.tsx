import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const student = { uid: "stu-1", name: "Asha", role: "student", roomNumber: "204" };
vi.mock("../../src/context/AuthContext", () => ({ useAuth: () => ({ firebaseUser: { uid: "stu-1" }, profile: student, status: "ready" }) }));
vi.mock("../../src/services/towerService", () => ({ listActiveTowers: vi.fn(async () => [{ id: "t1", name: "Tower A" }]) }));
vi.mock("../../src/services/departmentService", () => ({ listActiveDepartments: vi.fn(async () => [{ id: "d1", name: "Plumbing" }, { id: "d2", name: "Electrical" }]) }));
const svc = vi.hoisted(() => ({ submitReport: vi.fn(async () => "new-report-id"), findPotentialDuplicateReports: vi.fn(async () => [] as unknown[]) }));
vi.mock("../../src/services/reportService", () => svc);
vi.mock("../../src/services/mediaService", () => ({ isMediaUploadEnabled: () => true }));

import { RaiseComplaintPage } from "../../src/pages/student/RaiseComplaintPage";

function renderForm() {
  return render(
    <MemoryRouter initialEntries={["/student/raise/t1"]}>
      <Routes>
        <Route path="/student/raise/:towerId" element={<RaiseComplaintPage />} />
        <Route path="/student/confirmation/:reportId" element={<p>confirmation</p>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("raise complaint form", () => {
  beforeEach(() => { vi.clearAllMocks(); vi.spyOn(Date, "now").mockReturnValue(1_000_000); });

  it("shows field-level errors and does not submit an incomplete complaint", async () => {
    renderForm();
    await screen.findByRole("heading", { name: "Describe the issue" });
    (Date.now as unknown as ReturnType<typeof vi.fn>).mockReturnValue(1_010_000);
    await userEvent.click(screen.getByRole("button", { name: /submit complaint/i }));
    expect(await screen.findByText("Choose the type of issue.")).toBeInTheDocument();
    expect(screen.getByText("Give the issue a short title.")).toBeInTheDocument();
    expect(screen.getByLabelText(/Short title/)).toHaveAttribute("aria-invalid", "true");
    expect(svc.submitReport).not.toHaveBeenCalled();
  });

  it("submits the existing report payload and opens the confirmation", async () => {
    renderForm();
    await screen.findByRole("heading", { name: "Describe the issue" });
    expect(screen.getByLabelText(/Room or area/)).toHaveValue("204"); // prefilled from profile
    await userEvent.selectOptions(screen.getByLabelText(/Issue category/), "d2");
    await userEvent.type(screen.getByLabelText(/Short title/), "Corridor light flickering");
    await userEvent.type(screen.getByLabelText(/Details/), "The third floor light flickers every night.");
    await userEvent.click(screen.getByRole("radio", { name: /Urgent/ }));
    (Date.now as unknown as ReturnType<typeof vi.fn>).mockReturnValue(1_010_000);
    await userEvent.click(screen.getByRole("button", { name: /submit complaint/i }));

    await waitFor(() => expect(svc.submitReport).toHaveBeenCalledTimes(1));
    expect(svc.submitReport).toHaveBeenCalledWith({
      studentId: "stu-1", studentName: "Asha", studentRoomNumber: "204",
      towerId: "t1", towerName: "Tower A", roomNumber: "204",
      departmentId: "d2", departmentName: "Electrical",
      title: "Corridor light flickering", description: "The third floor light flickers every night.",
      priority: "urgent", photoFile: null,
    });
    expect(await screen.findByText("confirmation")).toBeInTheDocument();
  });

  it("blocks submissions made faster than a person could type (existing bot guard)", async () => {
    renderForm();
    await screen.findByRole("heading", { name: "Describe the issue" });
    await userEvent.click(screen.getByRole("button", { name: /submit complaint/i }));
    expect(await screen.findByText(/wait a moment/i)).toBeInTheDocument();
    expect(svc.submitReport).not.toHaveBeenCalled();
  });

  it("shows a readable duplicate warning with real line breaks", async () => {
    svc.findPotentialDuplicateReports.mockResolvedValueOnce([{ title: "Old leak", status: "in_progress" }]);
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    renderForm();
    await screen.findByRole("heading", { name: "Describe the issue" });
    await userEvent.selectOptions(screen.getByLabelText(/Issue category/), "d1");
    await userEvent.type(screen.getByLabelText(/Short title/), "Leaking tap");
    await userEvent.type(screen.getByLabelText(/Details/), "Still leaking after a week.");
    (Date.now as unknown as ReturnType<typeof vi.fn>).mockReturnValue(1_010_000);
    await userEvent.click(screen.getByRole("button", { name: /submit complaint/i }));
    await waitFor(() => expect(confirm).toHaveBeenCalled());
    expect(confirm.mock.calls[0][0]).toContain("\n• Old leak (in progress)");
    expect(confirm.mock.calls[0][0]).not.toContain("\\n");
    expect(svc.submitReport).not.toHaveBeenCalled();
  });
});
