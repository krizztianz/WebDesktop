# Pengujian WebDesk

Baseline diverifikasi di Windows dengan Node.js `26.12.1` dan npm `11.18.0`.
Gunakan lockfile untuk instalasi yang reproduktif:

```bash
npm ci
npm run typecheck:kernel
npm run typecheck:sdk
npm run typecheck
npm test
npm run example:headless
npx playwright install chromium
npm run build
npm run test:e2e
```

- **Vitest** menguji registry dan Window Manager dengan discovery Vite asli.
  Tes store memakai Pinia baru dan waktu tetap tanpa meluncurkan browser.
- **Kernel headless** diperiksa dengan konfigurasi TypeScript tanpa library DOM
  atau tipe Node. `npm run example:headless` memakai Node 26 untuk menjalankan
  package workspace langsung dari sumber TypeScript.
- **Vue Test Utils + jsdom** menjalankan tes interaksi `DesktopIcon.vue`.
  Plugin Vue memakai versi yang juga digunakan Nuxt.
- **Playwright** menjalankan Chromium dengan storage terisolasi per tes dan
  menyalakan build produksi dari `.output` di `127.0.0.1:4173`. Build ulang
  sebelum E2E bila kode berubah; jangan gunakan server dev pada port itu.

```bash
npx vitest run tests/unit/windows.test.ts
npm run test:e2e -- --grep "restores theme and session"
```

E2E menangkap screenshot dan trace saat gagal di `test-results/`. Gunakan
`npx playwright show-trace <path-ke-trace.zip>` untuk membaca trace.
