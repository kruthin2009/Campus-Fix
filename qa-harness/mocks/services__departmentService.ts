export * from "../../src/services/departmentService.ts?real";
import { departments } from "./data";
export async function listActiveDepartments() { return departments; }
