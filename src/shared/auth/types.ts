import type { Role } from "@prisma/client";

/** Who is performing an operation. Services receive this and never read cookies or headers. */
export type Actor = {
  id: string;
  /** The user's role row, including its permission flags. */
  role: Role;
  /** Symbolic lodge the user belongs to. */
  lodgeId: string | null;
  /** Lodge this user administers (any type). It is the reach of lodge-scoped administrators. */
  adminLodgeId: string | null;
};
