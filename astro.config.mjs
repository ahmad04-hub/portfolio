// @ts-check
import { defineConfig } from 'astro/config';

// Placeholder until the custom domain is set in Stage 8.
const SITE = 'https://DOMAIN/';

export default defineConfig({
  site: SITE,
  output: 'static',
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
