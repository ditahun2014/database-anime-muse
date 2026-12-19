# UI AnimeDB (tampilan seperti YouTube)

UI statis untuk menjelajahi database animasi-db: 81.491 video dari
23 channel YouTube resmi, dengan tampilan mengikuti YouTube (dark mode
default, ada tema terang). Ukuran dan warna komponennya disamakan dari
inspeksi langsung source YouTube desktop + mobile; catatannya di
[YOUTUBE-INSPECTION.md](YOUTUBE-INSPECTION.md).

## Fitur

- **Beranda** ala feed YouTube: sidebar (Beranda, Shorts, Channel,
  Riwayat, Tonton nanti + daftar subscription 23 channel), chips filter
  (Semua, Episode, Shorts, Film, Trailer & PV, OP/ED, Terpopuler,
  20 menit+), rak Shorts, infinite scroll.
- **Pencarian** dengan saran langsung; ranking judul yang diawali kata
  kunci paling atas, lalu kata yang diawali kata kunci, lalu yang
  mengandungnya, terakhir nama channel.
- **Halaman channel**: banner, avatar, handle, jumlah video, tombol
  Subscribe (tersimpan di perangkat), urutan Terbaru/Terpopuler/Terlama.
- **Halaman tonton**: embed resmi YouTube, Suka/Simpan/Bagikan,
  deskripsi, dan daftar "Berikutnya" dari channel yang sama.
- **Shorts, Riwayat, Tonton nanti** (riwayat & simpanan di localStorage).
- Mobile: bottom navigation seperti aplikasi YouTube, pencarian layar penuh.

Klasifikasi Episode/Shorts/Film/Trailer/OP-ED masih kasar, ditebak dari
judul + durasi di sisi klien (fase 2 klasifikasi database belum jalan).
Avatar channel berupa inisial berwarna karena database belum menyimpan
foto profil channel; banner channel masih gradasi placeholder.
Nama "AnimeDB" juga placeholder, tinggal diganti.

## Menjalankan / deploy

Statis murni, tanpa build:

- Lokal: buka `index.html` langsung, atau `python3 -m http.server` di folder ini.
- Cloudflare Pages: root directory `ui`, tanpa build command.
  `data-1.js` (6.000 video pertama, untuk render awal) lalu
  `data-2.js` s.d. `data-4.js` dimuat belakangan; total 8,7 MB
  (ter-shard karena satu file ditolak GitHub HTTP 413 saat push).

## Regenerasi data

Setelah panen raw baru:

```
python3 scripts/build_ui_data.py
```

Script itu membaca `raw/*.videos.jsonl` + `data/channels.json` dan
menulis ulang `ui/data-1.js` s.d. `data-4.js`.


Catatan versi aset: `index.html` memuat `styles.css`, `app.js`, dan
`data-*.js` dengan query `?v=...` dan header cache immutable 1 tahun
(`_headers`). Setiap mengubah file-file itu (termasuk regenerasi data),
naikkan nilai `v=` di `index.html` dan daftar shard di `app.js`, kalau
tidak browser pengunjung memakai versi lama dari cache.
