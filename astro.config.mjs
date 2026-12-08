// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const SITE = 'https://ahmadsaeedy.com/';

export default defineConfig({
  site: SITE,
  output: 'static',
  integrations: [
    // sitemap-index.xml with hreflang alternates for /, /de/ and /tr/; the 404 page is left out.
    sitemap({
      i18n: { defaultLocale: 'en', locales: { en: 'en', de: 'de', tr: 'tr' } },
      filter: (page) => !/\/404\/?$/.test(new URL(page).pathname),
    }),
  ],
  trailingSlash: 'ignore',
  build: {
    // Never inline CSS: keeps style-src free of 'unsafe-inline'.
    inlineStylesheets: 'never',
  },
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'de', 'tr'],
    routing: { prefixDefaultLocale: false },
  },
  security: {
    // Astro emits a <meta http-equiv="content-security-policy"> per page and
    // adds hashes for its own processed scripts/styles to script-src/style-src.
    csp: {
      algorithm: 'SHA-256',
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self' https://formspree.io",
        "form-action https://formspree.io",
        "base-uri 'self'",
        "object-src 'none'",
        "manifest-src 'self'",
        'upgrade-insecure-requests',
      ],
    },
  },
  markdown: { syntaxHighlight: false },
  devToolbar: { enabled: false },
});
