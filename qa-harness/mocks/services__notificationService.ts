export * from "../../src/services/notificationService.ts?real";
export function subscribeToUserNotifications(_uid: string, cb: (n: unknown[]) => void) {
  setTimeout(() => cb([{ id: "n1", userId: "x", type: "report_updated", title: "Complaint in progress", message: "Demo notification for layout QA.", isRead: false, createdAt: { toDate: () => new Date() } }]), 50);
  return () => undefined;
}
export async function markNotificationRead() { return; }
export async function markAllNotificationsRead() { return; }
