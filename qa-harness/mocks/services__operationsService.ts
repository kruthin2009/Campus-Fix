export * from "../../src/services/operationsService.ts?real";
export async function listAnnouncements() { return [{ id: "a1", title: "Water supply maintenance — Tower A", message: "Demo announcement for layout QA.", audience: "all", isActive: true, createdAt: { toDate: () => new Date() } }]; }
