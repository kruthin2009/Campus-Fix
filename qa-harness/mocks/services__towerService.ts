export * from "../../src/services/towerService.ts?real";
import { towers } from "./data";
export async function listActiveTowers() { return towers; }
export function subscribeToActiveTowers(cb: (t: typeof towers) => void) { setTimeout(() => cb(towers), 150); return () => undefined; }
