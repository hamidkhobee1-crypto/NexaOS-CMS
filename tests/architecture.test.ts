import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("runtime receives only runtime database credentials", async () => {
  const env = await readFile("apps/web/wrangler.jsonc", "utf8");
  assert.doesNotMatch(env, /MIGRATION_AUTH_TOKEN|CLOUDFLARE_API_TOKEN/);
  // `react-router build` (vite plugin) bundles workers/app.ts as the entry.
  assert.match(env, /"main"\s*:\s*"\.\.\/\.\.\/workers\/app\.ts"/);
  const deployConfig = await readFile("apps/web/wrangler.deploy.jsonc", "utf8");
  assert.match(deployConfig, /"main"\s*:\s*"\.\.\/\.\.\/build\/server\/index\.js"/);
  const workflow = await readFile(".github/workflows/deploy.yml", "utf8");
  assert.ok(workflow.includes("wrangler.deploy.jsonc"), "deploy steps must use the pre-bundled entry config");
});

test("extensions are not configured for arbitrary code execution", async () => {
  const readme = await readFile("README.md", "utf8");
  assert.match(readme, /declarative/i);
  assert.match(readme, /arbitrary uploaded executable code/i);
});

test("migration filenames use ordered immutable identifiers", async () => {
  const { readdir } = await import("node:fs/promises");
  const files = await readdir("packages/database/migrations");
  assert.ok(files.length > 0);
  assert.ok(files.every((file) => /^\d{4}_[a-z0-9_]+\.sql$/.test(file)));
});


test("initial installation uses one atomic write batch with direct inserts", async () => {
  const setup = await readFile("apps/web/app/routes/setup.tsx", "utf8");
  assert.match(setup, /INSERT INTO users[\s\S]*?VALUES/);
  assert.match(setup, /INSERT INTO system_installation[\s\S]*?VALUES/);
  assert.match(setup, /\], "immediate"\)/);
  assert.doesNotMatch(setup, /INSERT INTO users[\s\S]*?SELECT \?/);
});

test("state-changing routes use bounded forms and logout validates origin", async () => {
  const { readdir } = await import("node:fs/promises");
  const routes = await readdir("apps/web/app/routes");
  for (const route of routes.filter((file) => file.endsWith(".ts") || file.endsWith(".tsx"))) {
    const source = await readFile(`apps/web/app/routes/${route}`, "utf8");
    assert.doesNotMatch(source, /request\.formData\s*\(/);
  }
  const logout = await readFile("apps/web/app/routes/logout.ts", "utf8");
  assert.match(logout, /assertSameOrigin\(request\)/);
});


test("page builder does not emit inline styles under the strict CSP", async () => {
  const component = await readFile("apps/web/app/components/page-blocks.tsx", "utf8");
  const headers = await readFile("packages/security/src/headers.ts", "utf8");
  assert.doesNotMatch(component, /\bstyle=\{\{/);
  assert.match(component, /builder-spacer-\$\{height\}/);
  assert.match(headers, /style-src 'self'/);
});


test("audit log is administrator-only, paginated, and read-only", async () => {
  const audit = await readFile("apps/web/app/routes/admin-audit.tsx", "utf8");
  const routes = await readFile("apps/web/app/routes.ts", "utf8");
  const layout = await readFile("apps/web/app/routes/admin.tsx", "utf8");
  assert.match(audit, /requireMinimumRole\(session, "administrator"\)/);
  assert.match(audit, /LIMIT \? OFFSET \?/);
  assert.match(audit, /ACTION_FILTERS/);
  assert.doesNotMatch(audit, /export async function action/);
  assert.match(routes, /route\("audit", "routes\/admin-audit\.tsx"\)/);
  assert.match(layout, /session\.role === "owner" \|\| session\.role === "administrator"/);
});

test("successful login and logout append audit events", async () => {
  const login = await readFile("apps/web/app/routes/login.tsx", "utf8");
  const logout = await readFile("apps/web/app/routes/logout.ts", "utf8");
  assert.match(login, /'login\.succeeded'/);
  assert.match(logout, /action: "session\.terminated"/);
});
