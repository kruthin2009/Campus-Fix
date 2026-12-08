export * from "../../src/services/userService.ts?real";
import { users } from "./data";
export async function getUserProfile(uid: string) { return Object.values(users).find((u) => u.uid === uid) ?? null; }
