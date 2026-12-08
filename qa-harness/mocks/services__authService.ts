export * from "../../src/services/authService.ts?real";
export async function logout() { localStorage.setItem("qa-role", "signed-out"); location.href = "/login"; }
