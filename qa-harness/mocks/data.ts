// DEMO DATA FOR LAYOUT QA ONLY — not real users, complaints or statistics.
import type { Report, ReportUpdate, Tower, Department, UserProfile } from "../../src/types/models";

const ts = (daysAgo: number) => { const d = new Date(Date.now() - daysAgo * 864e5); return { toDate: () => d, toMillis: () => d.getTime(), seconds: Math.floor(d.getTime() / 1000), nanoseconds: 0 } as never; };

export function qaRole(): string { try { return localStorage.getItem("qa-role") ?? "student"; } catch { return "student"; } }

export const users: Record<string, UserProfile> = {
  student: { id: "qa-student", uid: "qa-student", name: "Demo Student", email: "student@demo.invalid", role: "student", isActive: true, studentId: "S-0001", rollNumber: "R-01", roomNumber: "204", className: "B.Tech", semester: "5", createdAt: ts(40), updatedAt: ts(1) } as UserProfile,
  operations: { id: "qa-worker", uid: "qa-worker", name: "Demo Worker", email: "worker@demo.invalid", role: "operations", isActive: true, workerId: "W-1", workerType: "Plumber", teamId: "t1", teamName: "Plumbing", createdAt: ts(40), updatedAt: ts(1) } as UserProfile,
  admin: { id: "qa-admin", uid: "qa-admin", name: "Demo Admin", email: "admin@demo.invalid", role: "administrator", isActive: true, createdAt: ts(40), updatedAt: ts(1) } as UserProfile,
};

export const towers: Tower[] = [
  { id: "t-a", name: "Tower A — Boys Hostel", number: 1, description: "Floors 1–8 · rooms 101–820", imageUrl: null, isActive: true, createdAt: ts(90), updatedAt: ts(5) },
  { id: "t-b", name: "Tower B — Girls Hostel", number: 2, description: "Floors 1–8", imageUrl: null, isActive: true, createdAt: ts(90), updatedAt: ts(5) },
  { id: "t-c", name: "Academic Block", number: 3, description: "Classrooms, labs and library", imageUrl: null, isActive: true, createdAt: ts(90), updatedAt: ts(5) },
];
export const departments: Department[] = [
  { id: "d-plumb", name: "Water & plumbing", isActive: true, createdAt: ts(90), updatedAt: ts(5) },
  { id: "d-elec", name: "Electrical", isActive: true, createdAt: ts(90), updatedAt: ts(5) },
  { id: "d-wifi", name: "Wi-Fi & IT", isActive: true, createdAt: ts(90), updatedAt: ts(5) },
];
const base = { studentId: "qa-student", studentName: "Demo Student", studentRoomNumber: "204", towerId: "t-a", towerName: "Tower A — Boys Hostel", photoUrl: null, resolution: null, review: null } as const;
export const reports: Report[] = [
  { ...base, id: "DEMO-1042", roomNumber: "204", departmentId: "d-plumb", departmentName: "Water & plumbing", title: "Bathroom tap leaking continuously", description: "The cold tap in the attached bathroom has been leaking since Monday night and the floor stays wet.", priority: "high", status: "in_progress", assignedTeamId: "t1", assignedTeamName: "Plumbing", assignedWorkerId: "qa-worker", assignedWorkerName: "Demo Worker", createdAt: ts(2), updatedAt: ts(0) } as Report,
  { ...base, id: "DEMO-1038", roomNumber: "Corridor F3", departmentId: "d-elec", departmentName: "Electrical", title: "Corridor light flickering near stairwell", description: "Third-floor corridor tube light flickers at night.", priority: "medium", status: "submitted", assignedTeamId: null, assignedTeamName: null, assignedWorkerId: null, assignedWorkerName: null, createdAt: ts(1), updatedAt: ts(1) } as Report,
  { ...base, id: "DEMO-1021", roomNumber: "204", departmentId: "d-wifi", departmentName: "Wi-Fi & IT", title: "Wi-Fi drops every evening", description: "Connection drops between 8pm and 11pm.", priority: "low", status: "completed", assignedTeamId: "t2", assignedTeamName: "IT", assignedWorkerId: "w2", assignedWorkerName: "IT Desk", createdAt: ts(9), updatedAt: ts(3), resolution: { resolutionDescription: "Access point on floor 2 replaced.", photoUrl: null } } as unknown as Report,
  { ...base, id: "DEMO-0998", roomNumber: "204", departmentId: "d-elec", departmentName: "Electrical", title: "Switchboard sparks when fan is on", description: "Sparks visible.", priority: "urgent", status: "rejected", assignedTeamId: null, assignedTeamName: null, assignedWorkerId: null, assignedWorkerName: null, createdAt: ts(20), updatedAt: ts(18) } as Report,
];
export const updates: ReportUpdate[] = [
  { id: "u1", message: "Complaint submitted", statusAtUpdate: "submitted", authorId: "qa-student", authorName: "Demo Student", authorRole: "student", createdAt: ts(2) },
  { id: "u2", message: "Assigned to Plumbing team", statusAtUpdate: "assigned", authorId: "qa-admin", authorName: "Demo Admin", authorRole: "administrator", createdAt: ts(1) },
  { id: "u3", message: "Visited; replacement washer ordered", statusAtUpdate: "in_progress", authorId: "qa-worker", authorName: "Demo Worker", authorRole: "operations", createdAt: ts(0) },
];
