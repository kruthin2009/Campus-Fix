export * from "../../src/services/reportService.ts?real";
import { reports, updates } from "./data";
import type { Report } from "../../src/types/models";
export async function findPotentialDuplicateReports() { return []; }
export async function submitReport(input: { title: string }) { (window as unknown as { __qaSubmitted: unknown }).__qaSubmitted = input; return "DEMO-1042"; }
export async function getReport(id: string) { return reports.find((r) => r.id === id) ?? null; }
export function subscribeToReport(id: string, cb: (r: Report | null) => void) { setTimeout(() => cb(reports.find((r) => r.id === id) ?? null), 60); return () => undefined; }
export function subscribeToStudentReports(_uid: string, cb: (r: Report[]) => void) { setTimeout(() => cb(localStorage.getItem("qa-empty") ? [] : reports), 120); return () => undefined; }
export function subscribeToReportUpdates(_id: string, cb: (u: typeof updates) => void) { setTimeout(() => cb(updates), 60); return () => undefined; }
export async function requestReportReopen() { return; }
export async function submitReview() { return; }
