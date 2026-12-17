import { cloudflare } from "@cloudflare/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

export default defineConfig({
  publicDir: "apps/web/public",
  plugins: [cloudflare({ configPath: "apps/web/wrangler.jsonc", viteEnvironment: { name: "ssr" } }), reactRouter()],
});
