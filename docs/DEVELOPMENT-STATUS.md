# Status Pengembangan WebDesk

## WD-003 — Fase 3: Application SDK v1 dan layanan platform

**Status: VERIFIED** untuk scope SDK v1. Baseline: `ab63e49`, dengan kernel
headless dan host Nuxt terverifikasi. Tujuan: aplikasi baru memakai kontrak
bertipe tanpa mengakses store Pinia.

- Workspace privat `@webdesk/sdk` menampung manifest, typed launch, context
  per jendela, clipboard opt-in, dan format drag-and-drop. Window Manager
  memvalidasi props pada open, patch, dan restore untuk manifest yang opt-in.
- Host Nuxt menghubungkan scope aplikasi ke command, notifikasi, dialog,
  dan pengaturan per app. Menutup jendela melepaskan resource sementara.
  Plugin lokal tepercaya dapat menyumbang app dan command; instalasi gagal
  dibatalkan dan uninstall menutup jendela milik kontribusi.
- `examples/sdk-starter/` menunjukkan discovery, typed props, dialog,
  penyimpanan pengaturan, command, dan notifikasi. Welcome memakai clipboard SDK.
- API manifest lama dan sesi v1 kompatibel. Tidak ada dependency eksternal
  baru; SDK memakai Vue sebagai peer dan kernel dari workspace yang sama.

**File:** ditambahkan `packages/sdk/`, `examples/sdk-starter/`,
`app/stores/platform.ts`, `app/composables/provideAppSdk.ts`,
`app/components/desktop/DesktopAppContent.vue`, `DesktopServices.vue`,
tes SDK, [panduan SDK](APP-SDK.md), dan [ADR-003](adr/003-sdk-v1-platform-services.md).
Validasi manifest dipindahkan ke SDK; jalur lama menjadi re-export.
Host Vue, registry/kernel, Workspace npm, Welcome, dan dokumentasi diperbarui.

| Verifikasi | Hasil |
| --- | --- |
| `npm run typecheck:kernel`, `npm run typecheck:sdk`, `npm run typecheck` | Lulus; termasuk tes negatif untuk tipe props. |
| `npm test` | 32 tes lulus: parser, service scope, cleanup, kontribusi plugin, dialog, drag, dan starter. |
| `npm run build` dan `npm run test:e2e` | Build lulus dengan warning CSS baseline. 12 tes Chromium lulus, termasuk clipboard Welcome. |
| `git diff --check` | Lulus. |

**Batasan:** VFS tersedia sebagai kontrak dan desain; OPFS/IndexedDB belum
diimplementasikan. Plugin berbagi origin dengan host; tidak ada remote loader
atau sandbox. Dialog/drag lintas browser belum diverifikasi. SDK masih workspace
privat. Audit dependency Fase 1 tidak menjadi bagian perubahan.

**Definition of Done:** starter berjalan dari manifest dan API publik SDK,
behavior lama tetap terlindungi oleh tes, dan kontrak versi/izin terdokumentasi.

## WD-002 — Fase 2: Kernel headless dan adapter

**Status: VERIFIED** untuk cakupan Fase 2. Baseline: Fase 1 terverifikasi
dan di-commit sebagai `0142dd5`. Tujuan: host selain Nuxt dapat memakai
Window Manager dan registry yang sama tanpa Vue, Pinia, atau DOM.

- Kernel diekstrak ke workspace privat `@webdesk/kernel`. Metadata aplikasi,
  viewport, clock, dan ID dihubungkan melalui port; state Pinia memakai
  transisi kernel langsung.
- Runtime mengisolasi state, command, dan listener antar instance. Nuxt
  mengekspos kontribusi Command Palette dan event `window:open`/`window:close`
  lewat facade lama dengan API tambahan.
- Host Nuxt memakai adapter viewport, `localStorage`, dan appearance.
  Host Node memakai memory storage dan memulihkan sesi v1 tanpa renderer.
  Lihat [ADR-002](adr/002-headless-kernel-workspace.md).

**File:** ditambahkan `packages/kernel/`, `app/adapters/`, `examples/headless.mjs`,
`tests/unit/kernel.test.ts`, `tests/component/DesktopRuntime.test.ts`,
dan ADR-002. Implementasi transisi dari `app/stores/windows.ts` dan
`app/core/windowGeometry.ts` dipindahkan ke kernel; store lama menjadi adapter.
Integrasi facade, registry Vue, tema, sesi, lockfile, dan dokumentasi diperbarui.

**Dampak:** API manifest dan operasi jendela yang ada tetap berlaku; penyimpanan
mempertahankan key dan schema v1. Tidak ada dependency eksternal baru, publikasi
paket, atau perubahan akses/isolasi keamanan untuk app pihak ketiga.

| Verifikasi | Hasil |
| --- | --- |
| `npm ci --no-audit --no-fund` | Lulus di salinan bersih dengan workspace kernel. |
| `npm run typecheck:kernel` dan `npm run typecheck` | Keduanya lulus. |
| `npm run example:headless` | Lulus: command pembuka berjalan di Node dan sesi berhasil dipulihkan di instance kedua. |
| `npm test` | 26 tes lulus, termasuk isolasi instance, cleanup event, registry command, dan adapter. |
| `npm run build` dan `npm run test:e2e` | Build lulus dengan warning deprekasi CSS baseline; 11 tes Chromium lulus. |
| `git diff --check` | Lulus. |

**Batasan:** IndexedDB belum diimplementasikan karena port saat ini sinkron;
paket kernel masih privat dan sumbernya TypeScript. Audit dependency dari
Fase 1 tetap terbuka; cross-browser/touch belum diverifikasi.

**Definition of Done:** kernel tanpa dependensi framework berjalan di host
Node dan Nuxt, instance dapat dipisah, dan perilaku serta sesi v1 terlindungi
oleh tes. Tahap selanjutnya: Fase 3, menstabilkan kontrak App SDK dan lifecycle
aplikasi di atas runtime ini.

## WD-001 — Fase 1: Hardening runtime

**Status: VERIFIED** untuk cakupan Fase 1. Titik awal: `main` bersih di commit
`c9827f8`, dengan suite Fase 0. Tujuan: memastikan data lama atau rusak,
transisi jendela, dan loader yang gagal tidak merusak desktop.

- **Persistensi:** Settings, Notes, dan sesi memulihkan data v1 per field/record.
  Payload yang tidak bisa dipulihkan tidak menghalangi boot. Boot tidak
  menimpa snapshot asal; record app yang belum tersedia tetap dibawa saat
  sesi disimpan. `pagehide` dan unmount menyimpan pending changes; opt-out
  dan reset membatalkannya. Keputusan dan batasan ada di
  [ADR-001](adr/001-v1-storage-recovery.md).
- **Window Manager:** geometri dipasang ke batas viewport, nilai non-finite
  ditolak, dan stacking, ID, serta window aktif dijaga saat pemulihan.
  Show Desktop menghormati `minimizable`, cascade mempertahankan ukuran
  jendela non-resizable sejauh viewport memungkinkan, dan `closable` tetap
  mengendalikan tombol shell. Close programatik mempertahankan kontrak lama.
- **Registry dan hosting:** manifest divalidasi sebelum diterbitkan. Komponen
  fungsi bisa ditandai `componentMode: 'eager'`; format loader lama tetap
  berlaku. Override runtime memperbarui lookup reaktif. Loader atau render
  yang gagal menampilkan fallback di jendelanya sendiri.

**Perubahan file:** ditambahkan `app/core/windowGeometry.ts`,
`app/components/desktop/DesktopAppHost.vue`, `tests/component/DesktopSession.test.ts`,
`tests/component/DesktopWindow.test.ts`, `tests/e2e/recovery.spec.ts`, dan ADR-001.
Diubah: core registry/manifest/storage/types, stores Windows/Settings/Notes,
composable sesi dan command, frame/layer jendela, Settings, tes unit, README,
dan dokumen terkait. Tidak ada file yang dihapus.

**Dampak API dan data:** `componentMode` opsional; key dan format sesi v1
dipertahankan. Registrasi yang sebelumnya menerima manifest tidak valid
sekarang ditolak tanpa mengganti definisi yang sudah terdaftar. Tidak ada
dependency baru atau perubahan versi. Fallback aplikasi membatasi dampak error
render; aplikasi tetap berbagi runtime dan origin.

| Verifikasi | Hasil |
| --- | --- |
| `npm test` | 20 tes Vitest lulus, termasuk geometri, registry, error komponen, pemulihan sesi, serialisasi gagal, opt-out, dan reset. |
| `npm run typecheck` | Lulus. |
| `npm run build` | Lulus; warning deprekasi Nuxt yang sama dengan baseline. |
| `npm run test:e2e` | 11 tes Chromium lulus, termasuk boot dengan snapshot rusak, Notes parsial, versi sesi tak didukung, pagehide, dan viewport kecil. |
| `git diff --check` | Lulus. |

**Temuan yang masih terbuka:** `npm audit --omit=dev` tetap melaporkan 10
advisory dari baseline. Temuan high mengenai `tar` masuk melalui rantai
Nitro → `@vercel/nft` → `@mapbox/node-pre-gyp`; versi terpasang `7.5.24`
terdampak. App desktop tidak menyediakan jalur unggah atau ekstraksi arsip.
Audit juga mengaitkan `minimatch` dengan rantai `archiver`; opsi yang
ditawarkan npm mengubah versi Nuxt di luar rentang proyek. Pembaruan
dependensi tersebut memerlukan verifikasi terpisah. E2E lintas browser
dan interaksi touch belum diuji pada iterasi ini.

**Definition of Done:** regresi yang diketahui direproduksi lalu diproteksi
oleh tes; data v1 tetap terbaca; suite dan build lulus. Langkah berikutnya
adalah Fase 2: gunakan tes ini untuk memisahkan logika jendela deterministik
dari adapter Pinia dan viewport browser.

## WD-000 — Baseline dan fondasi tes

**Status: VERIFIED** untuk Fase 0. Tujuan: mengunci perilaku kritis versi `0.1.0`
sebelum mengubah runtime. Build Nuxt SPA, facade, enam aplikasi, dan tiga key
`webdesk:v1:*` tetap memakai implementasi yang sama.

### Baseline dan keputusan

- Workspace bukan repositori Git, sehingga `git status --short` tidak bisa
  menilai perubahan lokal. Tidak ada commit atau perubahan versi.
- Nuxt `4.7.1`, Vue `3.5.47`, Pinia `4.1.0`, dan TypeScript `5.9.3` terpasang
  dari lockfile. Typecheck dan build lulus sebelum dan sesudah perubahan.
- Tes berjalan melalui Vite/Vue dan Pinia yang sudah dipakai host; tidak perlu
  memindahkan kode, membuat paket baru, atau membuka API khusus tes. E2E menguji
  hasil build yang sama dengan artefak produksi.
- `useDesktop()` serta `useWindowContext()` adalah titik integrasi aplikasi.
  Registry dan Window Manager adalah antarmuka tingkat rendah; facade masih
  mengekspos store. Pemetaan lapisan ada di [arsitektur](ARCHITECTURE.md).

### Perubahan dan verifikasi

- Ditambahkan: `vitest.config.ts`, `playwright.config.ts`, empat file tes
  di `tests/`, `docs/TESTING.md`, dan laporan ini.
- Diubah: `package.json`, `package-lock.json`, `.gitignore`, `README.md`,
  `docs/ARCHITECTURE.md`, `docs/ADDING-APPS.md`, dan `docs/ROADMAP.md`.
- File dihapus: tidak ada. Dampak API, persistensi, tampilan, dan kompatibilitas
  aplikasi: tidak ada perubahan runtime. Dependency baru hanya untuk tes.

| Verifikasi | Hasil |
| --- | --- |
| `npm ci --no-audit --no-fund` | Lulus di salinan workspace bersih; di workspace asli sempat gagal `EBUSY` pada file TypeScript. |
| `npm run typecheck` | Lulus. |
| `npm test` | 10 tes lulus: registry, alur Window Manager, dan aktivasi `DesktopIcon`. |
| `npm run build` | Lulus; warning deprekasi `css.devSourcemap` sudah ada pada baseline. |
| `npx playwright install chromium` dan `npm run test:e2e` | 5 tes lulus: startup/Start/Calculator, palette/Settings/sesi, Files/Notes, Terminal/taskbar, dan drag/resize/snap. Tes geometri juga lulus 5 kali berturut-turut setelah pengukuran menunggu transisi pembukaan. |
| `npm audit --omit=dev` | Melaporkan 10 advisory (1 high, 9 moderate). Perlu triase berdasarkan dependensi yang efektif digunakan; pemeriksaan ini bukan bukti keterpaparan runtime. |

Matriks browser selain Chromium, touch, dan seluruh jalur aksesibilitas belum
diverifikasi. Cakupan Fase 0 adalah smoke test dan karakterisasi jalur kritis.

### Temuan dan urutan Fase 1

| Prioritas | Bukti | Urutan implementasi |
| --- | --- | --- |
| P0 | Probe Chromium dengan key sesi berisi `{"version":1}`, daftar `[null]`, atau window tanpa `rect` menghasilkan layar Nuxt 500. Setting JSON `null` juga menghasilkan 500; Notes berisi `[null]` gagal saat dibuka. | Tambah tes pemulihan; validasi payload v1, pulihkan record yang sah, dan lindungi data lama serta sesi yang sengaja kosong. |
| P1 | `serialize()` mem-clone dengan JSON sebelum `writeStorage()` yang ber-guard. Props sirkular dapat melempar; debounce hanya dibatalkan saat unmount. | Tangani kegagalan serialisasi dengan mempertahankan sesi tersimpan yang valid. Uji flush pending save pada keluar halaman serta interaksinya dengan reset dan opt-out. |
| P1 | `hydrate()` menerima ID duplikat dan dapat memilih window aktif yang diminimalkan. `setRect()` tidak menolak `NaN`; batas minimum workspace berbeda antar operasi. | Uji invariant ID/active/z-order dan geometri di viewport kecil serta setelah refresh, lalu satukan aturan pada operasi yang relevan. |
| P1 | `minimize()` memeriksa capability, sementara `minimizeAll()` dan `close()` tidak konsisten dengan kontrol UI terkait. | Karakterisasi semua jalur dan definisikan semantik capability sebelum mengubahnya. |
| P1 | `registerApp()` tidak memanggil validasi manifest, discovery mengizinkan override, dan semua komponen fungsi dianggap loader. `Suspense` menampilkan loading tanpa fallback error aplikasi. | Validasi registry, pertahankan format loader lama sambil memberi representasi eager eksplisit, lalu uji kontainmen kegagalan loader. |
| P1 | Audit dependensi produksi melaporkan advisory. | Triase relevansi dan opsi pembaruan kompatibel sebelum menyatakan siap produksi. |
| P2 | Core masih memakai Vue/Vite; store memakai browser dan facade mengekspos store mentah. | Ekstrak logika deterministik dan port secara bertahap setelah tes hardening stabil. |

**Definition of Done Fase 0:** baseline dapat diinstal, diperiksa tipenya,
dibangun dan dijalankan di browser; jalur kritis memiliki tes otomatis dan
defek yang terkonfirmasi sudah tercatat. Hardening Fase 1 dimulai dari
pemulihan storage: buat tes yang mereproduksi 500 dengan storage terisolasi,
kemudian perbaiki pembacaan serta pemulihan data v1.
