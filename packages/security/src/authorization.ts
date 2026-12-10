import type { AuthenticatedSession } from "./session";

const ROLE_RANK: Record<AuthenticatedSession["role"], number> = {
  viewer: 10,
  author: 20,
  editor: 30,
  administrator: 40,
  owner: 50,
};

export function requireMinimumRole(
  session: AuthenticatedSession,
  minimum: AuthenticatedSession["role"],
): void {
  if (ROLE_RANK[session.role] < ROLE_RANK[minimum]) {
    throw new Response("You do not have permission to perform this action.", { status: 403 });
  }
}
