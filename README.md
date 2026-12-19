# animasi-db

Database mandiri (berdiri sendiri, tidak terhubung ke proyek website mana pun)
yang mengumpulkan seluruh anime/animasi yang tersedia legal di channel
YouTube resmi: anime Jepang, donghua Cina, animasi Korea, animasi Malaysia/
Indonesia (lokal), dan kartun Barat bila ada channel resminya.

Tujuan: setiap proyek katalog berikutnya cukup mengambil data dari sini,
tidak perlu scraping ulang dari nol.

## Prinsip

1. **Satu karya, banyak rilis.** Judul yang sama bisa ada di Muse Asia
   (sub Inggris), Muse Indonesia (sub Indonesia), dan versi dub. Itu satu
   `work`, dengan beberapa `release` (video YouTube per channel/bahasa).
2. **Raw dulu, rapi kemudian.** Semua video channel disimpan apa adanya di
   lapisan raw, baru diklasifikasi (episode/film/trailer/OP-ED/promo/shorts)
   dan dikelompokkan jadi karya/season/episode. Parser bisa diperbaiki
   tanpa scraping ulang.
3. **Playlist bukan sumber utama.** Playlist episode distributor sering
   tidak tampil di tab Playlists channel, jadi panen utama adalah daftar
   seluruh video channel. Playlist tetap dicatat sebagai pelengkap.
4. **Hanya embed resmi.** Database menyimpan ID video YouTube resmi untuk
   di-embed, tidak pernah mengunduh/rehost video.
5. **Ekspor untuk proyek lain.** Hasil akhir diekspor sebagai JSON statis
   (dan SQLite) yang bisa dipakai website statis, aplikasi, atau API.

## Struktur

```
data/channels.json   daftar channel resmi (seed, dikurasi manual)
db/schema.sql        skema SQLite (master database)
raw/                 hasil panen mentah per channel (JSONL, ikut di-commit sebagai data)
scripts/             harvester + parser + exporter (Python, yt-dlp)
exports/             JSON siap pakai untuk proyek lain
ui/                  UI statis ala YouTube untuk menjelajahi database (lihat ui/README.md)
docs/ROADMAP.md      tahapan pengerjaan
```

## Tahapan

Lihat `docs/ROADMAP.md`. Ringkasnya: seed channel -> panen raw semua video
-> klasifikasi & pengelompokan judul -> deduplikasi lintas channel ->
pengayaan metadata (MAL/AniList untuk Jepang, TMDB/Wikidata untuk non-Jepang)
-> ekspor JSON/SQLite -> sinkronisasi berkala (video baru + cek ketersediaan).
