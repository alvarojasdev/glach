/** Code of the hidden system-account role. It is never listed, assigned or edited from the UI. */
export const SUPER_ADMIN_ROLE_CODE = "SUPER_ADMIN";

export const GRAND_OFFICER_ADMIN_ROLE_CODE = "SUPER_ADMIN_GRAND_OFFICER";
export const LODGE_ADMIN_ROLE_CODE = "SUPER_ADMIN_LODGE";
/** The base role of every member: whatever is shared with it is shared with everyone. */
export const BROTHER_ROLE_CODE = "BROTHER";

/** The three sign-in screens. Each account can only sign in through the one that matches its role. */
export type LoginPortal = "superadmin" | "lodge-admin" | "member";

export const loginPortals: LoginPortal[] = ["superadmin", "lodge-admin", "member"];

export const loginPortalPaths: Record<LoginPortal, string> = {
  superadmin: "/login/management",
  "lodge-admin": "/login/lodges",
  member: "/login",
};

export function isLoginPortal(value: unknown): value is LoginPortal {
  return typeof value === "string" && (loginPortals as string[]).includes(value);
}

/** Which sign-in screen an account must use, decided by its role code. */
export function loginPortalForRole(roleCode: string): LoginPortal {
  if (roleCode === SUPER_ADMIN_ROLE_CODE || roleCode === GRAND_OFFICER_ADMIN_ROLE_CODE) return "superadmin";
  if (roleCode === LODGE_ADMIN_ROLE_CODE) return "lodge-admin";
  return "member";
}
