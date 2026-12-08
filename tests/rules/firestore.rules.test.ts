import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, serverTimestamp, collection, addDoc } from "firebase/firestore";

let env: RulesTestEnvironment;

const users = {
  stu1: { uid: "stu1", role: "student" },
  stu2: { uid: "stu2", role: "student" },
  worker: { uid: "wk1", role: "operations", teamId: "team-a" },
  otherWorker: { uid: "wk2", role: "operations", teamId: "team-b" },
  admin: { uid: "adm1", role: "administrator" },
};

function newReport(studentId: string, overrides: Record<string, unknown> = {}) {
  return {
    id: "", studentId, studentName: "Student", studentRoomNumber: "204",
    towerId: "t1", towerName: "Tower A", roomNumber: "204",
    departmentId: "d1", departmentName: "Plumbing",
    title: "Leaking tap", description: "Leaking since Monday.", priority: "medium", status: "submitted",
    photoUrl: null, assignedTeamId: null, assignedTeamName: null, assignedWorkerId: null, assignedWorkerName: null,
    resolution: null, review: null, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    ...overrides,
  };
}
const db = (uid: string) => env.authenticatedContext(uid).firestore();

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "campusfix-rules-test",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});
afterAll(async () => { await env?.cleanup(); });
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const f = ctx.firestore();
    for (const u of Object.values(users)) await setDoc(doc(f, "users", u.uid), { ...u, id: u.uid, name: u.uid, email: `${u.uid}@x.test`, isActive: true });
    await setDoc(doc(f, "reports", "r-stu1"), { ...newReport("stu1"), status: "assigned", assignedTeamId: "team-a", assignedWorkerId: "wk1" });
    await setDoc(doc(f, "reports", "r-done"), { ...newReport("stu1"), status: "completed", assignedWorkerId: "wk1" });
  });
});

describe("reports: student submission", () => {
  it("a student can create their own complaint in the existing shape", async () => {
    await assertSucceeds(addDoc(collection(db("stu1"), "reports"), newReport("stu1")));
  });
  it("cannot create a complaint for another student", async () => {
    await assertFails(addDoc(collection(db("stu1"), "reports"), newReport("stu2")));
  });
  it("cannot self-assign or pre-set status", async () => {
    await assertFails(addDoc(collection(db("stu1"), "reports"), newReport("stu1", { status: "completed" })));
    await assertFails(addDoc(collection(db("stu1"), "reports"), newReport("stu1", { assignedWorkerId: "wk1" })));
  });
  it("rejects over-long titles (>120)", async () => {
    await assertFails(addDoc(collection(db("stu1"), "reports"), newReport("stu1", { title: "x".repeat(121) })));
  });
  it("workers and admins cannot create student complaints", async () => {
    await assertFails(addDoc(collection(db("wk1"), "reports"), newReport("wk1")));
  });
  it("unauthenticated users cannot read or write", async () => {
    const anon = env.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(anon, "reports", "r-stu1")));
    await assertFails(addDoc(collection(anon, "reports"), newReport("stu1")));
  });
});

describe("reports: visibility", () => {
  it("owner can read; another student cannot", async () => {
    await assertSucceeds(getDoc(doc(db("stu1"), "reports", "r-stu1")));
    await assertFails(getDoc(doc(db("stu2"), "reports", "r-stu1")));
  });
  it("assigned worker can read; unrelated worker cannot", async () => {
    await assertSucceeds(getDoc(doc(db("wk1"), "reports", "r-stu1")));
    await assertFails(getDoc(doc(db("wk2"), "reports", "r-stu1")));
  });
  it("administrator can read any report", async () => {
    await assertSucceeds(getDoc(doc(db("adm1"), "reports", "r-stu1")));
  });
});

describe("reports: workflow updates", () => {
  it("admin can assign", async () => {
    await assertSucceeds(updateDoc(doc(db("adm1"), "reports", "r-stu1"), { assignedTeamId: "team-b", status: "assigned", updatedAt: serverTimestamp() }));
  });
  it("assigned worker may change only status/resolution", async () => {
    await assertSucceeds(updateDoc(doc(db("wk1"), "reports", "r-stu1"), { status: "in_progress", updatedAt: serverTimestamp() }));
    await assertFails(updateDoc(doc(db("wk1"), "reports", "r-stu1"), { assignedWorkerId: "wk2" }));
  });
  it("unrelated worker cannot update", async () => {
    await assertFails(updateDoc(doc(db("wk2"), "reports", "r-stu1"), { status: "in_progress", updatedAt: serverTimestamp() }));
  });
  it("student cannot change status, only review a completed complaint", async () => {
    await assertFails(updateDoc(doc(db("stu1"), "reports", "r-stu1"), { status: "closed" }));
    await assertSucceeds(updateDoc(doc(db("stu1"), "reports", "r-done"), { review: { rating: 5, feedback: "", reviewedBy: "stu1" }, updatedAt: serverTimestamp() }));
  });
  it("assigned worker can add a timeline update; student cannot", async () => {
    const u = { id: "", message: "On my way", statusAtUpdate: "in_progress", authorId: "wk1", authorName: "w", authorRole: "operations", createdAt: serverTimestamp() };
    await assertSucceeds(addDoc(collection(db("wk1"), "reports", "r-stu1", "updates"), u));
    await assertFails(addDoc(collection(db("stu1"), "reports", "r-stu1", "updates"), u));
  });
});

describe("users: role escalation", () => {
  it("a student cannot change their own role", async () => {
    await assertFails(updateDoc(doc(db("stu1"), "users", "stu1"), { role: "administrator" }));
  });
  it("a new self-registered profile must be a student", async () => {
    const f = db("newbie");
    const base = { id: "newbie", uid: "newbie", name: "N", email: "n@x.test", isActive: true, studentId: "S1", rollNumber: "R1", createdAt: serverTimestamp(), updatedAt: serverTimestamp() };
    await assertFails(setDoc(doc(f, "users", "newbie"), { ...base, role: "administrator" }));
    await assertSucceeds(setDoc(doc(f, "users", "newbie"), { ...base, role: "student" }));
  });
  it("students cannot read other users", async () => {
    await assertFails(getDoc(doc(db("stu1"), "users", "stu2")));
  });
});

describe("users: Google sign-in student onboarding", () => {
  // A brand-new Google account has an Auth user but NO users/{uid} document.
  const newProfile = (uid: string, overrides: Record<string, unknown> = {}) => ({
    uid, name: "New Student", email: `${uid}@gmail.test`, role: "student", phone: "", isActive: true,
    studentId: "S-1", rollNumber: "R-1", roomNumber: "204", className: "B.Tech", semester: "3",
    createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
    ...overrides,
  });

  it("a new Google user can create their OWN student profile", async () => {
    await assertSucceeds(setDoc(doc(db("g-new"), "users", "g-new"), newProfile("g-new")));
  });
  it("cannot self-create an operations or administrator profile", async () => {
    await assertFails(setDoc(doc(db("g-new"), "users", "g-new"), newProfile("g-new", { role: "operations" })));
    await assertFails(setDoc(doc(db("g-new"), "users", "g-new"), newProfile("g-new", { role: "administrator" })));
    await assertFails(setDoc(doc(db("g-new"), "users", "g-new"), newProfile("g-new", { role: "admin" })));
  });
  it("cannot create a profile document for a different uid", async () => {
    await assertFails(setDoc(doc(db("g-new"), "users", "someone-else"), newProfile("someone-else")));
  });
  it("cannot smuggle extra fields (e.g. teamId) into a self-created profile", async () => {
    await assertFails(setDoc(doc(db("g-new"), "users", "g-new"), newProfile("g-new", { teamId: "team-a" })));
  });
  it("an existing student cannot overwrite their profile to change role", async () => {
    await assertFails(setDoc(doc(db("stu1"), "users", "stu1"), newProfile("stu1", { role: "administrator" })));
    await assertFails(updateDoc(doc(db("stu1"), "users", "stu1"), { role: "administrator" }));
  });
  it("an existing worker cannot re-create themselves as a student", async () => {
    await assertFails(setDoc(doc(db("wk1"), "users", "wk1"), newProfile("wk1")));
  });
});
