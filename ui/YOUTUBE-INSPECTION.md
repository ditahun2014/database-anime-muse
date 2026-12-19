# Catatan inspeksi source YouTube (19 Des 2026)

UI ini disamakan dengan angka hasil inspeksi langsung, bukan tebakan
visual. Sumber yang dibaca:

- Desktop: HTML `youtube.com` (919 KB, hl=id, tema gelap) + bundle CSS
  komponennya (`base_module_set`, 3,2 MB) + CSS skeleton home/watch.
- Mobile: HTML `m.youtube.com` (365 KB) + bundle CSS mweb (459 KB)
  + CSS skeleton (ghost grid).

Kode UI tetap ditulis sendiri; yang diambil hanya nilai ukurannya
(warna token, tinggi, padding, font) supaya tampilannya sama persis.
Logo/nama tetap "AnimeDB", bukan aset YouTube.

## Token warna tema gelap (dari variabel resmi di bundle)

- Latar dasar `#0f0f0f`, latar terangkat `#212121`, menu `#282828`
- Teks utama `#fff`, teks sekunder `#aaa`, teks nonaktif `#717171`
- Latar aditif/tonal `rgba(255,255,255,.1)`, hover chip `rgba(255,255,255,.2)`
- Garis outline `rgba(255,255,255,.2)`, outline pekat `#3f3f3f`
- Merah brand `#ff0033`, latar terbalik (chip aktif/subscribe) `#f1f1f1`
- Searchbox gelap: border `#303030`, latar input `#121212`,
  tombol cari `rgba(255,255,255,.08)`, fokus border `#1c62b9`

## Desktop

- Masthead tinggi 56px; tombol menu 40x40; area logo lebar 129px,
  ikon logo 93x20 dengan padding 18px 14px 18px 16px; avatar kanan
  32x32 margin 0 8px; kolom tengah search maks 732px.
- Searchbox tinggi 40px, radius 40px, input font 16/22, padding kiri
  16px; tombol cari lebar 64px radius kanan 40px. Saran pencarian
  tinggi item 48px.
- Sidebar (guide) lebar 240px, mini 72px; padding seksi 12px; item
  tinggi 40px radius 10px, ikon 24px jarak 24px ke label, label
  14/20 (aktif: weight 500 + latar aditif). Item mini lebar 64px,
  padding 16px 0 14px, label 10/16.
- Bar chip tinggi 56px (sticky di bawah masthead); chip tinggi 32px
  radius 8px font 14/20 weight 500 padding 0 12px, jarak antar chip
  12px, chip pertama margin kiri 24px; chip aktif latar `#f1f1f1`
  teks `#0f0f0f`.
- Grid video: gutter 16px, padding atas 24px, jarak antar kartu 16px,
  jarak antar baris 32px, lebar item maks 500px.
- Kartu: thumbnail radius 12px; badge durasi margin 4px, padding
  3px 4px, radius 4px, font 12/18 weight 500, latar `rgba(0,0,0,.8)`;
  avatar channel 36x36 margin atas 12px jarak 12px; meta padding
  kanan 24px; judul 16/22 weight 500 maks 2 baris; metadata 14/20
  warna sekunder.
- Rak Shorts: judul font "YouTube Marquee" 18/24 weight 600,
  pemisah garis aditif.
- Halaman tonton: judul Marquee 20/28 weight 600; tombol aksi tinggi
  40px radius 20px padding 0 16px font 14; kotak deskripsi radius
  12px latar aditif, isi margin 12px font 14/20; video terkait
  thumbnail 168x94 radius 8px jarak 8px, judul 14/20 weight 500,
  metadata 12/18.

## Mobile (m.youtube.com)

- Topbar tinggi 48px (bukan 56); logo 93x20 padding 0 12px;
  mode pencarian latar `#212121`.
- Bar chip tinggi 48px; chip 32px radius 8px padding 0 12px,
  jarak 12px, margin luar 12px; sticky di top 48px.
- Grid satu kolom full-bleed: thumbnail radius 0, detail margin
  kiri 12px, jarak antar item 24px; judul weight 500, subhead
  lebih kecil dengan opacity 0,6.
- Pivot bar (navigasi bawah) tinggi 56px, font 11px, border atas
  garis aditif, varian frosted blur 24px; ikon aktif versi filled,
  nonaktif versi outline.
- Font dasar Roboto; judul besar memakai "YouTube Marquee"
  (tersedia di Google Fonts, sama seperti yang dimuat YouTube).

## Yang sengaja tetap beda

- Nama/logo AnimeDB (bukan logo YouTube), avatar channel inisial
  (database belum menyimpan foto profil), banner channel gradasi,
  dan tidak ada menu akun/notifikasi asli karena ini database lokal.
