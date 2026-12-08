import { describe, expect, it } from "vitest";
import { validateComplaint } from "../../src/pages/student/complaintValidation";

const valid = { roomNumber: "204", departmentId: "d1", title: "Leaking tap", description: "The tap has leaked since Monday.", photoFile: null };

describe("validateComplaint", () => {
  it("accepts a complete complaint", () => {
    expect(validateComplaint(valid)).toEqual({});
  });
  it("requires location, category, title and description", () => {
    const errors = validateComplaint({ roomNumber: " ", departmentId: "", title: "", description: "", photoFile: null });
    expect(Object.keys(errors).sort()).toEqual(["departmentId", "description", "roomNumber", "title"]);
  });
  it("enforces the 40-character room limit used by firestore.rules", () => {
    expect(validateComplaint({ ...valid, roomNumber: "x".repeat(41) }).roomNumber).toBeTruthy();
  });
  it("rejects unsupported or oversized photos (storage.rules: ≤5 MB, jpeg/png/webp)", () => {
    const gif = new File(["x"], "a.gif", { type: "image/gif" });
    expect(validateComplaint({ ...valid, photoFile: gif }).photo).toMatch(/JPG, PNG or WebP/);
    const big = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "a.jpg", { type: "image/jpeg" });
    expect(validateComplaint({ ...valid, photoFile: big }).photo).toMatch(/5 MB/);
    const ok = new File(["x"], "a.webp", { type: "image/webp" });
    expect(validateComplaint({ ...valid, photoFile: ok }).photo).toBeUndefined();
  });
});
