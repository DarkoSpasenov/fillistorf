// @ts-check
import { defineConfig } from 'astro/config';

/**
 * Configuration Astro — génération 100 % statique pour hébergement Apache/PHP (Infomaniak).
 * SITE_URL   : URL publique (canonicals, sitemap, Open Graph). Ex. https://www.fillistorf.ch
 * INDEXABLE  : "true" uniquement pour la version définitive validée. Sinon noindex partout.
 */
const SITE_URL = process.env.SITE_URL || 'https://demo.fillistorf.ch';

export default defineConfig({
  site: SITE_URL,
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'never', assets: 'assets' },
  compressHTML: true,
  prefetch: false,
  devToolbar: { enabled: false },
  vite: {
    build: { assetsInlineLimit: 0, cssCodeSplit: true },
  },
});
