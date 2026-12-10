# ADR-002 — Kernel headless sebagai workspace internal

**Status:** Diterima (Fase 2)

## Konteks

Window Manager sudah memiliki tes karakterisasi dan pemulihan v1, tetapi
implementasinya berada di setup store Pinia dan membaca browser langsung.
Host lain perlu memakai transisi yang sama tanpa memasang Nuxt atau menyalin kode.

## Keputusan

- Tempatkan kontrak, state transition, registry, dan dispatcher TypeScript di
  workspace privat `@webdesk/kernel`. `createDesktopRuntime()` menyatukan
  Window Manager, command, dan event dalam satu instance yang dimiliki host.
- Host memasok lookup metadata aplikasi dan viewport. Clock dan ID dapat
  diganti untuk koordinasi host atau pengujian. Kernel mengatur invariant
  terhadap state yang sama dengan yang dibaca Pinia; tidak ada sinkronisasi
  dua salinan state.
- Discovery Vite, komponen Vue, DOM, dan lifecycle mount/pagehide tetap
  menjadi tanggung jawab adapter/host. Daftar manifest Vue bawaan sengaja
  dapat dipakai bersama beberapa instance runtime Pinia.
- Gunakan port key-value sinkron untuk memory dan `localStorage`. IndexedDB
  bersifat asinkron sehingga tidak dipaksa mengikuti interface sinkron:
  fase berikutnya perlu merancang startup dan durabilitas write terlebih dulu.

## Alternatif dan konsekuensi

Ekstraksi seluruh shell atau penambahan layer sinkronisasi event/store sekarang
akan menambah scope tanpa diperlukan host Node.js. Workspace privat punya
entry point nyata dan dapat diuji dengan Node tanpa build shell. Untuk
distribusi di luar workspace masih dibutuhkan proses build/paket dan kebijakan
kompatibilitas rilis.

## Kompatibilitas dan verifikasi

Composables Vue, facade, manifest, dan snapshot v1 tetap kompatibel. API command
dan event adalah tambahan. Pinia membuang runtime-nya saat scope store selesai.
Kernel di-typecheck tanpa definisi DOM atau Node; contoh Node, tes adapter, dan
suite Playwright membuktikan pemakaian kernel yang sama dari dua host.
