# ADR-003 — Scope aplikasi dan layanan SDK v1

**Status:** Diterima (Fase 3)

## Keputusan

Workspace privat `@webdesk/sdk` menampung kontrak penulis aplikasi. Kernel
tetap TypeScript murni dan menjalankan parsing props opsional untuk open,
patch, dan restore. Adapter Vue menyediakan scope per instance renderer.
Disposal membatalkan dialog dan menghapus command serta notifikasi. Settings
bertahan per ID aplikasi agar dapat dipakai ulang oleh jendela berikutnya.

Plugin adalah manifest kontribusi tepercaya yang di-import oleh host.
Instalasi menolak konflik ID; lease uninstall menghapus kontribusi yang
masih dimiliki plugin. SDK v1 mendeklarasikan izin baca/tulis clipboard,
sementara browser tetap menentukan izin native. Pemuatan kode eksternal
dan isolasi lintas origin memerlukan desain terpisah.

## Evaluasi adapter virtual filesystem

Port `VirtualFileSystem` asinkron memakai byte arrays, direktori, dan path
relatif ke root per aplikasi. Adapter harus memvalidasi path, melarang
mutasi root, dan menolak penghapusan direktori yang tidak kosong. `write`
mengganti seluruh file setelah sukses; kegagalan tidak boleh meninggalkan
file setengah tertulis. Jangan menerjemahkan path virtual ke path OS.

- **IndexedDB:** transaksi dapat memperbarui metadata dan blob bersama.
  Ini kandidat adapter produksi pertama; hierarki direktori perlu dimodelkan.
- **OPFS:** direktori dan operasi byte native untuk origin, cocok untuk file
  besar atau worker. Availability perlu dideteksi dan operasi lintas file
  tidak otomatis transaksional.
- **Memory:** cocok untuk tes kontrak dan host temporer, tidak persisten.

Adapter produksi belum diaktifkan. Uji quota, namespace, atomic write,
dan recovery sebelum menghubungkannya ke Files.

## Kompatibilitas

Manifest lama tanpa parser atau `sdkVersion`, jalur import lama, dan schema
sesi v1 tetap didukung. Lihat [panduan SDK](../APP-SDK.md) untuk kontrak publik.
