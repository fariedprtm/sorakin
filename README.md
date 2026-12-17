# SorakIN. — Soal Kelas Interaktif Indonesia

> **Satu Klik, Seisi Kelas Bersorak.**  
> Platform kuis kelas & gim proyektor berbasis web (PWA Offline-First) untuk 4,62 juta guru **TK, SD, SMP, dan SMA** di seluruh Indonesia.

---

## Mengapa Web-First PWA (Bukan App iOS/Android Dulu)?

1. **Siap di Proyektor Kelas:** Guru membuka SorakIN. langsung di browser laptop ruang kelas (Chrome / Edge / Safari).
2. **Tanpa Install di 40 HP Murid:** Murid cukup klik tautan atau masukkan kode room 6 digit — langsung masuk dalam 2 detik tanpa kuota download app.
3. **Installable + Offline-First:** Dilengkapi `manifest.webmanifest` dan Service Worker (`sw.js`) sehingga tetap bisa dipasang ke Home Screen HP/Laptop dan tetap berjalan saat Wi-Fi sekolah terputus.

---

## Fitur Utama v1.0

- **Mesin Soal Kurikulum Merdeka (TK · SD · SMP · SMA):** Pembuatan soal HOTS & pembahasan langkah demi langkah secara instan, dilengkapi koreksi salah ketik (*fuzzy fallback*) dan penjaga kesesuaian kurikulum.
- **9 Gim Proyektor Layar Kelas:** Tarik Tambang (dengan animasi kalah menangis), Ular Tangga 50 Petak, Cocokkan 20 Kartu, Cerdas Cermat Slot-Roulette, Overclock Timer / Estafet Bom, Pecahkan Balon / Target Presisi, Kotak Misteri, Rebut Mahkota, dan Balap Roket.
- **Mode HP Murid (AirConsole Buzzer & Arena Live):** Buzzer adu cepat ala Family 100 per butir soal, leaderboard real-time, serta pengacak tim murni.
- **Cetak & Administrasi Guru:** Lembar soal PDF & Word (`.doc`) versi Murid (tanpa kunci), versi Guru (+ kunci), **Acak Soal**, ekspor rekap nilai **PDF / Word / Excel / CSV**, serta **Kuitansi SPJ** resmi (ejaan baku KBBI).
- **Studio Editor Paket & Soal Manual:** Edit judul, jenjang, mapel, seluruh butir soal, kunci jawaban, dan urutan soal dari satu tempat.

---

## Struktur Proyek

```text
sorakin/
├── index.html               # Aplikasi utama + meta SEO/OpenGraph/PWA
├── styles.css               # Sistem desain editorial (Mode Terang & Gelap)
├── manifest.webmanifest     # Konfigurasi installable PWA
├── sw.js                    # Service Worker offline-first
├── 404.html                 # Halaman fallback ramah pengguna
├── _headers                 # Security & cache headers (Cloudflare Pages)
├── vercel.json              # Konfigurasi deploy Vercel
├── robots.txt & sitemap.xml # Indexing mesin pencari
├── assets/                  # Ikon PWA (SVG/180/192/512) & OG Card (1200×630)
├── js/                      # 13 modul inti (mesin soal, gim, audio, VFX, billing)
└── worker/generate-soal.js  # Cloudflare Worker AI Proxy (opsional untuk topik AI live)
```

---

## Cara Jalankan Lokal

Tidak butuh build step atau `npm install`. Cukup jalankan server statis lokal:

```powershell
npx serve .
```

Atau buka langsung `index.html` di browser modern.

---

## Cara Deploy ke Publik (Rp 0/Bulan via GitHub + Cloudflare Pages / Vercel)

### Langkah 1 — Push ke GitHub
1. Buat repository baru bernama **`sorakin`** di [github.com/new](https://github.com/new) (kosongkan README/gitignore karena sudah tersedia).
2. Jalankan di folder `sorakin`:

```powershell
git remote add origin https://github.com/fariedprtm/sorakin.git
git push -u origin main
```

### Langkah 2 — Sambungkan Auto-Deploy (Pilih Salah Satu)

- **Opsi A — Cloudflare Pages (Direkomendasikan · Edge Jakarta & Bandwidth Unlimited Gratis):**
  1. Buka [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
  2. Pilih repo `sorakin`, *Framework preset*: **None**, *Build command*: *(kosongkan)*, *Output directory*: `/`.
  3. Klik **Save and Deploy** — live dalam ~15 detik dengan HTTPS otomatis.
- **Opsi B — Vercel:**
  1. Buka [vercel.com/new](https://vercel.com/new) → Import repo `sorakin` → langsung klik **Deploy**.

### Langkah 3 — Custom Domain (`sorakin.id`)
1. Beli domain `sorakin.id` (registrar resmi PANDI seperti DomaiNesia / Rumahweb / Niagahoster).
2. Di Cloudflare Pages → **Custom domains** → masukkan `sorakin.id` dan arahkan nameserver/CNAME sesuai panduan.

---

## Peta Jalan Produksi Penuh (v1.1 → v1.2)

- **QRIS Produksi (Mayar.id):** Buat 3 tautan produk (`Rp 14.999`, `Rp 59.999`, `Rp 199.999`) di [mayar.id](https://mayar.id) lalu ganti `mayarUrl` di `js/billing.js` + aktifkan verifikasi webhook.
- **Sinkronisasi 40 HP Murid Lintas Perangkat:** Saat ini Mode HP Murid menggunakan `BroadcastChannel` + `localStorage` (antar tab 1 perangkat). Untuk sinkronisasi lintas HP via sinyal seluler/Wi-Fi kelas, tambahkan channel **Supabase Realtime** (tier gratis menampung ribuan sesi kelas).
- **AI Live Proxy:** Deploy `worker/generate-soal.js` ke Cloudflare Workers (`wrangler secret put GEMINI_API_KEY`) untuk generasi topik super-spesifik secara live.
