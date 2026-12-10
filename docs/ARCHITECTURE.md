# Arsitektur WebDesk

Dokumen ini menjelaskan bagaimana WebDesk disusun, alur data utamanya, dan
titik-titik ekstensi yang disiapkan untuk fase framework berikutnya.

WebDesk saat ini adalah **monolit frontend modular berbasis manifest** di Nuxt SPA.
Registry menggunakan Vue dan discovery Vite; Window Manager menggunakan Pinia dan
ukuran viewport browser. Aplikasi dibangun bersama host dan berbagi runtime
JavaScript, DOM, dan origin. Lazy loading, registrasi runtime, serta konteks Vue
belum menyediakan deploy independen atau sandbox untuk aplikasi pihak ketiga.

## Prinsip

1. **Core tidak bergantung pada komponen shell.** `app/core` masih memakai Vue
   untuk tipe komponen, reaktivitas, dan lazy loading.
2. **Shell merender aplikasi melalui kontrak.** Integrasi bawaan seperti aksi
   New note masih dihubungkan langsung di `DesktopShell`.
3. **Kontrak sebelum fitur.** Semua bentuk data penting punya tipe di
   `app/core/types.ts` supaya API stabil saat implementasi berubah.
4. **Satu sumber kebenaran.** Daftar app ada di registry; daftar jendela ada di
   windows store; preferensi ada di settings store.
5. **Progressive enhancement.** Desktop tetap berfungsi tanpa `localStorage`,
   clipboard, atau animasi.

## Lapisan

```text
┌──────────────────────────────────────────────────────────────┐
│ Aplikasi (app/desktop/apps/*)                                │
│  SFC + manifest · facade desktop · konteks jendela           │
├──────────────────────────────────────────────────────────────┤
│ Shell (app/components/desktop/*)                             │
│  DesktopSurface · WindowLayer/DesktopWindow · Taskbar         │
│  StartMenu · CommandPalette · ContextMenu · TrayClock         │
├──────────────────────────────────────────────────────────────┤
│ State (app/stores/*)                                         │
│  windows (window manager) · settings · notes                 │
├──────────────────────────────────────────────────────────────┤
│ Kernel (app/core/*)                                          │
│  types · define · registry · icons · storage · constants      │
└──────────────────────────────────────────────────────────────┘
```

`useDesktop()` menyediakan operasi facade serta akses langsung ke store `windows`
dan `settings` untuk kompatibilitas. `useWindowContext()` membatasi operasi ke
instance jendela yang menaungi komponen. Notes memiliki store data sendiri.

## Alur membuka aplikasi

```text
User click
  └─ DesktopIcon / StartMenu / CommandPalette
       └─ DesktopShell.launchApp(appId)
            └─ windows.open(appId, props, options)
                 ├─ registry.getApp(appId)          # metadata + component
                 ├─ defaultRect(app)                # ukuran & posisi awal
                 ├─ capabilitiesFor(app)            # resize/close/minimize/max
                 └─ windows.push(DesktopWindow)
                      └─ WindowLayer (v-for) → DesktopWindow
                           ├─ provideWindowContext(...)
                           └─ DesktopAppHost → <Suspense> → komponen aplikasi
```

`DesktopWindow` menyediakan konteks window-scoped melalui `provideWindowContext`.
Karena itu setiap instance aplikasi otomatis memiliki `close`, `focus`,
`minimize`, `setTitle`, dan `setProps` miliknya sendiri — aman untuk multi-window.

## Kernel

### `types.ts`

Kontrak utama:

| Tipe | Fungsi |
| --- | --- |
| `DesktopAppDefinition` | Manifest aplikasi (id, nama, ikon, komponen, kapabilitas). |
| `DesktopWindow` | Instance jendela (rect, state, z-index, props, capabilities). |
| `DesktopWindowContext` | API yang diterima aplikasi dari window frame. |
| `DesktopSettings` | Preferensi tampilan dan perilaku. |
| `DesktopCommand` | Item command palette. |
| `DesktopMenuItem` | Item context menu. |
| `PersistedSession` | Bentuk data session di localStorage. |

### `define.ts`

Helper identitas untuk manifest. Ia memvalidasi format ID, nama, metadata,
ukuran, kapabilitas, dan bentuk komponen. Manifest dan registrasi runtime
memakai validator yang sama.

### `registry.ts`

- Menggunakan `import.meta.glob('../desktop/apps/*/app.ts', { eager: true })`
  agar manifest ditemukan saat build.
- `normalize()` mengisi default (`singleton: false`, `resizable: true`, dan
  seterusnya) dan membungkus loader dengan `defineAsyncComponent`.
- Map registry reaktif menjadi sumber daftar yang diurutkan berdasarkan `order`
  lalu nama, sekaligus lookup individual dari jendela.
- `registerApp(definition, { override })` mendukung registrasi runtime dan
  mencegah id duplikat secara default. Discovery mempertahankan registrasi
  pertama bila ada ID yang bertabrakan, dan memberi warning.
- Komponen Vue objek bersifat eager. Manifest lama dengan fungsi tetap dianggap
  loader; `componentMode: 'eager'` menandai functional component secara eksplisit.
- `DesktopAppHost` menampilkan fallback di jendela yang gagal dimuat atau
  dirender. Mengganti definisi lewat registry memuat komponen baru.

### `icons.ts`

Registry ikon Lucide yang dikurasi agar bundle tetap kecil. Aplikasi memilih
nama ikon (mis. `'sticky-note'`), dan dapat menambah ikon sendiri lewat
`registerAppIcon(name, component)`. Nama yang tidak dikenal jatuh ke `sparkles`.

### `storage.ts`

Wrapper `localStorage` yang menangani:

- lingkungan tanpa `window` (test/tooling),
- JSON rusak,
- storage penuh atau diblokir.

Semua kegagalan ditelan dengan sengaja: desktop harus tetap berjalan.

## Window manager (`stores/windows.ts`)

State:

- `windows: DesktopWindow[]`
- `activeId: string | null`
- `zCounter` (mulai dari 10)

Konsep penting:

- **Z-index** dinormalisasi saat counter mencapai `5000`. Z-index internal
  jendela berada dalam stacking context `WindowLayer` (`z-index: 10`); urutan
  terhadap taskbar dan overlay mengikuti z-index layer masing-masing.
- **Layout** terdiri dari `floating`, `maximized`, `snapped-left`,
  `snapped-right`, plus state `minimized`.
- `restoreRect` menyimpan posisi floating sebelum maximize/snap.
- `preMinimizeState` menyimpan layout sebelum minimize agar restore kembali ke
  keadaan yang benar.
- **Detach**: menyeret title bar jendela maximized/snapped mengembalikannya ke
  floating di bawah pointer.
- **Session**: `serialize()` melakukan clone JSON. `hydrate()` memvalidasi tiap
  record v1, memulihkan window yang masih dapat digunakan, membuat ulang ID
  yang kosong/duplikat, dan memastikan window aktif tidak diminimalkan.
- **Kapabilitas**: operasi resize dan minimize (termasuk Show Desktop)
  menghormati flag masing-masing; maximize dan snap memerlukan `maximizable`.
  `closable` mengatur tampilan kontrol shell. `close()` dan `closeAll()` tetap
  operasi programatik agar aplikasi dapat menutup dirinya.

API store yang dipakai shell:

```ts
open(appId, props?, { title?, singleton? })
close(id) · focus(id) · activate(id) · minimize(id) · restore(id)
toggleMaximize(id) · snap(id, 'left' | 'right') · detach(id, x, y)
setRect(id, rect) · fitWorkspace() · setTitle(id, title) · setProps(id, patch)
minimizeAll() · closeAll() · arrangeWindows()
hydrate(session) · serialize()
```

## Shell

| Komponen | Tanggung jawab |
| --- | --- |
| `DesktopShell` | Merangkai surface, window layer, taskbar, palette, context menu; menangani `Ctrl/Cmd + K` dan `Esc`. |
| `DesktopSurface` | Wallpaper, orb, grid, ikon desktop, dan context menu desktop. |
| `DesktopIcon` | Ikon desktop; klik = pilih, double click/Enter/Space = buka. |
| `WindowLayer` | Daftar jendela + transisi masuk/keluar. |
| `DesktopWindow` | Title bar, drag, resize, maximize/snap, kontrol jendela, `provideWindowContext`. |
| `Taskbar` | Start button, daftar jendela, pencarian, toggle tema, jam. |
| `StartMenu` | Launcher dengan pencarian, indikator app berjalan, aksi tema/settings. |
| `CommandPalette` | Pencarian gabungan app + aksi, navigasi keyboard, grouping. |
| `ContextMenu` | Menu desktop dan menu ikon app. |
| `TrayClock` | Jam dan kalender bulanan. |

### Command palette

`useDesktopCommands()` menghasilkan daftar `DesktopCommand`:

- satu command per aplikasi yang tampil di launcher,
- aksi shell: toggle tema, arrange windows, show desktop.

Karena bentuknya hanya array `computed`, sumber command baru (misalnya plugin)
dapat ditambahkan tanpa mengubah UI palette.

### Drag, resize, snap

`DesktopWindow` memakai pointer events dan listener di `window`:

- drag hanya dimulai dari title bar dan mengabaikan `[data-window-control]`,
- threshold 4px mencegah klik biasa dianggap drag,
- resize tersedia dari 8 handle saat state `floating`,
- pelepasan pointer di tepi atas = maximize, tepi kiri/kanan = snap,
- Window Manager menjaga geometri floating di dalam workspace, termasuk saat
  viewport berubah. Viewport yang sempit boleh membatasi ukuran di bawah
  `minSize`; `setRect()` menolak geometri non-finite.

## Tema dan appearance

`useDesktopAppearance()` menulis ke `<html>`:

```html
<html data-theme="dark|light" data-wallpaper="aurora|..." data-motion="on|off">
```

Nilai tema efektif dihitung dari `dark | light | system` dan media query
`prefers-color-scheme`. Accent ditulis sebagai CSS custom property `--accent`
dan `--on-accent`.

Seluruh warna, bayangan, radius, dan motion token berada di
`app/assets/css/main.css`. Wallpaper memakai token `--wall-*`; preset wallpaper
hanya menimpa token tersebut. Mode `data-motion="off"` dan
`prefers-reduced-motion` mematikan animasi.

## Persistensi

| Store | Key | Strategi |
| --- | --- | --- |
| Settings | `webdesk:v1:settings` | Validasi per field; simpan saat preferensi berubah. |
| Windows | `webdesk:v1:session` | Debounce 250 ms; flush pending save pada `pagehide` atau unmount. |
| Notes | `webdesk:v1:notes` | Pulihkan record dengan teks yang dapat dibaca; simpan saat catatan berubah. |

`useDesktopSession()`:

- membaca sesi saat mount dan memulihkan jendela bila `restoreSession` aktif;
- membuka Welcome bila tidak ada sesi yang dapat dipulihkan; sesi v1 yang
  sengaja kosong tetap kosong;
- mempertahankan record app yang belum terdaftar agar tersedia saat host yang
  mengenal app itu berikutnya memulihkan sesi;
- mempertahankan snapshot versi yang tidak dikenal dan snapshot terakhir bila
  serialisasi gagal;
- membatalkan pending save saat restore dimatikan atau Settings mereset desktop.

Lihat [ADR-001](adr/001-v1-storage-recovery.md) untuk detail kebijakan pemulihan.

## Titik ekstensi

1. **Aplikasi baru** — tambah folder di `app/desktop/apps/`.
2. **Registrasi runtime** — `useDesktop().registerApp(definition)`.
3. **Ikon kustom** — `registerAppIcon('nama', Component)`.
4. **Command baru** — perluas `useDesktopCommands()` atau sediakan composable
   sejenis yang mengembalikan `DesktopCommand[]`.
5. **Menu baru** — `DesktopMenuItem[]` di `DesktopShell` mudah diganti atau
   dihasilkan dari data.
6. **Shell alternatif** — komponen shell hanya memakai store dan kontrak; shell
   lain (mis. untuk mobile atau embed) dapat dibangun tanpa menyentuh kernel.

## Batasan saat ini

- Belum ada file system nyata; Files adalah demo data.
- Command palette belum menjadi registry publik; masih composable internal.
- Props sesi harus JSON-serializable; penyimpanan hanya memulihkan metadata dan
  layout jendela. `readStorage<T>()` menangani parsing, sedangkan validasi skema
  dilakukan di store atau runtime yang memiliki data tersebut.
- Tes karakterisasi dan smoke test tersedia di [panduan pengujian](TESTING.md).
- Belum ada dukungan multi-monitor, virtual desktop, atau drag antar jendela.

Rencana mengatasi batasan ini ada di [`ROADMAP.md`](ROADMAP.md).
