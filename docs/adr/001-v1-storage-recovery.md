# ADR-001 — Pemulihan data penyimpanan v1

**Status:** Diterima (Fase 1)

## Konteks

JSON valid dengan bentuk yang keliru bisa menghentikan startup atau membuka
Notes dengan error. Snapshot sesi yang masuk akal juga dapat memuat app
yang belum terdaftar saat host saat ini dimulai.

## Keputusan

Validasi dilakukan di pemilik data setelah parsing. Settings memulihkan per
field; Notes memulihkan per catatan; Window Manager memulihkan per jendela.
Pertahankan key dan versi v1. Sesi kosong yang valid tetap kosong. Record
jendela untuk app yang belum tersedia ikut dibawa ke snapshot berikutnya.
Snapshot dengan versi yang tidak dikenal tidak ditulis ulang secara otomatis.

Boot tidak menimpa input hanya untuk menyimpan hasil perbaikan. Perubahan
normal dapat menyimpan data v1 yang diperbaiki. Sesi yang gagal diserialisasi
tidak menggantikan snapshot terakhir. Pending save di-flush pada `pagehide`
dan unmount, serta dibatalkan pada opt-out atau reset desktop.

## Alternatif dan konsekuensi

Membuang seluruh payload bila satu record salah akan lebih sederhana, tetapi
bisa menghilangkan data yang masih bisa digunakan. Menambah versi atau
mengganti adapter penyimpanan belum memberikan manfaat untuk perbaikan ini.
Pemulihan best-effort hanya bisa mempertahankan data yang masih dapat
diinterpretasikan; JSON yang tidak dapat diparsing belum memiliki jalur impor
manual. App yang baru terdaftar saat runtime mendapat metadata sesi lamanya
ketika host berikutnya melakukan boot dengan app tersebut sudah terdaftar.

## Kompatibilitas dan verifikasi

Tidak ada migrasi destruktif atau perubahan bentuk snapshot v1 yang valid.
Vitest menguji recoverability, record app yang belum tersedia, serialisasi
gagal, serta opt-out dan reset; Playwright menguji boot dan pagehide di Chromium.
