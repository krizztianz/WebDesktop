# Roadmap WebDesk

Tujuan akhir: **kernel web desktop yang dapat dipakai ulang** — bukan sekadar
template tampilan. Roadmap ini memisahkan fondasi yang sudah selesai dari
pekerjaan yang menuju framework dan ekosistem aplikasi.

> Daftar di bawah menyimpan roadmap produk awal. Roadmap refactor memiliki
> penomoran sendiri: Fase 0 (baseline dan tes) dan Fase 1 (hardening runtime)
> mendahului Fase 2 (pemisahan kernel). Lihat [status refactor](DEVELOPMENT-STATUS.md).

## Fase 1 — Fondasi interaktif ✅

- [x] Nuxt 4 SPA, Vue 3, Pinia, TypeScript strict
- [x] Kontrak domain: app, window, settings, command, menu, session
- [x] App registry dengan auto-discovery, lazy loading, dan registrasi runtime
- [x] Window manager: drag, resize 8 arah, maximize, snap, minimize, cascade,
      z-order, detach, session restore
- [x] Shell: desktop, ikon, window frame, taskbar, start menu, clock/kalender,
      context menu, command palette
- [x] Tema: dark/light/system, 5 accent, 4 wallpaper, motion toggle
- [x] Persistensi `localStorage` dengan namespace berversi
- [x] Aplikasi bawaan: Welcome, Files, Notes, Calculator, Terminal, Settings
- [x] Dokumentasi arsitektur, panduan app, dan roadmap

**Definisi selesai:** pengguna dapat membuka, mengatur, dan menutup aplikasi;
preferensi dan sesi bertahan setelah reload; developer dapat menambah app hanya
dengan manifest + SFC.

## Fase 2 — Kernel yang dapat dipakai ulang

Fokus: memindahkan `core` + `stores/windows` menjadi paket yang tidak bergantung
pada shell WebDesk.

- [x] Pisahkan `@webdesk/kernel` sebagai workspace privat (types, registry, window manager, storage)
- [x] Adapter persistensi yang dapat diganti: localStorage dan memory
- [x] Adapter appearance untuk renderer berbeda
- [x] Command registry publik dan dispatcher bertipe (`window:open`, `window:close`)
- [x] Entry point headless `createDesktopRuntime()` dan contoh host Node.js
- [x] Pertahankan facade dan penyimpanan v1 di host Nuxt; uji runtime dan adapter
- [ ] Perluas event lifecycle aplikasi di Fase 3
- [ ] Desain adapter IndexedDB asinkron dan distribusi paket setelah kontrak SDK stabil

**Definisi selesai:** host alternatif dapat mengimpor kernel, mendaftarkan app,
dan mengelola sesi tanpa framework UI. Publikasi paket tetap terpisah.

## Fase 3 — App SDK & plugin

Fokus: memberi aplikasi kemampuan setara aplikasi desktop native.

- [x] `@webdesk/sdk` v1 dengan `defineDesktopApp`, props bertipe, dan lifecycle scope
- [ ] File system abstraction (virtual FS + adapter OPFS/IndexedDB)
- [x] Dialog confirm/prompt, notifikasi, dan pengaturan per aplikasi
- [x] Abstraksi clipboard dan channel drag-and-drop bertipe
- [x] Plugin manifest lokal: kontribusi app dan command
- [x] Kontrak virtual filesystem dan evaluasi adapter OPFS/IndexedDB
- [ ] Dialog open/save file, badge taskbar, UI pengaturan otomatis, dan kontribusi menu/ikon/tema
- [ ] Sandbox/izin untuk plugin pihak ketiga
- [x] Starter SDK yang dapat disalin ke direktori discovery
- [ ] Generator CLI `create-webdesk-app`

**Definisi selesai:** developer pihak ketiga dapat membangun dan memasang app
tanpa memodifikasi source shell.

## Fase 4 — Pengalaman desktop lanjutan

- [ ] Virtual desktop / workspace dengan indikator dan pintasan
- [ ] Snap preview saat drag dan tiling layout (2×2, kolom)
- [ ] Window grouping, tab di dalam window, dan restore group
- [ ] Pinning app ke taskbar dan jump list
- [ ] Pencarian global yang mengindeks isi Notes/Files
- [ ] Multi-select ikon desktop dan operasi massal
- [ ] Dukungan keyboard penuh: fokus window, Alt+Tab, snap via shortcut
- [ ] Aksesibilitas: focus trap overlay, aria-live, kontras tinggi
- [ ] Mobile/touch: gesture window dan taskbar adaptif
- [ ] Multi-monitor (window placement per layar) bila API browser mendukung

## Fase 5 — Ekosistem & distribusi

- [ ] Marketplace/registry plugin (remote manifest)
- [ ] PWA/offline dengan service worker dan pembaruan app
- [ ] Tema komunitas dan token editor
- [ ] Telemetry opsional yang privacy-first
- [ ] Dokumentasi API tergenerate dari tipe
- [ ] Contoh integrasi: embed desktop di dashboard, iframe app, Electron/Tauri

## Backlog ide

- Command palette dengan mode (`>` aksi, `@` app, `#` catatan)
- Quick settings panel (volume, brightness, wifi — simulasi)
- Widget desktop (clock besar, cuaca, sistem)
- Wallpaper dinamis berbasis waktu
- Animasi window yang lebih fisik (spring, momentum)
- Sejarah clipboard dan emoji picker
- Terminal dengan perintah yang benar-benar mengubah state desktop
- Workspace persistence per pengguna (bukan hanya per browser)

## Non-goals fase awal

- Kompatibilitas penuh dengan ExtJS API.
- Menjalankan aplikasi desktop native di browser.
- Sinkronisasi cloud sebelum model data dan izin stabil.
- SSR penuh untuk shell desktop (SPA adalah pilihan sadar).

## Prinsip evolusi

1. **Jangan pecahkan kontrak.** Perubahan `DesktopAppDefinition` dan
   `DesktopWindowContext` harus kompatibel atau melalui versi baru.
2. **Shell adalah konsumen pertama.** Fitur kernel harus bisa dipakai tanpa
   komponen WebDesk.
3. **Persistensi adalah adapter.** Jangan biarkan satu backend storage merembes
   ke kernel.
4. **Test sebelum abstraksi.** Ekstrak paket setelah perilaku terbukti, bukan
   sebelum.
5. **Dokumentasi bersama kode.** Setiap API publik baru harus punya contoh di
   `docs/ADDING-APPS.md`.
