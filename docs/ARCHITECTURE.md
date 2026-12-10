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
                           └─ <Suspense> <component :is="app.component" />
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

Helper identitas untuk manifest. Ia memvalidasi `id` dan `name`, serta format id
(`lowercase`, angka, dash). Manifest mengimpor dari sini — bukan dari registry —
untuk menghindari circular import.

### `registry.ts`

- Menggunakan `import.meta.glob('../desktop/apps/*/app.ts', { eager: true })`
  agar manifest ditemukan saat build.
- `normalize()` mengisi default (`singleton: false`, `resizable: true`, dan
  seterusnya) dan membungkus loader dengan `defineAsyncComponent`.
- `appList` adalah `shallowRef` yang diurutkan berdasarkan `order` lalu nama.
- `registerApp(definition, { override })` mendukung registrasi runtime dan
  mencegah id duplikat secara default.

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
- **Session**: `serialize()` melakukan clone JSON dan dapat gagal pada props
  melingkar. `hydrate()` memeriksa versi dan daftar app terdaftar serta
  menyesuaikan ukuran/posisi, tetapi belum memvalidasi tiap record secara utuh.

API store yang dipakai shell:

```ts
open(appId, props?, { title?, singleton? })
close(id) · focus(id) · activate(id) · minimize(id) · restore(id)
toggleMaximize(id) · snap(id, 'left' | 'right') · detach(id, x, y)
setRect(id, rect) · setTitle(id, title) · setProps(id, patch)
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
- batas gerak menjaga title bar tetap dapat dijangkau.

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
| Settings | `webdesk:v1:settings` | Tulis langsung setiap perubahan. |
| Windows | `webdesk:v1:session` | Debounce 250ms setelah boot. |
| Notes | `webdesk:v1:notes` | Deep watch. |

`useDesktopSession()`:

- membaca session saat mount,
- memulihkan jendela bila `restoreSession` aktif,
- membuka Welcome bila belum ada session atau semua app dalam sesi valid hilang;
  sesi valid yang sengaja kosong tetap kosong,
- berhenti menyimpan saat `restoreSession` dimatikan dan menghapus session lama.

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
  layout jendela, bukan state komponen. `readStorage<T>()` mem-parsing JSON
  tanpa memvalidasi schema. Lihat [temuan baseline](DEVELOPMENT-STATUS.md).
- Tes karakterisasi dan smoke test tersedia di [panduan pengujian](TESTING.md).
- Belum ada dukungan multi-monitor, virtual desktop, atau drag antar jendela.

Rencana mengatasi batasan ini ada di [`ROADMAP.md`](ROADMAP.md).
