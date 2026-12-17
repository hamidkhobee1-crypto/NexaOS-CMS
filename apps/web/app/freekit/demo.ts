// Local development demo data — active only when FREEKIT_DEMO=1 is set in .dev.vars.
// Never active in production deployments.
import type { SiteToolState } from "../../../../packages/tools/src/site-tools";

export const DEMO_SITE = { id: "freekit-demo", name: "FreeKit" } as const;

export function demoToolState(): SiteToolState {
  return { active: true, disabled: new Set<string>() };
}
