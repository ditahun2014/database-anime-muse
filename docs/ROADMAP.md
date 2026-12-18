# Roadmap animasi-db

## Fase 0 — Seed channel (selesai sebagian)
- [x] Daftar 23 channel awal dari user di `data/channels.json`
- [ ] Verifikasi tiap handle: channel_id, nama resmi, pemilik, bahasa, fokus
- [ ] Tambah channel resmi lain yang ditemukan (Barat/lokal) secara bertahap

## Fase 1 — Panen raw (selesai 2026-12-16)
- [x] `scripts/harvest.py`: ambil daftar seluruh video (flat) + tab playlists
      tiap channel ke `raw/<slug>.videos.jsonl` / `.playlists.jsonl`
      — 23/23 channel selesai 2026-12-16: **81.491 video raw unik**
      (video_id unik global, tanpa duplikat), 1.377 playlist di tab.
      Terbesar: Made By Bilibili 13.369, Muse Asia 13.305,
      Muse Indonesia 11.211; terkecil: AAJ Animation 50.
      Catatan: 3 file playlists kosong (muse-id-dub-tv, muse-id-wonderland,
      tropics-anime-asia — tab playlistnya memang kosong/tidak tampil).
      Panen pertama Made By Bilibili sempat crash di video ke-2.497 karena
      judul berakhiran "|" menggeser kolom parser; parser diperbaiki
      (parse dari kedua ujung) lalu resume sukses sampai 13.369.
- [x] Catat statistik per channel: jumlah video + durasi
      (`scripts/harvest.py stats`; 73 video durasi null, diduga
      upcoming/live terjadwal). Rentang tanggal upload BELUM ada —
      flat uploads playlist tidak memberi tanggal; perlu sumber lain
      bila dibutuhkan di fase berikutnya.
- [x] Sinkronisasi ulang hanya menambah video baru (berdasarkan video_id)
      — terbukti saat resume Made By Bilibili: 2.496 lama dilewati,
      10.873 baru ditambahkan, tanpa duplikat.

## Fase 2 — Klasifikasi & parsing judul video
- [ ] Klasifikasi: episode / film / trailer-PV / OP-ED / shorts / promo /
      live / kompilasi-maraton / lainnya
- [ ] Ekstrak dari judul video: nama seri kandidat, nomor episode/season,
      penanda bahasa (Sub Indo, Dub Indo, EN sub, dll.)
- [ ] Antrean review manual untuk hasil parse berkeyakinan rendah

## Fase 3 — Pengelompokan & deduplikasi
- [ ] Kelompokkan jadi work -> season -> episode -> release (per channel)
- [ ] Gabungkan judul sama lintas channel/bahasa jadi satu work
- [ ] Tandai asal: JP anime / CN donghua / KR aeni / MY / ID / Barat / lain

## Fase 4 — Pengayaan metadata
- [ ] Jepang: MyAnimeList/AniList (poster, skor, genre, studio, sinopsis)
- [ ] Non-Jepang: TMDB / Wikidata / sumber resmi studio
- [ ] Cek embeddable + ketersediaan wilayah per release

## Fase 5 — Ekspor & pemakaian ulang
- [ ] `exports/catalog.json` (work > season > episode > release)
- [ ] `exports/channels.json`, `exports/search-index.json`
- [ ] SQLite `animasi.db` sebagai master; opsi repo GitHub publik
- [ ] Jadwal sinkronisasi berkala: video baru + cek video hilang/private
