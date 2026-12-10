// Nuxt configuration for WebDesk.
// The desktop is an interactive client environment, so we run it as a SPA.
// This removes a whole class of hydration/persistence mismatches and keeps
// window state, localStorage and viewport measurements predictable.
export default defineNuxtConfig({
  compatibilityDate: '2026-12-01',

  ssr: false,

  // The DevTools overlay sits on top of the shell during development, so it is
  // opt-in with `NUXT_DEVTOOLS=1 npm run dev` instead of always on.
  devtools: { enabled: process.env.NUXT_DEVTOOLS === '1' },

  modules: ['@pinia/nuxt'],

  css: ['~/assets/css/main.css'],

  app: {
    head: {
      title: 'WebDesk — a modular web desktop',
      htmlAttrs: { lang: 'en' },
      meta: [
        {
          name: 'description',
          content:
            'WebDesk is a modular, extensible desktop environment for the web, built with Nuxt and Vue.',
        },
        { name: 'theme-color', content: '#06080f' },
        {
          name: 'viewport',
          content: 'width=device-width, initial-scale=1, viewport-fit=cover',
        },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
      ],
    },
  },

  typescript: {
    strict: true,
  },
})
