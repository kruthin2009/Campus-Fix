import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

vi.mock("../../src/context/AuthContext", () => ({ useAuth: () => ({ firebaseUser: { uid: "stu-1" }, profile: null, status: "ready" }) }));
const reports = [
  { id: "r1", title: "Tap leaking", status: "in_progress", priority: "high", towerName: "Tower A", roomNumber: "204", departmentName: "Plumbing" },
  { id: "r2", title: "Wi-Fi drops", status: "completed", priority: "low", towerName: "Tower A", roomNumber: "204", departmentName: "IT" },
  { id: "r3", title: "Sparks", status: "rejected", priority: "urgent", towerName: "Tower A", roomNumber: "204", departmentName: "Electrical" },
];
vi.mock("../../src/services/reportService", () => ({
  subscribeToStudentReports: (_uid: string, cb: (r: unknown[]) => void) => { cb(reports); return () => undefined; },
}));

import { MyComplaintsPage } from "../../src/pages/student/MyComplaintsPage";

describe("My complaints", () => {
  it("lists the student's complaints with their real status and filters them", async () => {
    render(<MemoryRouter><MyComplaintsPage /></MemoryRouter>);
    expect(screen.getAllByRole("link", { name: /View/ })).toHaveLength(3);
    expect(screen.getByText("In Progress")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /^Open/ }));
    expect(screen.getByText("Tap leaking")).toBeInTheDocument();
    expect(screen.queryByText("Wi-Fi drops")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /^Closed/ }));
    expect(screen.getByText("Sparks")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Sparks/ })).toHaveAttribute("href", "/student/complaints/r3");
  });
});
