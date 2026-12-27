import { defineConfig } from 'astro/config';

// SITE_URL and BASE_PATH are set by the publish workflow. Locally the site lives at /.
export default defineConfig({
  site: process.env.SITE_URL || undefined,
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  // The content security policy allows no inline scripts, so none may be inlined.
  vite: { build: { assetsInlineLimit: 0 } },
});
