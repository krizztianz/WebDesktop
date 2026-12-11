# WebDesk

**WebDesk** adalah template *web desktop* modular — shell desktop interaktif yang
berjalan di browser, lengkap dengan window manager, launcher, command palette,
tema, dan aplikasi bawaan. Dibangun dengan **Nuxt 4**, **Vue 3**, dan **Pinia**.

> Fase 1: fondasi template yang interaktif dan enak dipakai.
> Window Manager kini memakai `@webdesk/kernel`, paket TypeScript internal
> yang juga dapat dijalankan tanpa Nuxt atau Vue.

![Pratinjau WebDesk](docs/preview.jpg)

## Kenapa WebDesk?

- **Arsitektur berlapis** — kernel (`core`), state (`stores`), shell (`components`),
  dan aplikasi (`desktop/apps`) dipisahkan dengan kontrak TypeScript.
- **App discovery otomatis** — setiap folder di `app/desktop/apps/*` dengan
  `app.ts` langsung terdaftar di desktop, start menu, dan command palette.
- **Lazy loaded** — komponen aplikasi baru diunduh saat pertama kali dibuka.
- **Window manager lengkap** — drag, resize 8 arah, maximize, snap kiri/kanan,
  minimize, cascade, z-order, dan session restore.
- **Tema & tampilan** — dark/light/system, 5 accent color, 4 wallpaper, serta
  opsi mematikan animasi.
- **Persisten** — pengaturan, sesi jendela, dan catatan disimpan di
  `localStorage` dengan namespace `webdesk:v1:*`.
- **Keyboard friendly** — `Ctrl/Cmd + K`, `Esc`, `Ctrl/Cmd + N` di Notes, dan
  navigasi penuh pada command palette.

## Menjalankan

```bash
npm ci
npm run dev
```

Buka <http://localhost:3000>.

| Perintah | Keterangan |
| --- | --- |
| `npm run dev` | Dev server dengan HMR |
| `npm run build` | Build produksi |
| `npm run preview` | Pratinjau hasil build |
| `npm run typecheck` | Pemeriksaan tipe Vue/Nuxt |
| `npm run typecheck:kernel` | Pemeriksaan tipe kernel tanpa tipe DOM atau Nuxt |
| `npm run typecheck:sdk` | Pemeriksaan kontrak SDK dan contoh pemanggilan bertipe |
| `npm test` | Tes karakterisasi dan komponen dengan Vitest |
| `npm run test:e2e` | Smoke test Chromium terhadap build produksi |
| `npm run example:headless` | Contoh runtime dan pemulihan sesi langsung di Node.js |

Setup browser dan cara menjalankan semua verifikasi ada di [panduan pengujian](docs/TESTING.md).

> Nuxt DevTools dimatikan secara default agar tidak menutupi shell.
> Jalankan `NUXT_DEVTOOLS=1 npm run dev` bila ingin mengaktifkannya.

## Aplikasi bawaan

| Aplikasi | Deskripsi |
| --- | --- |
| **Welcome** | Tur singkat, daftar app, dan contoh manifest. |
| **Files** | Demo workspace berbasis data; membuka app/note dari file tree. |
| **Notes** | Notebook multi-window dengan pencarian dan penyimpanan lokal. |
| **Calculator** | Kalkulator lengkap dengan keyboard dan riwayat operator. |
| **Terminal** | Shell kecil: `apps`, `open`, `theme`, `accent`, `sysinfo`, dan lainnya. |
| **Settings** | Tema, accent, wallpaper, animasi, session, dan info runtime. |

## Pintasan

| Pintasan | Aksi |
| --- | --- |
| `Ctrl/Cmd + K` | Buka command palette |
| `Esc` | Tutup overlay / palette |
| `Ctrl/Cmd + N` | Catatan baru (saat Notes fokus) |
| Klik dua kali ikon | Buka aplikasi |
| Klik dua kali title bar | Maximize / restore |
| Seret ke tepi atas | Maximize |
| Seret ke tepi kiri/kanan | Snap setengah layar |

## Struktur proyek

```text
packages/kernel/        # Window Manager, registry, event, kontrak dan port TypeScript
examples/headless.mjs   # Host Node.js tanpa renderer
app/
├─ adapters/            # Integrasi viewport, storage, dan appearance browser
├─ core/                # Manifest, discovery Vite, renderer Vue, dan ikon
│  ├─ types.ts           # Semua kontrak domain (app, window, settings, command)
│  ├─ define.ts          # Helper defineDesktopApp() untuk manifest
│  ├─ registry.ts        # Auto-discovery + registrasi runtime
│  ├─ icons.ts           # Registry ikon Lucide yang dikurasi
│  ├─ storage.ts         # Akses localStorage yang aman
│  └─ constants.ts       # Versi, storage keys, preset accent/wallpaper
├─ stores/               # State Pinia: windows, settings, notes
├─ composables/          # Facade & perilaku: desktop, appearance, session, dll.
├─ components/
│  ├─ desktop/           # Shell: surface, window, taskbar, start menu, palette
│  └─ ui/                # Komponen UI kecil yang dapat dipakai ulang
├─ desktop/apps/         # Aplikasi: <id>/app.ts + <id>/App.vue
├─ assets/css/main.css   # Design token, tema, primitive, motion
├─ pages/index.vue       # Entry page
└─ app.vue
docs/
├─ ARCHITECTURE.md       # Detail arsitektur dan alur data
├─ ADDING-APPS.md        # Panduan membuat aplikasi
└─ ROADMAP.md            # Rencana pengembangan
```

## Menambah aplikasi (ringkas)

1. Buat folder `app/desktop/apps/hello/`.
2. Buat manifest `app.ts`:

```ts
import { defineDesktopApp } from '~/core/define'

export default defineDesktopApp({
  id: 'hello',
  name: 'Hello',
  description: 'My first WebDesk app.',
  icon: { name: 'sparkles', accent: '#8b7bff' },
  component: () => import('./HelloApp.vue'),
  defaultSize: { width: 640, height: 420 },
  showOnDesktop: true,
  order: 70,
})
```

3. Buat `HelloApp.vue`:

```vue
<script setup lang="ts">
import { useWindowContext } from '~/composables/useWindowContext'

const win = useWindowContext()
</script>

<template>
  <div class="app-root app-scroll">
    <div style="padding: 24px">
      <h1>Hello, WebDesk!</h1>
      <button class="ui-button" @click="win.close()">Close</button>
    </div>
  </div>
</template>
```

Aplikasi langsung muncul di desktop, start menu, dan command palette tanpa
registrasi manual. Panduan lengkap ada di [`docs/ADDING-APPS.md`](docs/ADDING-APPS.md).

## Dokumentasi

- [`docs/APP-SDK.md`](docs/APP-SDK.md) — SDK v1, starter, props bertipe, dan layanan.

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — cara kerja kernel, window
  manager, registry, tema, dan persistensi.
- [`docs/ADDING-APPS.md`](docs/ADDING-APPS.md) — API aplikasi, props, singleton,
  ikon, dan registrasi runtime.
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — rencana menuju framework yang dapat
  dipakai ulang.

## Persistensi

Semua data disimpan di `localStorage`:

| Key | Isi |
| --- | --- |
| `webdesk:v1:settings` | Tema, accent, wallpaper, animasi, session, jam |
| `webdesk:v1:session` | Daftar jendela, posisi, layout, z-index, window aktif |
| `webdesk:v1:notes` | Catatan |

Hapus key tersebut (atau gunakan **Settings → Desktop → Reset**) untuk kembali
ke kondisi awal. Catatan tidak ikut terhapus saat reset tampilan.

## Status

Versi `0.1.0` — fondasi interaktif selesai. Lihat roadmap untuk fase berikutnya:
paket kernel terpisah, plugin system, App SDK, dan virtual desktop.
Baseline refactor dan hasil hardening runtime tercatat di
[status pengembangan](docs/DEVELOPMENT-STATUS.md).
